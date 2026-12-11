/* ============================================================
   HOTEL URBANO — CHECKOUT
   Paso 1: datos del huésped · Paso 2: pago (pasarela a definir).
   La estadía llega por la URL desde index.html. El total que se
   cobre tiene que recalcularlo el servidor de la pasarela: el de la
   URL es solo para mostrar.
   ============================================================ */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fijarAltoReal() {
    var alto = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    raiz.style.setProperty('--vh100', alto + 'px');
  }
  fijarAltoReal();
  window.addEventListener('resize', fijarAltoReal);

  var DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /* ---------- La estadía, desde la URL ---------- */
  var q = new URLSearchParams(location.search);
  function fecha(txt) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  var r = {
    hab: q.get('hab') || '',
    plan: q.get('plan') || '',
    precio: parseInt(q.get('precio'), 10) || 0,
    foto: q.get('foto') || '',
    llegada: fecha(q.get('llegada')),
    salida: fecha(q.get('salida')),
    adultos: parseInt(q.get('adultos'), 10) || 0,
    ninos: parseInt(q.get('ninos'), 10) || 0
  };
  var noches = (r.llegada && r.salida) ? Math.round((r.salida - r.llegada) / 864e5) : 0;
  var valida = r.hab && r.precio > 0 && noches > 0 && r.adultos > 0 && /^img\/[\w-]+\.jpg$/.test(r.foto);

  function largo(d) { return DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear(); }
  function poner(clave, txt) {
    document.querySelectorAll('[data-r="' + clave + '"]').forEach(function (el) { el.textContent = txt; });
  }

  if (!valida) {
    /* Sin estadía elegida: se manda a elegirla */
    var grilla = document.querySelector('.reserva__grilla');
    grilla.innerHTML = '<div class="reserva__vacia"><h1 class="titulo">Elegí tu estadía</h1>' +
      '<p class="paso__bajada">Para reservar, primero elegí fechas y habitación.</p>' +
      '<a class="btn btn--petroleo" href="index.html#habitaciones">Ver habitaciones</a></div>';
    document.querySelector('.pasos').hidden = true;
    return;
  }

  var huespedes = r.adultos + (r.adultos === 1 ? ' adulto' : ' adultos') +
    (r.ninos ? ' y ' + r.ninos + (r.ninos === 1 ? ' niño' : ' niños') : '');
  var total = r.precio * noches;
  var foto = document.querySelector('[data-r="foto"]');
  foto.src = r.foto;
  foto.alt = 'Foto de la ' + r.hab;
  poner('hab', r.hab);
  poner('plan', r.plan.charAt(0).toUpperCase() + r.plan.slice(1));
  poner('llegada', largo(r.llegada));
  poner('salida', largo(r.salida));
  poner('noches', noches + (noches === 1 ? ' noche' : ' noches'));
  poner('huespedes', huespedes);
  poner('detalle', 'USD ' + r.precio + ' × ' + noches + (noches === 1 ? ' noche' : ' noches'));
  poner('subtotal', 'USD ' + total);
  poner('total', 'USD ' + total);
  poner('pagar', 'Pagar USD ' + total);

  /* ---------- Paso 1: validación ---------- */
  var form = document.getElementById('form-datos');
  var GUARDA = 'urbano-huesped';
  var MENSAJES = {
    nombre: 'Escribí tu nombre.',
    apellido: 'Escribí tu apellido.',
    email: 'Revisá el mail: tiene que ser del tipo nombre@correo.com.',
    telefono: 'Escribí un teléfono para contactarte.',
    doc: 'Escribí el número de documento.',
    condiciones: 'Para seguir, aceptá las condiciones.'
  };
  var CAMPOS = { nombre: 'f-nombre', apellido: 'f-apellido', email: 'f-email', telefono: 'f-telefono', doc: 'f-doc', condiciones: 'f-condiciones' };

  /* Si ya completó los datos en esta visita, se recuperan */
  try {
    var previo = JSON.parse(sessionStorage.getItem(GUARDA) || 'null');
    if (previo) Object.keys(previo).forEach(function (k) {
      var el = form.elements[k];
      if (!el || el.type === 'checkbox') return;
      el.value = previo[k];
    });
  } catch (e) { /* sin sessionStorage, se completa de nuevo */ }

  function revisar(clave) {
    var el = document.getElementById(CAMPOS[clave]);
    var error = document.getElementById('e-' + clave);
    var mal = el.type === 'checkbox' ? !el.checked : !el.value.trim();
    if (!mal && el.type === 'email') mal = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
    if (!mal && el.type === 'tel') mal = el.value.replace(/\D/g, '').length < 6;
    error.textContent = mal ? MENSAJES[clave] : '';
    el.setAttribute('aria-invalid', mal ? 'true' : 'false');
    if (mal) el.setAttribute('aria-describedby', 'e-' + clave); else el.removeAttribute('aria-describedby');
    return !mal;
  }

  /* Una vez marcado el error, se corrige mientras escribe */
  Object.keys(CAMPOS).forEach(function (k) {
    var el = document.getElementById(CAMPOS[k]);
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () {
      if (el.getAttribute('aria-invalid') === 'true') revisar(k);
    });
    el.addEventListener('blur', function () {
      if (el.type !== 'checkbox' && el.value.trim()) revisar(k);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var primero = null;
    Object.keys(CAMPOS).forEach(function (k) {
      if (!revisar(k) && !primero) primero = document.getElementById(CAMPOS[k]);
    });
    if (primero) { primero.focus(); return; }

    var datos = {};
    ['nombre', 'apellido', 'email', 'prefijo', 'telefono', 'pais', 'tipodoc', 'documento', 'hora', 'pedidos'].forEach(function (k) {
      datos[k] = form.elements[k].value.trim();
    });
    try { sessionStorage.setItem(GUARDA, JSON.stringify(datos)); } catch (err) { /* nada */ }

    document.querySelector('[data-g="nombre"]').textContent = datos.nombre + ' ' + datos.apellido + ' · ' + datos.tipodoc + ' ' + datos.documento;
    document.querySelector('[data-g="email"]').textContent = datos.email;
    document.querySelector('[data-g="telefono"]').textContent = datos.prefijo + ' ' + datos.telefono;
    irAPaso(2, true);
  });

  /* ---------- Pasos ---------- */
  function irAPaso(n, guardarHistoria) {
    document.querySelectorAll('[data-paso]').forEach(function (s) { s.hidden = +s.getAttribute('data-paso') !== n; });
    document.querySelectorAll('[data-paso-ind]').forEach(function (li) {
      var i = +li.getAttribute('data-paso-ind');
      li.classList.toggle('es-actual', i === n);
      li.classList.toggle('es-hecho', i < n);
      if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (guardarHistoria) history.pushState({ paso: n }, '', location.search + '#paso-' + n);
    window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
    var titulo = document.getElementById('paso-' + n + '-titulo');
    if (titulo && n === 2) titulo.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-volver-paso]').forEach(function (b) {
    b.addEventListener('click', function () { history.back(); });
  });
  window.addEventListener('popstate', function (e) {
    irAPaso(e.state && e.state.paso === 2 ? 2 : 1, false);
  });
  /* Recargar en el paso 2 sin datos guardados vuelve al 1 */
  if (location.hash === '#paso-2') history.replaceState(null, '', location.search);
})();
