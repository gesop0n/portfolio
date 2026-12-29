import * as THREE from 'three';
import { pathFragment, pathVertex, plantFragment, plantVertex } from './forestShaders';
import { height, surface, trail, metresPerUnit as unit } from './grid';
import { birch, conifer, kind, understory } from './plants';
import { branchTexture } from './spray';

const { smoothstep } = THREE.MathUtils;
const { sin, cos, abs, PI } = Math;
const start = 185;
const span = 8;
const along = (x: number) => (x - start) / span;
const offset = (x: number, z: number) => (z - trail(x)) * unit;

// Sampling the same profile for the camera and objects avoids a second,
// coarser estimate of the path height. Sink the outer lip into the DEM.
export function trailSurface(grid: Float32Array, x: number, z: number) {
  const y = surface(grid, x, z);
  const d = abs(offset(x, z));
  if (d > 10.001 || x < start || x > start + span) return y;
  const u = (192 - x) * unit;
  const bank = smoothstep(d, 0.86, 1.83);
  const ridges = Math.max(0, cos(u * 0.91 + sin(z * 52) * 0.51)) ** 22;
  const camber = 0.14 - 0.062 * Math.min(1, d * d);
  const rough = sin(u * 3.4 + z * 61) * cos(97 * z - u * 1.15);
  const relief =
    camber + 0.012 * rough + 0.047 * ridges + bank * (0.23 + 0.104 * rough + 0.075 * sin(u * 0.72));
  const taper =
    (1 - smoothstep(d, 7.2, 10)) * smoothstep(Math.min(along(x), 1 - along(x)), 0, 0.025);
  return y + (relief * taper - 0.12 * (1 - taper)) / unit;
}

function ribbon(grid: Float32Array) {
  const rows = 1088;
  const columns = 64;
  const mesh = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const x = start + (span * i) / rows;
    for (let j = 0; j <= columns; j++) {
      const t = (2 * j) / columns - 1;
      const d = 4 * t + 6 * t * t * t;
      const z = trail(x) + d / unit;
      vertices.push(x, trailSurface(grid, x, z), z);
      uv.push(d, i / rows);
      if (i < rows && j < columns) {
        const a = i * (columns + 1) + j;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  mesh.setIndex(indices);
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mesh.computeVertexNormals();
  return mesh;
}

function contactMap() {
  const width = 1024;
  const height = 128;
  const data = new Uint8Array(width * height);
  const texture = new THREE.DataTexture(data, width, height, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return {
    texture,
    stamp(x: number, z: number, radius: number) {
      const u = along(x) * width;
      const v = (offset(x, z) / 20 + 0.5) * height;
      const rx = (radius * width) / (span * unit);
      const ry = (radius * height) / 20;
      for (let i = Math.max(0, Math.floor(u - rx)); i < Math.min(width, u + rx); i++) {
        for (let j = Math.max(0, Math.floor(v - ry)); j < Math.min(height, v + ry); j++) {
          const d = ((i + 0.5 - u) / rx) ** 2 + ((j + 0.5 - v) / ry) ** 2;
          const index = j * width + i;
          data[index] = Math.max(data[index], 255 * Math.exp(-3.6 * d));
        }
      }
    },
  };
}

function prop(mesh: THREE.BufferGeometry, part: number) {
  mesh.setAttribute(
    'aPart',
    new THREE.Float32BufferAttribute(
      new Float32Array(mesh.attributes.position.count).fill(part),
      1,
    ),
  );
  return mesh;
}

// Seeded dart throwing with a minimum trunk separation and broad patches
// of varying acceptance probability. No rows or fixed corridor spacing.
export function forestSites(grid: Float32Array, random: () => number) {
  const sites: { x: number; y: number; z: number; species: number; scale: number }[] = [];
  for (let i = 0; i < 2200; i++) {
    const upper = random() < 0.19;
    const x = upper ? 171 + 14 * random() : start + span * random();
    const distance = (random() - 0.5) * (upper ? 118 : 67);
    // The eye rises through canopy height near the last bend.
    const clearing = 1 - smoothstep(abs(x - 186.6), 0.83, 1.48);
    if (abs(distance) < 2.24 + 4.5 * clearing) continue;
    const z =
      (upper ? 125 + (185 - x) * 0.9 + Math.max(0, 175 - x) * 2.35 : trail(x)) + distance / unit;
    const y = trailSurface(grid, x, z);
    const opening = (sin(x * 4.1 + z * 2.5) + sin(z * 6.2 - x * 1.4) + 2) * 0.25;
    const thinning = smoothstep(y, height(1910), height(2210));
    if (random() < Math.max(thinning, 0.94 * smoothstep(opening, 0.51, 0.95))) continue;
    const spacing = (3.45 + 1.85 * opening + 1.7 * thinning) / unit;
    if (sites.some((site) => (site.x - x) ** 2 + (site.z - z) ** 2 < spacing ** 2)) continue;
    const species =
      random() < 0.047 + 0.24 * opening + 0.48 * thinning ? 2 : random() < 0.54 ? 0 : 1;
    sites.push({ x, y, z, species, scale: 0.7 + 0.6 * random() * (1 - 0.56 * thinning) });
  }
  return sites;
}

// Overlapping crowns combine as transmittance. The shader projects this
// footprint along the light direction for both the ground and airborne mist.
function canopyTexture(sites: ReturnType<typeof forestSites>) {
  const width = 512;
  const height = 192;
  const data = new Uint8Array(width * height);
  for (const { x, z, scale, species } of sites) {
    const cx = ((x - start) * width) / span;
    const cz = ((z - 123) * height) / 3;
    const r = ((species === 2 ? 4.1 : 3.4) * scale * width) / (span * unit);
    for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(width, cx + r); i++) {
      for (let j = Math.max(0, Math.floor(cz - r)); j < Math.min(height, cz + r); j++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / r;
        const k = j * width + i;
        data[k] += (255 - data[k]) * (1 - smoothstep(d, 0.21, 1));
      }
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildForest(grid: Float32Array, uniforms: Record<string, THREE.IUniform>) {
  let seed = 4149;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const group = new THREE.Group();
  const contact = contactMap();
  const spray = branchTexture(random);
  const sites = forestSites(grid, random);
  uniforms.uCrown = { value: canopyTexture(sites) };
  const ground = new THREE.Mesh(
    ribbon(grid),
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uRoots: { value: contact.texture } },
      vertexShader: pathVertex,
      fragmentShader: pathFragment,
    }),
  );
  group.add(ground);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uSpray: { value: spray } },
    vertexShader: plantVertex,
    fragmentShader: plantFragment,
    side: THREE.DoubleSide,
  });

  const geometries = [
    conifer(random, false),
    conifer(random, true),
    birch(random),
    understory(random, false),
    understory(random, true),
    prop(new THREE.DodecahedronGeometry(1, 0), kind.rock),
    prop(new THREE.CylinderGeometry(0.78, 1, 1, 9), kind.wood),
    conifer(random, false, true),
    birch(random, true),
  ];
  const batches = geometries.map(() => [] as THREE.Matrix4[]);
  const item = new THREE.Object3D();
  function place(
    part: number,
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    lean = 0,
  ) {
    item.position.set(x, y, z);
    item.rotation.set(lean * (random() - 0.5), random() * PI * 2, lean * (random() - 0.5));
    item.scale.set(width / unit, h / unit, depth / unit);
    item.updateMatrix();
    batches[part].push(item.matrix.clone());
  }

  for (const { species, x, y, z, scale } of sites) {
    const width = (0.74 + 0.45 * random()) * (0.53 + 0.47 * scale);
    // The camera leaves the ground before x=186. The outside stands never
    // enter the near field, so omit small forks and roots there.
    const distant = x < 186 || x > 192.5 || abs(offset(x, z)) > 13;
    const model = distant ? (species === 2 ? 8 : 7) : species;
    place(model, x, y, z, width, scale, width, 0.114);
    contact.stamp(x, z, 1.74 * width);
  }

  for (let i = 0; i < 290; i++) {
    const cx = start + 0.2 + (span - 0.4) * random();
    const shoulder = (random() < 0.5 ? 1 : -1) * (1.52 + 5.7 * random() ** 2);
    const species = random() < 0.41 ? 4 : 3;
    const size = 0.52 + 0.91 * random();
    for (let j = 0; j < 5; j++) {
      const x = cx + ((random() - 0.5) * 2.36) / unit;
      const d = shoulder + (random() - 0.5) * 1.9;
      if (abs(d) < 1.29) continue;
      const z = trail(x) + d / unit;
      const r = size * (0.46 + 0.57 * random());
      place(species, x, trailSurface(grid, x, z), z, r, r, r, 0.33);
    }
  }

  for (let i = 0; i < 1480; i++) {
    const x = start + 0.2 + (span - 0.4) * random();
    const gravel = i < 1120;
    const d = (gravel ? random() * 1.36 : 1.72 + random() * 5.5) * (random() < 0.5 ? 1 : -1);
    const z = trail(x) + d / unit;
    const r = gravel ? 0.014 + 0.061 * random() : 0.09 + 0.83 * random() ** 3;
    place(
      5,
      x,
      trailSurface(grid, x, z),
      z,
      r,
      r * (0.41 + 0.57 * random()),
      r * (0.52 + 0.46 * random()),
      0.61,
    );
    contact.stamp(x, z, 1.7 * r);
  }

  // Lay the two ends independently on the bank. Shorter transverse timbers
  // sit mostly below grade to form shallow water bars.
  const axis = new THREE.Vector3(0, 1, 0);
  function endpoint(x: number, z: number) {
    return new THREE.Vector3(x, trailSurface(grid, x, z), z);
  }
  for (let i = 0; i < 44; i++) {
    const bar = i < 10;
    const x = start + 0.25 + 7.5 * (bar ? (i + random() * 0.63) / 10 : random());
    const z = trail(x) + (bar ? 0 : ((random() < 0.5 ? 1 : -1) * (3.6 + random() * 3.7)) / unit);
    const dx = (bar ? 0.29 : 1.2 + random() * 2.5) / unit;
    const dz = (bar ? 1.28 : random() * 1.85 - 0.92) / unit;
    const a = endpoint(x - dx, z - dz);
    const b = endpoint(x + dx, z + dz);
    const r = (bar ? 0.078 : 0.14 + 0.17 * random()) / unit;
    item.position.lerpVectors(a, b, 0.5);
    item.position.y += (bar ? -0.32 : 0.42) * r;
    item.scale.set(r, a.distanceTo(b), r);
    item.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize());
    item.updateMatrix();
    batches[6].push(item.matrix.clone());
    for (let j = 0; j <= 20; j++)
      contact.stamp(x + dx * (j / 10 - 1), z + dz * (j / 10 - 1), r * unit * 2.3);
  }

  for (const [i, batch] of batches.entries()) {
    // Nearer stems write depth first on the westbound walk.
    batch.sort((a, b) => b.elements[12] - a.elements[12]);
    const mesh = new THREE.InstancedMesh(geometries[i], material, batch.length);
    for (const [index, matrix] of batch.entries()) {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, new THREE.Color().setScalar(0.75 + random() * 0.53));
    }
    group.add(mesh);
  }
  return group;
}
