import * as THREE from 'three';
import { atmosphere } from './atmosphere';
import { metresPerUnit, minElevation, size } from './grid';

const { clamp } = THREE.MathUtils;
export function buildTerrain(grid: Float32Array) {
  const last = size - 1;
  const geometry = new THREE.PlaneGeometry(last, last, last, last);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(last / 2, 0, last / 2);
  const ao = new Float32Array(grid.length);
  for (let i = 0; i < grid.length; i++) {
    const x = i % size;
    const z = Math.floor(i / size);
    geometry.attributes.position.setY(i, grid[i]);
    let basin = 0;
    for (const r of [2, 6]) {
      if (x < r || z < r || x > last - r || z > last - r) continue;
      const neighbours = grid[i - r] + grid[i + r] + grid[i - size * r] + grid[i + size * r];
      basin += (neighbours * 0.25 - grid[i]) / r;
    }
    ao[i] = clamp(0.92 - basin * 0.68, 0.45, 1.06);
  }
  geometry.setAttribute('aBasin', new THREE.BufferAttribute(ao, 1));
  geometry.computeVertexNormals();
  return geometry;
}

// Filtered, tileable scalar noise. Mipmaps attenuate subpixel grain on
// distant faces and keep the drifting cloud layers stable in motion.
export function noiseTexture() {
  const data = new Uint8Array(size * size);
  let seed = 9271;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const noise = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

export const rockVertex = /* glsl */ `
    attribute float aBasin;
    varying vec3 vWorld, vNormal;
    varying float vBasin;
    void main() {
      vWorld = position;
      vNormal = normal;
      vBasin = aBasin;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
export const rockFragment = /* glsl */ `
    ${atmosphere}
    varying vec3 vNormal;
    varying float vBasin;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(cameraPosition - vWorld);
      float dist = distance(cameraPosition, vWorld);
      float elevation = vWorld.y * ${metresPerUnit.toFixed(1)} + ${minElevation};
      vec2 p = vWorld.xz;
      vec2 face = p + vec2(-0.13, 0.17) * vWorld.y;
      vec2 cuts = vec2(p.x + p.y * 0.72, vWorld.y - p.y * 0.1);
      float drift = fbm(p * 0.62);
      float rockMass = fbm(cuts * vec2(1.38, 0.78) + drift);
      float chips = fbm(face * 4.7 + drift + rockMass);
      float grit = fbm((p - 0.34 * vWorld.y) * 28.0);
      float facets = abs(chips - 0.5) + 0.35 * abs(grit - 0.5);
      float seam = abs(fbm(cuts * vec2(3.8, 1.3) + 0.45 * chips + drift) - 0.49);
      float crack = (1.0 - smoothstep(0.008, 0.049, seam)) * smoothstep(0.32, 0.61, drift);
      float bed = vWorld.y + dot(p, vec2(0.19, -0.13)) + 0.66 * drift + 0.58 * rockMass;
      float strata = grain(vec2(bed * 6.5 + chips, face.y * 0.91));
      // Wind-carved snow ribs run obliquely across the fall line.
      vec2 wind = mat2(0.8, 0.6, -0.6, 0.8) * p;
      float ribs = fbm(wind * vec2(1.65, 12.5) + 2.5 * drift + 0.28 * chips);
      float timber = elevation + 210.0 * (drift - 0.5) + 105.0 * (chips - 0.5);
      float slope = smoothstep(0.39, 0.78, N.y + (chips - 0.5) * 0.28);
      float forest = (1.0 - smoothstep(2040.0, 2220.0, timber)) * slope;
      float pine = (1.0 - smoothstep(2390.0, 2810.0, timber)) * slope;
      float retention = N.y + 0.32 * (0.88-vBasin) - 0.065 * N.z + (drift - 0.5) * 0.44 + (chips - 0.5) * 0.32 + (rockMass - 0.5) * 0.26
        + (ribs - 0.5) * 0.1 - 0.065 * N.x + (elevation - 2400.0) * 0.000078;
      float winter = smoothstep(0.61, 0.766, retention) * (1.0 - forest * 0.46);
      float spring = smoothstep(0.76, 0.96, retention) * smoothstep(2030.0, 2510.0, timber);
      float snowfield = (1.0 - smoothstep(0.64, 0.86, vBasin)) * smoothstep(0.83, 1.02, retention);
      float summer = snowfield * smoothstep(2290.0, 2580.0, timber);
      float autumn = smoothstep(2940.0, 3190.0, timber) * smoothstep(0.77, 1.05, retention);
      float snow = dot(uSeason, vec4(spring, summer, autumn, winter));
      // Surface gradient bump mapping from screen-space derivatives.
      float granite = 0.137 * facets + 0.036 * strata - 0.038 * crack + 0.008 * grit + 0.19 * rockMass;
      vec2 relief = vec2(granite + forest * 0.012 * grit, 0.023 * ribs + 0.006 * grit + 0.032 * drift);
      vec3 tx = dFdx(vWorld), ty = dFdy(vWorld);
      vec3 a = cross(ty, N), b = cross(N, tx);
      float det = dot(tx, a);
      vec2 material = vec2(1.0 - snow, snow);
      vec3 grad = dot(dFdx(relief), material) * a + dot(dFdy(relief), material) * b;
      vec3 bumped = normalize(N - sign(det) * grad / max(abs(det), 0.00000001));
      N = normalize(mix(N, bumped, mix(0.61, 0.86, snow) * smoothstep(0.6, 5.5, dist)));

      vec3 stone = mix(vec3(0.039, 0.046, 0.054), vec3(0.40, 0.375, 0.345),
        clamp(chips * 0.78 + strata * 0.26 + rockMass * 0.72 - 0.45, 0.0, 1.0));
      stone *= (0.67 + 0.7 * grit) * (1.0 - 0.72 * crack);
      vec3 fir = mix(vec3(0.035, 0.089, 0.049), vec3(0.13, 0.245, 0.076), uSeason.x);
      vec3 scrub = mix(vec3(0.045, 0.108, 0.029), vec3(0.132, 0.232, 0.055), drift);
      vec3 leaves = mix(vec3(0.395, 0.025, 0.012), vec3(0.71, 0.36, 0.044),
        smoothstep(0.37, 0.6, 0.62 * rockMass + 0.38 * chips));
      vec3 trees = mix(scrub, fir, forest);
      trees = mix(trees, leaves, uSeason.z * smoothstep(0.29, 0.57, drift + 0.15 * (grit - 0.5))
        * (0.5 + 0.5 * smoothstep(1980.0, 2250.0, elevation)));
      trees *= 0.12 + grit * 1.08 + chips * 0.68;
      float tufts = smoothstep(0.23,0.51,0.63*chips+0.37*grit);
      float vegetation = mix(pine * (0.53 + 0.47*tufts), forest, uSeason.w);
      trees *= 0.76+0.36*tufts;
      vec3 ice = vec3(0.94, 0.975, 1.0) * (0.893 + 0.17 * ribs + 0.042 * grit);
      vec3 albedo = mix(mix(stone, trees, vegetation), ice, snow);

      float exposure = ridge(p);
      float underCloud = max(0.0, uCloud-vWorld.y);
      vec2 shadowRay = p + uKey.xz * underCloud / max(0.095,uKey.y);
      float cloudShade = smoothstep(0.34,0.71,grain(cloudUV(shadowRay,0.0)));
      exposure *= 1.0 - 0.36*cloudShade*smoothstep(0.0,5.0,underCloud);
      float direct = max(dot(N,uKey),0.0)*exposure;
      vec3 bounce = skylight()*vBasin*(0.57+0.42*N.y);
      float rim = pow(clamp(1.0-dot(N,V),0.0,1.0),4.0);
      float wet = (1.0-vegetation)*smoothstep(0.18,0.53,1.0-vBasin)*smoothstep(0.37,0.65,drift);
      float gloss = mix(mix(13.0,104.0,wet),55.0,snow);
      float spec = pow(max(0.0,dot(N,normalize(V+uKey))),gloss);
      vec3 lit = albedo*(1.0-0.23*wet)*(bounce+sunlight()*direct);
      lit += sunlight()*direct*(rim*0.12+spec*(0.035+0.28*wet+0.18*snow));
      float rose = golden() * smoothstep(-1.5,0.5,uAltitude) * max(0.0,dot(N,uSun)) * (1.0-0.7*vegetation);
      lit += vec3(0.39,0.073,0.052)*rose*exposure*smoothstep(1900.0,2900.0,elevation);

      float valley = 1.0 - smoothstep(uCloud - 14.0, uCloud + 3.0, vWorld.y);
      // Blue skylight separates distant ridges. Near the sun, haze picks
      // up a slight forward glow without raising the black level nearby.
      float towardSun = pow(max(dot(-V,uSun),0.0), 6.0);
      float opticalDepth = dist * (0.0035 + 0.012 * valley + 0.008 * uMist + 0.0014 * towardSun);
      float fog = 1.0 - exp(-opticalDepth);
      vec3 haze = mix(skylight(), horizon(), 0.64 + 0.36 * towardSun);
      float edge = max(abs(p.x - 127.5), abs(p.y - 127.5));
      vec3 color = forestAir(mix(lit, haze, fog), dist);
      gl_FragColor = vec4(mix(color, horizon(), smoothstep(109.0, 126.0, edge)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
