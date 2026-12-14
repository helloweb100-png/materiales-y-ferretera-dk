/* ==========================================================
   Materiales & Ferretera DK — comportamiento de la página
   - Un solo número de WhatsApp (constante WHATSAPP)
   - Todo el contenido es visible aunque falle algo de JS
   ========================================================== */
(function () {
  'use strict';

  // ► ÚNICO lugar donde vive el número (formato 52 + 10 dígitos). Si queda vacío, se ocultan los botones de WhatsApp.
  const WHATSAPP = '527971106845';
  const TZ = 'America/Mexico_City';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const root = document.documentElement;
  const rm = root.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(pointer: fine)').matches;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- WhatsApp ---------- */
  const wa = msg => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  function iniciarWA() {
    if (!WHATSAPP) { root.classList.add('sin-wa'); return; }
    $$('[data-wa]').forEach(a => {
      a.href = wa(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- Hora de México y estado abierto/cerrado ---------- */
  const HOR = { 0: [10, 16], 1: [7, 18], 2: [7, 18], 3: [7, 18], 4: [7, 18], 5: [7, 18], 6: [7, 16] };
  const DIAS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const fmtMx = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false });
  function ahoraMx() {
    const o = {};
    fmtMx.formatToParts(new Date()).forEach(p => { o[p.type] = p.value; });
    return { d: DIAS[o.weekday], h: (+o.hour) % 24, m: +o.minute, s: +o.second };
  }
  function hora12(h) { const s = h >= 12 ? 'pm' : 'am'; const x = h % 12 === 0 ? 12 : h % 12; return x + ':00 ' + s; }
  function estado() {
    const n = ahoraMx();
    const dec = n.h + n.m / 60;
    const [ab, ce] = HOR[n.d];
    if (dec >= ab && dec < ce) {
      return { abierto: true, chip: 'Abierto ahora · cierra a las ' + hora12(ce), grande: 'Abierto ahora — cerramos a las ' + hora12(ce), corto: 'Abierto ahora, cerramos a las ' + hora12(ce) };
    }
    let txt;
    if (dec < ab) txt = 'abrimos hoy a las ' + hora12(ab);
    else { const sig = HOR[(n.d + 1) % 7]; txt = 'abrimos mañana a las ' + hora12(sig[0]); }
    return { abierto: false, chip: 'Cerrado · ' + txt, grande: 'Cerrado ahora — ' + txt, corto: 'Cerrado ahora, ' + txt };
  }
  function actualizarEstado() {
    const e = estado(), n = ahoraMx();
    const chip = $('#chipEstado'), ct = $('#chipTxt');
    if (chip && ct) { ct.textContent = e.chip; chip.classList.toggle('cerrado', !e.abierto); }
    const g = $('#horEstado');
    if (g) { g.textContent = e.grande; g.classList.toggle('abierto', e.abierto); g.classList.toggle('cerrado', !e.abierto); }
    const b = $('#bentoEstado'); if (b) b.textContent = e.corto;
    // día de hoy en tabla y puntos
    $$('.fila').forEach(f => f.classList.toggle('hoy', +f.dataset.d === n.d));
    $$('#diasSemana li').forEach(li => li.classList.toggle('hoy', +li.dataset.d === n.d));
    // línea «ahora» (pista de 6:00 a 19:00)
    const pos = clamp((n.h + n.m / 60 - 6) / 13, 0, 1) * 100;
    $$('.ahora').forEach(a => { a.style.left = pos + '%'; });
  }

  /* ---------- Cargador ---------- */
  function listo() { document.dispatchEvent(new Event('dk:listo')); }
  function cargador() {
    const c = $('#cargador');
    if (!c) { root.classList.remove('cargando'); listo(); return; }
    const num = $('#cgNum'), barra = $('#cgBarra');
    const marcas = [$('#cg1'), $('#cg2'), $('#cg3')];
    const dur = rm ? 500 : 1300;
    const t0 = performance.now();
    let terminado = false;
    function fin() {
      if (terminado) return; terminado = true;
      root.classList.remove('cargando');
      listo();
      if (rm) c.classList.add('fade'), (c.style.opacity = '0');
      else c.classList.add('abre');
      setTimeout(() => { c.hidden = true; }, rm ? 450 : 650);
    }
    function paso(t) {
      const k = clamp((t - t0) / dur);
      const pct = Math.round(easeOut(k) * 100);
      if (num) num.textContent = String(pct).padStart(3, '0');
      if (barra) barra.style.width = pct + '%';
      [30, 60, 90].forEach((u, i) => { if (marcas[i] && pct >= u) marcas[i].classList.add('ok'); });
      if (k < 1) requestAnimationFrame(paso);
      else setTimeout(fin, rm ? 100 : 80);
    }
    requestAnimationFrame(paso);
    setTimeout(fin, 2300); // respaldo
  }

  /* ---------- Intro del hero ---------- */
  function introHero() {
    root.classList.add('hero-listo');
    if (window.anime && !rm) {
      try {
        anime({ targets: '.placa-caida', translateY: ['-120%', '0%'], duration: 1600, easing: 'easeOutElastic(1, .6)' });
      } catch (e) { /* sin anime: ya es visible */ }
    }
  }

  /* ---------- Revelado con respaldo por geometría ---------- */
  const revelables = $$('[data-reveal]');
  function contar(el) {
    $$('[data-cuenta]', el).forEach(s => {
      const fin = +s.dataset.cuenta;
      if (rm || !window.anime) { s.textContent = fin; return; }
      const o = { v: 0 };
      try {
        anime({ targets: o, v: fin, round: 1, duration: 1400, easing: 'easeOutCubic', update: () => { s.textContent = o.v; }, complete: () => { s.textContent = fin; } });
      } catch (e) { s.textContent = fin; }
    });
  }
  function mostrar(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (el.classList.contains('dato')) contar(el);
  }
  function geometria() {
    const h = window.innerHeight;
    revelables.forEach(el => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * .96 && r.bottom > 0) mostrar(el);
    });
    const ci = $('#contacto');
    if (ci && !ci.classList.contains('barre')) {
      const r = ci.getBoundingClientRect();
      if (r.top < h * .7 && r.bottom > 0) ci.classList.add('barre');
    }
  }
  function iniciarReveal() {
    $$('[data-stagger]').forEach(g => {
      $$(':scope > [data-reveal]', g).forEach((e, i) => e.style.setProperty('--d', (i * 90) + 'ms'));
    });
    if (rm || !('IntersectionObserver' in window)) {
      revelables.forEach(mostrar); $('#contacto') && $('#contacto').classList.add('barre'); return;
    }
    const io = new IntersectionObserver(es => {
      es.forEach(en => { if (en.isIntersecting) { mostrar(en.target); io.unobserve(en.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    revelables.forEach(e => io.observe(e));
    const ci = $('#contacto');
    if (ci) {
      const io2 = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { ci.classList.add('barre'); io2.disconnect(); } }), { threshold: .25 });
      io2.observe(ci);
    }
    setTimeout(geometria, 2000);
    setTimeout(geometria, 4500);
  }

  /* ---------- Bucle de scroll (progreso --p) ---------- */
  const el = {
    hero: $('#inicio'), cat: $('#catalogo'), portal: $('#portal'), obra: $('#obra'),
    header: $('#header'), regla: $('#reglaTxt'),
  };
  const secciones = $$('section[data-nombre]');
  const etapas = ['cimentación', 'estructura', 'muros y losa', 'acabados'];
  let etapaActual = -1;
  let sucio = true;
  let catPista = $('#catPista');
  const paneles = $$('.panel');

  function progreso(nodo) {
    const r = nodo.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  }
  function tick() {
    sucio = false;
    const h = window.innerHeight;
    const doc = document.documentElement;
    const sp = clamp(window.scrollY / Math.max(1, doc.scrollHeight - h));
    root.style.setProperty('--sp', sp.toFixed(4));
    if (el.header) el.header.classList.toggle('solido', window.scrollY > 40);

    if (!rm) {
      if (el.hero) {
        const r = el.hero.getBoundingClientRect();
        el.hero.style.setProperty('--p', clamp(-r.top / r.height).toFixed(4));
      }
      // catálogo (escritorio, anclado)
      if (el.cat && catPista && window.innerWidth >= 900) {
        const p = progreso(el.cat);
        el.cat.style.setProperty('--p', p.toFixed(4));
        const max = catPista.scrollWidth - window.innerWidth;
        catPista.style.setProperty('--x', (-p * Math.max(0, max)).toFixed(1) + 'px');
        paneles.forEach(pn => {
          const r = pn.getBoundingClientRect();
          const d = (r.left + r.width / 2 - window.innerWidth / 2) / window.innerWidth;
          pn.style.setProperty('--par', clamp(-d * 12, -12, 12).toFixed(2));
        });
      }
      // portal
      if (el.portal) {
        const p = progreso(el.portal);
        const e = easeInOut(clamp(p / .55));
        const s = el.portal.style;
        s.setProperty('--p', p.toFixed(4));
        s.setProperty('--e', e.toFixed(4));
        s.setProperty('--l1', clamp((p - .5) / .1).toFixed(3));
        s.setProperty('--l2', clamp((p - .62) / .1).toFixed(3));
        s.setProperty('--l3', clamp((p - .74) / .1).toFixed(3));
        s.setProperty('--l4', clamp((p - .88) / .08).toFixed(3));
      }
      // ruta de obra
      if (el.obra) {
        const p = progreso(el.obra);
        el.obra.style.setProperty('--p', p.toFixed(4));
        const i = clamp(Math.floor(p * 4), 0, 3);
        if (i !== etapaActual) { etapaActual = i; marcarEtapa(i); }
      }
    }
    // regla: sección actual
    if (el.regla) {
      let nombre = secciones[0] ? secciones[0].dataset.nombre : '';
      secciones.forEach(s => { if (s.getBoundingClientRect().top <= h * .4) nombre = s.dataset.nombre; });
      if (el.regla.textContent !== nombre) el.regla.textContent = nombre;
    }
    geometria();
  }
  function pedir() { if (!sucio) { sucio = true; requestAnimationFrame(tick); } }
  function marcarEtapa(i) {
    $$('.etapa').forEach((e, k) => e.classList.toggle('is-activa', k === i));
    const t = $('#obraBtnTxt'), b = $('#obraBtn');
    if (t) t.textContent = 'Mi obra va en ' + etapas[i] + ': escribir';
    if (b) {
      b.dataset.wa = 'Hola, mi obra va en la etapa de ' + etapas[i] + ' y quiero cotizar material. Vi su página de Materiales & Ferretera DK.';
      if (WHATSAPP) b.href = wa(b.dataset.wa);
    }
  }

  /* ---------- Menú móvil ---------- */
  function iniciarMenu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    const cerrar = () => { root.classList.remove('menu-abierto'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Abrir menú'); m.setAttribute('aria-hidden', 'true'); };
    b.addEventListener('click', () => {
      const abre = !root.classList.contains('menu-abierto');
      root.classList.toggle('menu-abierto', abre);
      b.setAttribute('aria-expanded', String(abre));
      b.setAttribute('aria-label', abre ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', String(!abre));
    });
    $$('a', m).forEach(a => a.addEventListener('click', cerrar));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
    addEventListener('resize', () => { if (innerWidth >= 1024) cerrar(); });
  }

  /* ---------- Brasas (canvas) ---------- */
  function brasas() {
    const cv = $('#brasas'); if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, visible = true, ps = [], t = 0;
    const mouse = { x: -999, y: -999 };
    const N = window.innerWidth < 700 ? 36 : 70;
    function tam() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cv.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nueva(ini) {
      return { x: Math.random() * w, y: ini ? Math.random() * h : h + 10, r: .8 + Math.random() * 2.2, v: .25 + Math.random() * .9, f: Math.random() * 6.28, a: .45 + Math.random() * .55, c: Math.random() < .65 ? '242,140,22' : '246,217,160', vx: 0 };
    }
    function dibujar() {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ps.forEach(p => {
        const al = p.a * (.6 + .4 * Math.sin(t * 3 + p.f));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx.fillStyle = 'rgba(' + p.c + ',' + (al * .12).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = 'rgba(' + p.c + ',' + al.toFixed(3) + ')'; ctx.fill();
      });
    }
    function paso() {
      requestAnimationFrame(paso);
      if (!visible || document.hidden) return;
      t += .016;
      ps.forEach(p => {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400 && d2 > 1) { const d = Math.sqrt(d2); p.vx += dx / d * (1 - d / 120) * 1.6; p.y += dy / d * (1 - d / 120) * 1.2; }
        p.vx *= .92;
        p.x += Math.sin(p.f + t) * .4 + p.vx;
        p.y -= p.v;
        if (p.y < -10 || p.x < -20 || p.x > w + 20) Object.assign(p, nueva(false));
      });
      dibujar();
    }
    tam();
    for (let i = 0; i < N; i++) ps.push(nueva(true));
    addEventListener('resize', tam);
    const hero = $('#inicio');
    if (hero) {
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
      hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    if (rm) { dibujar(); return; }
    requestAnimationFrame(paso);
  }

  /* ---------- Interacción del hero (placa 3D y destello) ---------- */
  function heroInteraccion() {
    const hero = $('#inicio'), tilt = $('#placaTilt'), esc = $('#escena');
    if (!hero || !fino || rm) return;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--gx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      if (tilt && esc) {
        const c = esc.getBoundingClientRect();
        const nx = clamp((e.clientX - (c.left + c.width / 2)) / (window.innerWidth / 2), -1, 1);
        const ny = clamp((e.clientY - (c.top + c.height / 2)) / (window.innerHeight / 2), -1, 1);
        tilt.style.setProperty('--ry', (nx * 9).toFixed(2) + 'deg');
        tilt.style.setProperty('--rx', (-ny * 9).toFixed(2) + 'deg');
      }
    });
    hero.addEventListener('pointerleave', () => { if (tilt) { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); } });
  }

  /* ---------- Cursor tuerca y botones magnéticos ---------- */
  function cursor() {
    const c = $('#cursor'); if (!c || !fino) return;
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, visto = false;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!visto) { visto = true; cx = x; cy = y; c.classList.add('activo'); } });
    document.addEventListener('pointerover', e => { c.classList.toggle('grande', !!e.target.closest('a,button,summary,label,input,textarea')); });
    document.addEventListener('mouseleave', () => c.classList.remove('activo'));
    (function bucle() {
      cx += (x - cx) * .18; cy += (y - cy) * .18;
      c.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(bucle);
    })();
    if (rm) return;
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--tx', (clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8).toFixed(1) + 'px');
        b.style.setProperty('--ty', (clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }

  /* ---------- Catálogo móvil: puntos indicadores ---------- */
  function catalogoMovil() {
    const pista = $('#catPista'), pts = $$('#catPuntos i');
    if (!pista || !pts.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => {
      es.forEach(en => { if (en.isIntersecting) { const i = paneles.indexOf(en.target); pts.forEach((p, k) => p.classList.toggle('is-on', k === i)); } });
    }, { root: pista, threshold: .6 });
    paneles.forEach(p => io.observe(p));
  }

  /* ---------- Marcas: foco que sigue al puntero ---------- */
  function marcas() {
    const ms = $$('.marca'); if (!ms.length) return;
    ms.forEach(m => {
      m.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = m.getBoundingClientRect();
        m.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        m.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      m.addEventListener('pointerleave', () => { m.style.setProperty('--mx', '-300px'); m.style.setProperty('--my', '-300px'); });
    });
    if (!fino && !rm) {
      let i = 0;
      const foco = () => {
        ms.forEach((m, k) => {
          const on = k === i;
          m.style.setProperty('--mx', on ? m.offsetWidth * .5 + 'px' : '-300px');
          m.style.setProperty('--my', on ? m.offsetHeight * .5 + 'px' : '-300px');
        });
        i = (i + 1) % ms.length;
      };
      foco(); setInterval(() => { if (!document.hidden) foco(); }, 1800);
    }
  }

  /* ---------- Bento: reloj, tilt 3D, chat ---------- */
  function reloj() {
    const g = $('#relojMarcas'); if (!g) return;
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 12; i++) {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', 100); l.setAttribute('x2', 100); l.setAttribute('y1', 16); l.setAttribute('y2', i % 3 === 0 ? 30 : 23);
      l.setAttribute('transform', 'rotate(' + (i * 30) + ' 100 100)');
      g.appendChild(l);
    }
    const hH = $('#hH'), hM = $('#hM'), hS = $('#hS');
    function poner() {
      const n = ahoraMx();
      const ms = new Date().getMilliseconds();
      const s = n.s + ms / 1000;
      hS.setAttribute('transform', 'rotate(' + (s * 6).toFixed(2) + ' 100 100)');
      hM.setAttribute('transform', 'rotate(' + ((n.m + s / 60) * 6).toFixed(2) + ' 100 100)');
      hH.setAttribute('transform', 'rotate(' + (((n.h % 12) + n.m / 60) * 30).toFixed(2) + ' 100 100)');
    }
    poner();
    setInterval(() => { if (!document.hidden) poner(); }, rm ? 1000 : 100);
  }
  function tilt3d() {
    if (!fino || rm) return;
    $$('.tilt').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((nx - .5) * 8).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((.5 - ny) * 8).toFixed(2) + 'deg');
        c.style.setProperty('--bx', (nx * 100) + '%');
        c.style.setProperty('--by', (ny * 100) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }
  function chat() {
    const t = $('#chatTxt'), ok = $('#chatOk'); if (!t) return;
    const msg = 'Hola DK, ¿me cotizan cemento y varilla?';
    if (rm) { t.textContent = msg; if (ok) ok.classList.add('ok'); return; }
    let i = 0;
    function escribir() {
      if (document.hidden) { setTimeout(escribir, 500); return; }
      if (i <= msg.length) { t.textContent = msg.slice(0, i++); setTimeout(escribir, 55 + Math.random() * 40); }
      else { if (ok) ok.classList.add('ok'); setTimeout(() => { if (ok) ok.classList.remove('ok'); i = 0; t.textContent = ''; setTimeout(escribir, 500); }, 2600); }
    }
    escribir();
  }

  /* ---------- Formulario + ticket ---------- */
  function lista() {
    const f = $('#form'); if (!f) return;
    const tk = $('#tkLineas'), fecha = $('#tkFecha'), err = $('#formError'), ticket = $('#ticket');
    if (fecha) fecha.textContent = new Date().toLocaleDateString('es-MX', { timeZone: TZ, day: '2-digit', month: 'long', year: 'numeric' });
    function datos() {
      const nombre = f.nombre.value.trim();
      const mats = $$('input[name="mat"]:checked', f).map(i => i.value);
      const detalle = f.detalle.value.trim();
      const c = $('input[name="cuando"]:checked', f);
      return { nombre, mats, detalle, cuando: c ? c.value : '' };
    }
    function pintar() {
      const d = datos();
      const filas = [['Nombre', d.nombre], ['Necesito', d.mats.join(', ')], ['Detalle', d.detalle], ['Para cuándo', d.cuando]];
      tk.textContent = '';
      filas.forEach(([k, v]) => {
        const li = document.createElement('li');
        const a = document.createElement('span'); a.textContent = k;
        const b = document.createElement('b'); b.textContent = v || '—';
        if (!v) li.className = 'vacio';
        li.append(a, b); tk.appendChild(li);
      });
    }
    f.addEventListener('input', pintar);
    f.addEventListener('change', pintar);
    pintar();
    f.addEventListener('submit', e => {
      e.preventDefault();
      err.textContent = '';
      const d = datos();
      if (!d.nombre) { err.textContent = 'Escribe tu nombre para que sepamos con quién hablamos.'; f.nombre.focus(); return; }
      if (!d.mats.length) { err.textContent = 'Elige al menos un material para armar tu lista.'; return; }
      if (!WHATSAPP) { err.textContent = 'Por ahora el envío por WhatsApp no está disponible.'; return; }
      let m = 'Hola, soy ' + d.nombre + '. Necesito: ' + d.mats.join(', ') + '.';
      if (d.detalle) m += ' Detalle: ' + d.detalle + '.';
      if (d.cuando) m += ' Lo ocupo: ' + d.cuando + '.';
      m += ' Vi su página de Materiales & Ferretera DK.';
      const url = wa(m);
      if (ticket && !rm) { ticket.classList.remove('imprimiendo'); void ticket.offsetWidth; ticket.classList.add('imprimiendo'); }
      err.textContent = 'Listo, abriendo WhatsApp con tu lista…';
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (x) { /* nada */ } } else { window.location.href = url; }
    });
  }

  /* ---------- Pie, flotante y varios ---------- */
  function subir() {
    const b = $('#subir'); if (!b) return;
    b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }));
  }
  function flotante() {
    const et = $('#waEtiqueta'), x = $('#waCerrar');
    if (!et || !WHATSAPP) return;
    let visto = false;
    try { visto = sessionStorage.getItem('dkEtiqueta') === '1'; } catch (e) { /* nada */ }
    if (!visto) setTimeout(() => { et.hidden = false; }, 9000);
    if (x) x.addEventListener('click', () => { et.hidden = true; try { sessionStorage.setItem('dkEtiqueta', '1'); } catch (e) { /* nada */ } });
  }

  /* ---------- Arranque ---------- */
  function init() {
    iniciarWA();
    iniciarMenu();
    iniciarReveal();
    actualizarEstado();
    setInterval(actualizarEstado, 30000);
    reloj(); chat(); tilt3d(); marcas(); catalogoMovil();
    brasas(); heroInteraccion(); cursor(); lista(); subir(); flotante();
    if (rm) {
      // estados finales (sin animación de scroll)
      ['portal', 'obra', 'catalogo'].forEach(id => { const n = document.getElementById(id); if (n) n.style.setProperty('--p', 1); });
      marcarEtapa(0);
      $$('.etapa').forEach(e => e.classList.add('is-activa'));
    }
    document.addEventListener('dk:listo', introHero, { once: true });
    setTimeout(introHero, 3200); // respaldo: el hero siempre termina visible
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    tick();
    setTimeout(geometria, 2000);
    cargador();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
