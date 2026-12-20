import { Insets } from './types';

/**
 * How much of each screen edge is covered by panels marked data-map-inset, so that
 * framing a place keeps it in the clear part of the map. A panel in a corner counts
 * against whichever edge (side or top/bottom) hides less of the map.
 */
export function measureInsets(container: HTMLElement, margin = 16): Insets {
  const box = container.getBoundingClientRect();
  const insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

  container.ownerDocument.querySelectorAll<HTMLElement>('[data-map-inset]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const left = r.left - box.left, right = r.right - box.left;
    const top = r.top - box.top, bottom = r.bottom - box.top;

    // Area of the map lost by treating the panel as covering each edge
    const options: [keyof Insets, number, number][] = [
      ['left', right + margin, (right + margin) * box.height],
      ['right', box.width - left + margin, (box.width - left + margin) * box.height],
      ['top', bottom + margin, (bottom + margin) * box.width],
      ['bottom', box.height - top + margin, (box.height - top + margin) * box.width],
    ];
    const [side, size] = options.reduce((best, o) => (o[2] < best[2] ? o : best));
    insets[side] = Math.max(insets[side], size);
  });
  return insets;
}
