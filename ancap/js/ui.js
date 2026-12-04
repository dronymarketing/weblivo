/* ============================================================
   ANCAP SANTA MARÍA — piezas de interfaz del panel
   (ventanas, avisos, teclado de PIN, descargas, reloj)
   Los textos que vienen de datos se insertan siempre con esc().
   ============================================================ */
(function () {
  'use strict';
  var UI = {};
  var abiertos = [];

  UI.$ = function (s, r) { return (r || document).querySelector(s); };
  UI.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  UI.ico = function (n, extra) { return '<svg class="icon ' + (extra || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; };
  UI.marca = function (n) { return '<svg class="icon-brand" aria-hidden="true"><use href="#b-' + n + '"/></svg>'; };
  UI.iniciales = function (n) { var p = String(n).trim().split(/\s+/); return (p[0][0] + (p[1] ? p[1][0] : '')).toUpperCase(); };
  UI.hayModal = function () { return abiertos.length > 0; };

  /* ---------- Fotos de productos ---------- */
  UI.foto = function (p, extra) {
    var c = 'foto ' + (extra || '');
    return p && p.foto ? '<img class="' + c + '" src="../' + UI.esc(p.foto) + '" alt="" loading="lazy" width="128" height="128">' : '<span class="' + c + ' foto--vacia" aria-hidden="true"></span>';
  };
  document.addEventListener('error', function (e) {
    var t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('foto')) { var s = document.createElement('span'); s.className = t.className + ' foto--vacia'; s.setAttribute('aria-hidden', 'true'); t.replaceWith(s); }
  }, true);

  /* ---------- Ventana ---------- */
  UI.modal = function (o) {
    var previo = document.activeElement;
    var el = document.createElement('div'); el.className = 'modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.titulo || '');
    var caja = document.createElement('div'); caja.className = 'modal__caja' + (o.ancha ? ' modal__caja--ancha' : '');
    var cab = '<div class="modal__cab"><h2>' + UI.esc(o.titulo || '') + '</h2>' + (o.sinCerrar ? '' : '<button type="button" class="btn btn--icono btn--linea btn--chico" data-cerrar aria-label="Cerrar">' + UI.ico('x') + '</button>') + '</div>';
    caja.innerHTML = cab + '<div class="modal__cuerpo"></div>' + (o.acciones ? '<div class="modal__acciones"></div>' : '');
    el.appendChild(caja);
    var cuerpo = caja.querySelector('.modal__cuerpo');
    if (typeof o.cuerpo === 'string') cuerpo.innerHTML = o.cuerpo; else if (o.cuerpo) cuerpo.appendChild(o.cuerpo);
    var ctl = { el: el, cuerpo: cuerpo, cerrar: cerrar, $: function (s) { return cuerpo.querySelector(s) || caja.querySelector(s); }, $$: function (s) { return UI.$$(s, caja); } };
    function cerrar(v) {
      var i = abiertos.indexOf(ctl); if (i < 0) return; abiertos.splice(i, 1);
      el.remove(); document.removeEventListener('keydown', tecla, true);
      if (!abiertos.length) document.documentElement.classList.remove('bloqueado');
      if (previo && previo.focus && document.contains(previo)) { try { previo.focus({ preventScroll: true }); } catch (e) { } }
      if (o.alCerrar) o.alCerrar(v);
    }
    function tecla(e) { if (e.key === 'Escape' && abiertos[abiertos.length - 1] === ctl && !o.sinCerrar) { e.stopPropagation(); cerrar(); } }
    if (o.acciones) {
      var cont = caja.querySelector('.modal__acciones');
      o.acciones.forEach(function (a) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.clase || ''); b.innerHTML = (a.icono ? UI.ico(a.icono) : '') + UI.esc(a.texto);
        if (a.id) b.id = a.id;
        b.addEventListener('click', function () { if (a.accion) { var r = a.accion(ctl, b); if (r === false) return; } if (a.cerrar !== false) cerrar(a.valor); });
        cont.appendChild(b);
      });
    }
    el.addEventListener('click', function (e) { if (e.target === el && !o.sinCerrar && !o.persistente) cerrar(); });
    caja.addEventListener('click', function (e) { if (e.target.closest('[data-cerrar]')) cerrar(); });
    document.body.appendChild(el); abiertos.push(ctl); document.addEventListener('keydown', tecla, true);
    var foco = (o.foco && ctl.$(o.foco)) || caja.querySelector('input:not([type=hidden]), select, textarea'); if (foco) { try { foco.focus({ preventScroll: true }); if (foco.select && o.seleccionar) foco.select(); } catch (e) { } }
    if (o.alAbrir) o.alAbrir(ctl);
    return ctl;
  };

  UI.confirmar = function (titulo, texto, o) {
    o = o || {};
    return new Promise(function (res) {
      UI.modal({
        titulo: titulo, cuerpo: '<p>' + UI.esc(texto) + '</p>', alCerrar: function (v) { res(v === true); },
        acciones: [{ texto: o.cancelar || 'Cancelar', clase: 'btn--linea', valor: false }, { texto: o.ok || 'Confirmar', clase: o.peligro ? 'btn--peligro' : 'btn--tinta', valor: true }]
      });
    });
  };

  UI.toast = function (msg, tipo) {
    var c = UI.$('.toasts'); if (!c) { c = document.createElement('div'); c.className = 'toasts'; c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite'); document.body.appendChild(c); }
    var t = document.createElement('div'); t.className = 'toast' + (tipo ? ' toast--' + tipo : ''); t.textContent = msg; c.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 320); }, tipo === 'error' ? 3800 : (tipo === 'nuevo' ? 6000 : 2200));
  };

  /* Ejecuta una acción de datos y muestra el aviso si algo falla. Devuelve {ok, valor|error} */
  UI.hacer = function (fn, okMsg) {
    try { var r = fn(); if (okMsg) UI.toast(okMsg, 'ok'); return { ok: true, valor: r }; }
    catch (e) { UI.toast((e && e.message) || 'No se pudo hacer.', 'error'); UI.beep(false); return { ok: false, error: e }; }
  };

  /* ---------- Fecha y hora en la barra (hora de Uruguay) ---------- */
  UI.iniciarReloj = function () {
    var larga = document.getElementById('nav-fecha-l'), corta = document.getElementById('nav-fecha-c'), hora = document.getElementById('nav-hora'); if (!hora) return;
    var tz = 'America/Montevideo', mayus = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    var fl = new Intl.DateTimeFormat('es-UY', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }), fc = new Intl.DateTimeFormat('es-UY', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz }), fh = new Intl.DateTimeFormat('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz });
    function pintar() { var d = new Date(); if (larga) larga.textContent = mayus(fl.format(d)); if (corta) corta.textContent = mayus(fc.format(d).replace(/\./g, '')); hora.textContent = fh.format(d); hora.setAttribute('datetime', d.toISOString()); }
    pintar(); setInterval(pintar, 15000); document.addEventListener('visibilitychange', pintar);
  };

  /* ---------- Sonido de aviso ---------- */
  var audio;
  UI.beep = function (ok) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (ok === false) { var o = audio.createOscillator(), g = audio.createGain(); o.connect(g); g.connect(audio.destination); o.type = 'sine'; o.frequency.value = 220; g.gain.value = .06; o.start(); o.stop(audio.currentTime + .2); return; }
      [660, 880].forEach(function (f, i) { var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .16; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .25); });
    } catch (e) { }
  };

  /* ---------- Teclado numérico ---------- */
  UI.teclado = function (alTocar) {
    var d = document.createElement('div'); d.className = 'teclado';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'].forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button';
      if (k === '') { b.style.visibility = 'hidden'; b.tabIndex = -1; }
      else if (k === 'borrar') { b.innerHTML = UI.ico('caret-left', 'icon--g'); b.setAttribute('aria-label', 'Borrar'); b.dataset.k = 'borrar'; }
      else { b.textContent = k; b.dataset.k = k; }
      b.addEventListener('click', function () { if (k) alTocar(k); });
      d.appendChild(b);
    });
    return d;
  };

  /* ---------- Formularios ---------- */
  UI.valores = function (ctl) {
    var o = {}; ctl.$$('[name]').forEach(function (i) { o[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); return o;
  };
  UI.opciones = function (lista, sel, conVacio) {
    return (conVacio ? '<option value="">' + UI.esc(conVacio) + '</option>' : '') + lista.map(function (x) {
      var v = typeof x === 'string' ? x : x.id, t = typeof x === 'string' ? x : x.nombre;
      return '<option value="' + UI.esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + UI.esc(t) + '</option>';
    }).join('');
  };
  UI.aNumero = function (s) { var n = parseFloat(String(s == null ? '' : s).trim().replace(/\./g, function (m, i, t) { return t.indexOf(',') >= 0 ? '' : '.'; }).replace(',', '.')); return isNaN(n) ? 0 : n; };

  /* ---------- Descargas ---------- */
  UI.descargarCSV = function (nombre, filas) {
    var txt = filas.map(function (f) { return f.map(function (c) { c = String(c == null ? '' : c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
    var blob = new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ---------- Mapa del pedido ----------
     Sin librerías: se arma con las losetas de OpenStreetMap, recortadas en un cuadro con proporción fija.
     El local y el domicilio quedan siempre a la vista; el recorrido va por "calles" (en L).
     o: { a:{lat,lng}, b:{lat,lng}, aspecto (ancho/alto), moto (0..1, opcional), id }
     (Las losetas son para esta muestra: con la estación en producción se cambia por un proveedor con contrato.) */
  function mundo(lat, lng, z) { var n = Math.pow(2, z), r = lat * Math.PI / 180; return { x: (lng + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n }; }
  UI.mapa = function (o) {
    var asp = o.aspecto || 1.9, ANCHO = 2.6, z = 17, a, b;
    for (; z > 11; z--) {
      a = mundo(o.a.lat, o.a.lng, z); b = mundo(o.b.lat, o.b.lng, z);
      if (Math.abs(a.x - b.x) <= ANCHO * .56 && Math.abs(a.y - b.y) <= ANCHO / asp * .5) break;
    }
    a = mundo(o.a.lat, o.a.lng, z); b = mundo(o.b.lat, o.b.lng, z);
    var cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, W = ANCHO, H = ANCHO / asp, x0 = cx - W / 2, y0 = cy - H / 2, t = '';
    for (var tx = Math.floor(x0); tx <= Math.floor(x0 + W); tx++) for (var ty = Math.floor(y0); ty <= Math.floor(y0 + H); ty++) {
      t += '<img class="mapa__loseta" alt="" loading="lazy" decoding="async" referrerpolicy="origin" src="https://tile.openstreetmap.org/' + z + '/' + tx + '/' + ty + '.png" style="left:' + ((tx - x0) / W * 100).toFixed(3) + '%;top:' + ((ty - y0) / H * 100).toFixed(3) + '%;width:' + (100 / W).toFixed(3) + '%">';
    }
    var pa = { x: (a.x - x0) / W * 100, y: (a.y - y0) / H * 100 }, pb = { x: (b.x - x0) / W * 100, y: (b.y - y0) / H * 100 };
    /* recorrido en L: primero se mueve por el eje más largo */
    var horizontalPrimero = Math.abs(pb.x - pa.x) * asp >= Math.abs(pb.y - pa.y), pm = horizontalPrimero ? { x: pb.x, y: pa.y } : { x: pa.x, y: pb.y };
    var ruta = [pa, pm, pb], pts = ruta.map(function (q) { return q.x.toFixed(2) + ',' + q.y.toFixed(2); }).join(' ');
    var l1 = Math.hypot(pm.x - pa.x, (pm.y - pa.y) / asp), l2 = Math.hypot(pb.x - pm.x, (pb.y - pm.y) / asp);
    var moto = '';
    if (o.moto != null) {
      var f = Math.max(.04, Math.min(.96, o.moto)), d = f * (l1 + l2), q;
      if (d <= l1) { var k = l1 ? d / l1 : 0; q = { x: pa.x + (pm.x - pa.x) * k, y: pa.y + (pm.y - pa.y) * k }; } else { var k2 = l2 ? (d - l1) / l2 : 0; q = { x: pm.x + (pb.x - pm.x) * k2, y: pm.y + (pb.y - pm.y) * k2 }; }
      moto = '<span class="mapa__moto" data-moto style="left:' + q.x.toFixed(2) + '%;top:' + q.y.toFixed(2) + '%">' + UI.ico('motorcycle') + '</span>';
    }
    var cl = function (v) { return Math.max(8, Math.min(92, v)); };
    return '<div class="mapa" style="aspect-ratio:' + asp + '" data-ruta="' + [pa, pm, pb].map(function (q) { return q.x.toFixed(2) + ',' + q.y.toFixed(2); }).join(';') + '" data-asp="' + asp + '"' + (o.motoIni ? ' data-moto-ini="' + o.motoIni + '" data-moto-dur="' + o.motoDur + '"' : '') + '>' + t +
      '<svg class="mapa__ruta" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" class="mapa__linea-base"/><polyline points="' + pts + '" class="mapa__linea"/></svg>' +
      '<span class="mapa__pin mapa__pin--local" style="left:' + cl(pa.x).toFixed(2) + '%;top:' + cl(pa.y).toFixed(2) + '%" title="Estación">' + UI.ico('storefront') + '</span>' +
      '<span class="mapa__pin mapa__pin--casa" style="left:' + cl(pb.x).toFixed(2) + '%;top:' + cl(pb.y).toFixed(2) + '%" title="Domicilio">' + UI.ico('house') + '</span>' + moto +
      (o.pie ? '<span class="mapa__pie">' + o.pie + '</span>' : '') +
      '<a class="mapa__osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>';
  };
  /* Mueve la moto de los mapas que ya están en pantalla (data-moto-ini / data-moto-dur en el contenedor del mapa) */
  UI.moverMotos = function () {
    UI.$$('.mapa[data-moto-ini]').forEach(function (m) {
      var el = m.querySelector('[data-moto]'); if (!el) return;
      var f = Math.max(.04, Math.min(.96, (Date.now() - +m.dataset.motoIni) / (+m.dataset.motoDur * 60000)));
      var r = m.dataset.ruta.split(';').map(function (s) { var v = s.split(','); return { x: +v[0], y: +v[1] }; }), asp = +m.dataset.asp;
      var l1 = Math.hypot(r[1].x - r[0].x, (r[1].y - r[0].y) / asp), l2 = Math.hypot(r[2].x - r[1].x, (r[2].y - r[1].y) / asp), d = f * (l1 + l2), q;
      if (d <= l1) { var k = l1 ? d / l1 : 0; q = { x: r[0].x + (r[1].x - r[0].x) * k, y: r[0].y + (r[1].y - r[0].y) * k }; } else { var k2 = l2 ? (d - l1) / l2 : 0; q = { x: r[1].x + (r[2].x - r[1].x) * k2, y: r[1].y + (r[2].y - r[1].y) * k2 }; }
      el.style.left = q.x.toFixed(2) + '%'; el.style.top = q.y.toFixed(2) + '%';
    });
  };

  window.UI = UI;
})();
