{
  // Mesma regra do Organize: intervalo conforme o total de revisões válidas,
  // e atraso com menos de 4 revisões válidas reinicia o progresso.
  const DIAS = [0, 1, 3, 7, 30, 90];
  const passos = document.querySelectorAll('#steps li');
  const status = document.getElementById('status');
  let validas = 2;

  // Textos da demonstração em cada idioma. O idioma.js define o lang da página.
  const TEXTOS = {
    pt: {
      proxima: d => `Próxima revisão ${d === 0 ? 'hoje' : d === 1 ? 'em 1 dia' : `em ${d} dias`}.`,
      reinicio: 'Progresso reiniciado. ',
      mantido: 'Depois da 4ª revisão, o atraso não apaga o progresso. Revise quando puder.',
    },
    en: {
      proxima: d => `Next review ${d === 0 ? 'today' : d === 1 ? 'in 1 day' : `in ${d} days`}.`,
      reinicio: 'Progress reset. ',
      mantido: "After the 4th review, being late doesn't erase your progress. Review when you can.",
    },
  };
  let aviso = '';

  const escrever = () => {
    const t = TEXTOS[document.documentElement.lang === 'en' ? 'en' : 'pt'];
    status.textContent = aviso === 'mantido' ? t.mantido : (aviso ? t[aviso] : '') + t.proxima(DIAS[validas]);
  };
  document.addEventListener('idioma', escrever);

  const mostrar = (novo = '') => {
    aviso = novo;
    passos.forEach((li, i) => {
      li.classList.toggle('done', i < validas);
      li.classList.toggle('now', i === validas);
      if (i === validas) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
    escrever();
  };

  document.getElementById('ok').addEventListener('click', () => {
    validas = Math.min(validas + 1, DIAS.length - 1);
    mostrar();
  });

  document.getElementById('late').addEventListener('click', () => {
    if (validas < 4) {
      validas = 0;
      mostrar('reinicio');
    } else {
      mostrar('mantido');
    }
  });

  mostrar();

  // Estante do Book Wise: título, largura, altura, cor da lombada, cor do texto
  const livros = [
    ['1984', 44, 190, '#0b0b0b', '#ffd21f'],
    ['Dom Quixote', 58, 236, '#ffffff', '#0b0b0b'],
    ['O Pequeno Príncipe', 46, 216, '#3a3a3a', '#fff'],
    ['Orgulho e Preconceito', 54, 250, '#fff3b0', '#0b0b0b'],
    ['Cem Anos de Solidão', 62, 228, '#1c1c1c', '#ffd21f'],
  ];
  let x = 48;
  document.getElementById('shelf').innerHTML = livros.map(([t, w, h, cor, txt]) => {
    const y = 276 - h;
    const s = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${cor}"/>
      <rect x="${x + w * .78}" y="${y}" width="${w * .22}" height="${h}" fill="#000" opacity=".18"/>
      <path d="M${x} ${y + 14}h${w}M${x} ${262}h${w}" stroke="${txt}" stroke-width="2" opacity=".6"/>
      <text transform="translate(${x + w * .42} ${y + h / 2}) rotate(-90)" text-anchor="middle" dominant-baseline="central" fill="${txt}" font-size="17" font-weight="800">${t}</text></g>`;
    x += w + 3;
    return s;
  }).join('') + '<rect y="276" width="400" height="24" fill="#0b0b0b"/>';

  // Nome: cada letra entra em sequência (animação em CSS)
  for (const el of document.querySelectorAll('.hero h1, .ghost')) {
    el.innerHTML = [...el.textContent].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
  }

  // Topo ganha fundo escuro depois da abertura
  const topo = document.querySelector('.top');
  const pintar = () => topo.classList.toggle('dark', scrollY > innerHeight * .55);
  addEventListener('scroll', pintar, { passive: true });
  pintar();

  // Menu em tela cheia
  const menu = document.getElementById('menu');
  document.getElementById('abrir').addEventListener('click', () => menu.showModal());
  document.getElementById('fechar').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });

  // Animações com GSAP. Sem a biblioteca ou com movimento reduzido, tudo já aparece no lugar.
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && window.ScrollTrigger && !parado) {
    gsap.registerPlugin(ScrollTrigger);
    const mouse = matchMedia('(hover: hover)').matches;

    // Abertura: cada camada rola em uma velocidade
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 }, defaults: { ease: 'none' } })
      .to('.ghost', { yPercent: 70 }, 0)
      .to('.me', { yPercent: 14, scale: 1.06 }, 0)
      .to('.name', { y: -60 }, 0)
      .to('.snap', { y: -190, rotation: 7 }, 0)
      .to('.talk', { y: -90 }, 0);

    // Abertura: profundidade conforme o mouse
    if (mouse) {
      const camada = (sel, forca) => {
        const x = gsap.quickTo(sel, 'x', { duration: .9, ease: 'power3' });
        return v => x(v * forca);
      };
      const camadas = [camada('.ghost', 46), camada('.me', -30), camada('.name', -10), camada('.snap', -60), camada('.talk', -38)];
      document.querySelector('.hero').addEventListener('pointermove', e => {
        const v = e.clientX / innerWidth - .5;
        camadas.forEach(f => f(v));
      });
    }

    // Telas do Organize: abrem em leque ao entrar na página
    gsap.timeline({ scrollTrigger: { trigger: '.stage', start: 'top 95%', end: 'bottom 60%', scrub: .7 }, defaults: { ease: 'none' } })
      .from('.stage .main', { yPercent: 35, rotationX: -35, transformPerspective: 1100, transformOrigin: '50% 100%' }, 0)
      .from('.stage .left', { xPercent: 55, yPercent: 30, rotation: 8 }, 0)
      .from('.stage .right', { xPercent: -55, yPercent: 30, rotation: -8 }, 0);

    // Entrada ao rolar: [gatilho, itens, estado inicial]
    const entra = (gatilho, itens, de) => document.querySelectorAll(gatilho).forEach(g => {
      ScrollTrigger.create({
        trigger: g, start: 'top 96%', once: true,
        onEnter: s => {
          // Se já passou da tela (link direto), não anima
          if (g.getBoundingClientRect().bottom < 0) return;
          gsap.from(itens ? g.querySelectorAll(itens) : g, { duration: .9, ease: 'power3.out', stagger: .09, clearProps: 'transform,opacity', ...de });
        },
      });
    });
    entra('.head', ':scope>*', { y: 60, opacity: 0 });
    entra('.more h2, .sub, .contact h2, .contact .lead, .contact .links', null, { y: 50, opacity: 0 });
    entra('.demo', null, { y: 90, rotationX: -18, transformPerspective: 1200, transformOrigin: '50% 100%', opacity: 0 });
    entra('#steps', 'i', { scaleY: 0, ease: 'elastic.out(1,.6)', duration: 1.3, delay: .2 });
    entra('.shots', 'figure', { y: 100, rotationY: i => i ? -16 : 16, transformPerspective: 1200, opacity: 0, stagger: .15 });
    entra('.cards article', null, { y: 80, opacity: 0 });
    entra('#shelf', 'g', { y: -170, opacity: 0, ease: 'bounce.out', duration: 1.1, delay: .2 });
    entra('.repos', 'li', { x: -60, opacity: 0 });
    entra('.bio', ':scope>*', { y: 50, opacity: 0 });
    entra('.path', 'li', { y: 50, opacity: 0, stagger: .14 });
    entra('.stack', ':scope>div', { y: 40, opacity: 0 });
    entra('.photo', null, { scale: .8, rotation: -8, opacity: 0, ease: 'back.out(1.6)' });
    entra('.photo', 'img', { yPercent: 50, ease: 'back.out(1.4)', duration: 1.1, clearProps: '' });

    // Linha do tempo: a barra se desenha com a rolagem
    gsap.fromTo('.path', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.path', start: 'top 92%', end: 'top 45%', scrub: .5 } });

    // Foto: acompanha o mouse
    const foto = document.querySelector('.photo');
    if (mouse) {
      foto.addEventListener('pointermove', e => {
        const r = foto.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        gsap.to(foto, { rotationY: x * 18, rotationX: -y * 18, transformPerspective: 800, duration: .5, overwrite: 'auto' });
        gsap.to('.photo img', { x: x * 22, rotation: x * 5, scale: 1.04, duration: .5, overwrite: 'auto' });
      });
      foto.addEventListener('pointerleave', () => {
        gsap.to(foto, { rotationY: 0, rotationX: 0, duration: 1, ease: 'elastic.out(1,.5)', overwrite: 'auto' });
        gsap.to('.photo img', { x: 0, rotation: 0, scale: 1, yPercent: 0, duration: 1, ease: 'elastic.out(1,.5)', overwrite: 'auto' });
      });
    }
  }
}
