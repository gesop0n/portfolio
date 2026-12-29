export const size = 256;
export const minElevation = 1289.9;
export const relief = 3179.8 - minElevation;
export const metresPerUnit = 34;
export const height = (metres: number) => (metres - minElevation) / metresPerUnit;
// Use the same triangle diagonal as PlaneGeometry for camera clearance and
// line-of-sight checks. One terrain unit spans exactly one DEM sample.
export function surface(grid: Float32Array, x: number, z: number) {
  const i = Math.floor(x) + size * Math.floor(z);
  const u = x % 1;
  const v = z % 1;
  return u + v <= 1
    ? grid[i] * (1 - u - v) + grid[i + 1] * u + grid[i + size] * v
    : grid[i + size + 1] * (u + v - 1) + grid[i + 1] * (1 - v) + grid[i + size] * (1 - u);
}

export function trail(x: number) {
  const d = 192 - x;
  return 124.1 + d * 0.103 + 0.053 * Math.sin(d * 2.58) + 0.021 * Math.sin(d * 5.23);
}
