// 「前のない教室」の3D模型。寸法（m）は平面図・断面図の値。three.js r128 を使う。
(() => {
  const box = document.getElementById('model');
  if (!box) return;
  const W = 7.5, D = 5, SLOT = 0.6, ENTRY = 1.6, ENTRY_Z = 4.3;
  // [段の底, 段の上面, その段がくり抜く楕円の長い半径, 色]。スチレンボードの白模型の見え方にする
  const STEPS = [[0, 0.1, 1.2, 0xf3f1ed], [0.1, 0.3, 2.2, 0xf3f1ed], [0.3, 0.55, 3.8, 0xf3f1ed], [0.55, 0.9, 5.2, 0xf3f1ed]];

  function start() {
    const T = window.THREE;
    let gl;
    try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return; }
    gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    gl.outputEncoding = T.sRGBEncoding;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new T.HemisphereLight(0xffffff, 0x77736d, 0.5));
    const sun = new T.DirectionalLight(0xffffff, 0.42);
    sun.position.set(-7, 13, 5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 32 });
    scene.add(sun);
    const mat = (c) => new T.MeshLambertMaterial({ color: new T.Color(c).convertSRGBToLinear() });
    const add = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };

    // 床と段
    const base = add(new T.BoxGeometry(W * 2, 0.16, D * 2), mat(0xffffff)); base.position.y = -0.08;
    STEPS.forEach(([lo, hi, r, c], i) => {
      const s = new T.Shape(), a = Math.acos(SLOT / r), n = 96;
      s.moveTo(ENTRY, -D); s.lineTo(ENTRY, -ENTRY_Z); s.lineTo(SLOT, -ENTRY_Z);
      for (let k = 0; k <= n; k++) { const t = -a + (Math.PI + 2 * a) * k / n; s.lineTo(r * Math.cos(t), r * 2 / 3 * Math.sin(t)); }
      s.lineTo(-SLOT, -ENTRY_Z); s.lineTo(-ENTRY, -ENTRY_Z); s.lineTo(-ENTRY, -D);
      s.lineTo(-W, -D); s.lineTo(-W, D); s.lineTo(W, D); s.lineTo(W, -D);
      if (i === 3) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => { // 四隅の隠れ穴
        const h = new T.Path(), x0 = x < 0 ? -W + 0.18 : W - 1.78, y0 = y < 0 ? -D + 0.18 : D - 1.18;
        h.moveTo(x0, y0); h.lineTo(x0, y0 + 1); h.lineTo(x0 + 1.6, y0 + 1); h.lineTo(x0 + 1.6, y0); s.holes.push(h);
      });
      const g = new T.ExtrudeGeometry(s, { depth: hi - lo, bevelEnabled: false, curveSegments: 8 });
      g.rotateX(-Math.PI / 2); g.translate(0, lo, 0);
      add(g, mat(c));
      scene.add(new T.LineSegments(new T.EdgesGeometry(g, 40), new T.LineBasicMaterial({ color: 0x5a5650, transparent: true, opacity: 0.6 })));
    });

    // 人（棒と球だけの添景）。向きは中心
    const dark = mat(0x55514b), red = mat(0xd63a78);
    const person = (rho, deg, y, pose, m = dark) => {
      const t = deg * Math.PI / 180, x = rho * Math.cos(t), z = -rho * 2 / 3 * Math.sin(t);
      const f = Math.atan2(-z, -x) + (pose === 'lie' ? 1.35 : 0), cx = Math.cos(f), cz = Math.sin(f);
      const P = (u, v) => new T.Vector3(x + u * cx, y + v, z + u * cz);
      const ball = (p, r) => { add(new T.SphereGeometry(r, 16, 12), m).position.copy(p); };
      const limb = (p, q, r) => {
        const d = q.clone().sub(p), o = add(new T.CylinderGeometry(r, r, d.length(), 12), m);
        o.position.copy(p).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
        ball(p, r); ball(q, r);
      };
      const L = {
        stand: [[[0, 0.06], [0, 0.8], 0.1], [[0, 0.85], [0, 1.28], 0.15], [0, 1.56]],
        floor: [[[0, 0.15], [0.05, 0.55], 0.15], [[0.02, 0.12], [0.42, 0.34], 0.085], [[0.42, 0.34], [0.72, 0.07], 0.075], [0.08, 0.84]],
        bench: [[[0, 0.14], [0.03, 0.58], 0.15], [[0, 0.12], [0.45, 0.12], 0.09], [[0.45, 0.12], [0.47, -0.2], 0.075], [0.05, 0.87]],
        lie: [[[0, 0.14], [0.52, 0.24], 0.14], [[0, 0.12], [-0.8, 0.09], 0.09], [0.78, 0.38]],
      }[pose];
      L.forEach((e) => Array.isArray(e[0]) ? limb(P(...e[0]), P(...e[1]), e[2]) : ball(P(...e), 0.125));
    };
    person(0.05, 0, 0, 'stand', red);
    [[1.8, 40], [1.8, 140], [1.8, 200]].forEach(([r, d]) => person(r, d, 0.1, 'lie'));
    [[2.9, 5], [2.9, 62], [2.9, 118], [2.95, 176], [2.9, 222], [2.9, 318]].forEach(([r, d]) => person(r, d, 0.3, 'floor'));
    [[3.86, 40], [3.86, 88], [3.86, 146], [3.86, 206], [3.86, 338], [3.86, 238]].forEach(([r, d]) => person(r, d, 0.55, 'bench'));
    [[5.26, 20], [5.26, 74], [5.26, 128], [5.26, 214]].forEach(([r, d]) => person(r, d, 0.9, 'bench'));
    [[6.5, 0], [6.4, 52], [6.35, 305]].forEach(([r, d]) => person(r, d, 0.9, 'stand'));

    // カメラ：横にドラッグで回る。ボタンで見る場所を切り替える
    const V = {
      tilt: { yaw: 0.5, pitch: 0.72, dist: 21.6, y: -0.75, fov: 38 },
      top: { yaw: 0, pitch: 1.565, dist: 18.5, y: 0, fov: 38 },
      seat: { yaw: -Math.PI / 2, pitch: 0.13, dist: 6.05, y: 0.9, fov: 62 },
    };
    let cur = { ...V.tilt }, goal = { ...V.tilt }, raf = 0;
    const slow = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      const wide = Math.max(1, 1.45 / cam.aspect), seat = cur.dist < 8, d = seat ? cur.dist : cur.dist * wide, c = Math.cos(cur.pitch);
      cam.fov = cur.fov; cam.updateProjectionMatrix();
      cam.position.set(d * c * Math.sin(cur.yaw), cur.y + d * Math.sin(cur.pitch), d * c * Math.cos(cur.yaw));
      cam.lookAt(0, cur.y, 0); gl.render(scene, cam);
    };
    const tick = () => {
      raf = 0; let far = false;
      for (const k in goal) { const e = goal[k] - cur[k]; if (Math.abs(e) > 0.002 && !slow) { cur[k] += e * 0.12; far = true; } else cur[k] = goal[k]; }
      draw(); if (far) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const fit = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; gl.setSize(w, h); cam.aspect = w / h; draw(); };
    const cv = gl.domElement; cv.setAttribute('aria-hidden', 'true');
    let hold = null;
    cv.addEventListener('pointerdown', (e) => { hold = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!hold) return;
      goal.yaw -= (e.clientX - hold[0]) * 0.007;
      if (e.pointerType === 'mouse' && goal.dist > 8) goal.pitch = Math.min(1.565, Math.max(0.2, goal.pitch + (e.clientY - hold[1]) * 0.006));
      hold = [e.clientX, e.clientY]; kick();
    });
    ['pointerup', 'pointercancel'].forEach((n) => cv.addEventListener(n, () => { hold = null; }));
    document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', o === b));
      goal = { ...V[b.dataset.view] };
      const turn = Math.PI * 2; goal.yaw += Math.round((cur.yaw - goal.yaw) / turn) * turn; kick();
    }));
    fit(); box.appendChild(cv); box.classList.add('live');
    const ro = new ResizeObserver(fit); ro.observe(box);
  }

  // 近づいたら読み込む。読み込めないときは静止画のまま
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = start; document.head.appendChild(s);
  }, { rootMargin: '600px' });
  io.observe(box);
})();
