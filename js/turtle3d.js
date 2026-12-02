/* VinSubmarine — the 3D mascot turtle (built from the logo) standing in the middle of the home-page hero.
   Built from simple shapes with Three.js (flat logo colours + navy outlines); eyes, mouth and checkmark
   are exact cut-outs from the logo (js/turtle-parts.js).
   If Three.js or WebGL is unavailable, js/main.js falls back to the flat turtle image.

   It stays in place and only does small things: floats up and down, paddles its flippers gently,
   blinks, looks toward the mouse, and swivels its periscope. */
(function () {
  const stage = document.querySelector('.hero__stage');
  if (!stage || !window.THREE) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return; }

  document.documentElement.classList.add('turtle-3d');
  // add ?turtle=still to the URL to freeze it in the logo pose (handy for comparing with the logo)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]turtle=still/.test(location.search);

  /* ---------- Tunables ---------- */
  const SIZE = +(location.search.match(/[?&]turtlesize=([\d.]+)/) || [])[1] || 0.44; // turtle length as a share of the hero width
  const PADDLE = 0.3;         // gentle flipper strokes per second
  const BOB = 0.12;           // how far it floats up and down (share of the turtle's height)
  const HEAD_TO_VIEWER = 0.5; // extra head turn toward the viewer (radians)
  const FACE_VIEWER = 0.45;   // how much the body angles toward the viewer (radians) so the face shows

  /* ---------- Colors (measured from the logo file) ---------- */
  const C = {
    navy: 0x031b52,     // shell + all outlines
    blue: 0x70befc,     // head, flippers, shell rim, plate lines, periscope
    cream: 0xfaf8ef,    // face + belly
    chest: 0xc6e2f3,    // pale chest under the neck
    spot: 0x1a62b4,     // flipper spots
    tongue: 0x4698ee,   // mouth
    lens: 0x5fa6ee,     // periscope glass
    white: 0xffffff,
  };

  /* ---------- Renderer, scene, camera ---------- */
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'turtle-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
  camera.position.set(0, 6, 21.5);   // slightly above, like the logo's 3/4 view
  camera.lookAt(0, 0, 0);
  const DIST = camera.position.length();

  // Flat, logo-like color: lit side = exact logo color, shade side a touch darker
  scene.add(new THREE.AmbientLight(0xffffff, 0.84));
  const sun = new THREE.DirectionalLight(0xffffff, 0.18);
  sun.position.set(2, 8, 10);
  scene.add(sun);
  const ramp = new THREE.DataTexture(new Uint8Array([0, 255]), 2, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp });
  const flat = c => new THREE.MeshBasicMaterial({
    color: c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const M = {
    navy: toon(C.navy), blue: toon(C.blue), cream: toon(C.cream), chest: toon(C.chest), spot: toon(C.spot),
    fNavy: flat(C.navy), fWhite: flat(C.white), fTongue: flat(C.tongue), fLens: flat(C.lens),
    line: new THREE.MeshBasicMaterial({ color: C.blue }), divider: new THREE.MeshBasicMaterial({ color: C.navy }),
  };
  const outlineMat = new THREE.MeshBasicMaterial({ color: C.navy, side: THREE.BackSide });

  // Exact cut-outs from the logo (js/turtle-parts.js): checkmark, eye, mouth
  const PARTS = window.VS_TURTLE_PARTS || {};
  const loader = new THREE.TextureLoader();
  const quad = new THREE.PlaneGeometry(1, 1);
  function logoMat(name) {
    if (!PARTS[name]) return null;
    const tex = loader.load(PARTS[name].src);
    tex.anisotropy = 4;
    return new THREE.MeshBasicMaterial({
      map: tex, transparent: true, alphaTest: 0.08, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
  }
  const T = { tick: logoMat('tick'), eye: logoMat('eye'), mouth: logoMat('mouth') };
  // width / height of each cut-out, so it keeps the logo's proportions
  const aspect = name => PARTS[name] ? PARTS[name].w / PARTS[name].h : 1;

  /* ---------- Model helpers ---------- */
  function part(geo, mat, parent, o) {
    o = o || {};
    const m = new THREE.Mesh(geo, mat);
    if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
    if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
    if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
    if (o.outline !== false) {
      const ol = new THREE.Mesh(geo, outlineMat);
      ol.scale.setScalar(o.outline || 1.07);
      m.add(ol);
    }
    parent.add(m);
    return m;
  }
  const sphere = (seg = 40) => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const cyl = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 32);
  const disc = new THREE.CircleGeometry(1, 40);
  const halfDisc = new THREE.CircleGeometry(1, 40, Math.PI, Math.PI); // flat top, round bottom

  // Ray from the part's centre to the outermost of several ellipsoids (so face details sit on top)
  function hitEllipsoids(dir, ells) {
    const d = new THREE.Vector3().fromArray(dir).normalize();
    let best = null;
    ells.forEach(e => {
      const r = new THREE.Vector3().fromArray(e.r), c = new THREE.Vector3().fromArray(e.c);
      const o = c.clone().negate().divide(r), dd = d.clone().divide(r);
      const a = dd.dot(dd), b = 2 * o.dot(dd), cc = o.dot(o) - 1, D = b * b - 4 * a * cc;
      if (D < 0) return;
      const t = (-b + Math.sqrt(D)) / (2 * a);
      if (!best || t > best.t) {
        const p = d.clone().multiplyScalar(t);
        const n = p.clone().sub(c).divide(r).divide(r).normalize();
        best = { t, p, n };
      }
    });
    return best;
  }
  // Flat drawn detail (eye, mouth, tick...) lying on the surface and kept upright
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  function decal(parent, ells, dir, size, mat, o) {
    o = o || {};
    const h = hitEllipsoids(dir, ells);
    const xA = new THREE.Vector3().crossVectors(WORLD_UP, h.n);
    if (xA.lengthSq() < 1e-4) xA.set(1, 0, 0);
    xA.normalize();
    const yA = new THREE.Vector3().crossVectors(h.n, xA);
    const m = new THREE.Mesh(o.geo || disc, mat);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, h.n));
    m.position.copy(h.p).addScaledVector(h.n, o.lift || 0.012);
    if (o.rot) m.rotateZ(o.rot);
    if (o.offY) m.translateY(o.offY);
    m.scale.set(size[0], size[1], 1);
    parent.add(m);
    return m;
  }

  /* ---------- Build the turtle (faces +X, up +Y) ---------- */
  const turtle = new THREE.Group();
  turtle.rotation.order = 'YZX';
  const body = new THREE.Group();
  turtle.add(body);
  scene.add(turtle);

  /* Shell: tall navy dome, light-blue segmented rim band, light-blue plate lines */
  const SA = 1.55, SB = 1.12, SC = 1.22;
  const BAND = 0.22;   // rim band height as a share of the dome height
  const SHELL = { c: [0, 0, 0], r: [SA, SB, SC] };
  part(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), M.navy, body, { s: [SA, SB, SC], outline: 1.035 });
  const bandTheta = Math.acos(BAND);
  part(new THREE.SphereGeometry(1, 64, 6, 0, Math.PI * 2, bandTheta, Math.PI / 2 - bandTheta),
    M.blue, body, { s: [SA * 1.035, SB, SC * 1.035], outline: 1.03 });
  // belly + pale chest
  part(sphere(), M.cream, body, { p: [0.05, -0.12, 0], s: [1.48, 0.32, 1.12], outline: 1.05 });
  part(sphere(), M.chest, body, { p: [0.95, -0.16, 0], s: [0.75, 0.26, 0.62], outline: false });

  // point on the dome (x,z in shell space), pushed out a little so lines sit on top
  function domePt(x, z) {
    const k = 1 - (x / SA) ** 2 - (z / SC) ** 2;
    const y = SB * Math.sqrt(Math.max(k, BAND * BAND));
    return new THREE.Vector3(x, y, z).multiplyScalar(1.012);
  }
  function shellLine(pts2d) {
    const pts = [];
    for (let i = 0; i < pts2d.length - 1; i++) {
      const [x0, z0] = pts2d[i], [x1, z1] = pts2d[i + 1];
      for (let j = 0; j < 12; j++) { const t = j / 12; pts.push(domePt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)); }
    }
    const last = pts2d[pts2d.length - 1];
    pts.push(domePt(last[0], last[1]));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.032, 6, false), M.line));
  }
  // Plate pattern like the logo: a central plate on top, a ring line around the dome
  // just above the rim band, and lines joining them (each side gets 3 big plates).
  const RING = 0.42; // ring line height as a share of the dome height
  function toRing(x, z) {
    const k = Math.sqrt(1 - RING * RING) / Math.sqrt((x / SA) ** 2 + (z / SC) ** 2);
    return [x * k, z * k];
  }
  shellLine([[-0.95, 0], [-0.45, 0.42], [0.45, 0.42], [0.95, 0], [0.45, -0.42], [-0.45, -0.42], [-0.95, 0]]);
  [[0.45, 0.42], [-0.45, 0.42], [0.45, -0.42], [-0.45, -0.42], [0.95, 0], [-0.95, 0]]
    .forEach(([x, z]) => shellLine([[x, z], toRing(x * 1.2, z * 2.2)]));
  { // the ring line itself
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * Math.PI * 2, r = Math.sqrt(1 - RING * RING);
      pts.push(new THREE.Vector3(Math.cos(t) * SA * r, RING * SB, Math.sin(t) * SC * r).multiplyScalar(1.012));
    }
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, 0.034, 6, true), M.line));
  }
  // navy dividers that split the rim band into segments
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pts = [0, 0.5, 1].map(t => {
      const y = BAND * t, rr = Math.sqrt(1 - y * y) * 1.045;
      return new THREE.Vector3(Math.cos(a) * SA * rr, y * SB, Math.sin(a) * SC * rr);
    });
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.03, 6, false), M.divider));
  }

  // White checkmark (team logo) cut from the logo, on both sides of the shell
  if (T.tick) [1, -1].forEach(sd => {
    const h = 0.6;
    // centred in the big side plate, above the ring line, like the logo
    decal(body, [SHELL], [-0.12, 0.8, 0.85 * sd], [h * aspect('tick') * sd, h], T.tick, { geo: quad, lift: 0.07 });
  });

  /* Periscope camera: collar, tube, smooth bend forward, big lens */
  const PX = 0.25, topY = SB * Math.sqrt(1 - (PX / SA) ** 2), R = 0.16;
  const scope = new THREE.Group();   // turns on its post, like a real periscope
  scope.position.set(PX, 0, 0);
  body.add(scope);
  part(cyl(0.28, 0.33, 0.22), M.blue, scope, { p: [0, topY + 0.04, 0] });
  part(cyl(R, R, 0.5), M.blue, scope, { p: [0, topY + 0.38, 0] });
  part(new THREE.TorusGeometry(0.26, R, 16, 24, Math.PI / 2), M.blue, scope, { p: [0.26, topY + 0.62, 0], r: [0, 0, Math.PI / 2], outline: 1.05 });
  part(cyl(R, R, 0.16), M.blue, scope, { p: [0.33, topY + 0.88, 0], r: [0, 0, Math.PI / 2] });
  const LX = 0.55, LY = topY + 0.88;
  part(cyl(0.34, 0.34, 0.32), M.blue, scope, { p: [LX, LY, 0], r: [0, 0, Math.PI / 2], outline: 1.06 });
  const lensFace = (r, mat, dx, dy, dz) => {
    const m = new THREE.Mesh(disc, mat);
    m.rotation.y = Math.PI / 2;
    m.scale.set(r, r, 1);
    m.position.set(LX + 0.161 + dx, LY + dy, dz);
    scope.add(m);
  };
  lensFace(0.29, M.fNavy, 0, 0, 0);
  lensFace(0.24, M.fLens, 0.002, 0, 0);
  lensFace(0.085, M.fWhite, 0.004, 0.09, -0.07);

  /* Head: big round head, top light blue, lower half cream, like the logo */
  const neck = new THREE.Group();
  neck.position.set(1.2, 0.2, 0);
  body.add(neck);
  part(sphere(), M.blue, neck, { p: [0.25, 0, 0], s: [0.62, 0.5, 0.56], outline: 1.06 });
  const head = new THREE.Group();
  head.position.set(1.08, 0.32, 0);
  head.scale.setScalar(1.12);
  neck.add(head);
  const HEAD = { c: [0, 0, 0], r: [1.02, 0.95, 0.98] };
  // lower face cream; its top sits a little below the eyes so the blue between them forms an arch
  const FACE = { c: [0.28, -0.34, 0], r: [0.86, 0.72, 0.93] };
  part(sphere(48), M.blue, head, { s: HEAD.r, outline: 1.045 });
  part(sphere(48), M.cream, head, { p: FACE.c, s: FACE.r, outline: false });
  const faceEll = [HEAD, FACE];

  // Lay a flat logo cut-out on the surface at point p with normal n, kept upright
  function placeFlat(p, n, size, mat, lift) {
    const xA = new THREE.Vector3().crossVectors(WORLD_UP, n);
    if (xA.lengthSq() < 1e-4) xA.set(1, 0, 0);
    xA.normalize();
    const yA = new THREE.Vector3().crossVectors(n, xA);
    const m = new THREE.Mesh(quad, mat);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, n));
    m.position.copy(p).addScaledVector(n, lift);
    m.scale.set(size[0], size[1], 1);
    head.add(m);
    return m;
  }

  // Eyes: like the logo, each eye sits in its own rounded cream patch that rises above the eye.
  // They face forward and sit close together; the far eye is mirrored so its shine also faces front.
  const EYE_H = 0.66;          // eye height (head is ~1.9 tall)
  const eyes = [];
  const EYE_DIR = [0.8, 0.2, 0.52];
  [1, -1].forEach(sd => {
    const hit = hitEllipsoids([EYE_DIR[0], EYE_DIR[1], EYE_DIR[2] * sd], [HEAD]);
    const patch = new THREE.Mesh(sphere(40), M.cream);
    patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.n);
    patch.scale.set(0.4, 0.47, 0.18);          // a slim cream ring around the eye, thin outward
    patch.position.copy(hit.p).addScaledVector(hit.n, -0.06);
    head.add(patch);
    if (T.eye) {
      const apex = hit.p.clone().addScaledVector(hit.n, 0.12);
      eyes.push(placeFlat(apex, hit.n, [EYE_H * aspect('eye') * sd, EYE_H], T.eye, 0.035));
    }
  });

  // Open mouth (navy outline, dark top, blue tongue), cut from the logo, centred under the eyes
  if (T.mouth) {
    const h = 0.6;
    decal(head, faceEll, [1, -0.3, 0], [h * aspect('mouth'), h], T.mouth, { geo: quad, lift: 0.03 });
  }

  /* Tail (mostly hidden under the shell, like the logo) */
  part(new THREE.ConeGeometry(0.16, 0.42, 16), M.blue, body, { p: [-1.66, -0.04, 0], r: [0, 0, Math.PI / 2] });

  /* Flippers: rounded light-blue paddles with dark-blue spots */
  // pivot (sweep fore/aft) > lift (up/down) > blade (twist along its length)
  const flippers = [];
  function flipper(front, side) {
    const pivot = new THREE.Group();
    pivot.position.set(front ? 0.85 : -1.05, -0.1, (front ? 0.95 : 0.8) * side);
    body.add(pivot);
    const lift = new THREE.Group();
    pivot.add(lift);
    const blade = new THREE.Group();
    lift.add(blade);
    const L = front ? 1.1 : 0.6, Wd = front ? 0.48 : 0.4;
    part(sphere(), M.blue, blade, { p: [0, 0, L * 0.72 * side], s: [Wd, 0.11, L], outline: 1.07 });
    part(sphere(16), M.spot, blade, { p: [0.08, 0.095, L * 0.7 * side], s: [0.14, 0.03, 0.2], outline: false });
    part(sphere(16), M.spot, blade, { p: [-0.1, 0.09, L * 1.12 * side], s: [0.1, 0.03, 0.14], outline: false });
    if (front) part(sphere(16), M.spot, blade, { p: [0.14, 0.085, L * 1.25 * side], s: [0.07, 0.03, 0.09], outline: false });
    flippers.push({ pivot, lift, blade, front, side });
  }
  flipper(true, 1); flipper(true, -1); flipper(false, 1); flipper(false, -1);

  /* ---------- Soft shadow on the sea floor ---------- */
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sctx = sc.getContext('2d');
  const grad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(11,42,107,0.45)'); grad.addColorStop(1, 'rgba(11,42,107,0)');
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  /* ---------- Layout: centred and large ---------- */
  let visW = 25, visH = 12.5, modelScale = 1, floorY = -5;
  const MODEL_LEN = 5.0;   // tail-to-nose length in model units
  const MODEL_TALL = 3.4;  // belly-to-periscope height in model units
  const home = new THREE.Vector3();
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    visH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    // as big as the hero allows: SIZE of the width, but never taller than ~56% of the height
    modelScale = Math.min((visW * SIZE) / MODEL_LEN, (visH * 0.56) / MODEL_TALL);
    turtle.scale.setScalar(modelScale);
    floorY = -visH * 0.46;
    home.set(-visW * 0.04, -visH * 0.01, 0);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- Looking at the mouse ---------- */
  let lookX = 0, lookY = 0, wantX = 0, wantY = 0, hasMouse = false;
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    wantX = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    wantY = THREE.MathUtils.clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
    hasMouse = true;
  });
  stage.addEventListener('pointerleave', () => { hasMouse = false; });

  const approach = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

  /* ---------- Pose (all small movements) ---------- */
  const YAW = 0;                // logo pose: facing right
  let blinkAt = 2.5, blink = 0;

  function pose(t, dt) {
    const ph = t * PADDLE * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);

    // float gently up and down, with a slow nose rock and sway
    turtle.position.set(home.x, home.y + Math.sin(t * 0.9) * BOB * MODEL_TALL * modelScale * 0.5, home.z);
    turtle.rotation.y = -(YAW + FACE_VIEWER * Math.cos(YAW)) + Math.sin(t * 0.33) * 0.06;
    turtle.rotation.z = Math.sin(t * 0.9 + 1.2) * 0.04;
    turtle.rotation.x = Math.sin(t * 0.5) * 0.025;
    body.position.y = -0.03 * s;

    // flippers tread water: slow, small strokes
    flippers.forEach(f => {
      if (f.front) {
        f.lift.rotation.x = -f.side * (0.15 + 0.22 * s);
        f.pivot.rotation.y = -f.side * (0.45 - 0.12 * s);
        f.blade.rotation.z = 0.18 * c;
      } else {
        f.lift.rotation.x = -f.side * (0.06 + 0.06 * Math.sin(ph + 1.6));
        f.pivot.rotation.y = -f.side * 0.75;
        f.blade.rotation.z = 0.08 * Math.cos(ph + 1.6);
      }
    });

    // head: looks toward the mouse; otherwise glances around now and then
    const idleX = Math.sin(t * 0.37) * 0.5 + Math.sin(t * 0.11) * 0.3;
    lookX = approach(lookX, hasMouse ? wantX : idleX, 2.5, dt);
    lookY = approach(lookY, hasMouse ? wantY : Math.sin(t * 0.23) * 0.25, 2.5, dt);
    neck.rotation.y = -HEAD_TO_VIEWER * Math.cos(YAW) + lookX * 0.32; // mouse right = look ahead, left = look at you
    neck.rotation.z = lookY * 0.16 - turtle.rotation.z * 0.6;

    // periscope swivels slowly, scanning around
    scope.rotation.y = -0.7 * Math.cos(YAW) + Math.sin(t * 0.45) * 0.4;

    // blink every few seconds
    if (t > blinkAt) { blink = 1; blinkAt = t + 2.5 + Math.random() * 3.5; }
    blink = Math.max(0, blink - dt / 0.16);
    const open = 1 - Math.sin(blink * Math.PI) * 0.92;
    eyes.forEach(e => { e.scale.y = EYE_H * open; });

    // shadow stays under it, softer when it floats up
    const lift = (turtle.position.y - home.y) / (MODEL_TALL * modelScale);
    const sz = MODEL_LEN * modelScale * (0.95 - lift * 0.3);
    shadow.position.set(home.x, floorY, home.z);
    shadow.scale.set(sz, sz * 0.4, 1);
    shadow.material.opacity = 0.85 - lift * 0.8;
  }

  const clock = new THREE.Clock();
  let running = false;
  function frame() {
    if (!running) return;
    const dt = Math.min(0.05, clock.getDelta());
    pose(clock.elapsedTime, dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  if (reduce) {
    // still pose (reduced motion, or ?turtle=still)
    pose(0, 0);
    renderer.render(scene, camera);
    // draw again once the logo cut-outs (eyes, mouth, checkmark) have loaded, and on resize
    THREE.DefaultLoadingManager.onLoad = () => renderer.render(scene, camera);
    new ResizeObserver(() => { pose(0, 0); renderer.render(scene, camera); }).observe(stage);
    return;
  }

  // only animate while the hero is on screen
  new IntersectionObserver(([e]) => {
    const was = running;
    running = e.isIntersecting;
    if (running && !was) { clock.getDelta(); requestAnimationFrame(frame); }
  }).observe(stage);
})();
