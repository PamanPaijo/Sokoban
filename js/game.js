import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';

// ---- Palet (selaras dengan CSS) ----
const C = {
  sky:      0x141a3a,
  fog:      0x10152e,
  ground:   0x0c1130,
  floor:    0x47508a,
  floorAlt: 0x3d4680,
  wall:     0x232a52,
  wallTop:  0x2f3766,
  goal:     0x2dd4bf,
  crate:    0xe8a13a,
  crateEdge:0x8a5a16,
  crateDone:0x37c97a,
  crateDoneEdge: 0x1f7a48,
  player:   0xff6b5e,
  playerDark:0x2a1f3d,
  eye:      0x9af7e8,
};

const ease = t => 1 - Math.pow(1 - t, 3); // easeOutCubic

export class SokobanGame {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.busy = false;
    this.history = [];
    this.moves = 0;
    this.pushes = 0;
    this.anims = [];
    this.confetti = [];
    this.boxes = [];
    this.boardGroup = new THREE.Group();
    this.playerFacing = 0;

    this._initRenderer();
    this._initScene();
    this._initMaterials();
    this._buildPlayer();
    this._bindResize();
    this._loop();
  }

  // ---------- setup ----------
  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: true, alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(C.sky);
    scene.fog = new THREE.Fog(C.fog, 16, 38);
    this.scene = scene;

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 100);
    this.camera.position.set(7, 9, 11);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.rotateSpeed = 0.7;

    // Lighting
    const hemi = new THREE.HemisphereLight(0x9fb0ff, 0x14122a, 0.55);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1de, 1.55);
    key.position.set(8, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 50;
    const s = 16;
    key.shadow.camera.left = -s; key.shadow.camera.right = s;
    key.shadow.camera.top = s; key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0004;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x6a7bff, 0.5);
    rim.position.set(-9, 6, -8);
    scene.add(rim);

    // Ground
    const groundGeo = new THREE.PlaneGeometry(120, 120);
    const groundMat = new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1, metalness: 0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    scene.add(this.boardGroup);
  }

  _initMaterials() {
    this.mat = {
      floor:    new THREE.MeshStandardMaterial({ color: C.floor, roughness: 0.95, metalness: 0.0 }),
      floorAlt: new THREE.MeshStandardMaterial({ color: C.floorAlt, roughness: 0.95, metalness: 0.0 }),
      wall:     new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.7, metalness: 0.1 }),
      wallTop:  new THREE.MeshStandardMaterial({ color: C.wallTop, roughness: 0.6, metalness: 0.1 }),
      goal:     new THREE.MeshStandardMaterial({ color: C.goal, emissive: C.goal, emissiveIntensity: 0.6, roughness: 0.5 }),
      crate:    new THREE.MeshStandardMaterial({ color: C.crate, roughness: 0.65, metalness: 0.05 }),
      crateDone:new THREE.MeshStandardMaterial({ color: C.crateDone, emissive: C.crateDone, emissiveIntensity: 0.25, roughness: 0.5 }),
    };
    this.geo = {
      floor: new THREE.BoxGeometry(0.96, 0.2, 0.96),
      wall:  new THREE.BoxGeometry(1.0, 1.05, 1.0),
      goal:  new THREE.CylinderGeometry(0.28, 0.28, 0.06, 28),
      goalRing: new THREE.TorusGeometry(0.34, 0.035, 12, 36),
      crate: new THREE.BoxGeometry(0.82, 0.82, 0.82),
      wallTop: new THREE.BoxGeometry(1.0, 0.06, 1.0),
    };
    this.geo.crateEdges = new THREE.EdgesGeometry(this.geo.crate);
  }

  _buildPlayer() {
    const g = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: C.playerDark, roughness: 0.6, metalness: 0.2 });
    const bodyMat = new THREE.MeshStandardMaterial({ color: C.player, roughness: 0.45, metalness: 0.05 });
    const eyeMat  = new THREE.MeshStandardMaterial({ color: C.eye, emissive: C.eye, emissiveIntensity: 0.9, roughness: 0.3 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 24), baseMat);
    base.position.y = 0.09; base.castShadow = true; g.add(base);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 28, 22), bodyMat);
    body.scale.set(1, 1.15, 1); body.position.y = 0.42; body.castShadow = true; g.add(body);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.10), baseMat);
    visor.position.set(0, 0.46, 0.24); g.add(visor);

    for (const dx of [-0.07, 0.07]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), eyeMat);
      eye.position.set(dx, 0.46, 0.30); g.add(eye);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), baseMat);
    antenna.position.set(0, 0.74, 0); g.add(antenna);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), eyeMat);
    tip.position.set(0, 0.84, 0); g.add(tip);

    g.visible = false;
    this.playerMesh = g;
    this.scene.add(g);
  }

  _bindResize() {
    this._onResize = () => {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this._onResize);
  }

  // ---------- level building ----------
  buildLevel(level) {
    this._clearBoard();
    this.busy = false;
    this.history = [];
    this.moves = 0;
    this.pushes = 0;

    const map = level.map;
    this.rows = map.length;
    this.cols = Math.max(...map.map(r => r.length));
    this.walls = new Set();
    this.goals = new Set();
    this.boxes = [];
    let player = null;

    for (let r = 0; r < this.rows; r++) {
      const row = map[r];
      for (let c = 0; c < this.cols; c++) {
        const ch = c < row.length ? row[c] : ' ';
        if (ch === '#') { this.walls.add(this._key(r, c)); continue; }
        if (ch === ' ') continue; // void outside playable area
        // everything else stands on a floor tile
        this._addFloor(r, c);
        if (ch === '.' || ch === '*' || ch === '+') this.goals.add(this._key(r, c));
        if (ch === '$' || ch === '*') this._addBox(r, c);
        if (ch === '@' || ch === '+') player = { r, c };
      }
    }
    // walls (after floors so void cells with floor neighbours look right)
    for (const k of this.walls) {
      const [r, c] = k.split(',').map(Number);
      this._addWall(r, c);
    }
    for (const k of this.goals) {
      const [r, c] = k.split(',').map(Number);
      this._addGoal(r, c);
    }

    this.player = player;
    const p = this._world(player.r, player.c);
    this.playerMesh.position.set(p.x, 0, p.z);
    this.playerMesh.rotation.y = 0;
    this.playerFacing = 0;
    this.playerMesh.visible = true;

    this._updateBoxStates(true);
    this._frameCamera();
    this._emitStats();
  }

  _clearBoard() {
    // Papan memakai geometri & material bersama (this.geo / this.mat),
    // jadi cukup lepas dari grup tanpa di-dispose agar level berikutnya tetap valid.
    while (this.boardGroup.children.length) {
      this.boardGroup.remove(this.boardGroup.children[0]);
    }
    for (const b of this.boxes) {
      this.scene.remove(b.group);
      b.edges.material.dispose(); // material garis tepi dibuat per-peti
    }
    this.boxes = [];
    this.anims = [];
    for (const c of this.confetti) {
      this.scene.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.mesh.material.dispose();
    }
    this.confetti = [];
  }

  _key(r, c) { return r + ',' + c; }
  _world(r, c) {
    return { x: c - (this.cols - 1) / 2, z: r - (this.rows - 1) / 2 };
  }

  _addFloor(r, c) {
    const m = new THREE.Mesh(this.geo.floor, (r + c) % 2 ? this.mat.floor : this.mat.floorAlt);
    const p = this._world(r, c);
    m.position.set(p.x, -0.1, p.z);
    m.receiveShadow = true;
    this.boardGroup.add(m);
  }
  _addWall(r, c) {
    const m = new THREE.Mesh(this.geo.wall, this.mat.wall);
    const p = this._world(r, c);
    m.position.set(p.x, 0.5, p.z);
    m.castShadow = true; m.receiveShadow = true;
    this.boardGroup.add(m);
    const top = new THREE.Mesh(this.geo.wallTop, this.mat.wallTop);
    top.position.set(p.x, 1.03, p.z);
    this.boardGroup.add(top);
  }
  _addGoal(r, c) {
    const disc = new THREE.Mesh(this.geo.goal, this.mat.goal);
    const p = this._world(r, c);
    disc.position.set(p.x, 0.02, p.z);
    this.boardGroup.add(disc);
    const ring = new THREE.Mesh(this.geo.goalRing, this.mat.goal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p.x, 0.06, p.z);
    ring.userData.pulse = Math.random() * Math.PI * 2;
    this.boardGroup.add(ring);
  }
  _addBox(r, c) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(this.geo.crate, this.mat.crate);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    const edges = new THREE.LineSegments(
      this.geo.crateEdges,
      new THREE.LineBasicMaterial({ color: C.crateEdge })
    );
    group.add(edges);
    const p = this._world(r, c);
    group.position.set(p.x, 0.41, p.z);
    this.scene.add(group);
    this.boxes.push({ r, c, group, mesh, edges, onGoal: false });
  }

  // ---------- queries ----------
  _isWall(r, c) { return this.walls.has(this._key(r, c)); }
  _boxAt(r, c) { return this.boxes.find(b => b.r === r && b.c === c); }

  // ---------- movement ----------
  move(dr, dc) {
    if (this.busy || !this.player) return;
    const pr = this.player.r, pc = this.player.c;
    const nr = pr + dr, nc = pc + dc;

    this._facePlayer(dr, dc);

    if (this._isWall(nr, nc)) { this._bump(dr, dc); return; }
    const box = this._boxAt(nr, nc);
    if (box) {
      const br = nr + dr, bc = nc + dc;
      if (this._isWall(br, bc) || this._boxAt(br, bc)) { this._bump(dr, dc); return; }
      // push
      this.history.push({ player: { r: pr, c: pc }, box: { ref: box, r: box.r, c: box.c } });
      box.r = br; box.c = bc;
      this.player.r = nr; this.player.c = nc;
      this.moves++; this.pushes++;
      this.busy = true;
      const bp = this._world(br, bc);
      const pp = this._world(nr, nc);
      let pending = 2;
      const done = () => { if (--pending === 0) this._afterMove(); };
      this._animateXZ(box.group, bp.x, bp.z, 130, 0, done);
      this._animateXZ(this.playerMesh, pp.x, pp.z, 130, 0.12, done);
    } else {
      this.history.push({ player: { r: pr, c: pc }, box: null });
      this.player.r = nr; this.player.c = nc;
      this.moves++;
      this.busy = true;
      const pp = this._world(nr, nc);
      this._animateXZ(this.playerMesh, pp.x, pp.z, 125, 0.14, () => this._afterMove());
    }
    this._emitStats();
  }

  _afterMove() {
    this.busy = false;
    this._updateBoxStates();
    if (this._checkWin()) {
      this._spawnConfetti();
      this.cb.onWin?.({ moves: this.moves, pushes: this.pushes });
    }
  }

  undo() {
    if (this.busy || this.history.length === 0) return;
    const h = this.history.pop();
    this.busy = true;
    if (h.box) {
      const b = h.box.ref;
      b.r = h.box.r; b.c = h.box.c;
      const bp = this._world(b.r, b.c);
      this._animateXZ(b.group, bp.x, bp.z, 110, 0, () => {});
      this.pushes = Math.max(0, this.pushes - 1);
    }
    this.player.r = h.player.r; this.player.c = h.player.c;
    this.moves = Math.max(0, this.moves - 1);
    const pp = this._world(this.player.r, this.player.c);
    this._animateXZ(this.playerMesh, pp.x, pp.z, 110, 0.08, () => {
      this.busy = false;
      this._updateBoxStates();
    });
    this._emitStats();
  }

  _facePlayer(dr, dc) {
    // forward of player is +z (visor side); face toward movement vector
    const target = Math.atan2(dc, dr); // worldX=dc, worldZ=dr
    this.playerFacing = target;
    this._animateRot(this.playerMesh, target, 110);
  }

  _bump(dr, dc) {
    if (this.busy) return;
    this.busy = true;
    const base = this.playerMesh.position.clone();
    const nudge = 0.16;
    this.anims.push({
      kind: 'bump', obj: this.playerMesh, base,
      dx: dc * nudge, dz: dr * nudge,
      start: performance.now(), dur: 180,
      done: () => { this.busy = false; },
    });
  }

  // ---------- animation primitives ----------
  _animateXZ(obj, x, z, dur, arc, done) {
    this.anims.push({
      kind: 'move', obj,
      fx: obj.position.x, fz: obj.position.z, fy: obj.position.y,
      tx: x, tz: z, arc: arc || 0,
      start: performance.now(), dur, done,
    });
  }
  _animateRot(obj, target, dur) {
    let from = obj.rotation.y;
    // shortest path
    let diff = target - from;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.anims.push({ kind: 'rot', obj, from, to: from + diff, start: performance.now(), dur });
  }

  _updateAnims(now) {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      const t = Math.min(1, (now - a.start) / a.dur);
      const e = ease(t);
      if (a.kind === 'move') {
        a.obj.position.x = a.fx + (a.tx - a.fx) * e;
        a.obj.position.z = a.fz + (a.tz - a.fz) * e;
        if (a.arc) {
          a.obj.position.y = a.fy + Math.sin(Math.PI * t) * a.arc;
          const sq = 1 + Math.sin(Math.PI * t) * 0.08;
          a.obj.scale.y = sq; a.obj.scale.x = a.obj.scale.z = 1 - (sq - 1) * 0.5;
        }
      } else if (a.kind === 'rot') {
        a.obj.rotation.y = a.from + (a.to - a.from) * e;
      } else if (a.kind === 'bump') {
        const k = Math.sin(Math.PI * t);
        a.obj.position.x = a.base.x + a.dx * k;
        a.obj.position.z = a.base.z + a.dz * k;
      } else if (a.kind === 'pop') {
        const k = Math.sin(Math.PI * t);
        a.obj.scale.setScalar(1 + k * 0.16);
      }
      if (t >= 1) {
        if (a.kind === 'move' && a.arc) { a.obj.position.y = a.fy; a.obj.scale.set(1, 1, 1); }
        if (a.kind === 'pop') a.obj.scale.setScalar(1);
        a.done?.();
        this.anims.splice(i, 1);
      }
    }
  }

  // ---------- box visuals / win ----------
  _updateBoxStates(initial = false) {
    let placed = 0;
    for (const b of this.boxes) {
      const on = this.goals.has(this._key(b.r, b.c));
      if (on) placed++;
      if (on !== b.onGoal) {
        b.mesh.material = on ? this.mat.crateDone : this.mat.crate;
        b.edges.material.color.set(on ? C.crateDoneEdge : C.crateEdge);
        b.onGoal = on;
        if (on && !initial) {
          this.anims.push({ kind: 'pop', obj: b.group, start: performance.now(), dur: 240, done: () => {} });
        }
      }
    }
    this.cb.onProgress?.({ placed, total: this.goals.size });
  }

  _checkWin() {
    for (const g of this.goals) {
      const [r, c] = g.split(',').map(Number);
      if (!this._boxAt(r, c)) return false;
    }
    return true;
  }

  // ---------- camera framing ----------
  _frameCamera() {
    const maxDim = Math.max(this.cols, this.rows);
    const dist = maxDim * 1.55 + 4;
    this.controls.target.set(0, 0.3, 0);
    this.camera.position.set(dist * 0.55, dist * 0.8, dist * 0.85);
    this.controls.minDistance = maxDim * 0.7;
    this.controls.maxDistance = maxDim * 2.4 + 6;
    this.controls.update();
  }

  // ---------- confetti ----------
  _spawnConfetti() {
    const colors = [C.crate, C.goal, C.player, C.eye, 0xffffff];
    for (let i = 0; i < 90; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.02),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], emissive: colors[i % colors.length], emissiveIntensity: 0.3 })
      );
      m.position.set((Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this.scene.add(m);
      this.confetti.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 3 + Math.random() * 3, (Math.random() - 0.5) * 4),
        spin: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8),
        life: 0,
      });
    }
  }
  _updateConfetti(dt) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life += dt;
      c.vel.y -= 9.8 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.spin.x * dt;
      c.mesh.rotation.y += c.spin.y * dt;
      if (c.life > 2.4 || c.mesh.position.y < -2) {
        this.scene.remove(c.mesh);
        c.mesh.geometry.dispose(); c.mesh.material.dispose();
        this.confetti.splice(i, 1);
      }
    }
  }

  // ---------- loop ----------
  _loop() {
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this._updateAnims(now);
      if (this.confetti.length) this._updateConfetti(dt);
      // pulse goal rings
      for (const m of this.boardGroup.children) {
        if (m.userData && m.userData.pulse !== undefined) {
          m.userData.pulse += dt * 2.4;
          const s = 1 + Math.sin(m.userData.pulse) * 0.08;
          m.scale.set(s, s, 1);
        }
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
    // first sizing once layout settles
    requestAnimationFrame(() => this._onResize());
  }

  _emitStats() { this.cb.onStats?.({ moves: this.moves, pushes: this.pushes }); }

  resize() { this._onResize(); }
}
