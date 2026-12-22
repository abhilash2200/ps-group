import { createDetailCache } from './detail-cache';
import { CameraState } from './types';
import { ProjectionMode } from './projection';
import { PANORAMA_BG, renderPanoramaToCanvas } from './canvas-renderer';
import { TextureSource, getSourceSize } from './use-panorama-texture';

export interface PanoramaRenderer {
  kind: 'webgl' | 'canvas2d';
  projection: ProjectionMode;
  /**
   * Shows a new image. fadeMs > 0 crossfades from what is on screen (or from the
   * background on first load). The swap may complete a few frames later.
   */
  setImage(src: TextureSource | null, fadeMs?: number, url?: string): void;
  render(camera: CameraState, verticalCoverage: number, now: number): void;
  /** True while a texture upload or crossfade is in progress (keeps the render loop running). */
  isTransitioning(): boolean;
  dispose(): void;
}

const DEG = Math.PI / 180;
const BG: [number, number, number] = [0xef / 255, 0xec / 255, 0xe6 / 255];
/** Pixels uploaded to the GPU per frame (~5ms on mid-range hardware). */
const UPLOAD_PIXELS_PER_FRAME = 2_500_000;

/** Fade progress. Starts on the first frame it is rendered, so uploads never eat into it. */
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

// The point on the projection plane is linear in screen position, so it is
// interpolated from the vertices; the fragment shader turns it into a view ray
// (which is non-linear once the fisheye blend is on) and does the lookup.
const VERTEX_SHADER = `
attribute vec2 a_pos;
uniform vec2 u_tanHalf;
varying vec2 v_plane;
void main() {
  v_plane = a_pos * u_tanHalf;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_plane;
uniform mat3 u_rot;
uniform float u_fisheye;
uniform sampler2D u_tex;
uniform sampler2D u_prev;
uniform sampler2D u_detail;
uniform sampler2D u_index;
uniform vec2 u_detailSize;
uniform float u_mix;
uniform float u_hasPrev;
uniform float u_vCoverage;
uniform float u_hasTex;
uniform vec3 u_bg;
const float INV_TWO_PI = 0.15915494309189535;

void main() {
  // General perspective projection with the eye at distance d behind the sphere
  // centre: d = 0 is rectilinear, d = 1 is stereographic (little planet).
  vec3 p;
  if (u_fisheye <= 0.0) {
    p = vec3(v_plane, 1.0);
  } else {
    float d = u_fisheye;
    vec3 dir = vec3(v_plane, 1.0 + d);
    float a = dot(dir, dir);
    float b = d * (1.0 + d);
    float t = (b + sqrt(max(b * b - a * (d * d - 1.0), 0.0))) / a;
    p = vec3(0.0, 0.0, -d) + t * dir;
  }
  vec3 w = normalize(u_rot * p);
  float u = fract(atan(w.x, w.z) * INV_TWO_PI + 0.5);
  float v = 0.5 - asin(clamp(w.y, -1.0, 1.0)) / u_vCoverage;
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
  if (u_detailSize.x > 0.0) {
    vec2 pixel = uv * u_detailSize;
    vec2 cell = floor(pixel / 1020.0);
    vec3 entry = texture2D(u_index, (cell + 0.5) / 32.0).rgb;
    vec2 slot = floor(entry.xy * 255.0 + 0.5);
    vec2 localPixel = pixel - cell * 1020.0 + 2.0;
    vec3 detail = texture2D(u_detail, (slot * 1024.0 + localPixel) / 4096.0).rgb;
    cur = mix(cur, detail, smoothstep(0.0, 1.0, entry.z));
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

/** Camera rotation (pitch about X, then yaw about Y) as a column-major mat3. */
export function rotationMatrix(yawDeg: number, pitchDeg: number): Float32Array {
  const cy = Math.cos(yawDeg * DEG);
  const sy = Math.sin(yawDeg * DEG);
  const cp = Math.cos(pitchDeg * DEG);
  const sp = Math.sin(pitchDeg * DEG);
  // prettier-ignore
  return new Float32Array([
    cy, 0, -sy,               // column 0
    -sp * sy, cp, -sp * cy,   // column 1
    cp * sy, sp, cp * cy,     // column 2
  ]);
}

/** Main-thread downscale, only used when createImageBitmap is unavailable. */
function fitWithCanvas(src: TextureSource, maxSize: number): TextureSource | HTMLCanvasElement {
  const { width, height } = getSourceSize(src);
  if (width <= maxSize && height <= maxSize) return src;
  const scale = maxSize / Math.max(width, height);
  const c = document.createElement('canvas');
  c.width = Math.floor(width * scale);
  c.height = Math.floor(height * scale);
  c.getContext('2d')?.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

interface UploadJob {
  id: number;
  fadeMs: number;
  width: number;
  height: number;
  strips: { bitmap: ImageBitmap; y: number }[] | null; // null until prepared
  next: number;
  allocated: boolean;
}

function createWebGLRenderer(canvas: HTMLCanvasElement, onNeedsRender: () => void): PanoramaRenderer | null {
  const attrs: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false };
  const gl = (canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs)) as
    | WebGLRenderingContext
    | null;
  if (!gl) return null;

  let program: WebGLProgram | null = null;
  let texture: WebGLTexture | null = null; // on screen
  let prevTexture: WebGLTexture | null = null; // fading out, or staging the next upload
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let detail: ReturnType<typeof createDetailCache>;
  let currentUrl = '';
  let currentImage: TextureSource | null = null;
  let hasTexture = false;
  let hasPrev = false;
  let lost = false;
  let disposed = false;
  let job: UploadJob | null = null;
  let jobCounter = 0;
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
    for (const name of ['u_tex', 'u_prev', 'u_detail', 'u_index', 'u_detailSize', 'u_mix', 'u_hasPrev', 'u_tanHalf', 'u_rot', 'u_fisheye', 'u_vCoverage', 'u_hasTex', 'u_bg']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(uniforms.u_tex, 0);
    gl.uniform1i(uniforms.u_prev, 1);
    gl.uniform1i(uniforms.u_detail, 2);
    gl.uniform1i(uniforms.u_index, 3);
    detail = createDetailCache(gl, onNeedsRender);
    gl.uniform3f(uniforms.u_bg, BG[0], BG[1], BG[2]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    texture = createTexture();
    prevTexture = createTexture();
    hasTexture = false;
    hasPrev = false;
    fade.stop();
    return true;
  };

  const cancelJob = () => {
    job?.strips?.forEach((s) => s.bitmap.close());
    job = null;
  };

  /** The staged image in prevTexture is complete: make it the visible one. */
  const commitStaged = (fadeMs: number) => {
    const hadTexture = hasTexture;
    [texture, prevTexture] = [prevTexture, texture];
    hasTexture = true;
    if (fadeMs > 0) {
      hasPrev = hadTexture; // first image fades in from the background
      fade.begin(fadeMs);
    } else {
      hasPrev = false;
      fade.stop();
    }
  };

  /** Fallback: one blocking upload (no createImageBitmap support). */
  const uploadSync = (src: TextureSource, fadeMs: number) => {
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    gl.bindTexture(gl.TEXTURE_2D, prevTexture);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fitWithCanvas(src, maxSize));
      commitStaged(fadeMs);
    } catch (err) {
      console.warn('[panorama] texture upload failed:', err);
    }
  };

  /**
   * Decode/resize/slice the image into horizontal strips off the main thread,
   * then render() uploads one strip per frame into the staging texture.
   */
  const prepareStrips = async (src: TextureSource, current: UploadJob) => {
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const { width, height } = getSourceSize(src);
    const scale = Math.min(1, maxSize / Math.max(width, height));
    let base: TextureSource = src;
    if (scale < 1) {
      base = await createImageBitmap(src, {
        resizeWidth: Math.floor(width * scale),
        resizeHeight: Math.floor(height * scale),
        resizeQuality: 'high',
      });
    }
    const { width: w, height: h } = getSourceSize(base);
    const rows = Math.max(64, Math.floor(UPLOAD_PIXELS_PER_FRAME / w));
    const pending: Promise<{ bitmap: ImageBitmap; y: number }>[] = [];
    for (let y = 0; y < h; y += rows) {
      const sh = Math.min(rows, h - y);
      pending.push(createImageBitmap(base, 0, y, w, sh).then((bitmap) => ({ bitmap, y })));
    }
    const strips = await Promise.all(pending);
    if (base !== src) (base as ImageBitmap).close();

    if (job !== current || disposed || lost) {
      strips.forEach((s) => s.bitmap.close());
      return;
    }
    current.width = w;
    current.height = h;
    current.strips = strips;
    onNeedsRender();
  };

  /** Called each frame: uploads at most one strip. */
  const pumpUpload = () => {
    if (!job?.strips) return;
    gl.bindTexture(gl.TEXTURE_2D, prevTexture);
    if (!job.allocated) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, job.width, job.height, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      job.allocated = true;
    }
    const strip = job.strips[job.next++];
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, strip.y, gl.RGB, gl.UNSIGNED_BYTE, strip.bitmap);
    strip.bitmap.close();
    if (job.next >= job.strips.length) {
      const { fadeMs } = job;
      job = null;
      commitStaged(fadeMs);
    }
  };

  const setImage = (src: TextureSource | null, fadeMs = 0, url = "") => {
    if (src === currentImage) return;
    currentImage = src;
    currentUrl = url;
    detail.reset();
    cancelJob();
    if (!src) {
      hasTexture = false;
      hasPrev = false;
      fade.stop();
      return;
    }
    if (lost) return; // uploaded on context restore

    // A newer image replaces any fade in progress; prevTexture becomes the staging slot
    if (fade.active) {
      fade.stop();
      hasPrev = false;
    }

    if (typeof createImageBitmap !== 'function') {
      uploadSync(src, fadeMs);
      return;
    }
    const current: UploadJob = { id: ++jobCounter, fadeMs, width: 0, height: 0, strips: null, next: 0, allocated: false };
    job = current;
    prepareStrips(src, current).catch(() => {
      if (job === current) {
        job = null;
        uploadSync(src, fadeMs);
        onNeedsRender();
      }
    });
  };

  const handleLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    detail.reset();
    cancelJob();
  };
  const handleRestored = () => {
    lost = false;
    if (!init()) return;
    const img = currentImage;
    currentImage = null;
    if (img) setImage(img, 0, currentUrl);
    onNeedsRender();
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
    setImage,
    isTransitioning() {
      return fade.active || !!job?.strips || detail.busy();
    },
    render(camera, verticalCoverage, now) {
      if (lost || !program) return;
      pumpUpload();

      const w = canvas.width;
      const h = canvas.height;
      if (!w || !h) return;
      const mix = fade.progress(now);
      if (mix >= 1) hasPrev = false;
      // Half-extent of the projection plane along the larger screen axis; the
      // other axis scales linearly (the plane is flat for any fisheye amount).
      const d = camera.fisheye ?? 0;
      const half = (camera.fov * DEG) / 2;
      const extent = d > 0 ? ((1 + d) * Math.sin(half)) / (d + Math.cos(half)) : Math.tan(half);
      const ratio = Math.min(w, h) / Math.max(w, h);

      gl.viewport(0, 0, w, h);
      const halfX = w >= h ? extent : extent * ratio;
      const halfY = w >= h ? extent * ratio : extent;
      const rot = rotationMatrix(camera.hlookat, camera.vlookat);
      const level = hasTexture && !job && mix >= 1 && d === 0
        ? detail.update(currentUrl, camera.fov, rot, halfX, halfY, verticalCoverage * DEG, now)
        : undefined;
      gl.uniform2f(uniforms.u_detailSize, level?.width ?? 0, level?.height ?? 0);
      gl.uniform2f(uniforms.u_tanHalf, halfX, halfY);
      gl.uniformMatrix3fv(uniforms.u_rot, false, rot);
      gl.uniform1f(uniforms.u_fisheye, d);
      gl.uniform1f(uniforms.u_vCoverage, verticalCoverage * DEG);
      gl.uniform1f(uniforms.u_hasTex, hasTexture ? 1 : 0);
      gl.uniform1f(uniforms.u_mix, mix);
      gl.uniform1f(uniforms.u_hasPrev, hasPrev ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, prevTexture);
      gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      disposed = true;
      detail.dispose();
      cancelJob();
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
  let image: TextureSource | null = null;
  let prevImage: TextureSource | null = null;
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
