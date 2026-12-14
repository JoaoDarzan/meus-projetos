/* Meu PC em 3D (aba Equipamentos › Meu PC): gabinete com vidro e as peças por dentro, feito só com formas simples do three.js
   (vendor/three, licença MIT, carregado só quando a aba abre). Arrastar gira, pinça/rodinha aproxima, tocar numa peça escolhe ela.
   "Separar" afasta as peças para ver cada uma. Peça ainda sem preço aparece clarinha (fantasma). */
(function () {
  'use strict';
  const A = window.A = window.A || {};
  let T = null, carregando = null, est = null;

  /* posição (x: da placa-mãe para o vidro, y: altura, z: da traseira para a frente), tamanho e para onde vai ao separar */
  const PECAS = [
    { slot: 'placa-mae', cor: 0x2e4560, partes: [{ b: [1, 30, 24], p: [-9.6, 5, -4] }, { b: [.6, 4, 4], p: [-9, 12, -6], cor: 0x6d84a3 }], sep: [-7, 0, 0] },
    { slot: 'cpu', cor: 0xc9d4e3, partes: [{ b: [.8, 4, 4], p: [-8.8, 12, -6] }], sep: [3, 6, -2] },
    { slot: 'cooler', cor: 0x9fb3c8, partes: [{ b: [6, 12, 3], p: [-5, 12, -6], aletas: 9 }, { cil: [5.6, 1.2], p: [-5, 12, -4], eixo: 'z', cor: 0x75aadb }], sep: [7, 7, 0] },
    { slot: 'ram', cor: 0x75aadb, partes: [{ b: [.7, 3.4, 13], p: [-8.4, 13, 3.2], brilho: 1 }, { b: [.7, 3.4, 13], p: [-7.4, 13, 3.2], brilho: 1 }], sep: [6, 9, 4] },
    { slot: 'gpu', cor: 0x44526a, partes: [{ b: [11, 4.4, 26], p: [-3.6, -2, -4] }, { cil: [4.4, .6], p: [-3.6, -4.4, -10], eixo: 'y', cor: 0x75aadb }, { cil: [4.4, .6], p: [-3.6, -4.4, 2], eixo: 'y', cor: 0x75aadb }], sep: [9, -2, 3] },
    { slot: 'ssd', cor: 0x3a4f6b, partes: [{ b: [.4, 2.2, 8], p: [-8.9, 4, 0], brilho: .4 }], sep: [8, 1, 6] },
    { slot: 'fonte', cor: 0x34415a, partes: [{ b: [14, 8.6, 15], p: [-2.5, -18.5, -13] }, { cil: [5.4, .4], p: [-2.5, -14.1, -13], eixo: 'y', cor: 0x40546e }], sep: [6, -8, -6] },
    { slot: 'hd', cor: 0x6a7d97, partes: [{ b: [10, 2.6, 14.7], p: [-3, -19, 11] }], sep: [6, -6, 9] },
    { slot: 'ventoinhas', cor: 0x75aadb, partes: [{ anel: 6, p: [0, 13, 21], eixo: 'z' }, { anel: 6, p: [0, 0, 21], eixo: 'z' }, { anel: 6, p: [0, -12, 21], eixo: 'z' }, { anel: 5.6, p: [-2, 14, -21], eixo: 'z' }], sep: [0, 0, 9] },
    { slot: 'gabinete', cor: 0x1f2a3d, partes: [{ caixa: [21, 46, 44], p: [0, 0, 0] }], sep: [0, 0, 0] }
  ];

  function carregar() {
    if (T) return Promise.resolve(T);
    if (!carregando) carregando = import('../vendor/three/three.module.min.js').then(m => (T = m));
    return carregando;
  }

  function material(cor, extra) { return new T.MeshStandardMaterial(Object.assign({ color: cor, metalness: .35, roughness: .55, transparent: true }, extra || {})); }

  function montarPeca(def) {
    const g = new T.Group(); g.userData.slot = def.slot; g.userData.mats = [];
    const add = (geo, mat, pos, borda) => { const m = new T.Mesh(geo, mat); m.position.set(...pos); m.userData.slot = def.slot; g.add(m); g.userData.mats.push(mat);
      if (borda) { const l = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0x9cc8ef, transparent: true, opacity: .55 })); l.userData.slot = def.slot; m.add(l); }
      return m; };
    def.partes.forEach(pt => {
      const cor = pt.cor != null ? pt.cor : def.cor;
      if (pt.b) {
        add(new T.BoxGeometry(...pt.b), material(cor, pt.brilho ? { emissive: cor, emissiveIntensity: pt.brilho * .55 } : null), pt.p, true);
        if (pt.aletas) for (let i = 0; i < pt.aletas; i++) add(new T.BoxGeometry(pt.b[0] + .4, .25, pt.b[2] + .6), material(0xd5dee9, { metalness: .7, roughness: .3 }), [pt.p[0], pt.p[1] - pt.b[1] / 2 + .8 + i * (pt.b[1] - 1.6) / (pt.aletas - 1), pt.p[2]]);
      } else if (pt.cil) {
        const m = add(new T.CylinderGeometry(pt.cil[0] / 2, pt.cil[0] / 2, pt.cil[1], 32), material(cor, { emissive: cor, emissiveIntensity: .25 }), pt.p);
        if (pt.eixo === 'z') m.rotation.x = Math.PI / 2;
      } else if (pt.anel) {
        const anel = add(new T.TorusGeometry(pt.anel, .45, 12, 48), material(cor, { emissive: cor, emissiveIntensity: .9 }), pt.p);
        const pas = add(new T.CylinderGeometry(pt.anel * .82, pt.anel * .82, .3, 7), material(0x1a2333, { opacity: .85 }), pt.p);
        if (pt.eixo === 'z') { pas.rotation.x = Math.PI / 2; } else anel.rotation.x = Math.PI / 2;
      } else if (pt.caixa) {
        const [w, h, d] = pt.caixa, chapa = material(cor, { metalness: .5, roughness: .45 });
        add(new T.BoxGeometry(.6, h, d), chapa, [-w / 2, 0, 0]);          /* lado de trás da placa-mãe */
        add(new T.BoxGeometry(w, .6, d), chapa, [0, h / 2, 0]);           /* teto */
        add(new T.BoxGeometry(w, .6, d), chapa, [0, -h / 2, 0]);          /* chão */
        add(new T.BoxGeometry(w, h, .6), material(cor, { opacity: .55 }), [0, 0, -d / 2]); /* traseira */
        add(new T.BoxGeometry(w, .5, 16), chapa, [0, -13.8, -14]);        /* cobertura da fonte */
        const vidro = add(new T.BoxGeometry(.3, h, d), new T.MeshPhysicalMaterial({ color: 0x9fc6ff, transparent: true, opacity: .08, roughness: .05, metalness: 0 }), [w / 2, 0, 0]);
        vidro.userData.vidro = true;
        const frente = add(new T.BoxGeometry(w, h, .6), material(0x0b111c, { opacity: .35 }), [0, 0, d / 2]); frente.userData.frente = true;
        const arestas = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), new T.LineBasicMaterial({ color: 0x75aadb, transparent: true, opacity: .55 }));
        arestas.userData.slot = def.slot; g.add(arestas); g.userData.mats.push(arestas.material);
      }
    });
    g.userData.sep = new T.Vector3(...def.sep);
    return g;
  }

  /* el: onde o desenho entra; tem: { slot: true } das peças com preço; aoTocar(slot) */
  A.pc3d = {
    async montar(el, tem, aoTocar, sel, aoGirar) {
      if (!el) return;
      try { await carregar(); } catch (e) { el.classList.add('pc3d-erro'); return; }
      if (!el.isConnected) return;
      if (!est) {
        let renderer;
        try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { el.classList.add('pc3d-erro'); return; }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const cena = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 600), pc = new T.Group();
        cena.add(new T.HemisphereLight(0xdbeaff, 0x1a2338, 1.9)); cena.add(new T.AmbientLight(0xffffff, .35));
        const luz = new T.DirectionalLight(0xffffff, 1.6); luz.position.set(60, 80, 70); cena.add(luz);
        const contra = new T.DirectionalLight(0x75aadb, 1.2); contra.position.set(-70, 20, -60); cena.add(contra);
        const pecas = PECAS.map(montarPeca); pecas.forEach(p => pc.add(p)); cena.add(pc);
        const chao = new T.Mesh(new T.CircleGeometry(40, 48), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28 }));
        chao.rotation.x = -Math.PI / 2; chao.position.y = -23.6; cena.add(chao);
        est = { renderer, cena, cam, pc, pecas, yaw: .95, pitch: .22, dist: 112, sep: 0, alvoSep: 0, gira: !matchMedia('(prefers-reduced-motion: reduce)').matches, sel: null, ultimo: 0 };
        ligar(renderer.domElement);
      }
      est.aoTocar = aoTocar; est.aoGirar = aoGirar; est.tem = tem || {}; if (est.aoGirar) est.aoGirar(est.gira);
      if (est.renderer.domElement.parentNode !== el) el.appendChild(est.renderer.domElement);
      est.el = el; A.pc3d.escolher(sel || null); pintar(); if (!est.rodando) { est.rodando = true; requestAnimationFrame(quadro); }
    },
    escolher(slot) { if (!est) return; est.sel = slot; pintar(); },
    separar(sim) { if (!est) return; est.alvoSep = sim ? 1 : 0; },
    separado() { return !!(est && est.alvoSep); },
    /* girar sozinho: liga ao abrir; parar quando a pessoa mexe; o botão de play volta a girar */
    girar(sim) { if (!est) return; est.gira = !!sim; if (est.aoGirar) est.aoGirar(est.gira); },
    girando() { return !!(est && est.gira); }
  };

  function pintar() {
    est.pecas.forEach(g => {
      const s = g.userData.slot, temPreco = !!est.tem[s], ativo = !est.sel || est.sel === s, eleita = est.sel === s;
      g.traverse(o => {
        if (!o.material) return;
        const m = o.material, base = o.userData.vidro ? .08 : o.userData.frente ? .35 : m.isLineBasicMaterial ? .55 : 1;
        m.opacity = base * (s === 'gabinete' ? (est.sel && !eleita ? .35 : 1) : (temPreco ? 1 : .32)) * (ativo ? 1 : .22);
        m.depthWrite = m.opacity > .9;
        if (m.emissive) { if (m.userData.e0 == null) { m.userData.e0 = m.emissive.getHex(); m.userData.i0 = m.emissiveIntensity; }
          if (eleita && s !== 'gabinete') { m.emissive.setHex(0x75aadb); m.emissiveIntensity = .55; } else { m.emissive.setHex(m.userData.e0); m.emissiveIntensity = m.userData.i0; } }
      });
    });
  }

  function quadro(t) {
    if (!est.el || !est.renderer.domElement.isConnected) { est.rodando = false; return; }
    const el = est.el, w = el.clientWidth, h = el.clientHeight;
    if (w && h && (est.w !== w || est.h !== h)) { est.w = w; est.h = h; est.renderer.setSize(w, h, false); est.cam.aspect = w / h; est.cam.updateProjectionMatrix(); }
    const dt = Math.min(.05, (t - (est.ultimo || t)) / 1000); est.ultimo = t;
    if (est.gira && !est.arrastando) est.yaw += dt * .25;
    est.sep += (est.alvoSep - est.sep) * Math.min(1, dt * 6);
    est.pecas.forEach(g => g.position.copy(g.userData.sep).multiplyScalar(est.sep));
    const r = est.dist + est.sep * 26;
    est.cam.position.set(Math.sin(est.yaw) * Math.cos(est.pitch) * r, Math.sin(est.pitch) * r + 2, Math.cos(est.yaw) * Math.cos(est.pitch) * r);
    est.cam.lookAt(0, 0, 0);
    est.renderer.render(est.cena, est.cam);
    requestAnimationFrame(quadro);
  }

  function ligar(cv) {
    cv.style.touchAction = 'none'; const dedos = new Map(); let ini = null, distIni = 0, mexeu = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); est.arrastando = true; if (est.gira) A.pc3d.girar(false); mexeu = 0; ini = [e.clientX, e.clientY, est.yaw, est.pitch];
      if (dedos.size === 2) { const [a, b] = [...dedos.values()]; distIni = Math.hypot(a[0] - b[0], a[1] - b[1]) / est.dist; } });
    cv.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) { const [a, b] = [...dedos.values()]; est.dist = Math.min(220, Math.max(60, Math.hypot(a[0] - b[0], a[1] - b[1]) / distIni)); mexeu = 99; return; }
      const dx = e.clientX - ini[0], dy = e.clientY - ini[1]; mexeu = Math.max(mexeu, Math.abs(dx) + Math.abs(dy));
      est.yaw = ini[2] - dx * .008; est.pitch = Math.max(-.5, Math.min(1.1, ini[3] + dy * .006)); });
    const solta = e => { if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); if (!dedos.size) est.arrastando = false; if (e.type === 'pointerup' && mexeu < 6 && !dedos.size) tocar(e); };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('wheel', e => { e.preventDefault(); est.dist = Math.min(220, Math.max(60, est.dist * (1 + Math.sign(e.deltaY) * .08))); }, { passive: false });
  }

  function tocar(e) {
    const cv = est.renderer.domElement, r = cv.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), est.cam);
    const acertos = ray.intersectObjects(est.pc.children, true).filter(h => h.object.isMesh && !h.object.userData.vidro && !h.object.userData.frente);
    const dentro = acertos.find(h => h.object.userData.slot !== 'gabinete'), alvo = dentro || acertos[0];
    const slot = alvo ? alvo.object.userData.slot : null;
    if (est.aoTocar) est.aoTocar(slot === est.sel ? null : slot);
  }
})();
