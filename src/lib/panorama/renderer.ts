import { CameraState } from './types';
import { ProjectionMode, getViewFov } from './projection';
import { PANORAMA_BG, renderPanoramaToCanvas } from './canvas-renderer';

export interface PanoramaRenderer {
  kind: 'webgl' | 'canvas2d';
  projection: ProjectionMode;
  /** fadeMs > 0 crossfades from the image currently on screen (or the background on first load). */
  setImage(img: HTMLImageElement | null, fadeMs?: number): void;
  render(camera: CameraState, verticalCoverage: number, now: number): void;
  /** True while a crossfade is in progress (keeps the render loop running). */
  isTransitioning(): boolean;
  dispose(): void;
}

const DEG = Math.PI / 180;

/** Fade progress state shared by both renderers. Starts on the first frame after setImage
 *  so a slow texture upload never eats into the visible part of the fade. */
class Crossfade {
  private start = -1;
  private duration = 0;
  begin(ms: number) {
    this.duration = ms;
    this.start = -1;
  }
  stop() {
    this.duration = 0;
  }
  get active() {
    return this.duration > 0;
  }
  /** Eased 0..1 progress; 1 when idle. */
  progress(now: number): number {
    if (!this.duration) return 1;
    if (this.start < 0) this.start = now;
    const t = Math.min(1, (now - this.start) / this.duration);
    if (t >= 1) this.duration = 0;
    // smootherstep: gentle start and settle, like light changing
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
}
const BG: [number, number, number] = [0xef / 255, 0xec / 255, 0xe6 / 255];

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_ndc;
void main() {
  v_ndc = a_pos;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

// Per-pixel ray -> equirectangular UV lookup. Works for any image aspect ratio.
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_ndc;
uniform sampler2D u_tex;
uniform sampler2D u_prev;
uniform float u_mix;
uniform float u_hasPrev;
uniform vec2 u_tanHalf;
uniform float u_yaw;
uniform float u_pitch;
uniform float u_vCoverage;
uniform float u_hasTex;
uniform vec3 u_bg;
const float PI = 3.141592653589793;

void main() {
  vec3 d = normalize(vec3(v_ndc.x * u_tanHalf.x, v_ndc.y * u_tanHalf.y, 1.0));

  float cp = cos(u_pitch);
  float sp = sin(u_pitch);
  vec3 p = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);

  float cy = cos(u_yaw);
  float sy = sin(u_yaw);
  vec3 w = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

  float lon = atan(w.x, w.z);
  float lat = asin(clamp(w.y, -1.0, 1.0));
  float u = fract(lon / (2.0 * PI) + 0.5);
  float v = 0.5 - lat / u_vCoverage;

  if (v < 0.0 || v > 1.0) {
    gl_FragColor = vec4(u_bg, 1.0);
    return;
  }
  vec2 uv = vec2(u, v);
  vec3 cur = u_hasTex > 0.5 ? texture2D(u_tex, uv).rgb : u_bg;
  if (u_mix < 1.0) {
    vec3 prev = u_hasPrev > 0.5 ? texture2D(u_prev, uv).rgb : u_bg;
    // Blend in (approximately) linear light so the change reads as real
    // illumination shifting, not a muddy dip through grey.
    cur = sqrt(mix(prev * prev, cur * cur, u_mix));
  }
  gl_FragColor = vec4(cur, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[panorama] shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Downscale images that exceed the GPU's max texture size (old/low-end devices). */
function fitToTextureSize(img: HTMLImageElement, maxSize: number): HTMLImageElement | HTMLCanvasElement {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (w <= maxSize && h <= maxSize) return img;
  const scale = maxSize / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.floor(w * scale);
  c.height = Math.floor(h * scale);
  c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function createWebGLRenderer(canvas: HTMLCanvasElement, onRestored: () => void): PanoramaRenderer | null {
  const attrs: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false };
  const gl = (canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs)) as
    | WebGLRenderingContext
    | null;
  if (!gl) return null;

  let program: WebGLProgram | null = null;
  let texture: WebGLTexture | null = null; // current image
  let prevTexture: WebGLTexture | null = null; // image being faded out
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let currentImage: HTMLImageElement | null = null;
  let hasTexture = false;
  let hasPrev = false;
  let lost = false;
  const fade = new Crossfade();

  const createTexture = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // CLAMP + LINEAR (no mipmaps) is valid for non-power-of-two textures in WebGL1
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // 1x1 placeholder so an unused sampler is always complete
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([239, 236, 230]));
    return tex;
  };

  const init = (): boolean => {
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return false;
    program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('[panorama] program link error:', gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    uniforms = {};
    for (const name of [
      'u_tex',
      'u_prev',
      'u_mix',
      'u_hasPrev',
      'u_tanHalf',
      'u_yaw',
      'u_pitch',
      'u_vCoverage',
      'u_hasTex',
      'u_bg',
    ]) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(uniforms.u_tex, 0);
    gl.uniform1i(uniforms.u_prev, 1);
    gl.uniform3f(uniforms.u_bg, BG[0], BG[1], BG[2]);

    texture = createTexture();
    prevTexture = createTexture();
    hasTexture = false;
    hasPrev = false;
    fade.stop();
    return true;
  };

  const upload = (img: HTMLImageElement) => {
    if (lost || !texture) return;
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fitToTextureSize(img, maxSize));
      hasTexture = true;
    } catch (err) {
      console.warn('[panorama] texture upload failed:', err);
      hasTexture = false;
    }
  };

  const handleLost = (e: Event) => {
    e.preventDefault();
    lost = true;
  };
  const handleRestored = () => {
    lost = false;
    if (init() && currentImage) upload(currentImage);
    onRestored();
  };
  canvas.addEventListener('webglcontextlost', handleLost);
  canvas.addEventListener('webglcontextrestored', handleRestored);

  if (!init()) {
    canvas.removeEventListener('webglcontextlost', handleLost);
    canvas.removeEventListener('webglcontextrestored', handleRestored);
    return null;
  }

  return {
    kind: 'webgl',
    projection: 'rectilinear',
    setImage(img, fadeMs = 0) {
      if (img === currentImage) return;
      if (fadeMs > 0 && !lost) {
        // Keep what is on screen in the "previous" slot and fade from it
        if (hasTexture) {
          [texture, prevTexture] = [prevTexture, texture];
          hasPrev = true;
        } else {
          hasPrev = false; // first image: fade in from the background
        }
        fade.begin(fadeMs);
      } else {
        hasPrev = false;
        fade.stop();
      }
      currentImage = img;
      if (img) upload(img);
      else hasTexture = false;
    },
    isTransitioning() {
      return fade.active;
    },
    render(camera, verticalCoverage, now) {
      if (lost || !program) return;
      const mix = fade.progress(now);
      if (mix >= 1) hasPrev = false;
      const w = canvas.width;
      const h = canvas.height;
      if (!w || !h) return;
      const { hfov, vfov } = getViewFov(camera.fov, w, h, 'rectilinear');
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniforms.u_tanHalf, Math.tan((hfov * DEG) / 2), Math.tan((vfov * DEG) / 2));
      gl.uniform1f(uniforms.u_yaw, camera.hlookat * DEG);
      gl.uniform1f(uniforms.u_pitch, camera.vlookat * DEG);
      gl.uniform1f(uniforms.u_vCoverage, verticalCoverage * DEG);
      gl.uniform1f(uniforms.u_hasTex, hasTexture ? 1 : 0);
      gl.uniform1f(uniforms.u_mix, mix);
      gl.uniform1f(uniforms.u_hasPrev, hasPrev ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, prevTexture);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
      if (!lost) {
        if (texture) gl.deleteTexture(texture);
        if (prevTexture) gl.deleteTexture(prevTexture);
        if (program) gl.deleteProgram(program);
      }
      currentImage = null;
    },
  };
}

function createCanvas2DRenderer(canvas: HTMLCanvasElement): PanoramaRenderer | null {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  let image: HTMLImageElement | null = null;
  let prevImage: HTMLImageElement | null = null;
  const fade = new Crossfade();
  return {
    kind: 'canvas2d',
    projection: 'linear',
    setImage(img, fadeMs = 0) {
      if (img === image) return;
      prevImage = fadeMs > 0 ? image : null;
      image = img;
      if (fadeMs > 0) fade.begin(fadeMs);
      else fade.stop();
    },
    isTransitioning() {
      return fade.active;
    },
    render(camera, verticalCoverage, now) {
      const mix = fade.progress(now);
      if (mix >= 1) prevImage = null;
      if (prevImage) renderPanoramaToCanvas(ctx, canvas, prevImage, camera, verticalCoverage);
      else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = PANORAMA_BG;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (image) renderPanoramaToCanvas(ctx, canvas, image, camera, verticalCoverage, mix, false);
    },
    dispose() {
      image = null;
      prevImage = null;
    },
  };
}

/** WebGL (true perspective) when available, otherwise Canvas2D flat crop. */
export function createPanoramaRenderer(canvas: HTMLCanvasElement, onNeedsRender: () => void): PanoramaRenderer | null {
  return createWebGLRenderer(canvas, onNeedsRender) ?? createCanvas2DRenderer(canvas);
}
