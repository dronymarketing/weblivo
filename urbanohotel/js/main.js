/* ============================================================
   HOTEL URBANO — BORRADOR
   Scroll nativo. GSAP solo para lo atado al scroll (C, E y apariciones).
   La reserva no consulta disponibilidad: arma el pedido y lo manda
   por WhatsApp a la recepción.
   ============================================================ */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WHATSAPP = '59896402276';

  /* ----------------------------------------------------------
     ALTO REAL DE PANTALLA — Chrome Android no siempre respeta
     100svh: se mide y se pisa en var(--vh100, 100svh).
  ---------------------------------------------------------- */
  function fijarAltoReal() {
    var alto = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    raiz.style.setProperty('--vh100', alto + 'px');
  }
  fijarAltoReal();
  window.addEventListener('resize', fijarAltoReal);
  window.addEventListener('orientationchange', fijarAltoReal);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fijarAltoReal);

  /* ----------------------------------------------------------
     NAV — transparente en el tope, vidrio sobre el hero,
     sólido cuando el contenido ya tapó el hero.
     Barra de reserva del celular: aparece cuando el hero quedó atrás.
  ---------------------------------------------------------- */
  var nav = document.querySelector('.nav');
  var hero = document.querySelector('.hero');
  var barra = document.querySelector('.barra-reserva');
  var pie = document.querySelector('.pie');
  var umbralSolido = Infinity;

  function medirUmbral() {
    if (hero && nav) umbralSolido = Math.max(80, hero.offsetHeight - nav.offsetHeight);
  }

  function estadoNav() {
    var y = window.scrollY || window.pageYOffset;
    var tope = y < 80;
    var solido = y >= umbralSolido;
    nav.classList.toggle('es-tope', tope);
    nav.classList.toggle('es-solido', solido);
    nav.classList.toggle('es-glass', !tope && !solido);
    if (typeof pintarBarras === 'function') pintarBarras();

    if (barra) {
      /* se va cuando asoma el pie, para no taparlo */
      var enPie = pie && pie.getBoundingClientRect().top < window.innerHeight;
      var ver = solido && !enPie;
      if (ver !== barra.classList.contains('ver')) {
        barra.classList.toggle('ver', ver);
        barra.setAttribute('aria-hidden', ver ? 'false' : 'true');
        barra.querySelectorAll('a, button').forEach(function (b) { b.tabIndex = ver ? 0 : -1; });
        pintarBarras();
      }
    }
  }

  var anchoPrevio = window.innerWidth;
  medirUmbral();
  estadoNav();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { medirUmbral(); estadoNav(); });
  window.addEventListener('resize', function () {
    if (window.innerWidth === anchoPrevio) return;   // el resize de la barra del navegador no cuenta
    anchoPrevio = window.innerWidth;
    medirUmbral();
    estadoNav();
  });
  var pendiente = false;
  window.addEventListener('scroll', function () {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () { estadoNav(); pendiente = false; });
  }, { passive: true });

  /* ----------------------------------------------------------
     MENÚ — panel desde la derecha (solo celular)
  ---------------------------------------------------------- */
  var boton = document.querySelector('.nav__hamburguesa');
  var menu = document.getElementById('menu');
  var veloMenu = document.querySelector('.menu__velo');
  var DUR_CIERRE = reducido ? 0 : 350;

  menu.querySelectorAll('.menu__lista li').forEach(function (li, i) { li.style.setProperty('--i', i); });

  function menuAbierto() { return raiz.classList.contains('menu-abierto'); }
  function abrirMenu() {
    raiz.classList.add('menu-abierto');
    boton.setAttribute('aria-expanded', 'true');
    boton.setAttribute('aria-label', 'Cerrar menú');
    pintarBarras();
    var primero = menu.querySelector('a');
    if (primero) setTimeout(function () { primero.focus({ preventScroll: true }); }, 60);
  }
  function cerrarMenu(devolverFoco) {
    raiz.classList.remove('menu-abierto');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Abrir menú');
    pintarBarras();
    if (devolverFoco) boton.focus({ preventScroll: true });
  }
  boton.addEventListener('click', function () { menuAbierto() ? cerrarMenu(true) : abrirMenu(); });
  veloMenu.addEventListener('click', function () { cerrarMenu(true); });

  document.addEventListener('keydown', function (e) {
    if (!menuAbierto()) return;
    if (e.key === 'Escape') { cerrarMenu(true); return; }
    if (e.key !== 'Tab') return;
    var lista = [boton].concat(Array.prototype.slice.call(menu.querySelectorAll('a[href], button')));
    var i = lista.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); lista[lista.length - 1].focus(); }
    else if (!e.shiftKey && i === lista.length - 1) { e.preventDefault(); lista[0].focus(); }
  });

  /* El menú se cierra antes de que arranque el scroll */
  menu.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (hash.charAt(0) !== '#') { cerrarMenu(false); return; }
    var destino = document.querySelector(hash);
    if (!destino) return;
    e.preventDefault();
    cerrarMenu(false);
    setTimeout(function () {
      destino.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' });
      history.pushState(null, '', hash);
    }, DUR_CIERRE);
  });

  /* Ítem activo (menú y links de escritorio) */
  var anclas = document.querySelectorAll('a[data-tipo="ancla"]');
  if ('IntersectionObserver' in window) {
    var ioActivo = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        anclas.forEach(function (a) {
          if (a.getAttribute('href') !== '#' + en.target.id) return;
          if (en.isIntersecting) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('#inicio, .seccion[id]').forEach(function (s) { ioActivo.observe(s); });
  }

  /* ----------------------------------------------------------
     TEMAS POR SECCIÓN (F) — el fondo de <main> toma el color de la
     sección que cruza el medio de la pantalla. Barras del sistema
     al tono.
  ---------------------------------------------------------- */
  var contenido = document.querySelector('.contenido');
  var COLORES = { lino: '#F4F1EC', arena: '#E6E0D6', petroleo: '#1E5C5E', tinta: '#16130F' };
  var metaTema = document.querySelector('meta[name="theme-color"]');
  var temaActual = contenido.getAttribute('data-tema-actual');

  /* El nav, la barra de arriba de Android (theme-color) y la de abajo toman
     el color de la sección que está al medio de la pantalla. Sobre el hero,
     tinta: el nav es transparente o vidrio sobre una foto oscura. */
  function pintarBarras() {
    if (!temaActual) return;
    var sobreHero = !nav.classList.contains('es-solido');
    nav.setAttribute('data-tema', temaActual);
    nav.classList.toggle('es-claro', temaActual === 'lino' || temaActual === 'arena');
    var arriba = sobreHero ? COLORES.tinta : (COLORES[temaActual] || COLORES.tinta);
    if (menuAbierto()) arriba = COLORES.tinta;
    if (metaTema && metaTema.getAttribute('content') !== arriba) metaTema.setAttribute('content', arriba);
    var abajo = (sobreHero || (barra && barra.classList.contains('ver'))) ? COLORES.tinta : (COLORES[temaActual] || COLORES.tinta);
    raiz.style.setProperty('--barra-inferior', abajo);
  }

  if ('IntersectionObserver' in window) {
    raiz.classList.add('temas');
    var ioTema = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        temaActual = en.target.getAttribute('data-tema');
        contenido.setAttribute('data-tema-actual', temaActual);
        pintarBarras();
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    contenido.querySelectorAll('[data-tema]').forEach(function (s) { ioTema.observe(s); });
  }
  pintarBarras();

  /* ----------------------------------------------------------
     APARICIONES — escalonado entre hermanos. Con GSAP van atadas
     al scroll (más abajo); sin GSAP, una sola vez al entrar.
  ---------------------------------------------------------- */
  var aparecen = document.querySelectorAll('[data-reveal]');
  aparecen.forEach(function (el) {
    var hermanos = Array.prototype.filter.call(el.parentElement.children, function (h) { return h.hasAttribute('data-reveal'); });
    el.style.setProperty('--i', hermanos.indexOf(el));
  });

  var hayGsap = !!(window.gsap && window.ScrollTrigger) && !reducido;
  if (hayGsap) {
    gsap.registerPlugin(ScrollTrigger);
    raiz.classList.add('reveal-scrub');
  } else if ('IntersectionObserver' in window && !reducido) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.15 });
    aparecen.forEach(function (el) { io.observe(el); });
  } else {
    aparecen.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ----------------------------------------------------------
     FOTOS A SANGRE (C) — máscara + zoom atados al dedo
  ---------------------------------------------------------- */
  if (hayGsap) {
    var zoom = window.innerWidth < 768 ? 1.15 : 1.3;
    document.querySelectorAll('[data-banda]').forEach(function (banda) {
      var marco = banda.querySelector('.banda__marco');
      var img = marco.querySelectorAll('img');
      var rotulo = banda.querySelector('.rotulo');
      function st() { return { trigger: banda, start: 'top 90%', end: 'top 25%', scrub: 0.5 }; }
      gsap.fromTo(marco, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: st() });
      gsap.fromTo(img, { scale: zoom }, { scale: 1, ease: 'none', scrollTrigger: st() });
      if (rotulo) gsap.fromTo(rotulo, { opacity: 0 }, { opacity: 1, ease: 'none',
        scrollTrigger: { trigger: banda, start: 'top 45%', end: 'top 30%', scrub: 0.5 } });
    });
  }

  /* ----------------------------------------------------------
     RECORRIDO (E) — galería anclada: la pantalla queda fija y cada
     foto sube y tapa a la anterior, que se achica y se apaga.
     90% de pantalla por foto en celular (más se hace eterno).
  ---------------------------------------------------------- */
  var pila = document.querySelector('[data-pila]');
  if (pila && hayGsap) {
    var fotos = pila.querySelectorAll('.pila__foto');
    if (fotos.length > 1) {
      pila.classList.add('pila-activa');
      var altoNav = function () { return nav ? nav.offsetHeight : 0; };
      var tramo = function () { return window.innerHeight * (window.innerWidth < 768 ? 0.9 : 1); };
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          refreshPriority: 1,
          trigger: pila,
          start: function () { return 'top ' + altoNav() + 'px'; },
          end: function () { return '+=' + tramo() * (fotos.length - 1 + 0.3); },
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });
      for (var f = 1; f < fotos.length; f++) {
        tl.fromTo(fotos[f], { yPercent: 105 }, { yPercent: 0, duration: 1 }, f - 1);
        tl.to(fotos[f - 1], { scale: 0.94, '--apagado': 0.55, duration: 1 }, f - 1);
      }
      tl.to({}, { duration: 0.3 });   // respiro con la última foto antes de soltar
    }
  }

  /* Apariciones atadas al scroll: al final, para medirse con el pin ya reservado */
  if (hayGsap) {
    aparecen.forEach(function (el) {
      var i = Math.min(parseInt(el.style.getPropertyValue('--i'), 10) || 0, 4) * 4;
      gsap.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top ' + (96 - i) + '%', end: 'top ' + (74 - i) + '%', scrub: 0.6 } });
    });
    if (ScrollTrigger.sort) ScrollTrigger.sort();
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ----------------------------------------------------------
     GALERÍAS DE HABITACIÓN (H) — Splide con fundido
  ---------------------------------------------------------- */
  function montarGaleria(el) {
    if (!window.Splide) return;
    var total = el.querySelectorAll('.splide__slide').length;
    var contador = el.querySelector('.hab__contador');
    var s = new Splide(el, {
      type: 'fade',
      rewind: true,
      speed: reducido ? 0 : 450,
      arrows: total > 1,
      pagination: false,
      drag: true,
      i18n: { prev: 'Foto anterior', next: 'Foto siguiente', carousel: 'galería', slide: 'foto', slideLabel: '%s de %s' }
    });
    s.on('moved', function (i) { if (contador) contador.textContent = (i + 1) + ' / ' + total; });
    s.mount();
  }
  if (window.Splide) {
    raiz.classList.add('splide-ok');
    document.querySelectorAll('.habs .hab__galeria').forEach(montarGaleria);
  }

  /* ==========================================================
     RESERVA — estado, textos y totales
     ========================================================== */
  var DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  var estado = { llegada: null, salida: null, adultos: 2, ninos: 0 };
  var MAX = { adultos: 3, ninos: 3 };
  var MIN = { adultos: 1, ninos: 0 };

  function hoy() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function noches() {
    if (!estado.llegada || !estado.salida) return 0;
    return Math.round((estado.salida - estado.llegada) / 864e5);
  }
  function fechaCorta(d) { return DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()]; }
  function fechaLarga(d) { return fechaCorta(d) + ' ' + d.getFullYear(); }
  function textoHuespedes() {
    var t = estado.adultos + (estado.adultos === 1 ? ' adulto' : ' adultos');
    if (estado.ninos) t += ' · ' + estado.ninos + (estado.ninos === 1 ? ' niño' : ' niños');
    return t;
  }
  function textoNoches(n) { return n + (n === 1 ? ' noche' : ' noches'); }

  /* «15 – 18 dic» si es el mismo mes; «28 dic – 2 ene» si no */
  function rangoCompacto() {
    var a = estado.llegada, b = estado.salida;
    if (a.getMonth() === b.getMonth()) return a.getDate() + ' – ' + b.getDate() + ' ' + MESES[b.getMonth()];
    return a.getDate() + ' ' + MESES[a.getMonth()] + ' – ' + b.getDate() + ' ' + MESES[b.getMonth()];
  }

  function mostrar(clave, texto) {
    document.querySelectorAll('[data-muestra="' + clave + '"]').forEach(function (el) { el.textContent = texto; });
  }

  function refrescar() {
    var n = noches();
    mostrar('fechas', n ? fechaCorta(estado.llegada) + ' — ' + fechaCorta(estado.salida) : 'Elegí las fechas');
    mostrar('huespedes', textoHuespedes());
    mostrar('rango', n ? rangoCompacto() + ' · ' + textoNoches(n) : 'Elegí las fechas');
    mostrar('rango-corto', n ? rangoCompacto() + ' · ' + textoNoches(n) : 'Elegí fechas');
    document.querySelectorAll('.habs .hab').forEach(totalDe);
  }

  function tarifaDe(hab) {
    var r = hab.querySelector('.tarifas input:checked');
    return { precio: parseInt(r.value, 10), plan: r.getAttribute('data-plan') };
  }

  function cabe(hab) { return estado.adultos <= parseInt(hab.getAttribute('data-capacidad'), 10); }

  function totalDe(hab) {
    var el = hab.querySelector('[data-total]');
    var btn = hab.querySelector('[data-reservar]');
    var t = tarifaDe(hab);
    var n = noches();
    el.classList.remove('es-aviso');
    btn.removeAttribute('aria-disabled');
    if (!cabe(hab)) {
      el.classList.add('es-aviso');
      el.textContent = 'Para ' + estado.adultos + ' adultos, mirá la Triple';
      btn.setAttribute('aria-disabled', 'true');
      return;
    }
    if (!n) { el.textContent = 'Elegí las fechas para ver el total'; return; }
    el.innerHTML = textoNoches(n) + ' · ' + textoHuespedes() + '<br><strong>USD ' + (t.precio * n) + '</strong> en total';
  }

  document.querySelectorAll('.habs .hab').forEach(function (hab) {
    hab.querySelectorAll('.tarifas input').forEach(function (r) {
      r.addEventListener('change', function () { totalDe(hab); });
    });
    hab.querySelector('[data-reservar]').addEventListener('click', function () { reservar(hab, this); });
    hab.querySelector('[data-detalle]').addEventListener('click', function () { abrirDetalle(hab, this); });
  });

  var habPendiente = null;

  function reservar(hab, origen) {
    if (!cabe(hab)) return;
    if (!noches()) {
      habPendiente = hab;
      abrirHoja('fechas', origen);
      return;
    }
    var t = tarifaDe(hab);
    var n = noches();
    var nombre = hab.getAttribute('data-hab');
    var msg = [
      'Hola, quiero reservar en Hotel Urbano.',
      '',
      'Habitación: ' + nombre + ' (' + t.plan + ')',
      'Llegada: ' + fechaLarga(estado.llegada),
      'Salida: ' + fechaLarga(estado.salida),
      'Noches: ' + n,
      'Huéspedes: ' + textoHuespedes().replace(' · ', ' y '),
      'Total estimado: USD ' + (t.precio * n),
      '',
      '¿Tienen disponibilidad?'
    ].join('\n');
    window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  }

  /* ==========================================================
     HOJAS — fechas, huéspedes y detalle
     ========================================================== */
  var hojaAbierta = null;
  var origenFoco = null;

  function abrirHoja(nombre, origen) {
    if (menuAbierto()) cerrarMenu(false);
    if (hojaAbierta) cerrarHoja(false);
    var hoja = document.getElementById('hoja-' + nombre);
    origenFoco = origen || document.activeElement;
    hojaAbierta = hoja;
    hoja.hidden = false;
    raiz.classList.add('hoja-abierta');
    if (nombre === 'fechas') prepararCalendario();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        hoja.classList.add('abierta');
        var foco = hoja.querySelector('.cal__dia.es-inicio, .hoja__cerrar');
        if (foco) foco.focus({ preventScroll: true });
      });
    });
  }

  function cerrarHoja(devolverFoco) {
    var hoja = hojaAbierta;
    if (!hoja) return;
    hojaAbierta = null;
    hoja.classList.remove('abierta');
    raiz.classList.remove('hoja-abierta');
    setTimeout(function () { if (!hoja.classList.contains('abierta')) hoja.hidden = true; }, DUR_CIERRE);
    if (devolverFoco !== false && origenFoco) origenFoco.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-abrir]').forEach(function (b) {
    b.addEventListener('click', function () { habPendiente = null; abrirHoja(b.getAttribute('data-abrir'), b); });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cerrar-hoja]')) cerrarHoja();
  });
  document.addEventListener('keydown', function (e) {
    if (!hojaAbierta) return;
    if (e.key === 'Escape') { cerrarHoja(); return; }
    if (e.key !== 'Tab') return;
    var lista = Array.prototype.filter.call(hojaAbierta.querySelectorAll('button, a[href], input'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!lista.length) return;
    var i = lista.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); lista[lista.length - 1].focus(); }
    else if (!e.shiftKey && i === lista.length - 1) { e.preventDefault(); lista[0].focus(); }
  });

  /* ---------- Calendario de rango ---------- */
  var cal = document.querySelector('[data-calendario]');
  var calResumen = document.querySelector('[data-cal-resumen]');
  var calListo = document.querySelector('[data-cal-listo]');
  var calBorrar = document.querySelector('[data-cal-borrar]');
  var sel = { llegada: null, salida: null };
  var MESES_ADELANTE = 12;

  function dibujarCalendario() {
    var h = hoy();
    var html = '';
    for (var m = 0; m < MESES_ADELANTE; m++) {
      var primero = new Date(h.getFullYear(), h.getMonth() + m, 1);
      var dias = new Date(primero.getFullYear(), primero.getMonth() + 1, 0).getDate();
      var hueco = (primero.getDay() + 6) % 7;   // la semana arranca el lunes
      html += '<div class="cal__mes"><h3>' + MESES_LARGO[primero.getMonth()] + ' ' + primero.getFullYear() + '</h3><div class="cal__grilla">';
      for (var x = 0; x < hueco; x++) html += '<span></span>';
      for (var d = 1; d <= dias; d++) {
        var f = new Date(primero.getFullYear(), primero.getMonth(), d);
        var pasado = f < h;
        html += '<button type="button" class="cal__dia' + (+f === +h ? ' es-hoy' : '') + '" data-t="' + (+f) + '"' +
          (pasado ? ' disabled' : '') + ' aria-label="' + DIAS[f.getDay()] + ' ' + d + ' de ' + MESES_LARGO[f.getMonth()] + '"><span>' + d + '</span></button>';
      }
      html += '</div></div>';
    }
    cal.innerHTML = html;
  }

  function pintarSeleccion() {
    var a = sel.llegada ? +sel.llegada : null;
    var b = sel.salida ? +sel.salida : null;
    cal.querySelectorAll('.cal__dia').forEach(function (btn) {
      var t = +btn.getAttribute('data-t');
      btn.classList.toggle('es-inicio', t === a);
      btn.classList.toggle('es-fin', t === b);
      btn.classList.toggle('es-solo', t === a && !b);
      btn.classList.toggle('en-rango', !!(a && b && t > a && t < b));
      btn.setAttribute('aria-pressed', (t === a || t === b) ? 'true' : 'false');
    });
    if (!a) calResumen.textContent = 'Tocá el día de llegada';
    else if (!b) calResumen.innerHTML = 'Llegada <strong>' + fechaCorta(sel.llegada) + '</strong>. Ahora tocá la salida';
    else {
      var n = Math.round((b - a) / 864e5);
      calResumen.innerHTML = '<strong>' + fechaCorta(sel.llegada) + ' – ' + fechaCorta(sel.salida) + '</strong> · ' + textoNoches(n);
    }
    calListo.disabled = !(a && b);
  }

  function prepararCalendario() {
    if (!cal.firstChild) dibujarCalendario();
    sel.llegada = estado.llegada;
    sel.salida = estado.salida;
    pintarSeleccion();
    var inicio = cal.querySelector('.cal__dia.es-inicio');
    if (inicio) cal.scrollTop = inicio.closest('.cal__mes').offsetTop - cal.offsetTop;
    else cal.scrollTop = 0;
  }

  cal.addEventListener('click', function (e) {
    var btn = e.target.closest('.cal__dia');
    if (!btn || btn.disabled) return;
    var f = new Date(+btn.getAttribute('data-t'));
    if (!sel.llegada || sel.salida || f <= sel.llegada) {
      sel.llegada = f;
      sel.salida = null;
    } else {
      sel.salida = f;
    }
    pintarSeleccion();
  });
  calBorrar.addEventListener('click', function () { sel.llegada = sel.salida = null; pintarSeleccion(); });
  calListo.addEventListener('click', function () {
    estado.llegada = sel.llegada;
    estado.salida = sel.salida;
    refrescar();
    var hab = habPendiente;
    habPendiente = null;
    cerrarHoja(!hab);
    if (hab) {
      hab.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
      var b = hab.querySelector('[data-reservar]');
      setTimeout(function () { b.focus({ preventScroll: true }); }, 400);
    }
  });

  /* ---------- Huéspedes ---------- */
  function pintarContadores() {
    ['adultos', 'ninos'].forEach(function (k) {
      document.querySelector('[data-cuenta="' + k + '"]').textContent = estado[k];
      document.querySelector('[data-contar="' + k + '"][data-paso="-1"]').disabled = estado[k] <= MIN[k];
      document.querySelector('[data-contar="' + k + '"][data-paso="1"]').disabled = estado[k] >= MAX[k];
    });
  }
  document.querySelectorAll('[data-contar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-contar');
      estado[k] = Math.min(MAX[k], Math.max(MIN[k], estado[k] + parseInt(b.getAttribute('data-paso'), 10)));
      pintarContadores();
      refrescar();
    });
  });
  pintarContadores();

  /* ---------- Detalle de habitación (Ver detalles) ---------- */
  var detalleCuerpo = document.querySelector('[data-detalle-cuerpo]');
  var detalleTitulo = document.getElementById('hoja-detalle-titulo');

  function abrirDetalle(hab, origen) {
    detalleTitulo.textContent = hab.querySelector('.hab__nombre').textContent;
    /* Galería nueva con las mismas fotos de la ficha */
    var imgs = hab.querySelectorAll('.hab__galeria img');
    var galeria = document.createElement('div');
    galeria.className = 'hab__galeria splide';
    galeria.setAttribute('aria-label', hab.querySelector('.hab__galeria').getAttribute('aria-label'));
    galeria.innerHTML = '<div class="splide__track"><ul class="splide__list">' +
      Array.prototype.map.call(imgs, function (im) {
        return '<li class="splide__slide"><img src="' + im.getAttribute('src') + '" alt="' + im.getAttribute('alt').replace(/"/g, '&quot;') + '"></li>';
      }).join('') + '</ul></div><span class="hab__contador" aria-hidden="true">1 / ' + imgs.length + '</span>';

    var specs = hab.querySelector('.hab__specs').cloneNode(true);
    specs.className = 'detalle__lista';
    var comod = hab.querySelector('.hab__comodidades').cloneNode(true);
    comod.className = 'detalle__lista';
    comod.querySelectorAll('li').forEach(function (li) {
      var t = li.textContent.trim();
      if (t === 'Aire') li.lastChild.textContent = 'Aire acondicionado';
      if (t === 'TV cable') li.lastChild.textContent = 'Televisión con cable';
    });
    var desc = hab.querySelector('.hab__detalle').content.cloneNode(true);
    var t = tarifaDe(hab);
    var n = noches();

    detalleCuerpo.innerHTML = '';
    detalleCuerpo.appendChild(galeria);
    var cuerpo = document.createElement('div');
    cuerpo.className = 'detalle__cuerpo';
    cuerpo.appendChild(desc);
    var h1 = document.createElement('h4'); h1.textContent = 'La habitación';
    var h2 = document.createElement('h4'); h2.textContent = 'Comodidades';
    cuerpo.appendChild(h1); cuerpo.appendChild(specs);
    cuerpo.appendChild(h2); cuerpo.appendChild(comod);
    detalleCuerpo.appendChild(cuerpo);

    var accion = document.createElement('div');
    accion.className = 'detalle__accion';
    accion.innerHTML = cabe(hab)
      ? '<p>' + (n ? textoNoches(n) + ', ' + t.plan : 'Por noche, ' + t.plan) + '<strong>USD ' + (n ? t.precio * n : t.precio) + '</strong></p>'
      : '<p>Para ' + estado.adultos + ' adultos<strong>Mirá la Triple</strong></p>';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--petroleo';
    btn.textContent = 'Reservar';
    if (!cabe(hab)) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', function () {
      if (!cabe(hab)) return;
      if (!noches()) { habPendiente = hab; abrirHoja('fechas', origen); return; }
      cerrarHoja(false);
      reservar(hab);
    });
    accion.appendChild(btn);
    detalleCuerpo.appendChild(accion);

    abrirHoja('detalle', origen);
    detalleCuerpo.scrollTop = 0;
    montarGaleria(galeria);
  }

  refrescar();
})();
