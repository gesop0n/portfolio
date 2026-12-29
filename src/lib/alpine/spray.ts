import * as THREE from 'three';

const size = 256;
// One reusable alpha mask for all the boughs. Smaller twigs fork off the
// central stem, with a mip chain for filtering the distant silhouettes.
export function branchTexture(random: () => number) {
  const pixels = new Uint8Array(size * size);
  function stroke(x: number, y: number, dx: number, dy: number, width: number) {
    const steps = Math.ceil(Math.hypot(dx, dy));
    for (let i = 0; i <= steps; i++) {
      const t = i / Math.max(1, steps);
      const cx = Math.round(x + t * dx);
      const cy = Math.round(y + t * dy);
      const r = Math.round(width * (1 - 0.64 * t));
      for (let u = cx - r; u <= cx + r; u++) {
        for (let v = cy - r; v <= cy + r; v++) {
          if (u >= 0 && u < size && v >= 0 && v < size) pixels[v * size + u] = 255;
        }
      }
    }
  }
  stroke(0, 128, 255, 0, 6);
  for (let x = 2; x < 251; x += 5) {
    for (const side of [-1, 1]) {
      const length = (65 + random() * 43) * (1 - x / 255);
      const dx = length * (0.38 + random() * 0.57);
      stroke(x, 128, dx, side * length, 3);
      for (let k = 0; k < 14; k++) {
        const t = k / 14;
        const needle = (0.4 + random()) * (1 - t) * 17;
        stroke(
          x + dx * t,
          128 + side * length * t,
          needle * (k % 2 ? 1 : -0.45),
          side * needle,
          1.5,
        );
      }
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
