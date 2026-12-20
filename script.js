{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const NS = 'http://www.w3.org/2000/svg';

  /* Menú móvil */
  const toggle = $('.menu-toggle');
  const nav = $('.nav');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));

  /* Cabecera y progreso en forma de columna */
  const header = $('.site-header');
  const prog = $('.spine-progress');
  const VERTS = 14;
  prog.innerHTML = '<i></i>'.repeat(VERTS);
  const pieces = $$('i', prog);
  const onScroll = () => {
    header.classList.toggle('scrolled', scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    const lit = Math.round((max > 0 ? scrollY / max : 0) * VERTS);
    pieces.forEach((p, i) => p.classList.toggle('on', i < lit));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Aparición al hacer scroll + contadores */
  const fmt = (n, dec) => n.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const countUp = el => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    const pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (reduce) return;
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min((now - t0) / dur, 1), e = 1 - (1 - k) ** 3;
      el.textContent = pre + fmt(to * e, dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-to]', e.target).forEach(countUp);
      revealObserver.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  $$('.reveal').forEach((el, i) => {
    el.style.setProperty('--delay', (i % 4) * 0.1 + 's');
    revealObserver.observe(el);
  });

  /* Cursor propio, etiquetas y onda al hacer clic */
  if (fine && !reduce) {
    const dot = $('.cursor-dot'), ring = $('.cursor-ring'), label = $('.cursor-label');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      document.body.classList.add('has-cursor');
      dot.style.transform = `translate(${x}px, ${y}px)`;
    });
    document.addEventListener('pointerleave', () => document.body.classList.remove('has-cursor'));
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button, .hotspot');
      ring.classList.toggle('big', !!t);
      label.textContent = t ? (t.dataset.cursor || (t.matches('.hotspot') ? 'Aquí' : '')) : '';
    });
    document.addEventListener('pointerdown', e => {
      for (const cls of ['ripple', 'ripple r2']) {
        const r = document.createElement('span');
        r.className = cls;
        r.style.left = e.clientX + 'px';
        r.style.top = e.clientY + 'px';
        document.body.appendChild(r);
        r.addEventListener('animationend', () => r.remove());
      }
    });

    /* Tarjetas: inclinación y foco de luz */
    $$('.card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const b = card.getBoundingClientRect();
        const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        card.style.transform = `perspective(700px) rotateX(${(0.5 - py) * 10}deg) rotateY(${(px - 0.5) * 10}deg) translateY(-6px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });

    /* Botones magnéticos */
    $$('.btn').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const b = btn.getBoundingClientRect();
        const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
        btn.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* Columna del hero: se alinea al pasar el cursor (o al tocar) */
  const media = $('.hero-media');
  const svg = $('.hero-spine');
  const N = 11;
  const head = document.createElementNS(NS, 'circle');
  head.setAttribute('class', 'head'); head.setAttribute('r', 20); head.setAttribute('cx', 100); head.setAttribute('cy', 36);
  svg.appendChild(head);
  const verts = Array.from({ length: N }, (_, i) => {
    const disc = document.createElementNS(NS, 'ellipse');
    disc.setAttribute('class', 'disc');
    disc.setAttribute('rx', 10 + i); disc.setAttribute('ry', 3);
    const v = document.createElementNS(NS, 'rect');
    const w = 30 + i * 3.2, h = 22 + i * 0.6;
    v.setAttribute('class', 'v');
    v.setAttribute('width', w); v.setAttribute('height', h);
    v.setAttribute('x', -w / 2); v.setAttribute('y', -h / 2);
    v.setAttribute('rx', 8);
    svg.append(disc, v);
    return { v, disc, y: 76 + i * 31 };
  });
  let curve = 1, target = 1, tilt = 0, tiltTarget = 0;
  const draw = () => {
    curve += (target - curve) * 0.08;
    tilt += (tiltTarget - tilt) * 0.08;
    let prevX = 100;
    verts.forEach(({ v, disc, y }, i) => {
      const k = i / (N - 1);
      const x = 100 + curve * 38 * Math.sin(k * Math.PI * 1.6) + tilt * k * 14;
      const ang = curve * 18 * Math.cos(k * Math.PI * 1.6) + tilt * 4;
      v.setAttribute('transform', `translate(${x} ${y}) rotate(${ang})`);
      disc.setAttribute('transform', `translate(${(x + prevX) / 2} ${y - 15.5}) rotate(${ang})`);
      prevX = x;
    });
    head.setAttribute('cx', 100 + tilt * 6);
    media.classList.toggle('aligned', curve < 0.06);
    if (Math.abs(target - curve) > 0.001 || Math.abs(tiltTarget - tilt) > 0.001) requestAnimationFrame(draw);
  };
  const kick = () => requestAnimationFrame(draw);
  media.addEventListener('pointerenter', () => { target = 0; kick(); });
  media.addEventListener('pointerleave', () => { target = 1; tiltTarget = 0; kick(); });
  media.addEventListener('pointermove', e => {
    const b = media.getBoundingClientRect();
    tiltTarget = ((e.clientX - b.left) / b.width - 0.5) * 2;
    kick();
  });
  media.addEventListener('click', () => { target = target ? 0 : 1; kick(); });
  if (!fine) $('.hint-off').textContent = 'Toca aquí para alinear la columna';
  if (reduce) curve = target;
  draw();

  /* ¿Dónde te duele? */
  const zones = [
    { id: 'cuello', x: 100, y: 68, zone: 'Cuello y cervicales', title: 'Dolor cervical y tensión', text: 'Horas frente al ordenador, estrés o mala postura cargan el cuello y pueden dar dolor de cabeza. Liberamos la tensión y te enseñamos a cuidar tu postura.', tags: ['Terapia manual', 'Punción seca', 'Reeducación postural'] },
    { id: 'hombro', x: 142, y: 90, zone: 'Hombro', title: 'Hombro dolorido o rígido', text: 'Tendinitis, sobrecargas o lesiones deportivas que limitan levantar el brazo. Recuperamos movilidad y fuerza de forma progresiva.', tags: ['Ejercicio terapéutico', 'Terapia manual', 'Vendaje neuromuscular'] },
    { id: 'espalda', x: 100, y: 176, zone: 'Espalda y lumbares', title: 'Dolor lumbar', text: 'Lumbalgias, ciática o contracturas que no te dejan moverte con libertad. Tratamos el origen y fortalecemos la zona para evitar recaídas.', tags: ['Terapia manual', 'Ejercicio terapéutico', 'Masaje descontracturante'] },
    { id: 'muneca', x: 168, y: 236, zone: 'Muñeca y mano', title: 'Muñeca y mano', text: 'Túnel carpiano, esguinces o sobrecarga por uso repetido. Reducimos el dolor y recuperamos la función de la mano.', tags: ['Terapia manual', 'Ejercicio terapéutico'] },
    { id: 'rodilla', x: 80, y: 310, zone: 'Rodilla', title: 'Rodilla', text: 'Lesiones de menisco o ligamentos, dolor al correr o recuperación tras cirugía. Te devolvemos la confianza para volver a moverte.', tags: ['Fisioterapia deportiva', 'Readaptación', 'Postoperatorio'] },
    { id: 'tobillo', x: 123, y: 392, zone: 'Tobillo y pie', title: 'Tobillo y pie', text: 'Esguinces, fascitis plantar o tendinitis de Aquiles. Tratamos la lesión y trabajamos el equilibrio para que no se repita.', tags: ['Fisioterapia deportiva', 'Ejercicio terapéutico', 'Punción seca'] }
  ];
  const g = $('.hotspots');
  const panel = $('.pain-panel');
  const cta = $('.pain-cta');
  let chosen = null;
  zones.forEach(z => {
    const h = document.createElementNS(NS, 'g');
    h.setAttribute('class', 'hotspot');
    h.setAttribute('tabindex', '0');
    h.setAttribute('role', 'button');
    h.setAttribute('aria-label', z.zone);
    h.innerHTML = `<circle class="halo" cx="${z.x}" cy="${z.y}" r="8"/><circle class="core" cx="${z.x}" cy="${z.y}" r="7"/><circle cx="${z.x}" cy="${z.y}" r="18" fill="transparent"/>`;
    const pick = () => {
      chosen = z;
      $$('.hotspot', g).forEach(o => o.classList.toggle('active', o === h));
      $('.pain-zone', panel).textContent = z.zone;
      $('.pain-title', panel).textContent = z.title;
      $('.pain-text', panel).textContent = z.text;
      $('.pain-tags', panel).innerHTML = z.tags.map(t => `<li>${t}</li>`).join('');
      cta.hidden = false;
      panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
    };
    h.addEventListener('click', pick);
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    g.appendChild(h);
  });
  cta.addEventListener('click', () => {
    const msg = $('#mensaje');
    if (chosen && msg && !msg.value) msg.value = `Tengo molestias en: ${chosen.zone.toLowerCase()}. `;
  });
}
