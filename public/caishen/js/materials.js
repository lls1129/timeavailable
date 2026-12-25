// Physically based materials that add baked vertex light, wet ground, glazed tiles, lantern silk and neon on top of three's standard shader.
import * as THREE from '../vendor/three.module.min.js';

// Shared by every material; the time of day only touches these.
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uSky: { value: new THREE.Color(1, 1, 1) }, uLamp: { value: 1 }, uLampIn: { value: 1 }, uNeon: { value: 1 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uHaze: { value: new THREE.Color() }, uHazeSun: { value: new THREE.Color() }, uFogK: { value: 0.0021 },
  uRefl: { value: null }, uReflOut: { value: 0 }, uReflIn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uNoise: { value: null }, uFlicker: { value: 1 },
};
//               texture    m/tile  normal  metal
const TEX = {
  paving: ['paving', 4.8, 1, 0], granite: ['granite', 2, 1, 0], plaster: ['plaster', 3, 1, 0], lacquer: ['lacquer', 1.5, 0.8, 0], gold: ['gold', 0.8, 0.9, 1], tile: ['tile', 1, 0.8, 0],
  wood: ['wood', 1.5, 1, 0], bronze: ['bronze', 1.2, 1, 0.85], floor: ['floor', 1.2, 1, 0], pavers: ['pavers', 3, 1, 0], sand: ['sand', 2, 1.2, 0], beam: ['beam', 1, 1, 0], coffer: ['coffer', 1, 1, 0],
  bracket: ['bracket', 1, 0.8, 0], lamps: ['lamps', 1, 1, 0.55], brocade: ['brocade', 1, 0.8, 0], cushion: ['cushion', 1, 1, 0], signs: ['signs', 1, 1, 1], neon_sign: ['signs', 1, 0, 0], facade: ['facade', 1, 0, 0], city: ['facade', 1, 0, 0],
};
//             rough metal  define
const FLAT = {
  paint: [0.5, 0], stucco: [0.75, 0], leaf: [0.5, 0], wax: [0.35, 0, 'WAX'], ash: [0.95, 0, 'ASH'], hair: [0.42, 0], eye: [0.12, 0], bamboo: [0.42, 0], orange: [0.42, 0], paper: [0.8, 0, 'PAPER'], trunk: [0.9, 0],
  palm: [0.45, 0], fur: [0.95, 0, 'FUR'], glaze: [0.22, 0], skin: [0.32, 0.5, 'FACE'], lantern: [0.55, 0, 'LANTERN'], neon: [0.4, 0, 'NEON'], bulb: [0.4, 0, 'NEON'], ember: [0.9, 0, 'EMBER'], hand: [0.5, 0, 'SKIN'], nail: [0.34, 0, 'NAIL'],
};
export const TEXTURES = ['paving', 'granite', 'plaster', 'lacquer', 'gold', 'tile', 'wood', 'bronze', 'floor', 'pavers', 'sand', 'beam', 'coffer', 'bracket', 'lamps', 'brocade', 'cushion', 'signs'].flatMap((n) => [n + '_a', n + '_n']).concat(['signs_m', 'lamps_e', 'facade_a', 'facade_e', 'sky_dusk', 'sky_night']);
export const tex = {};

export function loadTextures(base, aniso, onEach) {
  return Promise.all(TEXTURES.map((n) => new Promise((ok, bad) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      const t = new THREE.Texture(im); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (/_a$|_e$/.test(n)) t.colorSpace = THREE.SRGBColorSpace;
      if (n.startsWith('sky')) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapT = THREE.ClampToEdgeWrapping; } else t.anisotropy = aniso;
      t.needsUpdate = true; tex[n] = t; onEach?.(n); ok();
    };
    im.onerror = () => bad(new Error('Could not load ' + n)); im.src = `${base}${n}.jpg`;
  })));
}

export function noiseTexture(n = 128) { // tileable value noise: R smooth, G medium, B fine, A white
  const d = new Uint8Array(n * n * 4), layer = (c, cells, oct) => {
    const acc = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let k = 0; k < oct; k++, amp *= 0.5) {
      const g = cells << k, r = Float32Array.from({ length: g * g }, Math.random); tot += amp;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x / n) * g, v = (y / n) * g, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const q = (p, s) => r[(p % g) + (s % g) * g]; acc[x + y * n] += amp * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b);
      }
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + c] = (acc[i] / tot) * 255;
  };
  layer(0, 4, 4); layer(1, 8, 3); layer(2, 32, 2); for (let i = 0; i < n * n; i++) d[i * 4 + 3] = Math.random() * 255;
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const VERT_HEAD = /* glsl */`
attribute vec4 tint; attribute vec4 bakeA; attribute vec4 bakeB; varying vec3 vTint; varying vec3 vIrrA; varying vec3 vIrrB; varying vec3 vWorld; varying vec2 vUvM; varying vec3 vNW;
uniform float uBakeA, uBakeB, uTime, uIn2; uniform vec2 uTile;
`;
const VERT_BODY = /* glsl */`
  vTint = pow(tint.rgb, vec3(2.2)); vIrrA = bakeA.rgb * bakeA.rgb * uBakeA; vIrrB = bakeB.rgb * bakeB.rgb * uBakeB; vIrrB = mix(vIrrB, vec3(dot(vIrrB, vec3(0.4, 0.5, 0.1))) * vec3(1.12, 0.96, 0.78), uIn2); vUvM = uv * uTile;
  vec4 wPos = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wPos = instanceMatrix * wPos; vNW = mat3(instanceMatrix) * objectNormal;
  #else
    vNW = objectNormal;
  #endif
  vWorld = (modelMatrix * wPos).xyz; vNW = normalize(mat3(modelMatrix) * vNW);
`;
const FRAG_HEAD = /* glsl */`
varying vec3 vTint; varying vec3 vIrrA; varying vec3 vIrrB; varying vec3 vWorld; varying vec2 vUvM; varying vec3 vNW;
uniform float uTime, uNight, uLamp, uLampIn, uNeon, uFogK, uReflOut, uReflIn, uFlicker, uGlow, uIn; uniform vec3 uSky, uSunDir, uHaze, uHazeSun; uniform sampler2D uRefl, uNoise; uniform vec2 uRes;
#ifdef MAPPED
uniform sampler2D tAlb;
#endif
#ifdef RELIEF
uniform sampler2D tNrm; uniform float uBump;
#endif
#ifdef EMIT
uniform sampler2D tEmi;
#endif
#ifdef SIGNS
uniform sampler2D tMet;
#endif
float wet = 0.0; vec3 nMap = vec3(0.0, 0.0, 1.0); float roughTex = 1.0; vec3 emi = vec3(0.0); float metTex = 1.0;
mat3 frame(vec3 N, vec3 p, vec2 uv) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, N), b = cross(N, q0);
  vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); float k = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * k, B * k, N);
}
`;
// albedo, wetness, emission
const FRAG_COLOR = /* glsl */`
  vec3 alb = vTint;
  #ifdef MAPPED
    alb *= texture2D(tAlb, vUvM).rgb;
  #endif
  #ifdef RELIEF
    vec3 nr = texture2D(tNrm, vUvM).xyz; nMap.xy = (nr.xy * 2.0 - 1.0) * uBump; nMap.z = sqrt(max(0.05, 1.0 - dot(nMap.xy, nMap.xy))); roughTex = nr.z;
  #endif
  #ifdef TILES   // courses of overlapping barrel tiles
    float cy = vUvM.y / 0.3, fy = fract(cy); vec4 rn = texture2D(uNoise, vec2(floor(vUvM.x / 0.26) * 0.137, floor(cy) * 0.291) + 0.5 / 128.0);
    float lip = smoothstep(0.0, 0.10, fy) ; alb *= mix(0.32, 1.0, lip) * (0.7 + 0.5 * rn.a); nMap.y += (1.0 - smoothstep(0.0, 0.16, fy)) * 0.55 - 0.05; roughTex += (rn.g - 0.5) * 0.2;
  #endif
  #ifdef WET
    vec4 wn = texture2D(uNoise, vWorld.xz * 0.045), w2 = texture2D(uNoise, vWorld.xz * 0.21 + 0.37);
    float pud = smoothstep(0.50, 0.62, wn.r * 0.8 + w2.r * 0.26 - abs(nMap.x + nMap.y) * 0.05); wet = clamp(pud + 0.30 + 0.35 * w2.g, 0.0, 1.0);
    alb *= mix(1.0, 0.50, wet); roughTex = mix(roughTex, 0.05, pud); roughTex = mix(roughTex, roughTex * 0.55, wet * (1.0 - pud));
    vec2 rip = texture2D(uNoise, vWorld.xz * 0.9 + uTime * vec2(0.02, 0.013)).rg - 0.5; nMap = normalize(mix(nMap, vec3(rip * 0.035, 1.0), pud));
  #endif
  #ifdef ASH
    alb *= 0.50 + 0.55 * texture2D(uNoise, vWorld.xz * 1.3).g; alb *= 0.72 + 0.5 * texture2D(uNoise, vWorld.xz * 9.0).b;
  #endif
  #ifdef FUR     // ginger tabby
    float st = sin(vWorld.y * 78.0 + texture2D(uNoise, vUvM * 2.0).r * 7.0 + vUvM.x * 14.0); vec3 fur = mix(vec3(0.62, 0.24, 0.055), vec3(0.95, 0.55, 0.22), smoothstep(-0.25, 0.5, st));
    alb = mix(fur, vec3(0.95, 0.86, 0.74), smoothstep(0.35, 0.8, -vNW.y) * 0.8) * (0.75 + 0.5 * texture2D(uNoise, vUvM * 34.0).b);
  #endif
  #ifdef EMIT
    emi = texture2D(tEmi, vUvM).rgb * uGlow;
    #ifdef CITY
      emi *= mix(0.10, 1.0, uNight);
    #else
      emi *= 0.86 + 0.14 * sin(uTime * 7.0 + floor(vUvM.x * 6.0) * 12.7 + floor(vUvM.y * 6.0) * 7.1);
    #endif
  #endif
  #ifdef SIGNS
    vec2 sm = texture2D(tMet, vUvM).rg; metTex = smoothstep(0.35, 0.65, sm.r); emi = alb * smoothstep(0.1, 0.6, sm.g) * uGlow * uNeon;
  #endif
  #ifdef LANTERN // silk over a candle: ribs, a hot belly, darker poles
    float up = clamp(abs(vNW.y), 0.0, 1.0), rib = 0.72 + 0.28 * smoothstep(0.0, 0.35, abs(fract(vUvM.x * 14.0) - 0.5) * 2.0), vf = pow(max(0.0, dot(normalize(vNW), normalize(cameraPosition - vWorld))), 1.4);
    alb = vec3(0.50, 0.022, 0.012); emi = mix(vec3(0.55, 0.028, 0.008), vec3(1.75, 0.30, 0.055), vf * (1.0 - up * 0.75)) * rib * uGlow * mix(0.62, 1.25, uNight) * uFlicker;
  #endif
  #ifdef PAPER
    alb = vec3(0.78, 0.66, 0.48); emi = vec3(0.95, 0.46, 0.17) * uGlow * mix(0.30, 0.80, uNight) * (0.75 + 0.5 * texture2D(uNoise, vWorld.xy * 0.5).r);
  #endif
  #ifdef WAX
    emi = alb * vec3(1.0, 0.30, 0.12) * 0.28;
  #endif
  #ifdef FACE
    emi = vec3(1.0, 0.62, 0.22) * uGlow;
  #endif
  #ifdef SKIN    // soft skin: mottled colour, pores, blood showing through where the light grazes
    vec4 sn = texture2D(uNoise, vUvM * 0.9), sf = texture2D(uNoise, vUvM * 5.0); alb = mix(vec3(0.56, 0.285, 0.185), vec3(0.72, 0.43, 0.30), sn.r) * (0.9 + 0.2 * sf.b); nMap = normalize(vec3((sf.bg - 0.5) * 0.16, 1.0)); roughTex = 0.85 + 0.4 * sf.g; alb *= mix(vec3(0.60, 0.56, 0.54), vec3(1.0), max(uIn, uNight));
    float rim = pow(1.0 - max(0.0, dot(normalize(vNW), normalize(cameraPosition - vWorld))), 2.5); emi = vec3(0.30, 0.055, 0.03) * rim * mix(0.55, 0.16, uNight);
    float key = 0.5 + 0.5 * dot(normalize(vNW), vec3(-0.41, 0.82, 0.41)); emi += alb * mix(vec3(0.16, 0.11, 0.10), vec3(0.78, 0.55, 0.38), max(uIn, 0.55 * uNight)) * key * key * 1.5;   // lamps overhead
  #endif
  #ifdef NAIL
    alb = vec3(0.50, 0.25, 0.19);
  #endif
  #ifdef NEON
    emi = vTint * uGlow * mix(0.55, 1.0, uNight) * uNeon; alb *= 0.3;
  #endif
  #ifdef EMBER
    float eb = texture2D(uNoise, vWorld.xz * 1.7 + vec2(0.0, uTime * 0.03)).r * texture2D(uNoise, vWorld.xz * 3.1 - uTime * 0.02).g; alb = vec3(0.03); emi = vec3(3.2, 0.62, 0.06) * smoothstep(0.16, 0.5, eb) * uGlow;
  #endif
  diffuseColor.rgb = alb;
`;
const FRAG_LIGHT = /* glsl */`
  #ifdef BAKED
    vec3 irr = vIrrA * uSky + vIrrB * mix(uLamp, uLampIn, uIn); vec3 dom = normalize(vec3(-0.35, 0.75, 0.55)); vec3 nWorld = inverseTransformDirection(normal, viewMatrix);
    irr *= clamp(1.0 + 0.95 * (dot(nWorld, dom) - dot(normalize(vNW), dom)), 0.25, 1.9); float lum = dot(irr, vec3(0.3, 0.6, 0.1)); irr /= 1.0 + mix(0.34, 0.42, uIn) * lum; float lm = dot(irr, vec3(0.3, 0.6, 0.1)); irradiance += irr * PI;
    vec3 env = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness); float occ = clamp(lm * mix(1.6, 1.5, uIn) + 0.05, 0.0, 1.0); float ml = clamp(metalnessFactor, 0.0, 1.0);
    radiance += env * mix(occ, 0.30 + 0.70 * occ, ml) + irr * ml * mix(0.42, 0.34, uIn);
  #else
    float occ = bake0(vIrrA.r); irradiance += getIBLIrradiance(geometryNormal) * occ; radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * occ * (1.0 + 0.7 * metalnessFactor);
  #endif
  #ifdef PLANAR
    vec2 suv = vec2(1.0 - gl_FragCoord.x / uRes.x, gl_FragCoord.y / uRes.y); vec3 nv = inverseTransformDirection(normal, viewMatrix); float lod = material.roughness * 7.5;
    vec3 rf = textureLod(uRefl, vec2(suv.x - nv.x * 0.10, suv.y + nv.z * 0.10), lod).rgb; radiance = mix(radiance, rf, PLANAR * smoothstep(0.75, 0.30, material.roughness));
  #endif
`;
const FRAG_FOG = /* glsl */`
  { vec3 vd = vWorld - cameraPosition; float ds = length(vd); float f = 1.0 - exp(-pow(ds * uFogK, 1.35)); float s = pow(max(0.0, dot(vd / max(ds, 0.001), uSunDir)), 5.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze + uHazeSun * s, f); }
`;

/** name: geometry group ("_i" = inside the hall). opts.dynamic = loose prop lit by its probe instead of the bake. */
export function makeMaterial(name, { a = 1, b = 1, dynamic = false, envMap = null, glow = 1 } = {}) {
  const inside = name.endsWith('_i'), k = inside ? name.slice(0, -2) : name, t = TEX[k], f = FLAT[k] || [0.6, 0], D = {};
  const m = new THREE.MeshStandardMaterial({ roughness: t ? 1 : f[0], metalness: t ? (k === 'signs' ? 1 : t[3]) : f[1], envMap, side: /leaf|palm|paper|brocade|neon_sign/.test(k) ? THREE.DoubleSide : THREE.FrontSide });
  if (!dynamic) D.BAKED = 1;
  if (t) { D.MAPPED = 1; if (t[2] > 0) D.RELIEF = 1; }
  if (f[2]) D[f[2]] = 1;
  if (k === 'tile') D.TILES = 1;
  if (/^(paving|pavers)$/.test(k)) { D.WET = 1; if (k === 'paving') D.PLANAR = 'uReflOut'; }
  if (k === 'floor') D.PLANAR = 'uReflIn';
  if (/signs|neon_sign/.test(k)) D.SIGNS = 1;
  if (/lamps|facade|city/.test(k)) D.EMIT = 1;
  if (/facade|city/.test(k)) D.CITY = 1;
  m.defines = { ...m.defines, ...D }; m.name = name;
  const own = { uBakeA: { value: a }, uBakeB: { value: b }, uTile: { value: new THREE.Vector2(1, 1).divideScalar(t ? t[1] : 1) }, uGlow: { value: glow }, uIn: { value: inside ? 1 : 0 }, uIn2: { value: inside ? 0.55 : 0.25 }, uBump: { value: t ? t[2] : 0 } };
  if (t) { own.tAlb = { value: tex[t[0] + '_a'] }; if (t[2] > 0) own.tNrm = { value: tex[t[0] + '_n'] }; }
  if (D.EMIT) own.tEmi = { value: tex[(k === 'lamps' ? 'lamps' : 'facade') + '_e'] };
  if (D.SIGNS) own.tMet = { value: tex.signs_m };
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (k === 'palm' || k === 'trunk' ? PALM_SWAY : '')).replace('#include <project_vertex>', VERT_BODY + '\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD + 'float bake0(float v){ return 0.25 + 0.75 * v; }\n')
      .replace('#include <map_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * roughTex, 0.03, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * metTex;')
      .replace('#include <normal_fragment_maps>', '#if defined(RELIEF) || defined(TILES) || defined(WET) || defined(SKIN)\n normal = normalize(frame(normalize(vNormal) * faceDirection, -vViewPosition, vUvM * faceDirection) * nMap);\n#endif')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += emi;')
      .replace('#include <lights_fragment_maps>', FRAG_LIGHT)
      .replace('#include <fog_fragment>', FRAG_FOG);
  };
  m.customProgramCacheKey = () => JSON.stringify(m.defines) + (k === 'palm' || k === 'trunk');
  return m;
}
const PALM_SWAY = /* glsl */`{ float ph = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.3, h = position.y / 8.5, fr = clamp(length(position.xz - vec2(1.1, 0.0) * h) / 3.0, 0.0, 1.0);
  transformed.x += h * h * 0.16 * sin(uTime * 0.8 + ph) + fr * 0.07 * sin(uTime * 2.3 + position.x * 3.0 + ph); transformed.y += fr * fr * 0.17 * sin(uTime * 1.7 + position.z * 2.2 + ph); }`;
