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
     Igual que el mapa del pie de la tienda: un mapa incrustado de Google Maps con el domicilio marcado, tapado por un enlace
     que abre ese mismo punto en la aplicación de Google Maps. (Así es como el cliente va a elegir su ubicación.)
     o: { b:{lat,lng}, aspecto (ancho/alto), pie (texto sobre el mapa) } */
  UI.mapa = function (o) {
    var q = o.b.lat + ',' + o.b.lng, asp = o.aspecto || 1.9;
    return '<div class="mapa" style="aspect-ratio:' + asp + '"><span class="mapa__fondo" aria-hidden="true">' + UI.ico('map-pin') + '</span>' +
      '<iframe src="https://maps.google.com/maps?q=' + q + '&amp;z=16&amp;hl=es&amp;output=embed" title="Mapa del domicilio" loading="lazy" tabindex="-1" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
      '<a class="mapa__a" href="https://www.google.com/maps/search/?api=1&amp;query=' + q + '" target="_blank" rel="noopener" aria-label="Abrir el domicilio en Google Maps"></a>' +
      (o.pie ? '<span class="mapa__pie">' + o.pie + '</span>' : '') +
      '<span class="mapa__abrir">' + UI.ico('arrow-up-right') + 'Google Maps</span></div>';
  };

  window.UI = UI;
})();
