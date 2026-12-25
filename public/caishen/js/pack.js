// Reads assets/site.txt (base64 of raw-deflate, delta + byte-plane coded; text because some hosts will not serve unknown binary types). Written by tools/caishen/pack.py.
import * as THREE from '../vendor/three.module.min.js';

export async function fetchBytes(url, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  if (!res.body) { const b = await res.arrayBuffer(); onBytes?.(b.byteLength); return b; }
  const reader = res.body.getReader(), parts = [];
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); onBytes?.(value.length); }
  return new Blob(parts).arrayBuffer();
}

function unbase64(buf) {
  const s = new TextDecoder('latin1').decode(buf); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const b = atob(s), out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out;
}

export async function loadPack(base, onBytes) {
  const [json, bin] = await Promise.all([
    fetchBytes(base + 'site.json', onBytes).then((b) => JSON.parse(new TextDecoder().decode(b))),
    fetchBytes(base + 'site.txt', onBytes).then(unbase64),
  ]);
  const raw = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  json.site = json.site.map((p) => geometry(p, raw));
  for (const k in json.props) json.props[k] = json.props[k].map((p) => geometry(p, raw));
  return json;
}

function geometry(p, raw) {
  const n = p.v; let o = p.o;
  const dim = (lo, hi, out, size, c) => { // one 16-bit delta-coded column
    const a = raw.subarray(o, o + n), b = raw.subarray(o + n, o + 2 * n), s = (hi - lo) / 65535; o += 2 * n;
    for (let i = 0, q = 0, k = c; i < n; i++, k += size) { const z = a[i] | (b[i] << 8); q = (q + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 65535; out[k] = lo + q * s; }
  };
  const bytes = (out, size, c) => { for (let i = 0, q = 0, k = c; i < n; i++, k += size) { q = (q + raw[o + i]) & 255; out[k] = q; } o += n; };
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), oct = new Int8Array(n * 2), nrm = new Int8Array(n * 4);
  for (let c = 0; c < 3; c++) dim(p.lo[c], p.hi[c], pos, 3, c);
  for (let c = 0; c < 2; c++) dim(p.ul[c], p.uh[c], uv, 2, c);
  bytes(oct, 2, 0); bytes(oct, 2, 1);
  for (let i = 0; i < n; i++) {
    let x = oct[i * 2] / 127, y = oct[i * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) { const X = x; x = (1 - Math.abs(y)) * (X >= 0 ? 1 : -1); y = (1 - Math.abs(X)) * (y >= 0 ? 1 : -1); }
    const l = 127 / Math.hypot(x, y, z); nrm[i * 4] = x * l; nrm[i * 4 + 1] = y * l; nrm[i * 4 + 2] = z * l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 4, true));
  for (const name of ['tint', 'bakeA', 'bakeB']) { const a = new Uint8Array(n * 4); for (let c = 0; c < 3; c++) bytes(a, 4, c); g.setAttribute(name, new THREE.BufferAttribute(a, 4, true)); }
  const idx = n > 65535 ? new Uint32Array(p.i) : new Uint16Array(p.i), a = raw.subarray(o, o + p.i), b = raw.subarray(o + p.i, o + 2 * p.i), c = raw.subarray(o + 2 * p.i, o + 3 * p.i);
  for (let i = 0, q = 0; i < p.i; i++) { const z = a[i] | (b[i] << 8) | (c[i] << 16); q += z & 1 ? -((z + 1) >> 1) : z >> 1; idx[i] = q; }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
  return { name: p.name, geometry: g, a: p.a, b: p.b };
}
