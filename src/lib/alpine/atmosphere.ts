import * as THREE from 'three';
import { metresPerUnit, relief, size } from './grid';

const elevation = /* glsl */ `
  uniform highp sampler2D uTerrain;
  float ground(vec2 p) {
    vec2 rg = textureLod(uTerrain, (p + 0.5) / 256.0, 0.0).rg;
    return dot(rg, vec2(256.0, 1.0)) * ${relief / metresPerUnit / 257};
  }
`;

// March once per shadow texel, independent of display resolution and overdraw.
// Only the direction matters, so keep the result while the camera moves.
export function ridgeShadows(heights: THREE.DataTexture, key: THREE.Vector3) {
  const map = new THREE.WebGLRenderTarget(size * 2, size * 2, { depthBuffer: false });
  const camera = new THREE.OrthographicCamera();
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uTerrain: { value: heights }, uKey: { value: key } },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
      fragmentShader: /* glsl */ `
      ${elevation}
      uniform vec3 uKey;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 256.0 - 0.5;
        float base = ground(p);
        float visibility = 1.0;
        float d = 0.85;
        for(int i=0; i<42; ++i) {
          vec2 q = p + d * uKey.xz;
          float y = base + d * uKey.y;
          if (min(q.x,q.y)<0.0 || max(q.x,q.y)>255.0 || y>56.0) break;
          float width = 0.11 + d * 0.008;
          visibility = min(visibility, smoothstep(-width, width, y + 0.09 - ground(q)));
          if (visibility < 0.001) break;
          d = d * 1.095 + 0.72;
        }
        gl_FragColor = vec4(vec3(visibility),1.0);
      }
    `,
    }),
  );
  quad.frustumCulled = false;
  const previous = new THREE.Vector3();
  return {
    map,
    invalidate() {
      previous.setScalar(0);
    },
    update(renderer: THREE.WebGLRenderer) {
      if (previous.distanceToSquared(key) < 4e-9) return;
      renderer.setRenderTarget(map);
      renderer.render(quad, camera);
      renderer.setRenderTarget(null);
      previous.copy(key);
    },
  };
}

export const atmosphere = /* glsl */ `
  ${elevation}
  uniform sampler2D uNoise, uRidge, uCrown;
  uniform vec3 uSun, uMoon, uKey;
  uniform float uNight, uMist, uTime, uCloud, uPhase, uAltitude;
  uniform vec4 uSeason;
  varying vec3 vWorld;

  float grain(vec2 p) {
    return texture2D(uNoise, (p + 0.5) / 256.0).r;
  }
  float fbm(vec2 p) {
    mat2 turn = mat2(1.63, 1.21, -1.21, 1.63);
    float n = 0.0;
    float a = 0.5333;
    for (int i = 0; i < 4; i++) {
      n += grain(p) * a;
      p = turn * p + 7.83;
      a *= 0.5;
    }
    return n;
  }
  vec2 cloudUV(vec2 p, float layer) {
    vec2 wind = vec2(0.65, 0.21) * (1.0 + 0.034 * layer);
    return (p - wind * uTime) * 0.086 + vec2(0.09, -0.05) * layer;
  }
  float ridge(vec2 p) {
    return texture2D(uRidge, (p + 0.5) / 256.0).r;
  }
  float golden() {
    return smoothstep(-9.0, 0.0, uAltitude) * (1.0 - smoothstep(1.0, 19.0, uAltitude));
  }
  float moonlight() {
    return uPhase * smoothstep(0.0, 0.38, uMoon.y) * smoothstep(2.0, 11.0, -uAltitude);
  }
  vec3 horizon() {
    vec3 dark = vec3(0.008,0.016,0.038) + vec3(0.016,0.024,0.041)*moonlight();
    vec3 dusk = mix(dark,vec3(0.052,0.11,0.27),smoothstep(-18.0,-6.0,uAltitude));
    vec3 day = mix(vec3(0.74,0.96,1.32), vec3(1.4,0.49,0.23),golden());
    return mix(dusk,day,smoothstep(-7.0,8.0,uAltitude));
  }
  vec3 solarBeam() {
    vec3 warm = mix(vec3(1.38,1.31,1.18),vec3(2.05,0.49,0.19),golden());
    return warm * smoothstep(-1.2, 3.0, uAltitude);
  }
  vec3 sunlight() {
    return solarBeam() + vec3(0.07,0.11,0.19) * moonlight();
  }
  vec3 skylight() {
    vec3 night = vec3(0.029,0.046,0.083) + vec3(0.014,0.023,0.039)*moonlight();
    vec3 blueHour = mix(night, vec3(0.071,0.121,0.264), smoothstep(-15.0,-4.0,uAltitude));
    return mix(blueHour,vec3(0.234,0.35,0.51),smoothstep(-5.0,18.0,uAltitude));
  }
  // Project one canopy field onto the trail, trunks and samples in the air.
  float gaps(vec3 point) {
    // Intersect the ray with a canopy plane that climbs with the valley.
    float rise = 0.165;
    float vertical = 15.22 + rise*(192.0-point.x) - point.y;
    float t = max(0.0,vertical) / max(0.095,uKey.y + rise*uKey.x);
    vec2 projected = point.xz + t*uKey.xz;
    vec2 local = (projected-vec2(185.0,123.0))/vec2(8.0,3.0);
    float edge = max(abs(local.x-0.5),abs(local.y-0.5));
    float cover = mix(texture2D(uCrown,local).r,0.58,smoothstep(0.41,0.5,edge));
    vec2 uv = projected * 10.7;
    uv += vec2(0.036,0.009)*uTime;
    return smoothstep(0.35,0.71, 0.67*grain(uv) + 0.33*grain(uv*4.3) + 0.46*(0.47-cover));
  }
  vec3 forestAir(vec3 color, float dist) {
    float woods = 1.0 - smoothstep(15.8, 18.4, cameraPosition.y);
    if (woods <= 0.0) return color;
    vec3 ray = (vWorld - cameraPosition) / max(dist, 0.001);
    float shafts = 0.0;
    for (int i=0; i<4; i++) {
      shafts += gaps(cameraPosition + ray * min(dist,1.38) * (float(i)+0.5)*0.25);
    }
    float haze = (1.0 - exp(-0.46 * dist)) * exp(-max(0.0, ray.y) * 3.0);
    float forward = pow(max(0.0,dot(ray,uKey)),5.0);
    float light = shafts * (0.012 + 0.064 * forward) * ridge(cameraPosition.xz);
    return color + (horizon()*0.04 + sunlight()*light) * haze * woods;
  }
`;

export const vertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const skyFragment = /* glsl */ `
  ${atmosphere}
  void main() {
    vec3 dir = normalize(vWorld - cameraPosition);
    float h = max(dir.y,0.0);
    float mu = clamp(dot(dir,uSun),-1.0,1.0);
    // Single scattering approximation. Increase optical path near the horizon,
    // reducing aerosol density above the inversion.
    float air = 1.0 / (h + 0.075);
    float haze = 1.0 - 0.42*smoothstep(uCloud-10.0,uCloud+20.0,cameraPosition.y);
    vec3 extinction = exp(-vec3(0.075,0.18,0.39)*air);
    float rayleigh = 0.75*(1.0+mu*mu);
    float g = 0.78;
    float mie = (1.0-g*g) / pow(1.0+g*g-2.0*g*mu, 1.5);
    vec3 skyDay = (1.0-extinction)*rayleigh*vec3(0.69,1.12,1.92);
    vec3 night = vec3(0.0015,0.004,0.014);
    vec3 zenith = mix(night,vec3(0.025,0.064,0.185),smoothstep(-18.0,-4.0,uAltitude));
    zenith = mix(zenith,skyDay,smoothstep(-4.0,12.0,uAltitude));
    vec3 col = mix(horizon(),zenith,1.0-exp(-h*5.3));
    float facing = max(0.0,mu);
    col += golden()*vec3(1.16,0.235,0.048)*exp(-h*7.5)*pow(facing,4.0);
    col += solarBeam()*(0.009*haze*mie + 0.58*pow(facing,650.0));
    float solarRadius = length(dir-uSun);
    float aa = max(0.0001,0.65*fwidth(solarRadius));
    col += 14.0 * solarBeam() * (1.0-smoothstep(0.00465-aa,0.00465+aa,solarRadius));

    vec2 sky = dir.xz / (1.0+h);
    vec2 cell = sky*195.0;
    float seed = textureLod(uNoise,(floor(cell)+0.5)/256.0,0.0).r;
    float star = (1.0-smoothstep(0.015,0.17,length(fract(cell)-0.5))) * smoothstep(0.972,1.0,seed);
    col += vec3(0.81,0.91,1.0)*star*smoothstep(0.04,0.35,h)*uNight*(1.0-0.55*moonlight());
    vec3 offset = (dir-uMoon)/0.00455;
    float radius = length(offset);
    vec3 lunarNormal = offset - uMoon*sqrt(max(0.0,1.0-radius*radius));
    float crescent = smoothstep(-0.1,0.12,dot(lunarNormal,uSun));
    float disc = 1.0-smoothstep(0.84,1.16,radius);
    col += vec3(0.9,0.94,1.0)*(disc*crescent*2.2 + moonlight()*0.34*exp(-0.095*radius))
      * smoothstep(0.0,0.02,h);
    vec2 cirrus = vec2((sky.x-sky.y)*9.0+uTime*0.012,h*47.0+sky.y*4.0);
    float streak = smoothstep(0.46,0.78,fbm(cirrus+1.7*grain(sky*7.0)));
    float veil = smoothstep(0.565,0.75,fbm(dir.xz/(h+0.17)*4.1+streak*0.29+uTime*0.004));
    col = mix(col,skylight()+sunlight()*0.81,(streak*0.21+veil*0.51)*smoothstep(0.0,0.25,h));
    gl_FragColor = vec4(mix(col,horizon(),uMist*0.6),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const cloudFragment = /* glsl */ `
  ${atmosphere}
  void main() {
    float layer = vWorld.y-uCloud;
    float dist = distance(vWorld,cameraPosition);
    if (dist >= 175.0 || dist <= 1.0) discard;
    vec2 p = cloudUV(vWorld.xz,layer);
    float billows = fbm(p);
    float plume = fbm(3.35*p+1.7*billows+uTime*0.019+layer);
    float body = billows*0.64 + plume*0.28 + grain(p*14.0+plume)*0.08;
    float density = smoothstep(0.27,0.74,body);
    float above = smoothstep(-8.0,5.0,cameraPosition.y-uCloud);
    float alpha = mix(0.075,0.94,above)*(0.34+0.66*density);
    alpha *= smoothstep(0.0,2.8,vWorld.y-ground(vWorld.xz));
    alpha *= smoothstep(1.0,10.0,dist)*(1.0-smoothstep(95.0,175.0,dist));
    vec2 stepUV = uKey.xz * (0.36 - 0.19*uKey.y);
    float blocker = max(fbm(p+stepUV),fbm(p+stepUV*2.45)-0.13*uKey.y);
    float facing = smoothstep(-0.2,0.24, body-blocker+0.15*uKey.y+0.043*layer);
    vec3 viewRay = (vWorld-cameraPosition)/max(dist,0.001);
    float silver = pow(max(0.0,dot(viewRay,uKey)),9.0)*(1.0-density);
    vec3 col = skylight()*(0.77+0.62*density)+sunlight()*(0.1+0.88*facing+1.1*silver);
    col += horizon()*0.25*golden();
    alpha = min(0.98,alpha*(1.0+0.22*(1.0-abs(viewRay.y))));
    gl_FragColor = vec4(mix(col,horizon(),smoothstep(56.0,168.0,dist)),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
