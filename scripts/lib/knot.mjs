// Orthographic rendering of a trefoil swept with a circular tube.
// Bake the lighting at build time so the README only animates one layer.
import { PNG } from 'pngjs';

const { sin, cos, sqrt, exp, PI } = Math;
const strips = [
  [-1, [26, 13, 118]],
  [-0.84, [120, 97, 255]],
  [-0.74, [228, 213, 255]],
  [-0.67, [255, 255, 255]],
  [-0.56, [181, 232, 255]],
  [-0.33, [111, 130, 251]],
  [-0.19, [74, 35, 202]],
  [-0.12, [210, 148, 255]],
  [-0.08, [255, 236, 255]],
  [-0.04, [127, 79, 220]],
  [0.02, [25, 12, 86]],
  [0.23, [43, 26, 165]],
  [0.42, [117, 92, 250]],
  [0.5, [183, 166, 255]],
  [0.52, [255, 250, 255]],
  [0.59, [254, 206, 255]],
  [0.8, [236, 114, 221]],
  [1, [86, 51, 217]],
];

function studio(y) {
  const idx = strips.findIndex(([pos]) => pos > y);
  if (idx === -1) return strips.at(-1)[1];
  if (!idx) return strips[0][1];
  const [a, lo] = strips[idx - 1],
    [b, hi] = strips[idx];
  const t = (y - a) / (b - a);
  return lo.map((v, i) => v * (1 - t) + hi[i] * t);
}

export function knot(width = 640) {
  const png = new PNG({ width, height: width });
  const n = width * width;
  const depth = new Float32Array(n).fill(-Infinity);
  const nearest = new Uint16Array(n);
  const scale = width / 7.55,
    r = scale * 0.625;
  const steps = 2400;
  const curve = Array.from({ length: steps }, (_, k) => {
    const t = (k * 2 * PI) / steps;
    const a = sin(t) + 2 * sin(2 * t),
      b = cos(t) - 2 * cos(2 * t);
    const angle = -0.29;
    return [
      width / 2 + scale * (a * cos(angle) - b * sin(angle)),
      width / 2 + scale * (a * sin(angle) + b * cos(angle) - 0.1),
      scale * 0.93 * sin(3 * t),
    ];
  });
  // Keep the frontmost hemisphere at each sample.
  curve.forEach(([cx, cy, cz], k) => {
    for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(width - 1, cy + r); y++) {
      const r2 = r * r - (y - cy) ** 2;
      const dx = sqrt(r2);
      for (let x = Math.max(0, Math.ceil(cx - dx)); x <= Math.min(width - 1, cx + dx); x++) {
        const i = y * width + x;
        const z = cz + sqrt(r2 - (x - cx) ** 2);
        if (depth[i] < z) {
          depth[i] = z;
          nearest[i] = k;
        }
      }
    }
  });

  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(depth[i])) continue;
    const x = i % width,
      y = Math.floor(i / width),
      k = nearest[i];
    // Refine the closest point on the tangent for continuous highlights.
    const pos = curve[k],
      prev = curve[(k + steps - 1) % steps],
      next = curve[(k + 1) % steps];
    const v = next.map((c, j) => c - prev[j]);
    const d = [x - pos[0], y - pos[1], depth[i] - pos[2]];
    const t = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
    const [nx, ny, nz] = d.map((q, j) => (q - v[j] * t) / r);
    const rx = 2 * nx * nz,
      ry = 2 * ny * nz,
      rz = 2 * nz * nz - 1;
    const color = studio(0.88 * ry + 0.32 * rx + 0.22 * rz + 0.11 * sin(5 * rx + 2 * rz));
    const rim = (1 - nz) ** 2;
    const glint = exp(-((rx + 0.66 * rz + 0.12) ** 2) * 75) * Math.max(0, -ry + 0.25);
    let shade = 0;
    for (let s = 0; s < steps; s += 24) {
      const gap = Math.abs(k - s);
      if (Math.min(gap, steps - gap) < steps / 7) continue;
      const [u, v, w] = curve[s];
      const dist = ((x - u) ** 2 + (y - v) ** 2 + (depth[i] - w) ** 2) / (r * r);
      if (w > depth[i]) shade = Math.max(shade, exp(-0.52 * (dist - 1)) * Math.min(1, (w - depth[i]) / r));
    }
    for (let j = 0; j < 3; j++) {
      const value = (color[j] * (1 - rim) + [167, 241, 255][j] * rim + 152 * glint) * (1 - 0.68 * shade);
      png.data[4 * i + j] = Math.min(255, Math.round(value));
    }
    png.data[4 * i + 3] = 255;
  }
  return 'data:image/png;base64,' + PNG.sync.write(png).toString('base64');
}
