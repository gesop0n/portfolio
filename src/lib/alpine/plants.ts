import * as THREE from 'three';

const { sin, cos, PI } = Math;
const V = THREE.Vector3;
type Point = THREE.Vector3;
type Random = () => number;
export const kind = {
  bark: 0,
  needles: 1,
  birch: 2,
  leaves: 3,
  sasa: 4,
  fern: 5,
  rock: 6,
  wood: 7,
};

const radial = (angle: number, r: number, y: number) => new V(cos(angle) * r, y, sin(angle) * r);

// Local geometry is in metres. All parts of a plant share one indexed mesh.
class Plant {
  positions: number[] = [];
  uv: number[] = [];
  parts: number[] = [];
  indices: number[] = [];

  vertex(p: Point, u: number, v: number, part: number) {
    this.positions.push(p.x, p.y, p.z);
    this.uv.push(u, v);
    this.parts.push(part);
    return this.parts.length - 1;
  }

  quad(i: number, stride: number) {
    this.indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
  }

  stem(points: Point[], radii: number[], part: number, sides = 5) {
    const start = this.parts.length;
    let across = new V(1, 0, 0);
    let length = 0;
    for (const [j, p] of points.entries()) {
      if (j) length += p.distanceTo(points[j - 1]);
      const axis = (points[j + 1] ?? p)
        .clone()
        .sub(points[j - 1] ?? p)
        .normalize();
      const side = new V().crossVectors(axis, across).normalize();
      across = new V().crossVectors(side, axis).normalize();
      for (let i = 0; i <= sides; i++) {
        const a = (2 * PI * i) / sides;
        const r = radii[j] * (1 + 0.085 * cos(5 * a + j * 0.3));
        this.vertex(
          p
            .clone()
            .addScaledVector(across, r * cos(a))
            .addScaledVector(side, r * sin(a)),
          i / sides,
          length,
          part,
        );
        if (i < sides && j > 0) this.quad(start + (j - 1) * (sides + 1) + i, sides + 1);
      }
    }
  }

  // Fold each spray down either side of the rachis. The outer rows droop
  // more than the spine and turn up at the growing tip.
  spray(root: Point, angle: number, r: number, droop: number, part: number) {
    const start = this.parts.length;
    for (const t of [0, 0.58, 1]) {
      const bend = part === kind.fern ? 1.6 - 1.24 * t : 0.42 * t - droop;
      const spine = radial(angle, r * t, r * t * bend).add(root);
      for (const side of [-1, 0, 1]) {
        const width = 0.43 * r * side;
        this.vertex(
          radial(angle + PI / 2, width, -Math.abs(width) * 0.56).add(spine),
          t,
          (side + 1) / 2,
          part,
        );
      }
    }
    for (const i of [0, 1, 3, 4]) this.quad(start + i, 3);
  }

  blade(base: Point, angle: number, r: number, up: number, width: number, part: number) {
    const mid = radial(angle, r * 0.48, up * 0.63 + 0.28 * r).add(base);
    const i = this.vertex(base, 0, 0.5, part);
    this.vertex(radial(angle + PI / 2, width, 0).add(mid), 0.5, 0, part);
    this.vertex(radial(angle - PI / 2, width, -0.22 * width).add(mid), 0.5, 1, part);
    this.vertex(radial(angle, r, up).add(base), 1, 0.5, part);
    this.indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }

  geometry() {
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    mesh.setAttribute('aPart', new THREE.Float32BufferAttribute(this.parts, 1));
    mesh.setIndex(this.indices);
    mesh.computeVertexNormals();
    return mesh;
  }
}

export function conifer(random: Random, hemlock: boolean, distant = false) {
  const tree = new Plant();
  const bend = hemlock ? 0.68 : 0.23;
  const trunk = (h: number) => new V(bend * (h / 20) ** 2, h, 0.15 * sin(h / 4));
  tree.stem(
    [-0.65, 0, 0.34, 1.4, 5.5, 11, 16, 20].map(trunk),
    [0.49, 0.44, 0.31, 0.245, 0.196, 0.135, 0.078, 0.014],
    kind.bark,
    distant ? 5 : 13,
  );
  for (let i = 0; !distant && i < 7; i++) {
    const a = i * 2.4;
    tree.stem(
      [trunk(0.46), radial(a, 0.46, 0.06), radial(a, 1.1, -0.22)],
      [0.14, 0.11, 0.025],
      kind.bark,
    );
  }
  for (let i = 0; !distant && i < 6; i++) {
    const base = trunk(1.4 + i * 0.7 + random() * 0.3);
    tree.stem(
      [base, radial(2.4 * i, 0.25 + random() * 0.25, random() * 0.32 - 0.1).add(base)],
      [0.051, 0.018],
      kind.bark,
    );
  }
  const tiers = distant ? 8 : hemlock ? 12 : 15;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / tiers;
    const arms = distant ? 5 : 5 + Math.floor(3 * random());
    for (let j = 0; j < arms; j++) {
      const a = tier * 2.4 + ((j + 0.43 * random()) * 2 * PI) / arms;
      const root = trunk(5.6 + 14.4 * t + random() * 0.48);
      const r = (hemlock ? 4.2 : 3.5) * (0.71 + 0.4 * random()) * (1 - t) ** 0.69;
      const droop = (hemlock ? 0.63 : 0.47) + random() * 0.19 - 0.3 * t;
      tree.spray(root, a, r, droop, kind.needles);
      if (!distant && tier % 2 === 0 && tier < 9) {
        const fork = radial(a, r * 0.48, r * 0.48 * (0.42 * 0.48 - droop)).add(root);
        tree.spray(fork, a + (j % 2 ? 0.67 : -0.67), r * 0.46, droop - 0.14, kind.needles);
      }
    }
  }
  return tree.geometry();
}

export function birch(random: Random, distant = false) {
  const tree = new Plant();
  const fork = new V(0.31, 3.4, -0.22);
  tree.stem(
    [new V(0, -0.55, 0), new V(), new V(-0.12, 1.3, 0.05), fork],
    [0.39, 0.34, 0.21, 0.18],
    kind.birch,
    11,
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const knee = radial(a, 0.45 + random(), 2.1 + random()).add(fork);
    const elbow = radial(a + 0.43, 1 + random(), 2.3 + random()).add(knee);
    const tip = radial(a - 0.33, 0.52, 2.5 + random() * 2).add(elbow);
    tree.stem([fork, knee, elbow, tip], [0.126, 0.091, 0.06, 0.017], kind.birch, 7);
    for (let j = 0; j < 8; j += distant ? 2 : 1) {
      const base = knee
        .clone()
        .lerp(elbow, Math.min(1, j / 4))
        .lerp(tip, Math.max(0, j / 4 - 1));
      const angle = a + (j % 2 ? 1 : -1) * (0.47 + random());
      const mid = radial(angle, 0.87, 0.46 + random() * 0.51).add(base);
      const end = radial(angle + 0.46, 0.76, 1.45 + random()).add(mid);
      tree.stem([base, mid, end], [0.051, 0.031, 0.008], kind.birch, 4);
      for (let k = 0; k < 3; k += distant ? 2 : 1) {
        const origin = mid.clone().lerp(end, k * 0.36);
        const dir = angle + k * 2.4;
        const twig = radial(dir, 0.78, 0.68).add(origin);
        tree.stem([origin, twig], [0.018, 0.004], kind.birch, 3);
        for (let n = 0; n < 4; n++) {
          tree.blade(
            origin.clone().lerp(twig, n / 3),
            dir + n * 2.4,
            (distant ? 0.94 : 0.59) + random() * 0.38,
            random() * 0.55,
            0.42,
            kind.leaves,
          );
        }
      }
    }
  }
  return tree.geometry();
}

export function understory(random: Random, fern: boolean) {
  const plant = new Plant();
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = 0.26 + 0.26 * random();
    if (fern) {
      plant.spray(new V(0, -0.035, 0), a, r * 1.38, 0, kind.fern);
    } else {
      const tip = radial(a, r, 0.36 + random() * 0.55);
      const base = new V(0, -0.09, 0);
      plant.stem([base, tip], [0.009, 0.003], kind.sasa, 3);
      for (let j = 0; j < 5; j++) {
        plant.blade(
          base.clone().lerp(tip, 0.48 + j * 0.13),
          a + j * 2.4,
          0.22 + 0.14 * random(),
          random() * 0.19 - 0.07,
          0.045,
          kind.sasa,
        );
      }
    }
  }
  return plant.geometry();
}
