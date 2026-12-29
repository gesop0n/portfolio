import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { buildForest, forestSites, trailSurface } from './forest';
import { height, metresPerUnit, size, surface, trail } from './grid';
import { conifer, kind } from './plants';

const slope = Float32Array.from(
  { length: size * size },
  (_, i) => height(1800) + 0.25 * (192 - (i % size)) + 0.18 * (Math.floor(i / size) - 124),
);

function random() {
  let seed = 129;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('subalpine trail', () => {
  it('keeps mature trees apart and clears the walking corridor', () => {
    const sites = forestSites(slope, random());
    expect(sites).toEqual(forestSites(slope, random()));
    expect(new Set(sites.map((s) => s.species))).toEqual(new Set([0, 1, 2]));
    let separation = Infinity;
    for (const [i, tree] of sites.entries()) {
      if (tree.x >= 185) {
        expect(Math.abs(tree.z - trail(tree.x)) * metresPerUnit).toBeGreaterThanOrEqual(2.24);
      }
      if (tree.species !== 2) {
        expect(20 * tree.scale).toBeGreaterThanOrEqual(14);
        expect(20 * tree.scale).toBeLessThanOrEqual(26);
      }
      for (let j = 0; j < i; j++) {
        separation = Math.min(separation, Math.hypot(sites[j].x - tree.x, sites[j].z - tree.z));
      }
    }
    expect(separation * metresPerUnit).toBeGreaterThanOrEqual(3.45);
    expect(forestSites(new Float32Array(slope.length).fill(height(2250)), random())).toHaveLength(
      0,
    );
  });

  it('keeps foliage overhead on both mature conifers', () => {
    for (const hemlock of [true, false]) {
      const { position, aPart } = conifer(random(), hemlock).attributes;
      const needles = Array.from({ length: position.count }, (_, i) => i).filter(
        (i) => aPart.getX(i) === kind.needles,
      );
      expect(Math.min(...needles.map((i) => position.getY(i))) * 0.7).toBeGreaterThan(2.1);
      expect(Math.max(...needles.map((i) => position.getY(i)))).toBeGreaterThan(18);
    }
  });

  it('follows both DEM triangles and places a worn tread below the banks', () => {
    let crown = 0;
    let bank = 0;
    for (let i = 0; i < 120; i++) {
      const x = 192 - i * 0.05;
      const z = trail(x);
      const relief = (d: number) =>
        (trailSurface(slope, x, z + d / metresPerUnit) - surface(slope, x, z + d / metresPerUnit)) *
        metresPerUnit;
      expect(relief(0)).toBeGreaterThan(0.12);
      expect(relief(0)).toBeLessThan(0.21);
      // A root can stand proud of the camber locally.
      crown += relief(0) - relief(0.85);
      bank += relief(2.1) - relief(0);
      expect(relief(12)).toBe(0);
    }
    expect(crown / 120).toBeGreaterThan(0.035);
    expect(bank / 120).toBeGreaterThan(0.12);
  });

  it('batches the floor and vegetation with finite coordinates', () => {
    const group = buildForest(slope, {});
    expect(group.children.length).toBeLessThanOrEqual(10);
    for (const child of group.children) {
      if (!(child instanceof Mesh)) throw Error('Expected a mesh');
      const mesh: Mesh = child;
      for (const attribute of Object.values(mesh.geometry.attributes)) {
        expect(attribute.array.every(Number.isFinite)).toBe(true);
      }
      if (mesh instanceof InstancedMesh) {
        expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
    }
  });
});
