// Objetos 3D com Three.js: curvas de luz no fundo escuro e xícara no contato.
// Se o navegador não tiver WebGL, o fundo fica liso e a xícara desenhada aparece.
if (window.THREE) {
  const T = THREE;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = (x, y, z = 0) => new T.Vector3(x, y, z);

  // Renderizador, luz e reflexos da xícara
  const criar = (canvas, fov) => {
    const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, 1, 6000);

    const estudio = new T.Scene();
    estudio.background = new T.Color('#d9d3bd');
    for (const [x, y, z, w, h, f] of [[0, 9, 2, 12, 8, 6], [-9, 2, 4, 3, 10, 4], [9, 0, 3, 2, 10, 2]]) {
      const luz = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(f, f, f), side: T.DoubleSide }));
      luz.position.set(x, y, z);
      luz.lookAt(0, 0, 0);
      estudio.add(luz);
    }
    const pm = new T.PMREMGenerator(r);
    cena.environment = pm.fromScene(estudio, .03).texture;
    pm.dispose();

    const sol = new T.DirectionalLight('#fff', 1.6);
    sol.position.set(-3, 5, 6);
    cena.add(sol);
    return { r, cena, cam };
  };

  // Só desenha enquanto o canvas está na tela
  const rodar = (canvas, quadro) => {
    let id = 0;
    const passo = t => { quadro(t / 1000); id = requestAnimationFrame(passo); };
    if (semMovimento) return quadro(0);
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      if (e.isIntersecting) id = requestAnimationFrame(passo);
    }).observe(canvas);
  };

  const brilho = (color, extra) => new T.MeshPhysicalMaterial({ color, roughness: .28, clearcoat: 1, clearcoatRoughness: .15, envMapIntensity: .55, ...extra });

  // Fundo escuro: curvas de luz amarela que se movem com o tempo e com a rolagem
  const luzes = () => {
    const canvas = document.getElementById('fundo'), hero = document.querySelector('.hero');
    const r = new T.WebGLRenderer({ canvas, antialias: false });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    r.outputColorSpace = T.LinearSRGBColorSpace;
    const u = { t: { value: 0 }, rol: { value: 0 }, tela: { value: new T.Vector2() } };
    const cena = new T.Scene(), cam = new T.Camera();
    cena.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: u,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
        uniform float t, rol; uniform vec2 tela;
        void main(){
          vec2 p = (gl_FragCoord.xy - .5 * tela) / tela.y;
          vec3 cor = vec3(.035, .033, .028);
          for (int i = 0; i < 4; i++) {
            float n = float(i);
            float a = -.62 + n * .13 + sin(rol * .5 + n) * .12;
            vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
            float y = mod(n * .62 + rol * .32, 2.4) - 1.2;
            float curva = y + .16 * sin(q.x * 1.7 + n * 2.1 + t * .16) + .05 * sin(q.x * 3.1 - t * .11);
            float d = q.y - curva;
            float forca = .35 + .65 * pow(.5 + .5 * sin(q.x * 1.5 + n * 1.9 + t * .35), 2.);
            cor += vec3(1., .82, .16) * exp(-abs(d) * 330.) * forca * .8;
            cor += vec3(.42, .3, .02) * exp(-abs(d) * 34.) * forca * .42;
            cor += vec3(.2, .15, .015) * (d < 0. ? exp(d * 5.) : 0.) * forca * .42;
          }
          gl_FragColor = vec4(cor, 1.);
        }`,
    })));
    const medir = () => {
      r.setSize(innerWidth, innerHeight, false);
      r.getDrawingBufferSize(u.tela.value);
    };
    const quadro = t => {
      // Escondido atrás da abertura, não precisa desenhar
      if (hero.getBoundingClientRect().bottom > innerHeight + 20) return;
      u.t.value = t;
      u.rol.value = semMovimento ? 0 : scrollY / innerHeight;
      r.render(cena, cam);
    };
    medir();
    addEventListener('resize', () => { medir(); if (semMovimento) r.render(cena, cam); });
    if (semMovimento) r.render(cena, cam);
    else rodar(canvas, quadro);
  };

  const cafe = () => {
    const canvas = document.getElementById('cafe');
    const { r, cena, cam } = criar(canvas, 28);
    canvas.closest('.cupbox').classList.add('tem3d');
    cam.position.set(0, 5.4, 12.4);
    cam.lookAt(0, .55, 0);

    const torno = (pts, mat) => new T.Mesh(new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(90), 96), mat);
    const louca = brilho('#ffffff', { side: T.DoubleSide }), preto = brilho('#141414', { side: T.DoubleSide });
    const xicara = new T.Group();
    xicara.add(
      torno([[.02, -.95], [.75, -.95], [.95, -.8], [1.45, -.1], [1.72, .85], [1.8, 1.5], [1.74, 1.57], [1.66, 1.5], [1.56, .85], [1.3, 0], [.8, -.65], [.02, -.75]], louca),
      torno([[.02, -1.1], [1.1, -1.12], [2.1, -.95], [2.75, -.66], [2.8, -.6], [2.72, -.57], [2.05, -.82], [1.1, -.98], [.02, -.98]], preto),
    );
    const alca = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(1.6, 1.1), V(2.25, 1.2), V(2.62, .75), V(2.4, .1), V(1.8, -.25), V(1.35, -.2)]), 60, .17, 18), louca);
    const liquido = new T.Mesh(new T.CircleGeometry(1.63, 72), new T.MeshStandardMaterial({ color: '#4a1f0c', roughness: .35, envMapIntensity: .18 }));
    liquido.rotation.x = -Math.PI / 2;
    liquido.position.y = 1.22;
    xicara.add(alca, liquido);

    const sombra = new T.Mesh(new T.CircleGeometry(2.75, 72), new T.MeshBasicMaterial({ color: '#c9a000' }));
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.set(.35, -1.2, .2);

    // Vapor: três fios que sobem e somem
    const fios = [-.6, 0, .6].map((x, i) => {
      const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#fff', transparent: true }));
      cena.add(m);
      return { m, x, i };
    });
    cena.add(sombra, xicara);

    const medir = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w) return;
      r.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };

    let mx = 0, my = 0, ax = 0, ay = 0;
    document.getElementById('contato').addEventListener('pointermove', e => {
      mx = e.clientX / innerWidth - .5;
      my = e.clientY / innerHeight - .5;
    });
    const quadro = t => {
      ax += (mx - ax) * .06;
      ay += (my - ay) * .06;
      xicara.rotation.set(ay * .25, -.35 + ax * 1.5 + Math.sin(t * .6) * .18, -ax * .12);
      xicara.position.y = Math.sin(t * 1.2) * .06;
      sombra.scale.setScalar(1 - Math.sin(t * 1.2) * .02);
      for (const { m, x, i } of fios) {
        const pts = [...Array(7)].map((_, k) => V(x + Math.sin(k * 1.1 - t * 1.8 + i * 2) * .035 * (k + 1), 1.55 + k * .24 + (i === 1 ? .2 : 0), 0));
        m.geometry.dispose();
        m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 36, .075, 10);
        m.material.opacity = .62 + Math.sin(t * 1.4 + i * 2) * .25;
      }
      r.render(cena, cam);
    };
    medir();
    new ResizeObserver(() => { medir(); if (semMovimento) quadro(0); }).observe(canvas);
    rodar(canvas, quadro);
  };

  for (const parte of [luzes, cafe]) {
    try { parte(); } catch (erro) { console.warn('Cena 3D indisponível:', erro.message); }
  }
}
