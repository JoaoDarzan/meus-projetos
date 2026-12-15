/* Meu PC em 3D (aba Equipamentos › Meu PC): gabinete com vidro e as peças por dentro, feito só com formas simples do three.js
   (vendor/three, licença MIT, carregado só quando a aba abre). Arrastar gira, pinça/rodinha aproxima, tocar numa peça escolhe ela.
   "Separar" afasta as peças para ver cada uma. Peça ainda sem preço aparece clarinha (fantasma). */
(function () {
  'use strict';
  const A = window.A = window.A || {};
  let T = null, carregando = null, est = null;

  /* posição (x: da placa-mãe para o vidro, y: altura, z: da traseira para a frente), tamanho e para onde vai ao separar */
  const PECAS = [
    { slot: 'placa-mae', cor: 0x10151c, modelo: 'mobo', sep: [0, 0, 0] },
    { slot: 'cpu', cor: 0xc9d4e3, partes: [{ b: [.6, 4, 4], p: [-8.7, 12.7, -4.6] }], sep: [5, 9, -3] },
    { slot: 'cooler', cor: 0x9fb3c8, partes: [{ b: [12, 12, 5], p: [-2.6, 12.7, -4.6], aletas: 14 }, { cil: [11.5, 1.2], p: [-2.6, 12.7, -1.5], eixo: 'z', cor: 0x2a3442 }], sep: [6, 17, 0] },
    /* 2 pentes de 8 GB T-Force Vulcan Z cinza, nos slots 2 e 4 (A2 e B2), em pé na placa-mãe */
    { slot: 'ram', cor: 0x6d737c, modelo: 'ram', sep: [6, 4, 14] },
    { slot: 'gpu', cor: 0x1d2128, modelo: 'gpu', sep: [9, -3, 0] },
    { slot: 'ssd', cor: 0x1b1f26, modelo: 'ssd', sep: [6, 3, -16] },
    { slot: 'fonte', cor: 0x121418, modelo: 'fonte', sep: [14, 3, -4] },
    { slot: 'hd', cor: 0x3a4250, modelo: 'hd', sep: [14, 3, 8] },
    /* 3 ventoinhas RGB na frente (atrás da tela) e 1 na traseira, em cima; as luzes mudam de cor como as de verdade */
    { slot: 'ventoinhas', cor: 0x16191e, modelo: 'fans', sep: [4, 0, 8] },
    { slot: 'gabinete', cor: 0x15191f, modelo: 'gabinete', sep: [0, 0, 0] }
  ];

  function carregar() {
    if (T) return Promise.resolve(T);
    if (!carregando) carregando = import('../vendor/three/three.module.min.js').then(m => (T = m));
    return carregando;
  }

  function material(cor, extra) { return new T.MeshStandardMaterial(Object.assign({ color: cor, metalness: .35, roughness: .55, transparent: true }, extra || {})); }

  function montarPeca(def) {
    const g = new T.Group(); g.userData.slot = def.slot; g.userData.mats = [];
    const add = (geo, mat, pos, borda) => { const m = new T.Mesh(geo, mat); m.position.set(pos[0], pos[1], -pos[2]); m.userData.slot = def.slot; g.add(m); g.userData.mats.push(mat);
      if (borda) { const l = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0x9cc8ef, transparent: true, opacity: .55 })); l.userData.slot = def.slot; m.add(l); }
      return m; };
    (def.partes || []).forEach(pt => {
      const cor = pt.cor != null ? pt.cor : def.cor;
      if (pt.b) {
        add(new T.BoxGeometry(...pt.b), material(cor, pt.brilho ? { emissive: cor, emissiveIntensity: pt.brilho * .55 } : null), pt.p, true);
        if (pt.ram) add(new T.BoxGeometry(pt.b[0] * .28, pt.b[1] + .05, pt.b[2] + .06), material(0x1c2026, { metalness: .4, roughness: .5 }), [pt.p[0] + pt.b[0] * .38, pt.p[1], pt.p[2]]);
        if (pt.aletas) for (let i = 0; i < pt.aletas; i++) add(new T.BoxGeometry(pt.b[0] + .4, .25, pt.b[2] + .6), material(0xd5dee9, { metalness: .7, roughness: .3 }), [pt.p[0], pt.p[1] - pt.b[1] / 2 + .8 + i * (pt.b[1] - 1.6) / (pt.aletas - 1), pt.p[2]]);
      } else if (pt.cil) {
        const m = add(new T.CylinderGeometry(pt.cil[0] / 2, pt.cil[0] / 2, pt.cil[1], 32), material(cor, { emissive: cor, emissiveIntensity: .25 }), pt.p);
        if (pt.eixo === 'z') m.rotation.x = Math.PI / 2;
      } else if (pt.anel) {
        const anel = add(new T.TorusGeometry(pt.anel, .45, 12, 48), material(cor, { emissive: cor, emissiveIntensity: .9 }), pt.p);
        if (pt.rgb != null) anel.userData.rgb = pt.rgb;
        const pas = add(new T.CylinderGeometry(pt.anel * .82, pt.anel * .82, .3, 7), material(0x1a2333, { opacity: .85 }), pt.p);
        if (pt.eixo === 'z') { pas.rotation.x = Math.PI / 2; } else anel.rotation.x = Math.PI / 2;
      } else if (pt.caixa) {
        const [w, h, d] = pt.caixa, chapa = () => material(cor, { metalness: .5, roughness: .45 });
        /* cada chapa sabe para onde está virada (n): a que fica entre a câmera e o PC fica quase transparente, para ver de qualquer lado */
        const painel = (geo, mat, pos, n) => { const m = add(geo, mat, pos); m.userData.n = new T.Vector3(...n); return m; };
        painel(new T.BoxGeometry(.6, h, d), chapa(), [-w / 2, 0, 0], [-1, 0, 0]);       /* lado de trás da placa-mãe */
        painel(new T.BoxGeometry(w, .6, d), chapa(), [0, h / 2, 0], [0, 1, 0]);         /* teto */
        painel(new T.BoxGeometry(w, .6, d), chapa(), [0, -h / 2, 0], [0, -1, 0]);       /* chão */
        painel(new T.BoxGeometry(w, h, .6), material(cor, { opacity: .55 }), [0, 0, -d / 2], [0, 0, 1]); /* traseira */
        add(new T.BoxGeometry(w, .5, 16), chapa(), [0, -13.8, -14]);      /* cobertura da fonte */
        const vidro = add(new T.BoxGeometry(.3, h, d), new T.MeshPhysicalMaterial({ color: 0x9fc6ff, transparent: true, opacity: .08, roughness: .05, metalness: 0 }), [w / 2, 0, 0]);
        vidro.userData.vidro = true;
        const frente = painel(new T.BoxGeometry(w, h, .6), material(0x0b111c, { opacity: .35 }), [0, 0, d / 2], [0, 0, -1]); frente.userData.frente = true;
        const arestas = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), new T.LineBasicMaterial({ color: 0x75aadb, transparent: true, opacity: .55 }));
        arestas.userData.slot = def.slot; g.add(arestas); g.userData.mats.push(arestas.material);
      }
    });
    if (def.modelo === 'gpu') placaDeVideo(g, def);
    if (def.modelo === 'mobo') placaMae(g, def);
    if (def.modelo === 'fonte') fonte(g, def);
    if (def.modelo === 'ram') memorias(g, def);
    if (def.modelo === 'ssd') ssds(g, def);
    if (def.modelo === 'hd') hds(g, def);
    if (def.modelo === 'gabinete') gabinete(g, def);
    if (def.modelo === 'fans') ventoinhas(g, def);
    g.userData.sep = new T.Vector3(def.sep[0], def.sep[1], -def.sep[2]);
    return g;
  }

  /* placa de vídeo de verdade (Asus Dual RX 7600 EVO, 22,7 x 12,3 x 4,6 cm): uma caixa "vestida" com as fotos de frente do produto
     (img/pc/gpu-*.webp, da página da loja): ventoinhas embaixo, traseira em cima, lateral ASUS/RADEON virada para o vidro e as saídas na ponta.
     Coordenadas finais: x da placa-mãe (-9,1) para o vidro, y altura, z da frente (-) para a traseira (+) */
  const texturas = {};
  function textura(nome) {
    if (!texturas[nome]) { const t = new T.TextureLoader().load('img/pc/' + nome + '.webp'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; texturas[nome] = t; }
    return texturas[nome];
  }
  function face(g, slot, mat, w, h, c, u, v) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat), n = new T.Vector3().crossVectors(u, v);
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u, v, n)); m.position.copy(c); m.userData.slot = slot; g.add(m); g.userData.mats.push(mat); return m;
  }
  function placaDeVideo(g, def) {
    const L = 22.7, H = 12.3, E = 4.6, c = new T.Vector3(-9.1 + H / 2, 2.9, 17.5 - L / 2), V = (x, y, z) => new T.Vector3(x, y, z), d = .02;
    const foto = nome => new T.MeshBasicMaterial({ color: 0xffffff, map: textura(nome), transparent: true, alphaTest: .4 }); /* a foto com a cor dela, sem luz por cima; o fundo branco da foto é transparente */
    const corpo = new T.Mesh(new T.BoxGeometry(H - .3, E - .3, L - .3), new T.MeshBasicMaterial({ color: 0x111418, transparent: true })); corpo.position.copy(c); corpo.userData.slot = def.slot; g.add(corpo); g.userData.mats.push(corpo.material);
    face(g, def.slot, foto('gpu-ventoinhas'), L, H, c.clone().add(V(0, -E / 2 - d, 0)), V(0, 0, -1), V(1, 0, 0));
    face(g, def.slot, foto('gpu-traseira'), L, H, c.clone().add(V(0, E / 2 + d, 0)), V(0, 0, -1), V(-1, 0, 0));
    face(g, def.slot, foto('gpu-lateral'), L, E, c.clone().add(V(H / 2 + d, 0, 0)), V(0, 0, -1), V(0, 1, 0));
    const saidas = new T.MeshBasicMaterial({ color: 0xffffff, map: textura('gpu-saidas'), alphaTest: .5, transparent: true, side: T.DoubleSide });
    face(g, def.slot, saidas, 4.6, 12.6, V(c.x, c.y, c.z + L / 2 + .15), V(0, -1, 0), V(1, 0, 0));
  }

  const fotoMat = (nome, extra) => new T.MeshBasicMaterial(Object.assign({ color: 0xffffff, map: textura(nome), transparent: true, alphaTest: .4 }, extra || {}));
  const corpoEscuro = (g, def, tam, c) => { const m = new T.Mesh(new T.BoxGeometry(...tam), new T.MeshBasicMaterial({ color: def.cor, transparent: true })); m.position.copy(c); m.userData.slot = def.slot; g.add(m); g.userData.mats.push(m.material); };
  /* placa-mãe Pichau B550M K (24,4 x 23,7 cm): a foto de cima da placa, encostada na chapa do gabinete; I/O na traseira (+z), topo em cima */
  function placaMae(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), c = V(-9.1, 19.8 - 23.7 / 2, 17.3 - 24.4 / 2);
    corpoEscuro(g, def, [.3, 23.7, 24.4], V(c.x - .2, c.y, c.z));
    face(g, def.slot, fotoMat('mobo-frente'), 24.4, 23.7, V(c.x + .02, c.y, c.z), V(0, 0, -1), V(0, 1, 0));
  }
  /* fonte Corsair CX650 (15 x 8,6 x 12,5 cm) no chão, encostada na traseira: lateral CX650 para o vidro, ventoinha para baixo, botão na traseira */
  function fonte(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), Lx = 15, Hy = 8.6, Dz = 12.5, c = V(-2, -22.1 + Hy / 2, 17.9 - Dz / 2), d = .02;
    corpoEscuro(g, def, [Lx - .1, Hy - .1, Dz - .1], c);
    face(g, def.slot, fotoMat('fonte-lado'), Dz, Hy, c.clone().add(V(Lx / 2 + d, 0, 0)), V(0, 0, -1), V(0, 1, 0));
    face(g, def.slot, fotoMat('fonte-ventoinha'), Lx, Dz, c.clone().add(V(0, -Hy / 2 - d, 0)), V(1, 0, 0), V(0, 0, 1));
    face(g, def.slot, fotoMat('fonte-traseira'), Lx, Hy, c.clone().add(V(0, 0, Dz / 2 + d)), V(1, 0, 0), V(0, 1, 0));
  }

  /* 2 pentes T-Force Vulcan Z cinza (13,3 x 3 cm, foto de frente mandada pelo João) em pé nos slots 2 e 4: a foto nos dois lados, dissipador cinza em cima */
  function memorias(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), C = 13.3, A = 3.06, E = .7;
    [-1.37, -3.32].forEach(z => {
      const c = V(-9.1 + A / 2, 12.45, z);
      corpoEscuro(g, def, [A - .05, C - .05, E - .1], c);
      face(g, def.slot, fotoMat('ram-frente'), C, A, V(c.x, c.y, z - E / 2), V(0, 1, 0), V(1, 0, 0));
      face(g, def.slot, fotoMat('ram-frente'), C, A, V(c.x, c.y, z + E / 2), V(0, -1, 0), V(1, 0, 0));
    });
  }

  /* SSD Kingston Fury Renegade 1 TB (M.2, 8 x 2,2 cm, foto de cima da Kabum) deitado na placa-mãe acima da placa de vídeo, conector no slot;
     SSD SATA XrayDisk 512 GB (2,5", 10 x 7 x 0,7 cm, sem foto) em cima da cobertura da fonte */
  function ssds(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), c = V(-8.9, 6.65, 7.9);
    corpoEscuro(g, def, [.2, 2.1, 7.9], c);
    face(g, def.slot, fotoMat('ssd-nvme'), 8, 2.2, V(c.x + .12, c.y, c.z), V(0, 0, -1), V(0, 1, 0));
    const sata = new T.Mesh(new T.BoxGeometry(7, .7, 10), material(0x2b3038, { metalness: .6, roughness: .35 })); sata.position.set(3, -11.35, 10); sata.userData.slot = def.slot; g.add(sata); g.userData.mats.push(sata.material);
  }
  /* HDs de 3,5" (10,2 x 2,6 x 14,7 cm) empilhados embaixo, na frente: o de 3 TB com a etiqueta Seagate Barracuda (foto da Kabum) em cima, o de 500 GB embaixo */
  function hds(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), L = 10.2, A = 2.6, C = 14.7;
    const de500 = new T.Mesh(new T.BoxGeometry(L, A, C), material(0x8d949e, { metalness: .7, roughness: .35 })); de500.position.set(-3, -22.1 + A / 2 + .2, -9); de500.userData.slot = def.slot; g.add(de500); g.userData.mats.push(de500.material);
    const c = V(-3, -22.1 + A * 1.5 + .6, -9);
    corpoEscuro(g, def, [L - .05, A - .05, C - .05], c);
    face(g, def.slot, fotoMat('hd-3tb'), L, C, V(c.x, c.y + A / 2 + .02, c.z), V(1, 0, 0), V(0, 0, -1));
  }

  /* gabinete Gamer Ninja Hive (44,2 x 20 x 36,3 cm), vestido com as fotos da loja: frente em tela com as ventoinhas atrás, traseira,
     a chapa de dentro (onde a placa-mãe fica) e a cobertura da fonte com a logo NINJA virada para o vidro. Cada chapa sabe para onde está
     virada (userData.n) e fica quase transparente quando está entre a câmera e o PC */
  function gabinete(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), W = 20, H = 44.2, D = 36.3, x0 = -W / 2, x1 = W / 2, yC = 22.1, zT = D / 2, zF = -D / 2, sh = -11.7, zSh = -14.7;
    const chapa = (tam, c, n, mat) => { const m = new T.Mesh(new T.BoxGeometry(...tam), mat || material(def.cor, { metalness: .5, roughness: .5 })); m.position.copy(c); m.userData.slot = def.slot; m.userData.n = V(...n); g.add(m); g.userData.mats.push(m.material); return m; };
    const foto = (nome, w, h, c, u, v, n) => { const m = face(g, def.slot, fotoMat(nome, { alphaTest: 0 }), w, h, c, u, v); m.userData.n = V(...n); return m; };
    chapa([.4, H, D], V(x0, 0, 0), [-1, 0, 0]);                                   /* lado da placa-mãe (por fora) */
    foto('gab-dentro', 32.6, yC - sh, V(x0 + .25, (yC + sh) / 2, (17.95 + zSh) / 2), V(0, 0, -1), V(0, 1, 0), [-1, 0, 0]);
    chapa([W, .4, D], V(0, yC, 0), [0, 1, 0], material(0x1b1f26, { metalness: .4, roughness: .6, opacity: .85 })); /* teto em tela */
    chapa([W, .4, D], V(0, -yC, 0), [0, -1, 0]);                                  /* chão */
    chapa([W, H, .3], V(0, 0, zT), [0, 0, 1], new T.MeshBasicMaterial({ color: 0x0e1014, transparent: true }));
    foto('gab-traseira', W, H, V(0, 0, zT + .17), V(1, 0, 0), V(0, 1, 0), [0, 0, 1]);
    const fr = face(g, def.slot, new T.MeshBasicMaterial({ map: telaFrente(), transparent: true, side: T.DoubleSide }), W, H, V(0, 0, zF - .17), V(-1, 0, 0), V(0, 1, 0)); fr.userData.n = V(0, 0, -1); fr.userData.atravessa = true; /* tocar na frente escolhe o que está atrás */
    /* cobertura da fonte: caixa escura do chão até −11,7, da frente das ventoinhas até a traseira; a lateral com a logo NINJA para o vidro */
    [chapa([W - .6, .4, zT - zSh], V(0, sh, (zT + zSh) / 2), [0, 1, 0]), chapa([W - .6, yC + sh, .3], V(0, (-yC + sh) / 2, zSh), [0, 0, -1]),
      face(g, def.slot, fotoMat('gab-tampa', { alphaTest: 0 }), 32.6, sh + yC, V(x1 - .35, (-yC + sh) / 2, (17.95 + zSh) / 2), V(0, 0, -1), V(0, 1, 0))].forEach(m => { delete m.userData.n; m.userData.dentro = true; }); /* fica por dentro: não some com a câmera */
    const vidro = chapa([.25, H, D], V(x1, 0, 0), [1, 0, 0], new T.MeshPhysicalMaterial({ color: 0x9fb4cc, transparent: true, opacity: .08, roughness: .05, metalness: 0 })); vidro.userData.vidro = true; delete vidro.userData.n;
    const arestas = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, D)), new T.LineBasicMaterial({ color: 0x3d4654, transparent: true, opacity: .6 }));
    arestas.userData.slot = def.slot; g.add(arestas); g.userData.mats.push(arestas.material);
  }

  /* ventoinha de 12 cm de verdade: moldura quadrada escura, 7 hélices, miolo e o anel de luz RGB (a cor gira no quadro()) */
  function ventoinhas(g, def) {
    const V = (x, y, z) => new T.Vector3(x, y, z), escuro = () => material(0x15181d, { metalness: .3, roughness: .7 });
    const fan = (c, idx) => {
      const f = new T.Group(); f.position.copy(c); g.add(f);
      const add = (geo, mat, pos, rot) => { const m = new T.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); m.userData.slot = def.slot; f.add(m); g.userData.mats.push(mat); return m; };
      [[0, 5.65, 0, 12, .7], [0, -5.65, 0, 12, .7], [5.65, 0, 0, .7, 12], [-5.65, 0, 0, .7, 12]].forEach(([x, y, , w, h]) => add(new T.BoxGeometry(w, h, 2.5), escuro(), [x, y, 0]));
      const anel = add(new T.TorusGeometry(5.25, .28, 10, 56), material(0xffffff, { emissive: 0x75aadb, emissiveIntensity: 1.1 }), [0, 0, .9]); anel.userData.rgb = idx;
      const anel2 = add(new T.TorusGeometry(5.25, .28, 10, 56), material(0xffffff, { emissive: 0x75aadb, emissiveIntensity: 1.1 }), [0, 0, -.9]); anel2.userData.rgb = idx;
      add(new T.CylinderGeometry(1.6, 1.6, 1.4, 24), escuro(), [0, 0, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; add(new T.BoxGeometry(3.4, 1.5, .18), material(0x22262d, { opacity: .95, metalness: .2, roughness: .6 }), [Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0], [0, .35, a]); }
    };
    [13.2, 1.2, -10.4].forEach((y, i) => fan(V(.2, y, -16.6), i));   /* 3 na frente, atrás da tela */
    fan(V(.8, 11.4, 16.6), 3);                                       /* 1 na traseira, em cima */
  }
  /* frente do gabinete: tela reta com furinhos (desenhada aqui, sem foto torta); as ventoinhas aparecem pelos furos; embaixo, faixa lisa */
  function telaFrente() {
    const W = 360, H = 796, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#16191e'; x.fillRect(0, 0, W, H);
    const fundo = H * .79; x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    for (let yy = 14, lin = 0; yy < fundo - 10; yy += 7, lin++) for (let xx = 14 + (lin % 2) * 4; xx < W - 12; xx += 8) { x.beginPath(); x.arc(xx, yy, 2.6, 0, Math.PI * 2); x.fill(); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#121418'; x.fillRect(0, fundo, W, H - fundo);
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3); x.beginPath(); x.moveTo(0, fundo); x.lineTo(W, fundo); x.stroke();
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /* el: onde o desenho entra; tem: { slot: true } das peças com preço; aoTocar(slot) */
  A.pc3d = {
    async montar(el, tem, aoTocar, sel, aoGirar, aoSeparar) {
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
        chao.userData.chao = true; chao.rotation.x = -Math.PI / 2; chao.position.y = -23.6; cena.add(chao);
        est = { renderer, cena, cam, pc, pecas, yaw: 1.95, pitch: .25, dist: 112, distAlvo: 112, foco: new T.Vector3(), alvoFoco: new T.Vector3(), sep: 0, alvoSep: 0, gira: !matchMedia('(prefers-reduced-motion: reduce)').matches, sel: null, ultimo: 0 };
        ligar(renderer.domElement);
      }
      est.aoTocar = aoTocar; est.aoGirar = aoGirar; est.aoSeparar = aoSeparar; est.tem = tem || {}; if (est.aoGirar) est.aoGirar(est.gira);
      if (est.renderer.domElement.parentNode !== el) el.appendChild(est.renderer.domElement);
      est.el = el; A.pc3d.escolher(sel || null); pintar(); if (!est.rodando) { est.rodando = true; requestAnimationFrame(quadro); }
    },
    escolher(slot) { if (!est) return; est.sel = slot; pintar();
      /* a câmera chega perto da peça escolhida (e volta para o PC inteiro quando nenhuma está escolhida) */
      const g = slot && est.pecas.find(p => p.userData.slot === slot);
      if (g && slot !== 'gabinete') { const b = new T.Box3().setFromObject(g), t = b.getSize(new T.Vector3()); est.alvoFoco.copy(b.getCenter(new T.Vector3())); est.distAlvo = Math.max(45, Math.max(t.x, t.y, t.z) * 2.4); }
      else { est.alvoFoco.set(0, 0, 0); est.distAlvo = 112; } },
    /* separar: as peças saem pelo lado do vidro, o gabinete some e a câmera se afasta para caber tudo */
    separar(sim) { if (!est) return; est.alvoSep = sim ? 1 : 0; if (est.gira) A.pc3d.girar(false);
      if (sim) { est.volta = { yaw: 1.35, pitch: .12 }; est.alvoFoco.set(5, 0, 0); est.distAlvo = 128; } else { est.alvoFoco.set(0, 0, 0); est.distAlvo = 112; } },
    separado() { return !!(est && est.alvoSep); },
    /* girar sozinho: liga ao abrir; parar quando a pessoa mexe; o botão de play volta a girar */
    girar(sim) { if (!est) return; est.gira = !!sim; if (est.aoGirar) est.aoGirar(est.gira);
      /* play: volta para a posição do começo (PC inteiro, peças no lugar, nada escolhido) e continua girando */
      if (sim) { est.alvoSep = 0; est.sel = null; pintar(); est.alvoFoco.set(0, 0, 0); est.distAlvo = 112; est.volta = { yaw: 1.95, pitch: .25 }; if (est.aoTocar) est.aoTocar(null); if (est.aoSeparar) est.aoSeparar(false); } },
    girando() { return !!(est && est.gira); },
    /* ângulo da câmera (usado nos prints de conferência) */
    /* botões + e − e "voltar ao centro" */
    zoom(fator) { if (!est) return; est.distAlvo = Math.min(220, Math.max(25, est.distAlvo * fator)); },
    centro() { if (!est) return; est.sel = null; pintar(); est.alvoFoco.set(0, 0, 0); est.distAlvo = 112; est.pitch = .25; if (est.aoTocar) est.aoTocar(null); },
    vista(yaw, pitch, dist) { if (!est) return; est.gira = false; est.yaw = yaw; est.pitch = pitch; if (dist) est.dist = est.distAlvo = dist; }
  };

  function pintar() {
    est.pecas.forEach(g => {
      const s = g.userData.slot, temPreco = !!est.tem[s], ativo = !est.sel || est.sel === s, eleita = est.sel === s;
      g.visible = temPreco || s === 'gabinete'; /* peça não cadastrada (ex.: o cooler) não aparece no desenho */
      g.traverse(o => {
        if (!o.material) return;
        const m = o.material, base = o.userData.vidro ? .08 : o.userData.frente ? .35 : m.isLineBasicMaterial ? .55 : 1;
        m.opacity = base * (s === 'gabinete' ? (est.sel && !eleita ? .18 : 1) : (temPreco ? 1 : .32)) * (ativo ? 1 : .22);
        m.depthWrite = m.opacity > .9; m.userData.opBase = m.opacity;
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
    if (est.volta) { /* volta suave para o ângulo pedido (pelo caminho mais curto) */
      let dy = (est.volta.yaw - est.yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
      const k = Math.min(1, dt * 3.5); est.yaw += dy * k; est.pitch += (est.volta.pitch - est.pitch) * k;
      if (Math.abs(dy) < .01 && Math.abs(est.volta.pitch - est.pitch) < .01) est.volta = null;
    } else if (est.gira && !est.arrastando) est.yaw += dt * .25;
    est.sep += (est.alvoSep - est.sep) * Math.min(1, dt * 6);
    est.pecas.forEach(g => g.position.copy(g.userData.sep).multiplyScalar(est.sep));
    const k = Math.min(1, dt * 4); est.dist += (est.distAlvo - est.dist) * k; est.foco.lerp(est.alvoFoco, k);
    const r = est.dist + est.sep * 10, f = est.foco;
    est.cam.position.set(f.x + Math.sin(est.yaw) * Math.cos(est.pitch) * r, f.y + Math.sin(est.pitch) * r + 2, f.z + Math.cos(est.yaw) * Math.cos(est.pitch) * r);
    est.cam.lookAt(f);
    /* ventoinhas RGB: a cor de cada uma vai girando pelo arco-íris */
    const tempo = t / 1000; est.pecas.forEach(gp => gp.traverse(o => { if (o.userData.rgb == null || !o.material.emissive) return; const h = (tempo * .08 + o.userData.rgb * .22) % 1; o.material.emissive.setHSL(h, 1, .55); o.material.color.setHSL(h, .9, .55); }));
    /* chapa do gabinete virada para a câmera = quase transparente */
    est.pecas[est.pecas.length - 1].traverse(o => { const n = o.userData && o.userData.n; if (!n || o.material.userData.opBase == null) return;
      /* de longe o gabinete aparece inteiro, como o de verdade; com zoom ou com uma peça escolhida, a chapa da frente da câmera some */
      const v = est.cam.position.clone().sub(est.foco).normalize(), tapa = n.dot(v) > .25 && (est.dist < 95 || !!est.sel);
      o.material.opacity = o.material.userData.opBase * (tapa ? .1 : 1); o.material.depthWrite = !tapa && o.material.opacity > .9; });
    if (est.sep > .01 || est.sepAntes > .01) { est.pecas[est.pecas.length - 1].traverse(o => { if (!o.material || o.material.userData.opBase == null) return;
      const f = 1 - .92 * est.sep; if (!o.userData.n) o.material.opacity = o.material.userData.opBase * f; else o.material.opacity *= f; o.material.depthWrite = f > .9 && o.material.opacity > .9; }); }
    est.sepAntes = est.sep;
    est.cena.children.forEach(o => { if (o.userData.chao) o.material.opacity = .28 * (1 - est.sep); });
    est.renderer.render(est.cena, est.cam);
    requestAnimationFrame(quadro);
  }

  function ligar(cv) {
    cv.style.touchAction = 'none'; const dedos = new Map(); let ini = null, distIni = 0, mexeu = 0, meio = null, arrasta = false;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    /* arrastar o desenho de lado/para cima (o ponto que a câmera olha anda junto com o dedo) */
    const mover = (dx, dy) => { const k = est.dist * .0016, dir = new T.Vector3(), dirR = new T.Vector3(), up = new T.Vector3();
      est.cam.getWorldDirection(dir); dirR.crossVectors(dir, est.cam.up).normalize(); up.crossVectors(dirR, dir).normalize();
      const d = dirR.multiplyScalar(-dx * k).add(up.multiplyScalar(dy * k)); est.foco.add(d); est.alvoFoco.add(d); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); est.arrastando = true; est.volta = null; if (est.gira) A.pc3d.girar(false); mexeu = 0; ini = [e.clientX, e.clientY, est.yaw, est.pitch]; meio = null; arrasta = e.button === 2 || e.shiftKey;
      if (dedos.size === 2) { const [a, b] = [...dedos.values()]; distIni = Math.hypot(a[0] - b[0], a[1] - b[1]) / est.dist; } });
    cv.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) { const [a, b] = [...dedos.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        est.dist = est.distAlvo = Math.min(220, Math.max(25, Math.hypot(a[0] - b[0], a[1] - b[1]) / distIni));
        if (meio) mover(m[0] - meio[0], m[1] - meio[1]); meio = m; mexeu = 99; return; }
      if (arrasta) { mover(e.clientX - ini[0], e.clientY - ini[1]); ini[0] = e.clientX; ini[1] = e.clientY; mexeu = 99; return; }
      const dx = e.clientX - ini[0], dy = e.clientY - ini[1]; mexeu = Math.max(mexeu, Math.abs(dx) + Math.abs(dy));
      est.yaw = ini[2] - dx * .008; est.pitch = Math.max(-1.45, Math.min(1.45, ini[3] + dy * .006)); });
    const solta = e => { if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); meio = null; if (dedos.size === 1) { const [r] = [...dedos.values()]; ini = [r[0], r[1], est.yaw, est.pitch]; } if (!dedos.size) est.arrastando = false; if (e.type === 'pointerup' && mexeu < 6 && !dedos.size) tocar(e); };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    /* rolar (touchpad com 2 dedos ou rodinha) move o desenho; pinça do touchpad ou Ctrl + rodinha aproxima */
    cv.addEventListener('wheel', e => { e.preventDefault(); if (est.gira) A.pc3d.girar(false);
      if (e.ctrlKey || e.metaKey) { est.dist = est.distAlvo = Math.min(220, Math.max(25, est.dist * (1 + Math.max(-.25, Math.min(.25, e.deltaY * .01))))); return; }
      const f = e.deltaMode === 1 ? 16 : 1; mover(-e.deltaX * f * .6, -e.deltaY * f * .6); }, { passive: false });
  }

  function tocar(e) {
    const cv = est.renderer.domElement, r = cv.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), est.cam);
    const acertos = ray.intersectObjects(est.pc.children, true).filter(h => h.object.isMesh && !h.object.userData.vidro && !h.object.userData.frente && !h.object.userData.atravessa && !(h.object.material.opacity < .3));
    const dentro = acertos.find(h => h.object.userData.slot !== 'gabinete'), alvo = dentro || acertos[0];
    const slot = alvo ? alvo.object.userData.slot : null;
    if (est.aoTocar) est.aoTocar(slot === est.sel ? null : slot);
  }
})();
