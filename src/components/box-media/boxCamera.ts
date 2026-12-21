import { projectModelPoint, type ModelView } from "../design/useModelView";

type Point = [number, number, number];

/** Both moving parts are measured in the same coordinates as the CSS planes.
 * Fit their projected bounds, including the near corner of the extended tray. */
export function boxCamera(view: ModelView, width: number, height: number, offset: number) {
  const corners: Point[] = [];
  for (const [cx, cy, w, h, d] of [
    [-offset / 2, 0, 150, 70, 95],
    [offset / 2, 3, 147, 64, 89],
  ]) {
    for (const x of [-w, w]) for (const y of [-h, h]) for (const z of [-d, d]) {
      corners.push([cx + x, cy + y, z]);
    }
  }

  const project = (point: Point, scale: number) =>
    projectModelPoint(point, view.pitch, view.yaw, scale, width, height);
  function bounds(scale: number) {
    const points = corners.map(point => project(point, scale));
    const xs = points.map(p => p.left), ys = points.map(p => p.top);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }

  let low = 0, high = 1.45;
  for (let i = 0; i < 12; i++) {
    const scale = (high + low) / 2;
    const b = bounds(scale);
    if (b.right - b.left <= width - 32 && b.bottom - b.top <= height - 46) low = scale;
    else high = scale;
  }

  const b = bounds(low);
  const x = (width - b.left - b.right) / 2;
  const y = (height - b.top - b.bottom) / 2;
  return {
    scale: low, x, y,
    shadowTop: b.bottom + y - 18,
    marker(point: Point) {
      const p = project(point, low);
      return { left: p.left + x, top: p.top + y };
    },
  };
}
