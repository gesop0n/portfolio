import { atmosphere } from './atmosphere';
import { kind } from './plants';

export const plantVertex = /* glsl */ `
  attribute float aPart;
  uniform float uTime;
  varying vec3 vWorld, vNormal;
  varying vec2 vUv;
  varying float vPart, vHeight, vTint;
  void main() {
    vUv = uv;
    vPart = aPart;
    vHeight = position.y;
    vTint = instanceColor.r;
    mat3 basis = mat3(instanceMatrix);
    vNormal = normalize(basis*(normal / vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
    vec3 local = position;
    if (aPart==${kind.rock}.0) {
      local *= 1.0 + 0.15*sin(dot(position, vec3(6.8,3.9,8.2)) + 23.0*vTint);
      local.y = min(local.y,0.71 + 0.18*local.x);
    }
    vWorld = (instanceMatrix * vec4(local,1.0)).xyz;
    float amplitude = 0.002*smoothstep(4.0,20.0,position.y);
    if (aPart==${kind.sasa}.0 || aPart==${kind.fern}.0) amplitude = 0.001*max(0.0,position.y);
    vWorld.xz += vec2(1.0,0.51)*amplitude*sin(1.43*uTime+vWorld.x*4.7+vWorld.z*2.7);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.0);
  }
`;

const lighting = /* glsl */ `
  ${atmosphere}
  varying vec3 vNormal;
  varying vec2 vUv;

  vec3 bump(vec3 N, float relief) {
    vec3 a = cross(dFdy(vWorld), N), b = cross(N, dFdx(vWorld));
    float det = dot(dFdx(vWorld),a);
    vec3 slope = a*dFdx(relief) + b*dFdy(relief);
    return normalize(N-sign(det)*slope/max(abs(det),1e-12));
  }
  vec3 woodland(vec3 albedo, vec3 N, float crown, float leaf, float gloss, float occlusion) {
    vec3 view = normalize(cameraPosition-vWorld);
    float dist = distance(cameraPosition,vWorld);
    float transmission = leaf * pow(max(dot(-view,uKey),0.0),3.0);
    float sun = mix(0.08+0.92*gaps(vWorld),1.0,crown)*ridge(vWorld.xz);
    float diffuse = max(dot(N,uKey),0.0) + 0.87*transmission;
    float spec = gloss * pow(max(dot(N,normalize(view+uKey)),0.0),28.0);
    vec3 ambient = skylight()*(0.81+0.31*crown+0.14*N.y);
    vec3 lit = albedo*ambient + sunlight()*sun*(albedo*diffuse+spec);
    return forestAir(mix(lit*occlusion,horizon(),1.0-exp(-0.047*dist)),dist);
  }
`;

export const plantFragment = /* glsl */ `
  ${lighting}
  uniform sampler2D uSpray;
  varying float vPart, vHeight, vTint;
  void main() {
    int part = int(vPart+0.5);
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    float fleck = grain(vWorld.xz*745.0+vWorld.y*441.0);
    float crown = smoothstep(4.0,15.0,vHeight);
    vec3 albedo;
    float leaf = 0.0;
    if (part==${kind.rock} || part==${kind.wood}) {
      if (part==${kind.rock}) N = normalize(cross(dFdx(vWorld),dFdy(vWorld)));
      float pores = fbm((vWorld.xz+vWorld.y)*92.0);
      float moss = smoothstep(0.48,0.82,pores+0.24*N.y);
      vec3 stone = vec3(0.22,0.214,0.202)*(0.36+1.1*fleck);
      vec3 log = vec3(0.14,0.079,0.037)*(0.46+fbm(vUv*vec2(56.0,9.0)));
      albedo = mix(part==${kind.rock}?stone:log,vec3(0.073,0.139,0.028),moss)*(0.49+pores);
      N = bump(N,0.00024*pores+0.00006*fleck);
    } else if (part==${kind.bark} || part==${kind.birch}) {
      float grooves = fbm(vUv*vec2(51.0,2.6)+0.52*fleck);
      float fissure = smoothstep(0.31,0.51,grooves);
      albedo = mix(vec3(0.046,0.025,0.018),vec3(0.205,0.136,0.093),fissure);
      if (part==${kind.birch}) {
        float peel = fbm(vUv*vec2(7.0,19.0));
        float pits = grain(vUv*vec2(13.0,63.0)+0.28*peel);
        fissure = smoothstep(0.13,0.25,pits+0.17*(peel-0.5));
        albedo = mix(vec3(0.063,0.032,0.019),vec3(0.79,0.65,0.52)*(0.45+peel),fissure);
      }
      albedo *= 0.61+0.37*grooves+0.38*fleck;
      N = bump(N,0.00013*fissure+0.00004*fleck);
    } else {
      leaf = 1.0;
      if (part==${kind.needles} || part==${kind.fern}) {
        float spray = texture2D(uSpray,vUv).r;
        if (spray<0.32) discard;
        albedo = mix(vec3(0.029,0.084,0.046),vec3(0.137,0.263,0.064),fleck*vUv.x);
        if (part==${kind.fern}) albedo *= vec3(1.65,1.95,0.72);
      } else if (part==${kind.leaves}) {
        float cluster = grain(vUv*15.0+vTint*13.0);
        if (cluster < 0.37+0.64*uSeason.w) discard;
        albedo = mix(vec3(0.069,0.204,0.036),vec3(0.32,0.53,0.088),uSeason.x);
        albedo = mix(albedo,mix(vec3(0.72,0.163,0.014),vec3(0.97,0.62,0.081),cluster),uSeason.z);
      } else {
        float vein = 1.0-smoothstep(0.0,0.052,abs(vUv.y-0.5));
        albedo = mix(vec3(0.058,0.153,0.024),vec3(0.183,0.29,0.069),vein+vUv.x*0.37);
      }
      albedo *= (0.74+0.54*fleck)*(1.0+0.21*uSeason.x);
      if (N.y<0.0) N *= -1.0;
    }
    float powder = smoothstep(0.48,0.94,N.y+0.47*(fleck-0.5))*uSeason.w;
    albedo = mix(albedo*vTint,vec3(0.77,0.83,0.91),powder);
    float ao = mix(0.59,1.0,smoothstep(-0.06,0.72,vHeight));
    gl_FragColor = vec4(woodland(albedo,N,crown,leaf,0.018,ao),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const pathVertex = /* glsl */ `
  varying vec3 vWorld, vNormal;
  varying vec2 vUv;
  void main() {
    vWorld = position;
    vNormal = normal;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`;

export const pathFragment = /* glsl */ `
  ${lighting}
  uniform sampler2D uRoots;
  void main() {
    vec2 p = vWorld.xz * 34.0;
    float loam = fbm(p*3.8);
    float grit = grain(p*51.0);
    float moss = fbm(p*0.95 + loam*0.6);
    float worn = 1.0-smoothstep(0.72,1.24,abs(vUv.x)+0.54*(moss-0.5)+0.2*(grit-0.5));
    float pebbles = smoothstep(0.59,0.75,grain(p*16.0)+0.36*(loam-0.5));
    vec3 soil = mix(vec3(0.117,0.063,0.031),vec3(0.329,0.218,0.127),loam);
    vec3 gravel = mix(soil,vec3(0.32,0.313,0.29),pebbles);
    vec3 litter = mix(vec3(0.105,0.061,0.029),vec3(0.076,0.16,0.031),smoothstep(0.3,0.61,moss));
    litter = mix(litter,vec3(0.42,0.14,0.021),smoothstep(0.51,0.69,loam)*uSeason.z);
    vec3 albedo = mix(litter,gravel,worn)*(0.39+0.81*loam+0.38*grit);
    albedo = mix(albedo,vec3(0.82,0.88,0.93),uSeason.w*(1.0-0.38*worn));
    float relief = 0.00052*loam+0.00023*pebbles+0.000073*grit;
    vec3 N = bump(normalize(vNormal),relief);
    float roots = texture2D(uRoots,vUv.yx*vec2(1.0,1.0/20.0)+vec2(0.0,0.5)).r;
    float gloss = mix(0.052,0.012,loam);
    gl_FragColor = vec4(woodland(albedo,N,0.0,0.0,gloss,1.0-0.79*roots),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
