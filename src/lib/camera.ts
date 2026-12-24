/** The little bit of matrix work the deck needs. Matrices are stored by columns, as WebGL wants them. */

export type Vec3 = [number, number, number];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function lookThrough(eye: Vec3, at: Vec3, degrees: number, aspect: number, near = 10, far = 2400): number[] {
  const f = unit(sub(at, eye));
  const r = unit(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const l = 1 / Math.tan((degrees * Math.PI) / 360);
  const view = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
  const lens = [l / aspect, 0, 0, 0, 0, l, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
  return Array.from({ length: 16 }, (_, i) => {
    const column = i >> 2;
    const row = i & 3;
    return [0, 1, 2, 3].reduce((sum, k) => sum + lens[k * 4 + row] * view[column * 4 + k], 0);
  });
}

/** Where a point lands: 0 to 1 from the left and from the top, or null behind the eye. */
export function project(m: number[], [x, y, z]: Vec3): { x: number; y: number } | null {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w <= 0) return null;
  const px = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  const py = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  return { x: (px + 1) / 2, y: (1 - py) / 2 };
}
