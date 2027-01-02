// La strada ricca di via dell'Indipendenza e via Ugo Bassi: insegne, vetrine con un interno vero, portoni, tende,
// dehors, selciato in rilievo, portici lucidi, riflessi e ombre più fini. Si costruisce solo quando serve e si può spegnere.
import * as THREE from 'three';
import { Buf, rgb } from './geo.js';
import { groundAt, rnd } from './route.js';
import { Face } from './landmarks.js';
import { uniforms } from './textures.js';
import { CATS, TONE, catOf, clean, interiors, signFonts, Signs, paving, terrazzo, fades } from './richtex.js';

export const FROM = 1900, TO = 3330, DEPTH = 3.9; // progressive coperte e profondità dei portici in city.js
const W = [1, 1, 1], STONE = rgb('#d8ccb4'), DARK = rgb('#22211f'), IRON = rgb('#2b302f'), BRASS = rgb('#b8924a');
const WOODS = ['#4a2f20', '#5d3a24', '#27382f', '#3a1f1c', '#2b3440'].map(c => rgb(c)), METAL = ['#1f2224', '#3a3d40', '#8f8a80', '#5c2a24'].map(c => rgb(c)), TENDE = ['#7d2a26', '#2f5a48', '#22384f', '#c98a2e', '#5d5a54'].map(c => rgb(c));
const mul = (c, k) => c.map(v => v * k);
const tick = () => new Promise(r => setTimeout(r, 0));

// Vetrina: dietro il vetro si vede una stanza vera e propria, calcolata nello shader senza geometria.
class Glass {
  constructor() { this.b = { position: [], normal: [], aL: [], aR: [], aT: [] }; this.i = []; }
  add(f, u0, u1, y0, y1, d, room) { // room: {u, w, y, h, z, tile, seed}
    const k = this.b.position.length / 3, b = this.b; for (const [u, y] of [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]) { b.position.push(...f.p(u, y, d)); b.normal.push(...f.N); b.aL.push(u - room.u, y - room.y); b.aR.push(room.w, room.h, room.z); b.aT.push(f.dx, -f.dn, room.tile, room.seed); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  mesh(m) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aL', 2], ['aR', 3], ['aT', 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(this.b[k], n)); g.setIndex(this.i); return new THREE.Mesh(g, m); }
}
const glassMaterial = (tex, cube) => new THREE.ShaderMaterial({
  fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tBack: { value: tex.back }, tFront: { value: tex.front }, uCube: { value: cube }, uCubeOn: { value: 0 }, uNight: uniforms.uNight, uSky: { value: new THREE.Color() }, uTone: { value: TONE.map(c => new THREE.Color(c)) } },
  vertexShader: `attribute vec2 aL;attribute vec3 aR;attribute vec4 aT;varying vec2 vL;varying vec3 vR,vW,vN;varying vec4 vT;
    #include <fog_pars_vertex>
    void main(){vL=aL;vR=aR;vT=aT;vN=normal;vW=position;vec4 mvPosition=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `varying vec2 vL;varying vec3 vR,vW,vN;varying vec4 vT;uniform sampler2D tBack,tFront;uniform samplerCube uCube;uniform float uCubeOn,uNight;uniform vec3 uSky,uTone[16];
    #include <common>
    #include <fog_pars_fragment>
    vec2 cell(vec2 q){float i=floor(vT.z+.5);q=clamp(q,.006,.994);return vec2((mod(i,4.)+q.x)*.25,1.-(floor(i/4.)+1.-q.y)*.25);}
    void main(){
      vec3 V=normalize(vW-cameraPosition),T=vec3(vT.x,0.,vT.y),d=vec3(dot(V,T),V.y,max(-dot(V,vN),.02));
      vec3 p=vec3(vL,0.);float dist=distance(vW,cameraPosition),lod=clamp(log2(dist*.16/d.z),0.,6.);
      float tx=((d.x>0.?vR.x:0.)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?vR.y:0.)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=vR.z/d.z,t=min(tx,min(ty,tz));vec3 h=p+d*t,tone=uTone[int(vT.z+.5)],c;
      if(t==tz)c=texture2DLodEXT(tBack,cell(h.xy/vR.xy),lod).rgb;
      else if(t==ty){ if(d.y>0.){vec2 g=abs(fract(vec2(h.x/1.1,h.z/1.))-.5);c=tone*.8+vec3(2.2,2.,1.6)*(1.-smoothstep(.06,.12,length(g)));}else{float s=step(.5,fract(h.x*2.5+step(.5,fract(h.z*.6))*.5));c=mix(vec3(.30,.21,.14),vec3(.25,.17,.11),s);} }
      else {float s=step(.16,fract(h.y*1.9));c=tone*mix(.58,.72,s);}
      c*=mix(1.05,.5,clamp(h.z/vR.z,0.,1.)*.6)*(.72+.35*clamp(h.y/vR.y,0.,1.));
      vec3 q=p+d*(.45/d.z);if(q.x>0.&&q.x<vR.x&&q.y>0.&&q.y<vR.y){vec4 a=texture2DLodEXT(tFront,cell(q.xy/vR.xy),lod);c=mix(c,a.rgb*1.05,smoothstep(.25,.6,a.a));}
      float off=step(.82,fract(vT.w*7.13));c*=mix(.78,1.25,uNight)*mix(1.,mix(.55,.12,uNight),off);
      vec3 R=reflect(V,vN);float F=.05+.95*pow(1.-clamp(-dot(V,vN),0.,1.),5.);vec3 r=mix(uSky*.5,textureCube(uCube,R).rgb,uCubeOn);c=c*(1.-F)+r*clamp(F+.035,0.,.9);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`.replaceAll('texture2DLodEXT', 'textureLod'),
});

// Suolo: macchie larghe, pozzanghere quando piove, riflesso della strada
const soil = u => s => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vWp;uniform float uWet,uRefl;uniform sampler2D uRt;uniform mat4 uRm;float pud;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
    float mac=n2(vWp.xz*.11)*.6+n2(vWp.xz*.43+7.)*.4;diffuseColor.rgb*=(.84+.32*mac)*mix(1.,.9,smoothstep(.62,.8,n2(vWp.xz*1.3+31.)));
    pud=uWet*smoothstep(.5,.64,n2(vWp.xz*.24)*.65+n2(vWp.xz*.9+3.)*.35);diffuseColor.rgb*=1.-.35*pud;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.04,pud);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 rough3=normal;normal=normalize(mix(normal,nonPerturbedNormal,pud));')
    .replace('#include <opaque_fragment>', `if(uRefl>0.&&vWp.y<.08){vec4 q=uRm*vec4(vWp,1.);vec2 uv=q.xy/q.w+(rough3.xy-nonPerturbedNormal.xy)*.035*(1.-pud);if(q.w>0.&&uv.x>.002&&uv.x<.998&&uv.y>.002&&uv.y<.998){
      vec3 r=vec3(0.);float b=(1.-pud)*.011+.0008;for(int i=0;i<6;i++)r+=texture2D(uRt,clamp(uv+vec2(0.,(float(i)-2.5)*b),.002,.998)).rgb;r/=6.;
      float F=.03+.97*pow(1.-clamp(dot(normalize(vViewPosition),nonPerturbedNormal),0.,1.),4.);outgoingLight=mix(outgoingLight,r,clamp(F*1.25,0.,.92)*mix(.55,1.,pud)*uRefl);}}
    #include <opaque_fragment>`);
};

export class Rich {
  constructor(o) { Object.assign(this, o); this.on = false; this.fx = !this.low; this.built = null; this.night = 0; this.wet = false; this.n = 0; }
  // le insegne semplici e le tende di prima lasciano il posto a quelle nuove
  hides(m) { return this.on && this.old.has(m); }
  async set(on) {
    if (on && !this.built) { this.built = this.build(); } if (on) await this.built;
    this.on = on; if (!this.g) return; this.g.visible = on; this.life.tende && (this.life.tende.visible = !on);
    for (const [k, m] of Object.entries(this.ground)) { const t = this.pave[k]; if (!t) continue; if (on) { Object.assign(m, t); m.onBeforeCompile = this.soil; } else { m.map = this.was[k]; m.normalMap = m.roughnessMap = null; m.onBeforeCompile = () => { }; } m.needsUpdate = true; }
    const s = this.sun.shadow; if (!this.low) { s.mapSize.setScalar(on ? Math.min(4096, this.renderer.capabilities.maxTextureSize) : 2048); s.map?.dispose(); s.map = null; s.normalBias = on ? .05 : .09; s.radius = on ? 1.6 : 1; }
    this.light(this.night, this.wet, this.sky);
  }
  light(night, wet, sky) {
    this.night = night; this.wet = wet; this.sky = sky; if (!this.g) return; this.sign.emissiveIntensity = .1 + .95 * night; this.glow.opacity = .5 * Math.max(0, night - .15); for (const m of this.pools) m.visible = night > .2; this.glass.uniforms.uSky.value.set(sky || '#889'); this.u.uWet.value = wet ? 1 : 0; this.tile.roughness = wet ? .2 : .32;
  }

  // ---------------------------------------------------------- costruzione, a pezzi per non bloccare la pagina
  async build() {
    const g = this.g = new THREE.Group(), q = this.low ? .5 : 1; g.visible = false; this.pools = [];
    await signFonts(); await tick(); const inn = interiors(q); await tick();
    this.pave = {}; this.was = {}; for (const k in this.ground) this.was[k] = this.ground[k].map; for (const k of ['walk', 'stone', 'bed', 'road', 'cycle']) if (this.ground[k]) { this.pave[k] = paving(k, this.low ? 512 : 1024); await tick(); }
    this.u = { uWet: { value: 0 }, uRefl: { value: 0 }, uRt: { value: null }, uRm: { value: new THREE.Matrix4() } }; this.soil = soil(this.u);
    if (!this.low) { this.cubeRT = new THREE.WebGLCubeRenderTarget(192, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cube = new THREE.CubeCamera(.3, 900, this.cubeRT); this.mirror = { cam: new THREE.PerspectiveCamera(), rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) }; this.u.uRt.value = this.mirror.rt.texture; }
    const S = this.S = this.low ? new Signs(2048, 1536, 84) : new Signs(4096, 2048, 128), f = fades();
    this.glass = glassMaterial(inn, this.cubeRT?.texture || null); this.sign = new THREE.MeshStandardMaterial({ roughness: .5, alphaTest: .4, emissive: '#fff', vertexColors: true });
    this.glow = new THREE.MeshBasicMaterial({ map: f.glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.ao = new THREE.MeshBasicMaterial({ map: f.ao, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    this.tile = new THREE.MeshStandardMaterial({ map: terrazzo(this.low ? 512 : 1024), vertexColors: true, roughness: .32, envMapIntensity: .55 });
    const chunks = this.chunks = new Map(); let n = 0;
    for (const [f, list] of this.assign()) { this.front(f, list); if (++n % 8 === 0) await tick(); }
    this.plaques(); for (const s of this.life.spots || []) this.dehors(s); await tick();
    const tx = S.texture(); this.sign.map = tx; this.sign.emissiveMap = tx;
    for (const c of chunks.values()) {
      const add = (m, o = 0) => { if (m) { m.matrixAutoUpdate = false; m.renderOrder = o; g.add(m); } return m; };
      add(c.P.mesh(this.M.plain)); add(c.S.mesh(this.sign)); add(c.G.mesh(this.glass)); add(c.T.mesh(this.tile, { cast: false }), -3); add(c.A.mesh(this.ao, { cast: false, receive: false }), -2); const l = add(c.L.mesh(this.glow, { cast: false, receive: false }), 2); if (l) this.pools.push(l);
    }
    chunks.clear(); this.scene.add(g); this.full = S.full;
  }
  chunk(s) { const k = Math.floor(s / 120); if (!this.chunks.has(k)) this.chunks.set(k, { P: new Buf(), S: new Buf(), G: new Glass(), L: new Buf(), T: new Buf(), A: new Buf() }); return this.chunks.get(k); }

  // ogni negozio vero prende la campata più vicina alla sua posizione sulla mappa
  assign() {
    const list = []; for (const f of this.fronts) { const gh = f.y - f.y0; if (f.s < FROM || f.s > TO || gh < 3.4 || f.L < 2.6 || f.b.d > 24) continue; const p = [f.a[0] + f.dx * f.L / 2, f.a[1] + f.dn * f.L / 2], t = this.route.at(f.s), dot = ((t.e - p[0]) * f.nx + (t.n - p[1]) * f.nn) / (Math.hypot(t.e - p[0], t.n - p[1]) || 1); if (dot < -.35) continue; f.face = dot; list.push(f); }
    const out = new Map();
    for (const f of list) { // chi svolta l'angolo sotto un portico resta aperto: lì niente vetrine
      const gh = f.y - f.y0, b = f.b, m = b.r.length / 2; let s0 = 0, s1 = f.L; if (!f.port && b.p) { if (b.p[(f.i + m - 1) % m] && f.L > DEPTH + 1) s0 = DEPTH; if (b.p[(f.i + 1) % m] && f.L > s0 + DEPTH + 1) s1 = f.L - DEPTH; }
      const n = Math.max(1, Math.round((s1 - s0) / 4.2)); out.set(f, { s0, w: (s1 - s0) / n, n, H: f.port ? gh - .25 : gh, bays: new Array(n).fill(null) });
    }
    for (const [name, s, side] of this.shops) {
      if (s < FROM || s > TO) continue; const near = list.filter(f => f.face > .5 && Math.sign(f.lat) === side && Math.abs(f.s - s) < f.L / 2 + 4).sort((a, b) => Math.abs(a.lat) + Math.max(0, Math.abs(a.s - s) - a.L / 2) - Math.abs(b.lat) - Math.max(0, Math.abs(b.s - s) - b.L / 2)); let ok = false;
      for (const f of near) { const q = out.get(f), u = f.L / 2 + (s - f.s) * (side > 0 ? -1 : 1), k0 = Math.floor((u - q.s0) / q.w); for (const o of [0, 1, -1, 2, -2]) { const k = Math.max(0, Math.min(q.n - 1, k0 + o)); if (q.bays[k]) continue; q.bays[k] = { name, cat: catOf(name), s }; ok = true; break; } if (ok) break; }
    }
    return out;
  }

  front(f, q) {
    const c = this.chunk(f.s), b = [f.a[0] + f.dx * f.L, f.a[1] + f.dn * f.L], off = f.port ? -DEPTH : 0, mv = p => [p[0] + f.nx * off, p[1] + f.nn * off], g = new Face(mv(f.a), mv(b)), o = new Face(f.a, b), y0 = f.y0;
    const hh = Math.min(4.3, q.H * .845 + .03); let port = -9;
    for (let k = 0; k < q.n; k++) {
      const u = q.s0 + k * q.w, seed = f.s * 1.7 + k * 5.3 + (f.lat > 0 ? 91 : 0), r = rnd(seed, 3), it = q.bays[k];
      if (!it && (r < .3 && k - port > 2 || q.w < 2.9)) { port = k; this.portone(c, g, u, q.w, hh, y0, seed); }
      else if (!it && r > .9) this.shutter(c, g, u, q.w, hh, y0, seed);
      else this.shop(c, g, u, q.w, hh, y0, seed, it || { cat: Math.floor(rnd(seed, 8) * 11) }, f, o);
    }
    const up = q.H * .86; if (up > hh + .15) { // portici alti: muro sopra i negozi, con le finestrelle dell'ammezzato
      const col = mul(f.gc, f.port ? .8 : 1), lo = y0 + hh, top = y0 + up; g.rect(c.P, q.s0, lo, q.s0 + q.n * q.w, top, .05, col); if (up - hh > 1.5) for (let k = 0; k < q.n; k++) { const m = q.s0 + (k + .5) * q.w, h = Math.min(1.5, up - hh - .7), y = lo + (up - hh - h) * .55; g.box(c.P, m, y - .12, .1, 1.5, h + .24, .12, mul(STONE, .95)); g.box(c.P, m, y, .13, 1.26, h, .1, rgb('#3a464c')); g.box(c.P, m, y, .17, .06, h, .06, mul(STONE, 1.1)); g.box(c.P, m, y - .2, .2, 1.7, .1, .3, STONE); }
    }
    const L = f.L; if (f.port) { // pavimento lucido del portico, più scuro verso il fondo
      const y = y0 + .016, A = o.p(0, y, -DEPTH), B = o.p(L, y, -DEPTH), D = o.p(L, y, 0), E = o.p(0, y, 0), k = c.T.v(...A, 0, 1, 0, 0, 0, [.5, .5, .5]); c.T.v(...E, 0, 1, 0, 0, 1, W); c.T.v(...D, 0, 1, 0, L / 4, 1, W); c.T.v(...B, 0, 1, 0, L / 4, 0, [.5, .5, .5]); c.T.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    { const y = y0 + .022, A = g.p(0, y, 0), B = g.p(L, y, 0), D = g.p(L, y, 1.3), E = g.p(0, y, 1.3); c.A.quad(E, D, B, A, 0, 1, 1, 0, W, [0, 1, 0]); } // ombra al piede del muro
  }
  // parallelepipedo in tinta unita preso dal fondo di una targa
  sbox(B, f, u, y, d, w, h, t, q) { const P = (a, b, c) => f.p(u + a * w / 2, y + b * h, d + c * t / 2), Q = (...p) => B.quad(...p, q.bu, q.bv, q.bu, q.bv, W); Q(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)); Q(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)); Q(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)); Q(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)); Q(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)); }
  face(B, f, q, u, y, d, w, h) { B.quad(f.p(u - w / 2, y, d), f.p(u + w / 2, y, d), f.p(u + w / 2, y + h, d), f.p(u - w / 2, y + h, d), q.u0, q.v0, q.u1, q.v1, W, f.N); }
  // targa a due facce, parallela alla strada (d fisso) o a bandiera (sporge dal muro)
  hang(B, f, q, u, y, d, w, h) { this.face(B, f, q, u, y, d + .05, w, h); B.quad(f.p(u + w / 2, y, d - .05), f.p(u - w / 2, y, d - .05), f.p(u - w / 2, y + h, d - .05), f.p(u + w / 2, y + h, d - .05), q.u0, q.v0, q.u1, q.v1, W, mul(f.N, -1)); }
  blade(B, P, f, q, u, y, d, w, h) { const a = (s, d, y) => f.p(u + s * .05, y, d); for (const s of [1, -1]) { const d0 = s > 0 ? d + w : d, d1 = s > 0 ? d : d + w; B.quad(a(s, d0, y), a(s, d1, y), a(s, d1, y + h), a(s, d0, y + h), q.u0, q.v0, q.u1, q.v1, W, [f.dx * s, 0, -f.dn * s]); } for (const k of [.18, .82]) f.box(P, u, y + h * k, d / 2, .04, .04, d, IRON); }

  shop(c, g, u0, w, hh, y0, seed, it, f, o) {
    const { P, S, G, L } = c, sg = this.S, cat = it.cat, name = CATS[cat], r = k => rnd(seed, k), old = ['bar', 'ristorante', 'dolci', 'gioielli', 'hotel', 'farmacia'].includes(name) ? r(1) < .75 : r(1) < .25;
    const col = old ? WOODS[Math.floor(r(2) * 5)] : METAL[Math.floor(r(2) * 4)], pw = old ? .34 : .16, a = u0 + pw, b = u0 + w - pw, fh = old ? .72 : .64, top = y0 + hh, hg = top - fh, bw = b - a;
    g.rect(P, u0, y0, u0 + w, top, .05, col); for (const u of [u0 + pw / 2, u0 + w - pw / 2]) { g.box(P, u, y0, .2, pw, hh - fh, .3, col); if (old) { g.box(P, u, y0, .22, pw + .05, .34, .36, mul(col, .7)); g.box(P, u, hg - .16, .24, pw + .06, .16, .38, mul(col, 1.25)); g.box(P, u, y0 + .6, .36, pw * .5, hh - fh - 1.05, .03, mul(col, 1.35)); } }
    // vetri: una porta e una o due luci; lo zoccolo sotto le vetrine
    const dw = Math.min(1.15, bw * .34), slot = Math.floor(r(4) * 3), da = slot === 0 ? a : slot === 1 ? a + (bw - dw) / 2 : b - dw, db = da + dw, room = { u: u0, w, y: y0, h: hg - y0 + .15, z: 2.6 + 1.6 * r(5), tile: cat, seed }, base = old ? .62 : .28;
    for (const [x0, x1, door] of [[a, da, 0], [da, db, 1], [db, b, 0]]) {
      if (x1 - x0 < .2) continue; const yb = y0 + (door ? .05 : base); G.add(g, x0, x1, yb, hg, .1, room); if (!door) { g.box(P, (x0 + x1) / 2, y0, .2, x1 - x0, base, .26, old ? mul(col, .85) : mul(STONE, .55)); if (old) g.box(P, (x0 + x1) / 2, y0 + .14, .335, (x1 - x0) * .86, base - .28, .02, mul(col, 1.35)); }
      for (const x of [x0, x1]) g.box(P, x, y0, .15, .06, hg - y0, .12, mul(col, old ? 1.1 : 1)); if (door || old) g.box(P, (x0 + x1) / 2, y0 + 2.25, .15, x1 - x0, .07, .12, col);
      if (door) { g.box(P, x0 + .16, y0 + .85, .2, .035, .5, .05, BRASS); g.box(P, (x0 + x1) / 2, y0, .15, x1 - x0, .12, .1, mul(col, .8)); g.box(P, (x0 + x1) / 2, y0, .45, x1 - x0 + .1, .035, .6, mul(STONE, .8)); }
      else if (x1 - x0 > 2 && !old) g.box(P, (x0 + x1) / 2, yb, .13, .04, hg - yb, .06, col);
    }
    // fascia e nome
    const q = it.name ? sg.name(clean(it.name), cat, seed, Math.min(3.4, w - .5)) : null, um = u0 + w / 2; if (q) this.sbox(S, g, um, hg, .2, w - (old ? .1 : .04), fh, .34, q); else g.box(P, um, hg, .2, w - .04, fh, .32, mul(col, 1.15));
    if (old) { g.box(P, um, top - .1, .28, w + .06, .12, .5, mul(col, 1.3)); g.box(P, um, hg - .06, .24, w, .08, .42, mul(col, 1.3)); }
    if (q) this.face(S, g, q, um, hg + (fh - .5) / 2 - (old ? .02 : 0), .376, q.w, q.h);
    if (old && q) for (const s of [-1, 1]) { const x = um + s * w * .3; g.box(P, x, top + .05, .5, .03, .03, .5, IRON); this.sbox(S, g, x, top - .03, .74, .16, .07, .12, sg.white); } // lampade a braccio
    // luce che esce sul marciapiede
    { const t = rgb(TONE[cat]), k = [1 * (.5 + t[0] * .5), .78 * (.5 + t[1] * .5), .5 * (.5 + t[2] * .5)], y = y0 + .03, A = g.p(u0 - .6, y, .2), B = g.p(u0 + w + .6, y, .2), D = g.p(u0 + w + .6, y, 4), E = g.p(u0 - .6, y, 4); L.quad(E, D, B, A, 0, 1, 1, 0, k, [0, 1, 0]); }
    const food = ['bar', 'ristorante', 'dolci'].includes(name);
    if (!f.port && (food || r(9) < .35)) this.awning(c, g, a - .05, b + .05, hg, y0, TENDE[Math.floor(r(10) * 5)], r(11) < .5);
    if (f.port && q) { // targa appesa sotto l'arco, verso la strada
      const A = this.arcs(f), k = Math.max(0, Math.min(A.n - 1, Math.floor(um / A.w))), used = f.arcs ??= new Set(); if (!used.has(k)) { used.add(k); const sw = Math.min(A.w * .46, 2, q.w * .84), sh = Math.min(.42, sw / q.w * .5), y = Math.max(y0 + 3.32, Math.min(y0 + 4.3, A.top - A.rise - .5)), x = (k + .5) * A.w, tall = A.top - y - sh > 1.2; this.sbox(S, o, x, y - .03, -.27, sw + .08, sh + .06, .09, q); this.hang(S, o, q, x, y, -.27, sw, sh); if (tall) o.box(P, x, y + sh + .03, -.27, A.half * 2, .05, .05, IRON); else for (const s of [-1, 1]) o.box(P, x + s * sw * .32, y + sh, -.27, .025, A.top - y - sh - (A.rise > 1 ? .18 : .05), .025, IRON); }
    }
    // insegne a bandiera di farmacie, alberghi e locali
    const tag = { farmacia: 'x', hotel: 'HOTEL', bar: r(12) < .5 ? 'CAFFÈ' : 'BAR', ottica: 'OTTICA', dolci: 'GELATO', gioielli: 'ORO' }[name];
    if (it.name && tag && !(name === 'hotel' && !/hotel/i.test(it.name)) && !(name === 'dolci' && !/gelat/i.test(it.name))) {
      const A = f.port ? this.arcs(f) : null, x = A ? Math.round(um / A.w) * A.w : u0 + .05, X = Math.max(.3, Math.min(f.L - .3, x)), m = sg.tags ??= {}; const t = m[tag] ??= tag === 'x' ? sg.cross() : sg.plate(tag, ...({ HOTEL: ['#24303f', '#fff2d0'], 'CAFFÈ': ['#4a2418', '#f6dfae'], BAR: ['#8d2a22', '#fff3dd'], OTTICA: ['#1f4f78', '#fff'], GELATO: ['#f0c9cf', '#7a2c3e'], ORO: ['#1f1a22', '#e3bf6c'] }[tag]), .5, tag === 'HOTEL' ? 2 : .34 * tag.length, { vertical: true, frame: '#ffffff66' });
      this.blade(S, P, o, t, X, y0 + (A ? 3.5 : hh + .25), A ? .28 : .35, t.w, t.h);
    }
  }
  // stesse campate di arcade() in city.js
  arcs(f) { const G = f.b.g; if (G) { const n = Math.max(1, Math.round(f.L / G[2])), w = f.L / n, pier = G[3] === 'colonne' ? .3 : G[3] === 'pilastri' ? .5 : G[2] * .11, half = w / 2 - pier, rise = G[3] === 'pilastri' ? .01 : half; return { n, w, half, rise, top: f.y - .5 }; } const k = f.kind, n = Math.max(1, Math.round(f.L / (k === 'bugnato' ? 4.4 : k === 'colonne' ? 3.5 : 3.9))), w = f.L / n, pw = Math.min(k === 'colonne' ? .26 : k === 'bugnato' ? .55 : .42, w * .14), rise = k === 'bugnato' ? .7 : Math.min(w / 2 - pw, 1.55); return { n, w, half: w / 2 - pw, rise, top: f.y - 1 }; }
  awning({ P }, g, a, b, y, y0, col, striped) {
    const n = Math.max(3, Math.round((b - a) / .5)), D = 1.25, h = .62, v = .24; for (let k = 0; k < n; k++) { const x0 = a + (b - a) * k / n, x1 = a + (b - a) * (k + 1) / n, c = striped && k % 2 ? rgb('#f1e9d8') : col; P.quad(g.p(x0, y - h, D), g.p(x1, y - h, D), g.p(x1, y, .3), g.p(x0, y, .3), 0, 0, .1, .1, c); P.quad(g.p(x1, y - h, D), g.p(x0, y - h, D), g.p(x0, y, .3), g.p(x1, y, .3), 0, 0, .1, .1, mul(c, .5)); P.quad(g.p(x0, y - h - v, D), g.p(x1, y - h - v, D), g.p(x1, y - h, D), g.p(x0, y - h, D), 0, 0, .1, .1, c); P.quad(g.p(x1, y - h - v, D), g.p(x0, y - h - v, D), g.p(x0, y - h, D), g.p(x1, y - h, D), 0, 0, .1, .1, mul(c, .6)); }
    for (const x of [a + .05, b - .05]) { const A = g.p(x, y - h, D - .03), B = g.p(x, y - h - .1, .3), C = [0, .04, 0]; P.quad(B, A, A.map((v, i) => v + C[i]), B.map((v, i) => v + C[i]), 0, 0, .1, .1, IRON); P.quad(A, B, B.map((v, i) => v + C[i]), A.map((v, i) => v + C[i]), 0, 0, .1, .1, IRON); }
  }
  portone({ P, S }, g, u0, w, hh, y0, seed) { // cornice in arenaria, due ante a riquadri, sopraluce, campanelli
    const c = WOODS[Math.floor(rnd(seed, 2) * 5)], m = u0 + w / 2, ow = Math.min(2.2, w * .6), oh = Math.min(3.6, hh - .35), st = mul(STONE, .92); g.rect(P, u0, y0, u0 + w, y0 + hh, .05, st); for (let y = .45; y < hh - .1; y += .45) g.rect(P, u0, y0 + y, u0 + w, y0 + y + .03, .055, mul(st, .62));
    g.arch(P, m, y0, ow + .56, oh + .28, .12, mul(STONE, 1.05)); g.arch(P, m, y0, ow, oh, .14, mul(c, .55)); const ys = y0 + oh - ow / 2; g.rect(P, m - ow / 2 + .05, y0 + .04, m - .02, ys - .1, .17, c); g.rect(P, m + .02, y0 + .04, m + ow / 2 - .05, ys - .1, .17, c); g.box(P, m, ys - .1, .18, ow, .12, .12, mul(c, 1.3));
    const ph = (ys - y0 - .5) / 3; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = m + s * ow / 4; g.box(P, x, y0 + .18 + k * (ph + .05), .18, ow * .36, ph - .06, .05, mul(c, 1.3)); g.box(P, x, y0 + .28 + k * (ph + .05), .205, ow * .24, ph - .26, .03, mul(c, .9)); }
    for (let k = -3; k <= 3; k++) { const a = k * .42, R = ow / 2 - .08; P.quad(g.p(m + Math.sin(a) * .2 - .015, ys + Math.cos(a) * .2, .16), g.p(m + Math.sin(a) * .2 + .015, ys + Math.cos(a) * .2, .16), g.p(m + Math.sin(a) * R + .015, ys + Math.cos(a) * R, .16), g.p(m + Math.sin(a) * R - .015, ys + Math.cos(a) * R, .16), 0, 0, .1, .1, IRON); } // raggiera
    for (const s of [-1, 1]) g.box(P, m + s * .12, y0 + 1.15, .24, .07, .07, .08, BRASS); g.box(P, m + ow / 2 + .5, y0 + 1.25, .08, .24, .4, .05, BRASS); g.box(P, m, y0 + oh + .02, .18, .34, .4, .2, mul(STONE, 1.1)); g.box(P, m, y0, .3, ow + .5, .09, .5, mul(STONE, .8));
    const q = this.num ??= {}, n = Math.floor(rnd(seed, 12) * 6), t = q[n] ??= this.S.plate(String(3 + n * 7), '#f4f1e8', '#23324a', .26, .2, { k: .8 }); this.face(S, g, t, m - ow / 2 - .5, y0 + 2.35, .08, .26, .2);
  }
  shutter({ P }, g, u0, w, hh, y0, seed) { const c = rgb(['#8b8f90', '#6f7a78', '#a39a8c'][Math.floor(rnd(seed, 2) * 3)]), h = hh - .6; g.rect(P, u0, y0, u0 + w, y0 + hh, .05, mul(STONE, .85)); for (let y = .1; y < h; y += .13) { g.rect(P, u0 + .3, y0 + y, u0 + w - .3, y0 + y + .09, .1, c); g.rect(P, u0 + .3, y0 + y + .09, u0 + w - .3, y0 + y + .13, .09, mul(c, .55)); } for (const x of [u0 + .22, u0 + w - .22]) g.box(P, x, y0, .13, .14, h, .18, mul(c, .7)); g.box(P, u0 + w / 2, y0 + h, .18, w - .3, .36, .3, mul(c, .8)); }

  // targhe stradali in marmo agli angoli
  plaques() {
    const S = this.S, tx = [S.street('VIA\nDELL’INDIPENDENZA'), S.street('VIA UGO BASSI')]; for (const side of [-1, 1]) { const l = this.fronts.filter(f => f.face > .85 && Math.sign(f.lat) === side && f.L > 6 && f.b.h > 90 && !f.b.sp && f.y - f.y0 < 6).sort((a, b) => a.s - b.s); let end = -99; for (const f of l) { const s0 = f.s - f.L / 2; if (s0 - end > 4 && (s0 < 2880 || s0 > 2960)) { const o = new Face(f.a, [f.a[0] + f.dx * f.L, f.a[1] + f.dn * f.L]), u = side > 0 ? f.L - 1.05 : 1.05; o.box(this.chunk(f.s).P, u, f.y + .27, .06, 1.56, .62, .07, mul(STONE, 1.1)); this.face(this.chunk(f.s).S, o, tx[s0 < 2900 ? 0 : 1], u, f.y + .3, .1, 1.5, .56); } end = Math.max(end, f.s + f.L / 2); } }
  }
  // attorno ai tavolini di life.js: pedana, fioriere con paravento, lavagna del menù
  dehors({ f, u, k, done }) {
    if (!done || f.s < FROM || f.s > TO) return; const o = new Face(f.a, [f.a[0] + f.dx * f.L, f.a[1] + f.dn * f.L]), c = this.chunk(f.s), { P, S } = c, clear = (x, d, m = 3.1) => { const p = o.p(x, 0, d); return Math.abs(this.route.locate(p[0], -p[2]).lat) > m && Math.abs(this.back.locate(p[0], -p[2]).lat) > m; }, y = f.y0, wood = rgb('#85705a'), box = rgb(['#4d5453', '#6b4a35', '#3b4a40'][k % 3]), green = ['#50683a', '#5f7a45', '#47602f'].map(c => rgb(c));
    if (![-2.7, 2.7].every(x => clear(u + x, 2.45))) return;
    for (let j = 0; j < 14; j++) o.box(P, u, y, .44 + j * .15, 5.5, .05, .135, mul(wood, .85 + .3 * rnd(j, k))); { const A = o.p(u - 3.1, y + .024, 2.5), B = o.p(u + 3.1, y + .024, 2.5), D = o.p(u + 3.1, y + .024, 3), E = o.p(u - 3.1, y + .024, 3); c.A.quad(E, D, B, A, 0, 1, 1, 0, W, [0, 1, 0]); }
    for (const s of [-1, 1]) { const x = u + s * 2.72; if (x < .2 || x > f.L - .2) continue; o.box(P, x, y, 1.45, .36, .5, 1.9, box); for (let j = 0; j < 9; j++) { const q = o.p(x + (rnd(j, k) - .5) * .12, 0, .62 + j * .21); P.lathe(q[0], y + .46, -q[2], [[.1, 0], [.2, .1], [.21, .26], [.12, .42], [.01, .46 + .1 * rnd(j, s)]], 7, green[j % 3]); if (k % 2) P.box(q[0], y + .78 + .06 * rnd(j, 3), -q[2], .09, .08, .09, j, rgb(j % 2 ? '#c9384a' : '#efe7da')); } for (const d of [.55, 2.35]) o.box(P, x - s * .2, y + .5, d, .04, .95, .04, IRON); o.box(P, x - s * .2, y + 1.42, 1.45, .04, .04, 1.84, IRON); }
    const t = (this.menus ??= [])[k % 3] ??= this.S.menu(k % 3), m = u + 2.1; if (clear(m, 2.95, 2.95) && m < f.L) { for (const s of [1, -1]) { const d = 2.75, a = (x, yy) => o.p(m + x, y + yy, d + s * (.3 - yy * .24)); S.quad(...(s > 0 ? [a(-.3, .08), a(.3, .08), a(.3, .98), a(-.3, .98)] : [a(.3, .08), a(-.3, .08), a(-.3, .98), a(.3, .98)]), t.u0, t.v0, t.u1, t.v1, W); } }
    for (const x of [-1.5, 1.5]) { const q = o.p(u + x + .14, 0, 1.58); S.cyl(q[0], y + .74, -q[2], .035, .03, .09, 6, W); } // candele
  }

  // ---------------------------------------------------------- a ogni fotogramma, prima del disegno
  frame(cam, hide) {
    if (!this.on || !this.fx) { if (this.g) { this.u.uRefl.value = 0; if (!this.cubeOk) this.glass.uniforms.uCubeOn.value = 0; } return; }
    const R = this.renderer; this.n++; const off = hide.filter(o => o.visible); for (const o of off) o.visible = false; const old = R.getRenderTarget();
    if (this.n % 10 === 1 || !this.cubeOk) { // riflesso sulle vetrine: una faccia del cubo ogni dieci fotogrammi
      const C = this.cube; if (C.coordinateSystem !== R.coordinateSystem) { C.coordinateSystem = R.coordinateSystem; C.updateCoordinateSystem(); } const all = !this.cubeOk; C.position.copy(cam.position).setY(2.2); C.updateMatrixWorld(true); this.glass.uniforms.uCubeOn.value = 0; this.glass.uniforms.uCube.value = null; for (let i = 0; i < 6; i++) { const k = all ? i : this.face6 = ((this.face6 ?? -1) + 1) % 6; this.cubeRT.texture.generateMipmaps = !all || i === 5; R.setRenderTarget(this.cubeRT, k); R.render(this.root, C.children[k]); if (!all) break; } this.cubeOk = true; this.glass.uniforms.uCube.value = this.cubeRT.texture; this.glass.uniforms.uCubeOn.value = 1;
    }
    this.u.uRefl.value = 0; this.u.uRt.value = null; if (this.wet && cam.position.y > .2 && cam.position.y < 12) this.reflect(cam);
    R.setRenderTarget(old); for (const o of off) o.visible = true;
  }
  reflect(cam) { // la scena specchiata nel piano della strada
    const { cam: v, rt } = this.mirror, R = this.renderer, z = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(64, z.x >> 1), h = Math.max(64, z.y >> 1); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.updateMatrixWorld(); const p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), m = new THREE.Matrix4().extractRotation(cam.matrixWorld), t = new THREE.Vector3(0, 0, -1).applyMatrix4(m).add(p), up = new THREE.Vector3(0, 1, 0).applyMatrix4(m); v.position.set(p.x, -p.y, p.z); v.up.set(up.x, -up.y, up.z); v.lookAt(t.x, -t.y, t.z); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    this.u.uRm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const c = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .02, 0)).applyMatrix4(v.matrixWorldInverse), k = new THREE.Vector4(c.normal.x, c.normal.y, c.normal.z, c.constant), P = v.projectionMatrix, e = P.elements, q = new THREE.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; v.projectionMatrixInverse.copy(P).invert();
    R.setRenderTarget(rt); R.clear(); R.render(this.root, v); this.u.uRt.value = rt.texture; this.u.uRefl.value = 1;
  }
}
