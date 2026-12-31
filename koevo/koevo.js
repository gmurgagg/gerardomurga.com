// The creatures of Koevo in 3D. creatures.json holds bodies saved in the game, cell by cell: here every cell becomes a solid.
// They hang at a place on the page and swim from it as the page scrolls.
import * as THREE from "three";

const [MOUTH, LEAF, MOTOR, JAW, EYE, MUSCLE, BODY, BRAIN] = [0, 1, 2, 3, 4, 5, 6, 7];
const SKIN = ["#9cc6b2", "#94b965", "#cd9762", "#b04c45", "#ab9ec0", "#c98384", "#cbbfa8", "#7d94b8"];
const BONE = new THREE.Color("#fbf3de"), MAW = "#4a1228", CALM = matchMedia("(prefers-reduced-motion: reduce)");

// Where each one swims. at: section, place in it (0 to 1). r: its radius in pixels. swim: how far it goes, in parts of the
// window, while its place crosses the screen; it looks that way. phone: place and radius on narrow screens, or nothing.
const CAST = [
  { who: "MonsterMM2",     at: ["top", .15, .27],      r: 185, swim: [.10, .05],   phone: [.27, .15, 82] },
  { who: "BigDino10",      at: ["top", .86, .24],      r: 135, swim: [-.13, .04],  phone: [.80, .24, 58] },
  { who: "SunLotus",       at: ["top", .13, .80],      r: 125, swim: [.02, -.08],  phone: [.20, .86, 62], spin: 1 },
  { who: "SkyTurtle",      at: ["top", .86, .79],      r: 150, swim: [-.08, -.09], phone: [.78, .87, 74] },
  { who: "CowWithEyes",    at: ["top", .34, .90],      r: 48,  swim: [.12, -.03] },
  { who: "leafy",          at: ["top", .67, .10],      r: 20,  swim: [.02, .05],   phone: [.55, .09, 12], spin: 1 },

  { who: "EyedCowBlooms2", at: ["evolve", .60, .30],   r: 84,  swim: [.10, -.07],  phone: [.28, .60, 58] },
  { who: "CowWithEyes",    at: ["evolve", .80, .46],   r: 98,  swim: [-.12, .08],  phone: [.72, .70, 68] },
  { who: "firstPrey1",     at: ["evolve", .62, .70],   r: 90,  swim: [.13, .05],   phone: [.30, .84, 58] },
  { who: "leafy",          at: ["evolve", .73, .22],   r: 24,  swim: [-.03, .06],  phone: [.60, .56, 16], spin: 1 },
  { who: "leafy",          at: ["evolve", .90, .72],   r: 32,  swim: [.02, -.07],  phone: [.86, .88, 20], spin: 1 },

  { who: "MonsterMM2",     at: ["control", .27, .46],  r: 290, swim: [.13, -.05],  phone: [.46, .72, 150] },
  { who: "CowWithEyes",    at: ["control", .53, .24],  r: 50,  swim: [.11, -.09],  phone: [.86, .54, 34], scared: 1 },

  { who: "BigDino10",      at: ["play", .68, .52],     r: 230, swim: [.13, .09],   phone: [.40, .68, 122] },
  { who: "EyedCowBlooms2", at: ["play", .90, .78],     r: 54,  swim: [.10, .10],   phone: [.82, .87, 38], scared: 1 },
  { who: "leafy",          at: ["play", .56, .20],     r: 26,  swim: [.03, .07],   spin: 1 },

  { who: "StormManta",     at: ["download", .16, .34], r: 190, swim: [.12, -.07],  phone: [.30, .20, 98] },
  { who: "SunLotus",       at: ["download", .86, .30], r: 115, swim: [-.03, .08],  phone: [.80, .82, 66], spin: 1 },
  { who: "SkyTurtle",      at: ["download", .83, .80], r: 125, swim: [-.13, -.05] },
  { who: "Fishcobra",      at: ["download", .22, .80], r: 165, swim: [.15, .02],   phone: [.28, .84, 88] },
];

// ---------------------------------------------------------------- skins
function picture(w, h, paint) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const bricks = picture(128, 128, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#857b70"; for (const y of [0, 64]) { g.fillRect(0, y, w, 7); g.fillRect(y ? 64 : 0, y, 7, 64); } });
const fibres = picture(16, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#cfa9ab"; g.fillRect(0, 0, w, 26); });
const folds = picture(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8c93ab"; g.lineWidth = 13;
  for (let i = -1; i < 6; i++) { g.beginPath(); for (let x = -8; x <= w + 8; x += 4) g.lineTo(x, i * 51.2 + 22 + 15 * Math.sin(x / w * Math.PI * 4 + i * 2.2)); g.stroke(); } });
const IRIS = ["#5b9cc4", "#d08a45", "#6fa67a", "#9379bd"].map(c => picture(4, 512, (g, w, h) => {   // from the middle of the pupil at the top to the back of the eye
  for (const [col, to] of [["#f6f2e8", 1], ["#1a1730", .245], [c, .225], ["#141226", .13]]) { g.fillStyle = col; g.fillRect(0, 0, w, h * to); } }));
for (const t of IRIS) t.wrapT = THREE.ClampToEdgeWrapping;

const made = new Map();
function flesh(color, map = null, shell = 0) {                 // soft skin that glows a little at the rim; a thick shell is dark there instead
  const key = color + (map ? map.id : "") + (shell > .5); if (made.has(key)) return made.get(key);
  const m = new THREE.MeshStandardMaterial({ color, map, roughness: .5, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
    float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
    outgoingLight ${shell > .5 ? "*= 1. - .55 * smoothstep(.10, .34, rim)" : "+= diffuseColor.rgb * rim * .35"};
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => "flesh" + (shell > .5); made.set(key, m); return m; }

// ---------------------------------------------------------------- solids
// A cell is the hull of two balls, ra at x = 0 and rb at x = len. half: only one side of it, closed with a flat face (for jaws).
function hull(ra, rb, len, { tip = 9, period = 1, half = 0 } = {}) {
  const line = [], turn = len > 1e-3 ? Math.acos(Math.max(-1, Math.min(1, (ra - rb) / len))) : Math.PI / 2, N = 12;
  for (let i = 0; i <= N; i++) { const t = Math.PI + (turn - Math.PI) * i / N; line.push([ra * Math.cos(t), ra * Math.sin(t)]); }
  for (let i = 1; i < 6; i++) { const u = i / 6, r = ra + (rb - ra) * u; line.push([len * u + r * Math.cos(turn), r * Math.sin(turn)]); }
  for (let i = 0; i <= N; i++) { const t = turn * (1 - i / N); line.push([len + rb * Math.cos(t), rb * Math.sin(t)]); }
  const M = half ? 18 : 28, pos = [], uv = [], col = [], idx = [], around = Math.max(1, Math.round(6.283 * Math.max(ra, rb) / period / 1.6)), from = half ? -Math.PI / 2 : 0, span = half ? Math.PI : 2 * Math.PI;
  for (const [x, r] of line) for (let j = 0; j <= M; j++) { const a = from + span * j / M; pos.push(x, r * Math.cos(a) * (half || 1), r * Math.sin(a)); uv.push(j / M * around, x / period);
    const bare = x > tip ? 1 : 0; col.push(1 + bare * .25, 1 + bare * .27, 1 + bare * .32); }
  for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; (half < 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (!half) { const n = g.attributes.normal; for (let i = 0; i < line.length; i++) { const a = i * (M + 1), b = a + M, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }   // no seam
  if (half) { const s = new THREE.Shape(line.map(([x, r]) => new THREE.Vector2(x, r)).concat([...line].reverse().map(([x, r]) => new THREE.Vector2(x, -r)))); g.userData.face = new THREE.ShapeGeometry(s).rotateX(Math.PI / 2); }
  return g; }

const RINGS = 18, SIDES = 8;
function tail(length, thick) {
  const g = new THREE.BufferGeometry(), idx = []; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((RINGS + 1) * SIDES * 3), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array((RINGS + 1) * SIDES * 3).fill(1), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((RINGS + 1) * SIDES * 2), 2));
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES; idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); } g.setIndex(idx);
  const mesh = new THREE.Mesh(g, flesh(SKIN[MOTOR])); mesh.frustumCulled = false;
  mesh.userData.wave = beat => { const p = g.attributes.position; for (let i = 0; i <= RINGS; i++) { const u = i / RINGS, r = thick * (1 - .85 * u), y = (.05 + .19 * u) * u * length * Math.sin(beat - u * 6), z = .06 * u * length * Math.cos(beat * .7 - u * 4);
    for (let j = 0; j < SIDES; j++) { const a = j / SIDES * 6.2832; p.setXYZ(i * SIDES + j, u * length, y + r * Math.cos(a), z + r * Math.sin(a)); } } p.needsUpdate = true; g.computeVertexNormals(); };
  mesh.userData.wave(0); return mesh; }

// ---------------------------------------------------------------- bodies
function build(plan, seed) {
  const body = new THREE.Group(), nodes = [], tails = [], eyes = [], jaws = [];
  plan.p.forEach((q, i) => {
    const [type, parent, nose0, ax, ay0, ra, bx, by0, rb, gx, gy0, above, joint, shell, firm, point, motor, sees, head, jaw] = q, ay = -ay0, by = -by0, gy = -gy0, nose = -nose0;   // the game's y runs down, here it runs up
    const up = parent < 0 ? null : nodes[parent], node = new THREE.Group(), z = above === 1 ? .62 * (plan.p[parent][18] + head) : 0;   // eyes sit on top
    node.userData = { gx, gy, z, loose: joint || (up && plan.p[parent][12]) ? 1 : 0, deep: up ? up.userData.deep + 1 : 0 };
    if (up) { node.position.set(gx - up.userData.gx, gy - up.userData.gy, z - up.userData.z); up.add(node); } else { node.position.set(gx, gy, 0); body.add(node); }
    const len = Math.hypot(bx - ax, by - ay), dir = len > .02 ? Math.atan2(by - ay, bx - ax) : nose, cell = new THREE.Group(); cell.position.set(ax - gx, ay - gy, 0); cell.rotation.z = dir; node.add(cell);
    const spike = point >= .35, map = joint ? fibres : type === BRAIN ? folds : type === BODY && firm > .1 ? bricks : null, period = joint ? Math.max(.34, ra * .5) : type === BRAIN ? ra * 1.6 : Math.max(.7, Math.min(1.5, ra * 1.05));
    if (jaw && head > .7) for (const side of [1, -1]) {        // two halves that open like pincers
      const g = hull(ra, rb, len, { half: side }), hinge = new THREE.Group(), half = new THREE.Mesh(g, flesh(SKIN[JAW], null, shell)), face = new THREE.Mesh(g.userData.face, flesh(MAW)); if (!face.geometry.attributes.color) face.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(face.geometry.attributes.position.count * 3).fill(1), 3));
      hinge.position.x = -ra * .55; half.position.x = face.position.x = ra * .55; hinge.add(half, face); cell.add(hinge); jaws.push([hinge, side]); }
    else cell.add(new THREE.Mesh(hull(ra, rb, len, { tip: spike ? len * (.72 - .3 * point) : 9e9, period }), flesh(SKIN[type], map, shell)));
    if (up) { const w = .6 * Math.min(head, plan.p[parent][18]), neck = new THREE.Mesh(hull(w, w, 0), flesh(SKIN[plan.p[parent][0]])); neck.position.z = -z * .5; node.add(neck); }
    if (motor > .2) { const r = Math.max(ra, rb), t = tail(r * (1 + 2 * motor), r * .24), far = i ? Math.max(Math.cos(nose - dir) * len, 0) : 0, away = i ? 0 : Math.PI;
      t.position.set((i ? len + rb * .8 : -ra * .8), 0, 0); t.rotation.z = away; cell.add(t); tails.push([t, i * 1.7]); }
    if (sees > .2) {
      const R = head * .78, ball = new THREE.Mesh(EYEBALL, eyeSkin(seed)), glint = new THREE.Mesh(EYEBALL, GLINT), eye = new THREE.Group(); ball.scale.setScalar(R); glint.scale.setScalar(R * .17); eye.add(ball, glint);
      eye.position.set((ax + bx) / 2 - gx, (ay + by) / 2 - gy, head * .52); node.add(eye); eyes.push([eye, ball, glint, R]); }
    nodes.push(node);
  });
  return { body, nodes, tails, eyes, jaws }; }
const EYEBALL = new THREE.SphereGeometry(1, 32, 32), GLINT = new THREE.MeshBasicMaterial({ color: "#fff" }), eyeSkins = [];
function eyeSkin(seed) { const i = seed % IRIS.length; return eyeSkins[i] ??= new THREE.MeshStandardMaterial({ map: IRIS[i], roughness: .22 }); }

// ---------------------------------------------------------------- the water
async function start() {
  const plans = await (await fetch(new URL("creatures.json", import.meta.url))).json(), canvas = document.getElementById("water");
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }), scene = new THREE.Scene(), FOV = 28, cam = new THREE.PerspectiveCamera(FOV, 1, 100, 9000);
  scene.add(new THREE.HemisphereLight("#d8f2ec", "#2b4664", 1.9)); const sun = new THREE.DirectionalLight("#fff3dc", 2.5); sun.position.set(-.5, 1, .9); const back = new THREE.DirectionalLight("#6fc3c0", 1.3); back.position.set(.8, -.5, -.6); scene.add(sun, back);
  let W = 1, H = 1, phone = false; const mouse = { x: 0, y: 0, at: -1e9 };

  const all = CAST.map((c, i) => { const plan = plans[c.who], b = build(plan, i * 7 + 1), holder = new THREE.Group(), lean = new THREE.Group(); lean.add(b.body); holder.add(lean); scene.add(holder);
    return { ...c, ...b, plan, holder, lean, home: document.getElementById(c.at[0]), at0: null, way: Math.atan2(-c.swim[1], c.swim[0]), face: null, seed: i * 2.4, beat: i * 2, px: null, py: null }; });

  function measure() {
    W = document.documentElement.clientWidth; H = innerHeight; phone = W <= 760; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(FOV * Math.PI / 360); cam.updateProjectionMatrix();   // one unit is one pixel
    const s = phone ? 1 : Math.max(.62, Math.min(1.25, W / 1440, H / 780));
    for (const a of all) { const b = a.home.getBoundingClientRect(), p = phone ? a.phone : [a.at[1], a.at[2], a.r]; a.at0 = p ? [p[0] * W, b.top + scrollY + p[1] * b.height] : null; if (p) a.holder.scale.setScalar(p[2] * (phone ? Math.min(1.3, W / 390) : s) / a.plan.r); a.size = p ? p[2] * (phone ? 1.3 : s) : 0; } }

  let glide = scrollY, before = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - before) / 1000), calm = CALM.matches, t = calm ? 2 : now / 1000; before = now;
    const old = glide; glide = calm ? scrollY : glide + (scrollY - glide) * (1 - Math.exp(-dt * 4.5)); const rush = dt ? Math.min(1, Math.abs(glide - old) / dt / 900) : 0, back = scrollY - glide < -6;
    document.documentElement.style.setProperty("--down", Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - H)).toFixed(4));
    for (const a of all) {
      if (!a.at0) { a.holder.visible = false; continue; }
      const far = calm ? 0 : Math.max(-1.2, Math.min(1.2, (glide - a.at0[1] + H / 2) / H)), idle = calm ? 0 : 1, wide = phone ? 1.3 : 1;
      const x = a.at0[0] + (far * a.swim[0] * wide * W) + idle * 7 * Math.sin(t * .5 + a.seed), y = a.at0[1] - scrollY + far * a.swim[1] * H * 1.3 + idle * 9 * Math.sin(t * .7 + a.seed * 1.7);
      if (!(a.holder.visible = y > -a.size * 1.4 && y < H + a.size * 1.4)) continue;
      a.holder.position.set(x - W / 2, H / 2 - y, 0);
      // it looks where it swims, and turns around when you scroll back up
      let want = a.way + (back && !a.spin ? Math.PI : 0); a.face ??= a.way; let d = (want - a.face) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a.face += d * (1 - Math.exp(-dt * 3.2));
      a.beat += dt * (3 + 13 * rush + (a.scared ? 3 : 0)); const sway = idle * (.10 + .10 * rush);
      a.lean.rotation.set(-.42 + .16 * Math.sin(t * .6 + a.seed) - far * .35, .20 * Math.sin(t * .45 + a.seed * 2) + far * .45, 0);   // leaning over shows that they are solid
      a.body.rotation.z = a.spin ? a.seed + t * .07 * idle + far * 1.1 : a.face + .05 * Math.sin(a.beat * .5) * idle; a.body.rotation.x = 0;
      for (const n of a.nodes) { const u = n.userData; n.rotation.z = (u.loose ? sway : sway * .12) * Math.sin(a.beat * .6 - u.deep * .75); n.rotation.y = (u.loose ? .07 : .01) * idle * Math.sin(a.beat * .43 - u.deep * .6 + 1); }
      for (const [m, off] of a.tails) m.userData.wave(a.beat + off);
      const gape = .05 + (.10 + .16 * rush) * (1 + Math.sin(a.beat * .45)) * idle; for (const [h, side] of a.jaws) h.rotation.z = side * gape;
      if (a.eyes.length) {                                     // they follow the pointer; without one, they look ahead
        a.holder.updateMatrixWorld(true); const near = now - mouse.at < 4000;
        const aim = near ? new THREE.Vector3(mouse.x - W / 2 - a.holder.position.x, H / 2 - mouse.y - a.holder.position.y, 0) : new THREE.Vector3(Math.cos(a.face), Math.sin(a.face), 0).multiplyScalar(200); const l = aim.length() || 1; aim.multiplyScalar(Math.min(1, l / 160) * .62 / l).setZ(.9).normalize();
        const shut = !calm && (t + a.seed * 3) % 5.3 < .13; const q = new THREE.Quaternion();
        for (const [eye, ball, glint, R] of a.eyes) { eye.parent.getWorldQuaternion(q).invert(); const v = aim.clone().applyQuaternion(q); a.gaze ??= new Map(); const g = a.gaze.get(eye) ?? v.clone(); g.lerp(v, 1 - Math.exp(-dt * 9)).normalize(); a.gaze.set(eye, g); ball.quaternion.setFromUnitVectors(UP, g);
          glint.position.copy(new THREE.Vector3(-.26, .30, .92).normalize().applyQuaternion(q)).add(g.clone().multiplyScalar(.35)).normalize().multiplyScalar(R * .97); eye.scale.set(1, 1, shut ? .25 : 1); } }
    }
    gl.render(scene, cam); if (!calm) requestAnimationFrame(frame); }
  const UP = new THREE.Vector3(0, 1, 0);
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); } }, { passive: true });
  const again = () => { measure(); if (CALM.matches) requestAnimationFrame(frame); }; addEventListener("resize", again); new ResizeObserver(again).observe(document.querySelector("main")); addEventListener("scroll", () => { if (CALM.matches) requestAnimationFrame(frame); }, { passive: true }); CALM.addEventListener("change", again);
  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.add("still"));
  measure(); requestAnimationFrame(frame); }
start().catch(e => { console.error(e); document.documentElement.classList.add("still"); });
