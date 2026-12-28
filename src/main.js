import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import skyF from "./sky.glsl"; import aurF from "./aurora.glsl"; import cubeV from "./cubes.vert.glsl"; import cubeF from "./cubes.frag.glsl"; import postF from "./post.frag.glsl";
import t0 from "../assets/theme-tokyo-night.webp"; import t1 from "../assets/theme-everforest.webp"; import t2 from "../assets/theme-gruvbox.webp";
import t3 from "../assets/theme-nord.webp"; import t4 from "../assets/theme-rose-pine.webp"; import t5 from "../assets/theme-catppuccin-mocha.webp";
import pLaunch from "../assets/launcher.webp"; import pFocus from "../assets/focus.webp"; import pNotif from "../assets/notif.webp"; import pMaker from "../assets/maker.webp"; import pSet from "../assets/settings.webp";
import f0 from "../assets/files-home.webp"; import f1 from "../assets/files-pictures.webp"; import f2 from "../assets/files-map.webp";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }, lin = (x, a, b) => clamp((x - a) / (b - a));
// The flight is 17 long. In two places its clock stops while something else happens: a recording on the desktop, and Lumen Files on the wall.
// t is that clock, u is how far down the page is.
const HOLD = [{ at: 3.3, len: 1.7 }, { at: 5.3, len: 3.4 }], STEP = 1.15;      // STEP: how many screens of scrolling one step takes
{ let s = 0; for (const h of HOLD) { h.u = h.at + s; s += h.len } }
const END = 17 + HOLD.reduce((s, h) => s + h.len, 0);
const clockAt = u => u - HOLD.reduce((s, h) => s + clamp(u - h.u, 0, h.len), 0);
const toU = t => t + HOLD.reduce((s, h) => s + (t > h.at ? h.len : 0), 0), held = (i, u) => lin(u, HOLD[i].u, HOLD[i].u + HOLD[i].len), inHold = (i, x) => HOLD[i].u + HOLD[i].len * x;
const q = new URLSearchParams(location.search), still = matchMedia("(prefers-reduced-motion: reduce)").matches && !q.has("t");
const THEMES = [["Tokyo Night", "#7aa2f7", "#4fe0b0"], ["Everforest", "#a7c080", "#58c9a0"], ["Gruvbox", "#fe8019", "#fabd2f"], ["Nord", "#88c0d0", "#5fd6c0"], ["Rosé Pine", "#c4a7e7", "#f6a57a"], ["Catppuccin", "#cba6f7", "#89dceb"]].map(([n, a, b]) => ({ n, a: new THREE.Color().setStyle(a, THREE.LinearSRGBColorSpace), b: new THREE.Color().setStyle(b, THREE.LinearSRGBColorSpace) }));

const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
function flat(e) { if (e) console.warn("lumen: the plain page,", e.message || e); document.documentElement.classList.add("flat"); $("#skip").onclick = null; $("#skip").href = "#install"; if (location.hash === "#get-it") $("#install").scrollIntoView() }

async function start() {
    if (still) return flat();
    const canvas = $("canvas"), gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    const phone = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
    // laptops' own graphics start lighter, so it's smooth from the first scroll
    const info = gl.getContext().getExtension("WEBGL_debug_renderer_info"), small = phone || /Intel|UHD|Iris|Mali|Adreno|SwiftShader|llvmpipe/i.test(info ? gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
    await Promise.all([document.fonts.load("800 200px Inter", "Lumen"), document.fonts.load("200px Clock", "0123456789:")]).catch(() => {});      // without them it is only plainer
    const shots = await Promise.all([t0, t1, t2, t3, t4, t5, f0, f1, f2].map(picture)), panes = await Promise.all([pLaunch, pFocus, pNotif, pMaker, pSet].map(picture));

    // ---------- textures ----------
    const c2 = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }) };
    const TW = 1100, TH = 619, all = new Uint8Array(TW * TH * 4 * 9), tc = c2(TW, TH);
    shots.forEach((s, i) => { tc.drawImage(s, 0, 0, TW, TH); all.set(tc.getImageData(0, 0, TW, TH).data, i * TW * TH * 4) });
    // the alpha says how far a spot stands out of the wall: folders and files do
    for (let i = 3; i < all.length; i += 4) all[i] = 0;
    const grid = (l, x, y, w, h, dx, dy, spots) => { for (const [c, r, v = 255] of spots) for (let Y = Math.round((y + r * dy) * TH), e = Math.min(.97, y + r * dy + h) * TH; Y < e; Y++) for (let X = Math.round((x + c * dx) * TW); X < (x + c * dx + w) * TW; X++) all[(l * TW * TH + Y * TW + X) * 4 + 3] = v };
    grid(6, .0375, .219, .222, .234, .2367, .326, [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1, 130], [3, 1, 130], [0, 2, 130], [1, 2, 130]]);
    grid(7, .0733, .209, .212, .234, .2273, .3155, [[0, 0], [1, 0], [2, 0, 130], [3, 0, 130], [0, 1, 130], [1, 1, 130], [2, 1, 130], [3, 1, 130], [0, 2, 130], [1, 2, 130]]);
    grid(8, .1825, .176, .209, .231, .2163, .24, [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]); grid(8, .253, .655, .067, .075, .0722, 0, [[0, 0, 130], [1, 0, 130], [5, 0, 130]]); grid(8, .614, .335, .067, .075, 0, 0, [[0, 0, 130]]);
    const themes = new THREE.DataArrayTexture(all, TW, TH, 9); themes.generateMipmaps = true; themes.minFilter = THREE.LinearMipmapLinearFilter; themes.magFilter = THREE.LinearFilter; themes.anisotropy = 8; themes.needsUpdate = true;
    const wc = c2(2048, 570); wc.fillStyle = "#000"; wc.fillRect(0, 0, 2048, 570); wc.fillStyle = "#fff"; wc.textAlign = "center"; wc.font = "800 560px Inter"; wc.letterSpacing = "-28px"; wc.fillText("Lumen", 1010, 480);
    // the recording comes later, by itself. Until it's there the desktop is a picture
    const video = document.createElement("video"); video.muted = video.loop = video.playsInline = true; video.preload = "auto"; video.setAttribute("muted", ""); let film = 0, playing = false;
    const vt = new THREE.VideoTexture(video); vt.generateMipmaps = false; vt.minFilter = vt.magFilter = THREE.LinearFilter; const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    if (location.protocol !== "file:") setTimeout(() => video.src = "assets/island.mp4", 1200);      // from disk, a browser doesn't let a video into 3D
    const word = new THREE.CanvasTexture(wc.canvas); word.generateMipmaps = true; word.minFilter = THREE.LinearMipmapLinearFilter; word.anisotropy = 8;
    const nd = new Uint8Array(256 * 256 * 4);   // smooth noise, 2 texels a cell
    { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = Array.from({ length: 128 * 128 }, r), at = (x, y) => g[(y & 127) * 128 + (x & 127)];
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const X = x >> 1, Y = y >> 1, fx = (x & 1) / 2, fy = (y & 1) / 2, v = mix(mix(at(X, Y), at(X + 1, Y), fx), mix(at(X, Y + 1), at(X + 1, Y + 1), fx), fy); nd[(y * 256 + x) * 4] = v * 255 } }
    const noise = new THREE.DataTexture(nd, 256, 256); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.needsUpdate = true;

    // ---------- the scene ----------
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 400), v3 = (...a) => new THREE.Vector3(...a), U = v => ({ value: v });
    const acc = new THREE.Color(), acc2 = new THREE.Color(), ink = new THREE.Color();
    const S = { uCam: U(cam.position), uRight: U(v3()), uUp: U(v3()), uFwd: U(v3()), uTan: U(new THREE.Vector2()), uTime: U(0), uAurora: U(0), uReveal: U(0), uShock: U(0), uShockA: U(0), uCore: U(0), uPill: U(1), uFace: U(0), uWord: U(1), uWordY: U(1.6), uDay: U(0), uDim: U(1), uDusk: U(0),
        uPos: U(v3(0, 1.1, 0)), uHalf: U(v3()), uSun: U(v3(0, .2, -1)), uAcc: U(acc), uAcc2: U(acc2), uMouse: U(v3()), uRound: U(.2), uTheme: U(0), tWord: U(word), tNoise: U(noise), tAurora: U(null), tThemes: U(themes), tVideo: U(blank), uVid: U(0) };
    const G3 = THREE.GLSL3, quadV = "out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }";
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: quadV, fragmentShader: skyF, uniforms: S, depthTest: false, depthWrite: false }));
    const aur = new THREE.WebGLRenderTarget(small ? 896 : 1408, small ? 224 : 320, { type: THREE.HalfFloatType, depthBuffer: false }), aurS = new THREE.Scene(), aurQ = new THREE.Mesh(sky.geometry, new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: quadV, fragmentShader: aurF, uniforms: S, depthTest: false, depthWrite: false })); aurQ.frustumCulled = false; aurS.add(aurQ); S.tAurora.value = aur.texture;
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

    const GX = phone ? 96 : 128, GY = phone ? 54 : 72, N = GX * GY, geo = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1);
    geo.index = box.index; geo.setAttribute("position", box.attributes.position); geo.setAttribute("normal", box.attributes.normal); geo.instanceCount = N;
    const cell = new Float32Array(N * 2), rnd = new Float32Array(N * 4), clk = new Float32Array(N * 4); { let s = 11; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { cell[i * 2] = i % GX; cell[i * 2 + 1] = i / GX | 0; for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r() } }
    geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 2)); geo.setAttribute("aRand", new THREE.InstancedBufferAttribute(rnd, 4)); const clockA = new THREE.InstancedBufferAttribute(clk, 4); geo.setAttribute("aClock", clockA);
    const ZC = -150, order = [...Array(N).keys()]; { let s = 5; for (let i = N - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1);[order[i], order[j]] = [order[j], order[i]] } }
    let shownTime = "", narrow = false;
    function setClock(now) {   // the cubes spell the real time
        const h = String(now.getHours()).padStart(2, "0"), m = String(now.getMinutes()).padStart(2, "0"), s = h + m + narrow; if (s === shownTime) return; shownTime = s;
        $("#clock").textContent = h + ":" + m;
        const W = narrow ? 84 : 176, H = narrow ? 128 : 66, c = c2(W, H); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = "78px Clock";
        if (narrow) { c.fillText(h, W / 2, 59); c.fillText(m, W / 2, 124) } else c.fillText(h + ":" + m, W / 2, 61);
        const d = c.getImageData(0, 0, W, H).data, on = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 120) on.push([x, y]);
        const k = narrow ? 5.4 / W : 12.6 / W, base = narrow ? 1.1 : 1.5;
        for (let i = 0; i < N; i++) { const o = order[i], p = on[i % on.length], l = i / on.length | 0; clk[o * 4] = (p[0] - W / 2) * k; clk[o * 4 + 1] = base + (H - p[1]) * k; clk[o * 4 + 2] = ZC - l * k; clk[o * 4 + 3] = k }
        clockA.needsUpdate = true;
    }
    const C = { uGrid: U(new THREE.Vector2(GX, GY)), uTime: S.uTime, uQ: U(0), uStorm: U(0), uTunnel: U(0), uClock: U(0), uHole: U(0), uDrift: U(0), uAmp: U(0), uHolePos: S.uPos, uMouseRay: U(v3()), uVP: U(new THREE.Matrix4()), uCam: S.uCam, tThemes: S.tThemes, uDay: S.uDay, uAcc: S.uAcc, uAcc2: S.uAcc2, uInk: U(ink), uFade: U(1), uRise: U(0), uFiles: U(0) };
    const cubes = [0, 1].map(m => { const x = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: cubeV, fragmentShader: cubeF, uniforms: { ...C, uMirror: U(m) }, transparent: !!m, side: THREE.DoubleSide })); x.frustumCulled = false; x.renderOrder = m ? 1 : 2; scene.add(x); return x });

    // the menus, cut out of real screenshots: x, y, width, height of the picture
    const cut = [[.189, 0, .622, .881], [.189, 0, .618, .47], [.283, 0, .433, .170], [.073, 0, .855, .902], [.073, 0, .855, .902]], paneZ = i => -8.9 - 8.44 * i, panels = [];
    panes.forEach((im, i) => {
        const t = new THREE.Texture(im); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true;
        const c = cut[i], w = i === 2 ? 3.1 : i > 2 ? 3.35 : 2.9, h = w * (c[3] * im.height) / (c[2] * im.width);
        for (const m of [0, 1]) {
            const mat = new THREE.ShaderMaterial({ glslVersion: G3, transparent: true, side: THREE.DoubleSide, uniforms: { t: U(t), c: U(new THREE.Vector4(...c)), s: U(new THREE.Vector2(w, h)), a: U(0), uAcc: S.uAcc, uTime: S.uTime, m: U(m) },
                vertexShader: "out vec2 u; out vec3 P; uniform float m,uTime; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); if(m>.5){ p.y=-p.y; p.x+=sin(p.y*7.+uTime*2.)*.04; } P=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
                fragmentShader: "precision highp float; in vec2 u; in vec3 P; out vec4 o; uniform sampler2D t; uniform vec4 c; uniform vec2 s; uniform vec3 uAcc; uniform float a,m; void main(){ if(m>.5&&P.y>0.) discard; vec2 p=abs((u-.5)*s)-s*.5+.13; float d=length(max(p,0.))+min(max(p.x,p.y),0.)-.13, w=fwidth(d); vec3 x=texture(t,vec2(c.x+c.z*u.x,1.-c.y-c.w*(1.-u.y))).rgb; float e=smoothstep(.022,.0,abs(d+.008)); x+=uAcc*e*.75; o=vec4(x,smoothstep(w,-w,d)*a*(m>.5?.3*exp(P.y*.8):1.)); }" });
            const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), mat); g.renderOrder = m ? 3 : 4; g.frustumCulled = false; scene.add(g); panels.push({ g, i, side: i % 2 ? 1 : -1, w, h });
        }
    });

    // ---------- the way through: when, where, what it looks at, how wide ----------
    const way = t => { const x = (t - 6.9) / .75; return -4.6 - 8.44 * (x - .82 * Math.sin(6.2832 * x) / 6.2832) };
    const WAY = [
        [0, 0, .62, 7.4, 0, 1.22, 0, 38], [.9, 0, .55, 5.4, 0, 1.2, 0, 40], [1.5, 2.7, .34, 4.5, -.3, 2.0, -2, 52], [2.1, .7, .8, 6.2, 0, 1.8, 0, 46], [2.75, 0, 2.0, 6.9, 0, 2.2, 0, 42], [3.35, 0, 2.3, 6.1, 0, 2.3, 0, 42],
        [3.95, -3.5, 2.9, 4.9, -.1, 2.2, 0, 44], [4.6, .4, .9, 5.3, 0, 2.3, 0, 48], [5.2, 3.2, 3.3, 4.8, 0, 2.2, 0, 46], [5.65, .6, 2.5, 5.2, 0, 2.4, -2, 52], [6.4, 0, 2.5, way(6.4), 0, 2.5, way(6.4) - 10, 56],
        // slow at each menu, fast in between
        ...Array.from({ length: 27 }, (_, i) => { const t = 6.55 + i * .14, z = way(t); return [t, 0, 2.5, z, 0, 2.5, z - 10, 52] }),
        [10.5, 0, 2.9, -47, 0, 3, -57, 64], [11.2, 0, 3, -68, 0, 3, -76, 82], [12.1, 0, 3, -104, 0, 3, -112, 82], [12.7, 0, 2.6, -124, 0, 3.6, -140, 64], [13.4, -3.4, 1.7, -134, 0, 3.4, ZC, 46], [14.4, 1.6, .9, -134.6, 0, 3.5, ZC, 46], [15.2, 0, 1.3, -133, 0, 3.5, ZC, 46], [16.2, 0, .62, -143.2, 0, 1.35, ZC, 42], [17, 0, .60, -143.6, 0, 1.0, ZC, 40]];
    // in front of the wall while it's Lumen Files: along it, into the Pictures folder, and out again
    const seeFiles = x => { const s = at(HOLD[1].at); return at(x, [[0, ...s], [.17, -2.5, 1.6, 5.1, -.1, 1.85, 0, 48], [.38, -.5, 2.6, 5.2, .15, 1.9, 0, 48], [.53, 2.15, 2.82, 1.75, 2.3, 2.86, 0, 44], [.6, 1.9, 2.75, 2.3, 1.6, 2.6, 0, 46], [.72, -.4, 2.3, 5.5, 0, 1.95, 0, 47], [.86, 2.3, 3.1, 5.0, .05, 1.8, 0, 48], [1, ...s]]) };
    function at(t, KEYS = WAY) {
        let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
        const a = KEYS[i], b = KEYS[i + 1], p = KEYS[i - 1] || a, n = KEYS[i + 2] || b, h = b[0] - a[0], k = clamp((t - a[0]) / h), k2 = k * k, k3 = k2 * k, r = [];
        for (let j = 1; j < 8; j++) { const m0 = p === a ? 0 : (b[j] - p[j]) / (b[0] - p[0]) * h, m1 = n === b ? 0 : (n[j] - a[j]) / (n[0] - a[0]) * h; r.push((2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[j] + (k3 - k2) * m1) }
        return r;
    }
    const bend = z => { const w = seg(-z, 40, 60) * (1 - seg(-z, 104, 126)); return [Math.sin((z + 46) * .085) * 3.2 * w, (Math.cos((z + 46) * .066) * 1.5 - 1) * w] };

    // ---------- the picture ----------
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.has("aa") ? +q.get("aa") : small ? 0 : 4 }), comp = new EffectComposer(gl, target);
    comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .55, .75, .72); comp.addPass(bloom);
    const post = new ShaderPass(new THREE.ShaderMaterial({ glslVersion: G3, vertexShader: "out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: postF, uniforms: { tDiffuse: U(null), uSpeed: U(0), uTime: S.uTime, uFlash: U(0), uDay: S.uDay, uPull: U(0), uHoleS: U(new THREE.Vector2(.5, .5)), uAcc: S.uAcc, uAspect: U(1) } })); comp.addPass(post);
    const P = post.material.uniforms; let before = 0, stuck = false, ratio = Math.min(devicePixelRatio, phone ? 1.25 : small ? .8 : 1.5), top = ratio;
    function size() {
        const w = innerWidth, h = canvas.clientHeight || innerHeight; lastW = w; gl.setPixelRatio(ratio); gl.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); bloom.setSize(w * ratio / (small ? 3 : 2), h * ratio / (small ? 3 : 2)); cam.aspect = w / h; P.uAspect.value = w / h; narrow = w / h < .9;
        if (h === lastH) return; const k = scrollY / Math.max(1, range); range = END * STEP * h; track.style.height = range + h + "px"; if (lastH) scrollTo(0, k * range); lastH = h;
    }
    const track = $("#track"); let lastH = 0, lastW = 0, range = 0; size();
    // a phone's address bar comes and goes while scrolling: that isn't a new size
    addEventListener("resize", () => { if (innerWidth !== lastW || canvas.clientHeight !== lastH) size() });

    // ---------- the words ----------
    const says = $$(".say").map(e => {
        const chars = []; (function split(n) { for (const c of [...n.childNodes]) if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const w of c.data.split(/(\s+)/)) { if (!w.trim()) { f.append(w ? " " : ""); continue } const W = document.createElement("span"); W.className = "w"; if (n.closest("h2")) for (const x of w) { const s = document.createElement("span"); s.className = "ch"; s.textContent = x; W.append(s); chars.push(s) } else { W.textContent = w; W.classList.add("ch"); chars.push(W) } f.append(W) } c.replaceWith(f) } else if (c.nodeType === 1) split(c) })(e);
        const h = e.dataset.hold; return { e, chars, a: h ? inHold(+h, +e.dataset.a) : toU(+e.dataset.a), b: h ? inHold(+h, +e.dataset.b) : toU(+e.dataset.b), first: e.dataset.in === "0", on: null };
    });
    const themeName = $("#theme"); let named = 0;
    function speak(t) {
        for (const s of says) {
            const L = Math.min(.28, (s.b - s.a) * .35), on = t > s.a - .001 && t < s.b; if (on !== s.on) { s.e.style.visibility = on ? "visible" : "hidden"; s.on = on } if (!on) continue;
            const i0 = s.first ? 1 : (t - s.a) / L, o0 = (s.b - t) / L, n = s.chars.length;
            s.chars.forEach((c, i) => { const d = i / n, a = clamp(i0 * 1.8 - d * .8), b = clamp(o0 * 1.8 - (1 - d) * .8), x = 1 - (1 - a) ** 3, y = 1 - (1 - b) ** 3; c.style.opacity = Math.min(x, y); c.style.transform = `translate3d(0,${(1 - x) * 70 - (1 - y) * 70}%,0) rotate(${(1 - x) * 9 - (1 - y) * 9}deg)` });
        }
    }
    const parts = [["Start", 0], ["Desktop", inHold(0, .4)], ["Themes", toU(4.3)], ["Files", inHold(1, .28)], ["Island", toU(6.9)], ["Colours", toU(11.4)], ["Day", toU(13.65)], ["Night", toU(14.8)], ["Get it", END]], nav = $("#isle nav"), name = $("#name"); let part = -1;
    const go = u => scrollTo({ top: u / END * range, behavior: "smooth" }), slug = n => "#" + n.toLowerCase().replace(" ", "-");
    const jump = u => { scrollTo({ top: u / END * range, behavior: "instant" }); T = G = Math.max(0, u - .9) };   // right there, and land the last bit
    parts.forEach(([n, t]) => { const a = document.createElement("a"); a.href = slug(n); a.setAttribute("aria-label", n); a.onclick = e => { e.preventDefault(); go(t) }; nav.append(a) });

    // ---------- every frame ----------
    const mouse = { x: 0, y: 0, sx: 0, sy: 0, on: 0 }, ray = new THREE.Raycaster(), m2 = new THREE.Vector2(), tmp = v3(), hit = v3(), look = v3();
    addEventListener("pointermove", e => { if (e.pointerType === "touch") return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; mouse.on = 1 });
    let toCopy = false; let T = q.has("t") ? +q.get("t") : clamp(scrollY / range) * END, G = T, fixed = q.has("t"), last = 0, speed = 0, clock = 0, slow = 0, mean = 0, dayNow = -1;
    const off = (q.get("off") || "").split(",").filter(Boolean), set = {}, css = (k, v) => { if (set[k] !== v) { set[k] = v; document.documentElement.style.setProperty(k, v) } };
    const part0 = parts.find(p => slug(p[0]) === location.hash); if (part0 && part0[1] && !fixed) jump(part0[1]);
    $("#skip").onclick = e => { e.preventDefault(); fixed = false; jump(END); toCopy = true };
    window.lumen = { at: toU, hold: inHold, video, go: t => { T = G = t; fixed = true }, free: () => fixed = false, get t() { return T }, ms: [] };
    function frame(now) {
        requestAnimationFrame(frame);
        const gap = now - last; last = now; const dt = Math.min(gap / 1000, .05); if (window.lumen.ms.length < 3000) window.lumen.ms.push(gap);
        // a slower computer gets fewer dots, not fewer frames
        if (gap < 200 && !document.hidden) { mean = mean ? mean + (gap - mean) * .03 : gap; slow = gap > 24 ? slow + 1 : Math.max(0, slow - .5); if (slow > 50 && !stuck && !q.has("keep")) { slow = 0; if (before && mean > before * .93) { ratio = Math.min(top, ratio / .82); stuck = true } else if (ratio > .6) { before = mean; ratio = Math.max(.55, ratio * .82) } else stuck = true; size() } }
        clock += dt; const was = T; if (!fixed) { const goal = clamp(scrollY / range) * END; G += (goal - G) * (1 - Math.exp(-dt * 15)); T += (G - T) * (1 - Math.exp(-dt * 11)) }      // twice, so a click of the wheel starts softly too
        const t = clockAt(T), hv = held(0, T), hf = held(1, T); speed += (clamp((T - was) / Math.max(dt, .001) * .34, -1, 1) - speed) * (1 - Math.exp(-dt * 8)); setClock(new Date());
        S.uTime.value = clock + 20;

        // colours follow the theme that's on the wall
        const Q = lin(t, 3.62, 5.25) * 5.72, Q2 = t > 10.4 ? lin(t, 10.9, 12.5) * 5.72 : Q, wave = Math.max(0, Q2 - .26), theme = clamp(Math.floor(wave) + seg(wave % 1, 0, .4), 0, 5), i = Math.min(4, Math.floor(theme)), f = theme - i, home = Math.max(seg(t, 5.6, 6.3) * (t < 10.4), seg(t, 12.5, 13));
        acc.lerpColors(THEMES[i].a, THEMES[i + 1].a, f).lerp(THEMES[0].a, home); acc2.lerpColors(THEMES[i].b, THEMES[i + 1].b, f).lerp(THEMES[0].b, home);
        const F = lin(hf, 0, .15) + lin(hf, .46, .6) + lin(hf, .72, .86); C.uRise.value = .2 * seg(hf, .08, .2) * (1 - seg(t, 5.45, 5.7));
        C.uQ.value = t > 10.4 ? Q2 : Q * (1 - seg(t, 5.9, 6.4)); C.uFiles.value = t > 10.4 ? 0 : F * (1 - seg(t, 5.9, 6.4));
        const nm = Math.round(theme); if (nm !== named) { named = nm; const s = says[2]; themeName.innerHTML = ""; s.chars = [...THEMES[nm].n].map(x => { const e = document.createElement("span"); e.className = "ch"; e.textContent = x === " " ? "\u00a0" : x; themeName.append(e); return e }) }

        // the pill, and the screen it turns into
        const un = seg(t, 2.12, 2.85), un2 = seg(t, 2.3, 3.0), back = seg(t, 15.55, 16.2), fin = t > 14, breathe = Math.sin(clock * 1.6) * .012;
        S.uPill.value = fin ? back : t < 3.6 ? 1 : 0;
        S.uPos.value.set(0, fin ? 1.1 : mix(1.1, 2.3, un), fin ? ZC : 0);
        S.uHalf.value.set(fin ? .85 * (.5 + .5 * back) + breathe : mix(.85 + breathe + seg(t, .8, 1.2) * .15, 3.2, un), fin ? .2 * (.5 + .5 * back) : mix(.2, 1.8, un2), fin ? .2 : mix(.2, .025, un2)); S.uRound.value = fin ? .2 * (.5 + .5 * back) : mix(.2, .11, un2);
        // the recording plays while it's in view, from the start each time
        const see = hv > 0 && hv < 1; if (see !== playing && video.src) { playing = see; if (see) { video.currentTime = 0; video.play().catch(() => {}) } else video.pause() }
        film += ((see && video.readyState > 1 && video.currentTime > 0 ? 1 : 0) - film) * (1 - Math.exp(-dt * 7)); S.uVid.value = film < .01 ? 0 : film * seg(hv, 0, .06) * (1 - seg(hv, .93, .98)); S.tVideo.value = S.uVid.value ? vt : blank;
        S.uFace.value = fin ? 0 : seg(t, 2.35, 2.9);
        S.uCore.value = fin ? back * (.72 + .08 * Math.sin(clock * 1.6)) + Math.sin(3.1416 * lin(t, 15.7, 16.5)) * .9 : (.58 + .2 * seg(t, 0, .85) + .05 * Math.sin(clock * 1.6) + .8 * Math.exp(-(((t - 1.08) / .16) ** 2))) * (1 - un2);
        S.uShock.value = fin ? lin(t, 16.05, 17) * 16 : lin(t, 1.0, 2.1) * 17; S.uShockA.value = fin ? Math.sin(3.1416 * lin(t, 16.05, 17)) * .5 : Math.sin(3.1416 * Math.sqrt(lin(t, 1.0, 2.1))) * .8;
        S.uAurora.value = seg(t, 1.0, 1.5) * (1 + .7 * Math.exp(-(((t - 1.3) / .22) ** 2))); S.uReveal.value = t < 2.4 ? .05 + lin(t, 1.0, 2.0) ** 1.6 * 9 : 9;
        S.uWord.value = fin ? seg(t, 16.0, 16.6) : 1 - seg(t, 2.2, 2.7); S.uWordY.value = fin ? mix(-1.2, 1.75, seg(t, 16.0, 16.8)) : mix(1.75, -1.9, seg(t, 2.05, 2.75));
        const d = lin(t, 12.55, 14.45); S.uDay.value = seg(t, 12.5, 13.05) * (1 - seg(t, 14.05, 14.55)); S.uDusk.value = clamp(1 - Math.sin(3.1416 * d) * 1.5); { const a = mix(-.62, .62, d); S.uSun.value.set(Math.sin(a), Math.sin(3.1416 * d) * .52 + .01, -1).normalize() }
        S.uDim.value = 1 - .93 * seg(t, 10.45, 10.9) * (1 - seg(t, 12.2, 12.65));

        // the cubes
        const show = t >= 3.35 && t < 16.4; cubes[0].visible = show; cubes[1].visible = show && !(t > 10.9 && t < 12.6);
        C.uStorm.value = lin(t, 5.45, 6.5); C.uTunnel.value = lin(t, 10.1, 11.0); C.uClock.value = lin(t, 12.3, 13.3); C.uHole.value = lin(t, 15.3, 16.25); C.uDrift.value = t * .5; C.uAmp.value = seg(t, 5.2, 5.5) * (1 - seg(hf, 0, .08) * (1 - seg(hf, .94, 1)));
        ink.setRGB(.06, .09, .17).lerp(tmp2.copy(acc).multiplyScalar(1.12), 1 - S.uDay.value);

        // the camera
        const k = hf > 0 && hf < 1 ? seeFiles(hf) : at(t), near1 = seg(hv, 0, .28) * (1 - seg(hv, .78, 1)); k[1] += .5 * near1; k[4] += .52 * near1; k[2] -= 1.5 * near1; const wide = Math.max(1, 1.45 / cam.aspect), b = bend(k[2]), bl = bend(k[5]); mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));
        cam.position.set(k[0] + b[0] + mouse.sx * .28, Math.max(.16, k[1] + b[1] + mouse.sy * .16), k[2]); look.set(k[3] + bl[0], k[4] + bl[1], k[5]);
        cam.up.set(Math.sin((bl[0] - b[0]) * .10 + speed * .05 + (t > 10.4 && t < 12.7 ? Math.sin((t - 10.4) / 2.3 * 6.283) * .5 : 0)), 1, 0).normalize(); cam.lookAt(look);
        cam.fov = clamp(2 * Math.atan(Math.tan((k[6] + Math.abs(speed) * 9) * Math.PI / 360) * Math.min(wide, t < 3.4 || t > 15.4 ? 3.1 : 2.3)) * 57.2958, 20, 120); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const e = cam.matrixWorld.elements; S.uRight.value.set(e[0], e[1], e[2]); S.uUp.value.set(e[4], e[5], e[6]); S.uFwd.value.set(-e[8], -e[9], -e[10]); const th = Math.tan(cam.fov * Math.PI / 360); S.uTan.value.set(th * cam.aspect, th);
        C.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
        // the mouse makes rings on the water and pushes the wall
        ray.setFromCamera(m2.set(mouse.x, mouse.y), cam); const r = ray.ray, down = r.direction.y < -.02; if (down) { hit.copy(r.origin).addScaledVector(r.direction, -r.origin.y / r.direction.y); S.uMouse.value.x += (hit.x - S.uMouse.value.x) * .2; S.uMouse.value.y += (hit.z - S.uMouse.value.y) * .2 } S.uMouse.value.z += ((down ? mouse.on : 0) - S.uMouse.value.z) * .06;
        if (t < 6 && r.direction.z < 0) { const z = -r.origin.z / r.direction.z; C.uMouseRay.value.set(r.origin.x + r.direction.x * z, r.origin.y + r.direction.y * z, mouse.on) } else C.uMouseRay.value.z = 0;

        for (const p of panels) { const z = paneZ(p.i), far = cam.position.z - z, a = seg(-far, -15, -9) * seg(far, .5, 1.4) * (t > 5.9 ? 1 : 0) * seg(t, 5.9, 6.4), near = seg(-far, -5, -.5); p.g.visible = a > .003; if (!p.g.visible) continue;
            p.g.material.uniforms.a.value = a; const x = narrow ? 0 : 1.62, inn = 1 - seg(-far, -15, -5.5); p.g.position.set(p.side * (x + near * 1.6 + inn * 5), (narrow ? 3.0 : 2.5) + Math.sin(clock * .9 + p.i) * .05 + inn * 1.5, z); p.g.rotation.set(Math.sin(clock * .7 + p.i) * .03, -p.side * (.34 + inn * 1.6 + near * .5) * (narrow ? .3 : 1), p.side * inn * .5) }

        P.uSpeed.value = speed; P.uFlash.value = .55 * Math.exp(-(((t - 1.1) / .05) ** 2)) + .5 * Math.exp(-(((t - 16.12) / .06) ** 2)) + .35 * Math.exp(-(((t - 12.55) / .08) ** 2)); P.uPull.value = Math.sin(3.1416 * lin(t, 15.2, 16.3)) * .9 + Math.exp(-(((t - 1.0) / .12) ** 2)) * .35;
        tmp.copy(S.uPos.value).project(cam); P.uHoleS.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); bloom.strength = mix(.34, .06, S.uDay.value); bloom.threshold = mix(.78, .97, S.uDay.value);
        if (S.uAurora.value > .003 && S.uDay.value < .99 && S.uDim.value > .1) { S.tAurora.value = null; gl.setRenderTarget(aur); gl.render(aurS, cam); gl.setRenderTarget(null); S.tAurora.value = aur.texture }
        for (const n of off) if (n === "cubes") cubes.forEach(c => c.visible = false); else if (n === "sky") sky.visible = false; else if (n === "bloom") bloom.enabled = false;
        comp.render(dt);

        speak(T); css("--acc", "#" + acc.getHexString(THREE.LinearSRGBColorSpace)); const dn = S.uDay.value > .5 ? 1 : 0; if (dn !== dayNow) { dayNow = dn; css("--ink", dn ? "#0e1a33" : "#fff") }
        let pi = 0; parts.forEach((p, i) => { if (T > p[1] - .45) pi = i }); if (pi !== part) { part = pi;[...nav.children].forEach((a, i) => a.classList.toggle("on", i === pi)); name.textContent = parts[pi][0]; name.style.width = "auto"; const w = name.offsetWidth; name.style.width = (set.w || 0) + "px"; name.offsetWidth; name.style.width = w + "px"; set.w = w }
        document.documentElement.classList.toggle("moved", T > .3); $("#hint").style.opacity = .7 * (1 - lin(t, .02, .2)); const en = seg(t, 16.45, 16.95), E = $("#end"); $("#skip").classList.toggle("gone", T > END - 1.2); if (toCopy && E.style.visibility === "visible") { toCopy = false; $("#end .copy").focus({ preventScroll: true }) } E.style.visibility = en > .01 ? "visible" : "hidden"; E.style.opacity = en; E.style.transform = `translateY(${(1 - en) * 60}px)`;
    }
    const tmp2 = new THREE.Color();
    // everything is drawn once before the first scroll. Otherwise the page stops for a moment when something is new
    for (const x of [themes, word, noise, blank, ...panels.map(p => p.g.material.uniforms.t.value)]) gl.initTexture(x);
    cubes.forEach(c => c.visible = true); panels.forEach(p => p.g.visible = true); cam.position.z = 9; cam.updateMatrixWorld(); comp.render(.016); gl.setRenderTarget(aur); gl.render(aurS, cam); gl.setRenderTarget(null);
    requestAnimationFrame(x => { last = x; frame(x) });
    canvas.addEventListener("webglcontextlost", () => flat("the graphics card stopped"));
}
for (const b of $$(".copy")) b.onclick = async () => {
    const code = b.parentElement.querySelector("code"), text = code.textContent; let ok = true;
    try { await navigator.clipboard.writeText(text) } catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok = document.execCommand("copy") }
    b.textContent = ok ? "Copied" : "Press Ctrl+C"; clearTimeout(b.t); b.t = setTimeout(() => b.textContent = "Copy", 2000);
};
start().catch(flat);
