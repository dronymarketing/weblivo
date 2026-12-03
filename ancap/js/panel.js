/* ============================================================
   ANCAP SANTA MARÍA — panel de administración · núcleo
   Misma arquitectura que el panel de La Estrella: rutas por #/vista,
   barra con migas y avisos, tablas que en el celular son tarjetas.
   Acá: ingreso, rutas, tablas, gráficos y las vistas Inicio, Pedidos,
   Consultas y Productos. El resto (stock, compras, zonas, ofertas, clientes,
   reportes, equipo y ajustes) está en panel-gestion.js y se registra acá.
   ============================================================ */
(function () {
  'use strict';
  var A = window.AG, $ = UI.$, esc = UI.esc, ico = UI.ico, DIA = 864e5, TRES = 3 * 36e5, TZ = 'America/Montevideo';
  var P = window.PANEL = { rutas: {}, estado: {}, actual: null, acciones: {}, usuario: null };

  /* ---------- Formatos ---------- */
  var fCorta = new Intl.DateTimeFormat('es-UY', { timeZone: TZ, day: 'numeric', month: 'short' });
  var fSem = new Intl.DateTimeFormat('es-UY', { timeZone: TZ, weekday: 'short', day: 'numeric' });
  var F = P.F = {
    din: A.pesos, hora: A.hora, fechaHora: A.fecha, hace: A.hace,
    fechaCorta: function (ts) { return fCorta.format(new Date(ts)).replace('.', ''); },
    cant: function (p, n) { return p.unidad === 'kg' ? A.cant(n, 'kg') : n + ' u'; }
  };
  /* El día en Montevideo empieza a las 03:00 UTC (Uruguay no usa horario de verano) */
  P.inicioDia = function (ts) { return Math.floor((ts - TRES) / DIA) * DIA + TRES; };
  P.diaCorto = function (ts) { return fSem.format(new Date(ts)).replace('.', ''); };
  P.est = function (k, ini) { return P.estado[k] || (P.estado[k] = ini || {}); };
  P.rango = function (k) {
    var h0 = P.inicioDia(Date.now()), p = A.dia(Date.now()).split('-');
    return { hoy: [h0, h0 + DIA], ayer: [h0 - DIA, h0], '7': [h0 - 6 * DIA, h0 + DIA], '30': [h0 - 29 * DIA, h0 + DIA], mes: [Date.UTC(+p[0], +p[1] - 1, 1, 3), h0 + DIA] }[k];
  };
  P.chipsRango = function (sel) {
    return [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes']].map(function (x) { return '<button type="button" class="chip" data-rango="' + x[0] + '" aria-pressed="' + (sel === x[0]) + '">' + x[1] + '</button>'; }).join('');
  };
  P.celdaProd = function (p, sub) { return '<span class="celda-prod">' + UI.foto(p, 'foto--mini') + '<span>' + esc(p.nombre) + (sub ? '<small>' + sub + '</small>' : '') + '</span></span>'; };
  P.pct = function (a, b) { return b ? Math.round(a * 100 / b) + ' %' : '—'; };
  P.chips = function (clave, lista, sel, extra) {
    return lista.map(function (x) { return '<button type="button" class="chip' + ((extra && extra[x[0]]) || '') + '" data-filtro="' + clave + '" data-valor="' + x[0] + '" aria-pressed="' + (sel === x[0]) + '">' + x[1] + '</button>'; }).join('');
  };
  /* Pone el número en el rótulo de cada ficha sin redibujar los filtros */
  P.rotular = function (clave, textos) {
    UI.$$('.chip[data-filtro="' + clave + '"]').forEach(function (c) { var t = textos[c.dataset.valor]; if (t != null) c.textContent = t; });
  };
  P.norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  P.quien = function () { return P.usuario.nombre; };
  P.puede = function (s) { return A.puede(P.usuario.rol, s); };

  /* ---------- Estructura de cada vista ---------- */
  P.cab = function (titulo, sub, acciones, filtros) {
    $('#vista').classList.remove('cuerpo--lista');
    $('#vista').innerHTML = '<div class="pagina__cab"><div><h1>' + esc(titulo) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (acciones ? '<div class="pagina__acciones">' + acciones + '</div>' : '') + '</div>' +
      (filtros ? '<div class="filtros" id="filtros">' + filtros + '</div>' : '') + '<div id="zona"></div>';
  };
  P.zona = function (html) {
    var z = $('#zona');
    /* Cuando la pantalla se actualiza sola (datos nuevos), se queda donde estaba: no vuelve al principio de la lista */
    var yo = P.alActualizar ? [].map.call(z.querySelectorAll('*'), function (e, i) { return e.scrollTop > 0 ? [i, e.tagName, e.scrollTop] : null; }).filter(Boolean) : null;
    z.innerHTML = html;
    /* Pantallas de lista: indicadores + una tabla. En escritorio la tabla ocupa el resto de la pantalla y se desplaza por dentro. */
    var k = [].slice.call(z.children), ult = k[k.length - 1];
    $('#vista').classList.toggle('cuerpo--lista', !!(ult && (ult.classList.contains('paneles') || (ult.classList.contains('tarjeta') && ult.querySelector('.tabla'))) && k.slice(0, -1).every(function (c) { return c.classList.contains('kpis') || c.classList.contains('resumen'); })));
    if (yo && yo.length) { var todos = z.querySelectorAll('*'); yo.forEach(function (g) { var e = todos[g[0]]; if (e && e.tagName === g[1]) e.scrollTop = g[2]; }); }
  };

  /* Tabla que en el celular se vuelve una lista de tarjetas.
     cols: [{t: título, c: clase de celda, f: function(fila)→html, l: etiqueta móvil}] */
  P.tabla = function (cols, filas, o) {
    o = o || {};
    if (!filas.length) return '<div class="tarjeta"><p class="vacio">' + esc(o.vacio || 'No hay nada para mostrar con este filtro.') + '</p></div>';
    var th = cols.map(function (c) { return '<th scope="col"' + (c.c && /derecha/.test(c.c) ? ' class="t-derecha"' : '') + '>' + esc(c.t || '') + '</th>'; }).join('');
    var tr = filas.map(function (r) {
      var cls = o.clase ? o.clase(r) : '';
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + (o.attrs ? ' ' + o.attrs(r) : '') + '>' + cols.map(function (c) {
        return '<td class="' + (c.c || '') + '"' + (c.l !== false && c.t && !/titulo|derecha|acciones/.test(c.c || '') ? ' data-label="' + esc(c.l || c.t) + '"' : '') + '>' + c.f(r) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="tarjeta tarjeta--plana"><table class="tabla"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></div>';
  };
  P.tabs = function (lista, sel) {
    return '<div class="pestanas" role="tablist">' + lista.map(function (t) { return '<button type="button" class="pestana" role="tab" data-acc="tab" data-id="' + t[0] + '" aria-selected="' + (sel === t[0]) + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>';
  };
  P.acciones.tab = function (id) { P.est(P.actual).tab = id; P.rutas[P.actual].entrar(); };

  /* ---------- Insignias de estado ---------- */
  var BADGE_PED = { nuevo: 'badge--alerta', preparando: 'badge--acento', en_camino: 'badge--rosa', entregado: 'badge--ok', cancelado: 'badge--error' };
  P.badgePedido = function (e) { return '<span class="badge ' + BADGE_PED[e] + '">' + A.ESTADO_TXT[e] + '</span>'; };
  var BADGE_CON = { nueva: 'badge--alerta', respondida: 'badge--ok', cerrada: '' };
  P.badgeConsulta = function (e) { return '<span class="badge ' + BADGE_CON[e] + '">' + A.CONSULTA_TXT[e] + '</span>'; };

  /* ---------- Reporte de ventas del período (los pedidos cancelados no suman) ---------- */
  P.reporte = function (desde, hasta) {
    var R = { total: 0, tickets: 0, margen: 0, envios: 0, porDia: {}, porHora: [], porCat: {}, porProd: {}, porZona: {}, cancelados: 0, canceladosTotal: 0 };
    for (var h = 0; h < 24; h++) R.porHora.push({ total: 0, tickets: 0 });
    A.get().pedidos.forEach(function (p) {
      if (p.ts < desde || p.ts >= hasta) return;
      if (p.estado === 'cancelado') { R.cancelados++; R.canceladosTotal += p.total; return; }
      R.total += p.total; R.tickets++; R.envios += p.envio || 0;
      var k = P.inicioDia(p.ts), x = R.porDia[k] || (R.porDia[k] = { total: 0, tickets: 0, margen: 0 });
      x.total += p.total; x.tickets++;
      var hh = (+A.hora(p.ts).slice(0, 2)) % 24; R.porHora[hh].total += p.total; R.porHora[hh].tickets++;
      var z = R.porZona[p.cliente.zonaNombre] || (R.porZona[p.cliente.zonaNombre] = { nombre: p.cliente.zonaNombre, total: 0, pedidos: 0 }); z.total += p.total; z.pedidos++;
      p.items.forEach(function (it) {
        var pr = A.producto(it.id), costo = (pr ? pr.costo : 0) * it.cant, m = it.subtotal - costo, cat = pr ? pr.cat : 'Otros';
        R.margen += m; x.margen += m;
        var c = R.porCat[cat] || (R.porCat[cat] = { nombre: cat, total: 0, costo: 0 }); c.total += it.subtotal; c.costo += costo;
        var q = R.porProd[it.id] || (R.porProd[it.id] = { id: it.id, nombre: it.nombre, cat: cat, unidad: it.unidad, cant: 0, total: 0, costo: 0 }); q.cant += it.cant; q.total += it.subtotal; q.costo += costo;
      });
    });
    R.promedio = R.tickets ? Math.round(R.total / R.tickets) : 0;
    return R;
  };

  /* ---------- Gráfico de barras (SVG real, medido al ancho disponible) ---------- */
  function ticksLindos(max) {
    if (max <= 0) return { paso: 1, tope: 1 };
    var exp = Math.pow(10, Math.floor(Math.log10(max / 3))), b = max / 3 / exp, m = b <= 1 ? 1 : b <= 2 ? 2 : b <= 5 ? 5 : 10, paso = m * exp;
    return { paso: paso, tope: Math.ceil(max / paso) * paso };
  }
  var compacto = new Intl.NumberFormat('es-UY', { notation: 'compact', maximumFractionDigits: 1 });
  function pesosCorto(v) { return '$ ' + (v >= 10000 ? compacto.format(v) : new Intl.NumberFormat('es-UY').format(v)); }
  var registroGraficos = [];
  function registrar(el, redibujar) { registroGraficos = registroGraficos.filter(function (g) { return document.body.contains(g.el); }); registroGraficos.push({ el: el, redibujar: redibujar }); redibujar(); }
  P.barras = function (el, datos, o) { o = o || {}; registrar(el, function () { dibujar(el, datos, o); }); };
  function dibujar(el, datos, o) {
    var W = Math.max(280, el.clientWidth || 320), H = o.llenar ? Math.max(180, el.clientHeight || 0) : (o.alto || 220), mi = 50, md = 8, ms = 14, mb = 28;
    var max = Math.max.apply(null, datos.map(function (d) { return d.v; }).concat([0]));
    var tk = ticksLindos(max), n = datos.length, area = (W - mi - md) / n, ancho = Math.min(24, area * .62);
    var y = function (v) { return ms + (H - ms - mb) * (1 - v / tk.tope); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfico de barras') + '">';
    for (var t = 0; t <= tk.tope + 1e-9; t += tk.paso) { s += '<line class="eje" x1="' + mi + '" x2="' + (W - md) + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text x="' + (mi - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + pesosCorto(t) + '</text>'; }
    var cada = Math.ceil(n / Math.max(1, Math.floor((W - mi) / 44)));
    datos.forEach(function (d, i) {
      var cx = mi + area * i + area / 2, x = cx - ancho / 2, yt = y(d.v), h = Math.max(0, y(0) - yt);
      if (h > 0) {
        var r = Math.min(4, h, ancho / 2);
        s += '<path class="barra-dato' + (d.hoy ? ' barra-dato--hoy' : '') + '" tabindex="0" data-i="' + i + '" d="M' + x + ' ' + y(0) + 'V' + (yt + r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' -' + r + 'h' + (ancho - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'V' + y(0) + 'Z"/>';
      }
      s += '<rect data-i="' + i + '" class="zona-hover" x="' + (cx - area / 2) + '" y="' + ms + '" width="' + area + '" height="' + (H - ms - mb) + '" fill="transparent"/>';
      if (i % cada === 0 || i === n - 1) s += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.etq) + '</text>';
    });
    var ult = datos[n - 1]; if (ult && ult.v > 0 && o.valorFinal !== false) { var ux = mi + area * (n - 1) + area / 2; s += '<text class="valor-dato" x="' + Math.min(ux, W - 30) + '" y="' + (y(ult.v) - 6) + '" text-anchor="middle">' + pesosCorto(Math.round(ult.v)) + '</text>'; }
    s += '</svg><div class="tip" hidden></div>';
    el.innerHTML = s;
    var tip = el.querySelector('.tip');
    function mostrar(i) {
      var d = datos[i]; tip.hidden = false; tip.innerHTML = '<strong>' + F.din(d.v) + '</strong>' + esc(d.tip || d.etq);
      var cx = mi + area * i + area / 2, top = y(d.v); tip.style.left = Math.max(60, Math.min(W - 60, cx)) + 'px'; tip.style.top = Math.max(40, top - 8) + 'px';
    }
    el.querySelectorAll('[data-i]').forEach(function (b) {
      b.addEventListener('pointermove', function () { mostrar(+b.dataset.i); });
      b.addEventListener('focus', function () { mostrar(+b.dataset.i); });
      b.addEventListener('pointerleave', function () { tip.hidden = true; });
      b.addEventListener('blur', function () { tip.hidden = true; });
    });
  }
  var temp; window.addEventListener('resize', function () { clearTimeout(temp); temp = setTimeout(function () { registroGraficos = registroGraficos.filter(function (g) { return document.body.contains(g.el); }); registroGraficos.forEach(function (g) { g.redibujar(); }); }, 150); });
  P.tablaDatos = function (datos, pop) {
    return '<details class="demo' + (pop ? ' demo--pop' : '') + '"' + (pop ? '' : ' style="margin:10px 0 0"') + '><summary>' + (pop ? 'Ver como tabla' : 'Ver los números en una tabla') + '</summary><div style="overflow-x:auto"><table class="tabla-simple" style="width:100%;font-size:14px;margin-top:6px"><tbody>' +
      datos.map(function (d) { return '<tr><td style="padding:4px 0">' + esc(d.tip || d.etq) + '</td><td class="derecha num" style="padding:4px 0"><strong>' + F.din(d.v) + '</strong></td></tr>'; }).join('') + '</tbody></table></div></details>';
  };
  P.ranking = function (items, fmtV) {
    var max = Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1]));
    return '<ol class="ranking">' + items.map(function (i) { return '<li><span>' + esc(i.n) + '</span><strong class="num">' + fmtV(i) + '</strong><span class="barrita"><i style="width:' + Math.max(2, i.v * 100 / max) + '%"></i></span></li>'; }).join('') + '</ol>';
  };

  /* ---------- Gráfico de áreas suaves (Inicio) ---------- */
  var gid = 0;
  function f1(n) { return Math.round(n * 10) / 10; }
  function trazo(pts) {
    var d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
      var c1y = Math.max(lo, Math.min(hi, p1[1] + (p2[1] - p0[1]) / 6)), c2y = Math.max(lo, Math.min(hi, p2[1] - (p3[1] - p1[1]) / 6));
      d += 'C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(c1y) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(c2y) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return d;
  }
  P.area = function (el, labels, series, o) { o = o || {}; registrar(el, function () { dibujarArea(el, labels, series, o); }); };
  function dibujarArea(el, labels, series, o) {
    var W = Math.max(280, el.clientWidth || 320), H = o.llenar ? Math.max(180, el.clientHeight || 0) : (o.alto || 240), mi = 50, md = 12, ms = 14, mb = 28, n = labels.length, id = 'ga' + (++gid);
    var vmax = 0; series.forEach(function (se) { se.v.forEach(function (v) { if (v > vmax) vmax = v; }); });
    var tk = ticksLindos(vmax), pw = W - mi - md;
    var x = function (i) { return mi + (n === 1 ? pw / 2 : pw * i / (n - 1)); }, y = function (v) { return ms + (H - ms - mb) * (1 - v / tk.tope); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfico') + '"><defs>' + series.map(function (se, k) { return '<linearGradient id="' + id + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + se.color + '" stop-opacity=".18"/><stop offset="1" stop-color="' + se.color + '" stop-opacity="0"/></linearGradient>'; }).join('') + '</defs>';
    for (var t = 0; t <= tk.tope + 1e-9; t += tk.paso) s += '<line class="eje" x1="' + mi + '" x2="' + (W - md) + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text x="' + (mi - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + pesosCorto(t) + '</text>';
    var cada = Math.ceil(n / Math.max(1, Math.floor(pw / 52)));
    labels.forEach(function (l, i) { if (i % cada === 0 || i === n - 1 && (n - 1) % cada >= cada / 2) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    series.slice().reverse().forEach(function (se, rk) {
      var k = series.length - 1 - rk, pts = se.v.map(function (v, i) { return [x(i), y(v)]; }), d = trazo(pts);
      s += '<path d="' + d + 'L' + f1(x(n - 1)) + ' ' + y(0) + 'L' + f1(x(0)) + ' ' + y(0) + 'Z" fill="url(#' + id + k + ')" stroke="none"/><path class="serie" d="' + d + '" stroke="' + se.color + '"/>';
    });
    series.forEach(function (se) { var v = se.v[n - 1]; s += '<circle class="punto" cx="' + x(n - 1) + '" cy="' + y(v) + '" r="4" fill="' + se.color + '"/>'; });
    s += '<line class="cruz" hidden y1="' + ms + '" y2="' + y(0) + '"/>' + series.map(function (se) { return '<circle class="punto punto-hover" hidden r="4.5" fill="' + se.color + '"/>'; }).join('');
    s += '<rect class="plot" x="' + mi + '" y="' + ms + '" width="' + pw + '" height="' + (H - ms - mb) + '" fill="transparent" tabindex="0" aria-label="Recorré el gráfico con las flechas"/></svg><div class="tip" hidden></div>';
    el.innerHTML = s;
    var tip = el.querySelector('.tip'), cruz = el.querySelector('.cruz'), puntos = el.querySelectorAll('.punto-hover'), plot = el.querySelector('.plot'), act = -1;
    function ver(i) {
      i = Math.max(0, Math.min(n - 1, i)); act = i; var cx = x(i);
      cruz.removeAttribute('hidden'); cruz.setAttribute('x1', cx); cruz.setAttribute('x2', cx);
      var ymin = H; series.forEach(function (se, k) { var yy = y(se.v[i]); ymin = Math.min(ymin, yy); puntos[k].removeAttribute('hidden'); puntos[k].setAttribute('cx', cx); puntos[k].setAttribute('cy', yy); });
      tip.hidden = false; tip.innerHTML = '<span class="tip__fecha">' + esc((o.tips && o.tips[i]) || labels[i]) + '</span>' + series.map(function (se) { return '<span class="tip__fila"><i class="tip__clave" style="background:' + se.color + '"></i>' + esc(se.nombre) + '<strong>' + F.din(se.v[i]) + '</strong></span>'; }).join('');
      tip.style.left = Math.max(80, Math.min(W - 80, cx)) + 'px'; tip.style.top = Math.max(76, ymin - 12) + 'px';
    }
    function ocultar() { act = -1; tip.hidden = true; cruz.setAttribute('hidden', ''); puntos.forEach(function (p) { p.setAttribute('hidden', ''); }); }
    plot.addEventListener('pointermove', function (e) { var r = plot.getBoundingClientRect(); ver(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
    plot.addEventListener('pointerdown', function (e) { var r = plot.getBoundingClientRect(); ver(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
    plot.addEventListener('pointerleave', ocultar); plot.addEventListener('blur', ocultar);
    plot.addEventListener('focus', function () { ver(n - 1); });
    plot.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); ver((act < 0 ? n - 1 : act) - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); ver((act < 0 ? n - 1 : act) + 1); } });
  }

  /* ============================ AVISOS ============================
     Salen en la campana de arriba (con número), en la ficha de estado y en los globitos del menú. */
  function hora5(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  P.avisos = function () {
    var E = A.get(), L = [], rol = P.usuario.rol;
    var nuevos = E.pedidos.filter(function (p) { return p.estado === 'nuevo'; }).length, curso = E.pedidos.filter(function (p) { return p.estado === 'preparando' || p.estado === 'en_camino'; }).length;
    var cons = E.consultas.filter(function (c) { return c.estado === 'nueva'; }).length;
    var bajo = E.productos.filter(function (p) { return p.activo && A.nivelStock(p) !== 'bien'; }), cero = bajo.filter(function (p) { return p.stock <= 0; }).length;
    var porRecibir = E.compras.filter(function (c) { return c.estado !== 'recibida'; }).length, porPagar = E.compras.filter(function (c) { return c.estado === 'recibida' && !c.pagada; }).length;
    if (A.puede(rol, 'pedidos') && nuevos) L.push({ nivel: 'alerta', ic: 'shopping-bag', txt: nuevos + (nuevos === 1 ? ' pedido nuevo esperando' : ' pedidos nuevos esperando'), href: '#/pedidos' });
    if (A.puede(rol, 'consultas') && cons) L.push({ nivel: 'alerta', ic: 'steering-wheel', txt: cons + (cons === 1 ? ' consulta de vehículo sin responder' : ' consultas de vehículos sin responder'), href: '#/consultas' });
    if (A.puede(rol, 'productos') && bajo.length) L.push({ nivel: cero ? 'error' : 'alerta', ic: 'cube', txt: bajo.length + (bajo.length === 1 ? ' producto para reponer' : ' productos para reponer') + (cero ? ' · ' + cero + ' sin stock' : ''), href: '#/stock' });
    if (A.puede(rol, 'compras') && porRecibir) L.push({ nivel: 'alerta', ic: 'clipboard-text', txt: porRecibir + (porRecibir === 1 ? ' compra por recibir' : ' compras por recibir'), href: '#/compras' });
    if (A.puede(rol, 'compras') && porPagar) L.push({ nivel: 'info', ic: 'money', txt: porPagar + (porPagar === 1 ? ' compra recibida sin pagar' : ' compras recibidas sin pagar'), href: '#/compras' });
    return { items: L, cuenta: L.filter(function (x) { return x.nivel !== 'info'; }).length, hayRojo: L.some(function (x) { return x.nivel === 'error'; }), nuevos: nuevos, curso: curso, cons: cons, bajo: bajo.length, cero: cero, recibir: porRecibir };
  };
  P.pintarNav = function () {
    if (!P.usuario) return;
    var AV = P.avisos(), c = $('#nav-estado'), n = $('#campana-n'), pop = $('#pop-avisos'); if (!c || !n || !pop) return;
    /* ficha de estado: lo que hay para atender ahora */
    var puedeP = P.puede('pedidos'), puedeC = P.puede('consultas');
    if (puedeP) { c.href = '#/pedidos'; c.className = 'estado app__estado ' + (AV.nuevos ? 'estado--alerta' : 'estado--ok'); c.innerHTML = ico(AV.nuevos ? 'bell' : 'check-circle') + (AV.nuevos ? AV.nuevos + (AV.nuevos === 1 ? ' pedido nuevo' : ' pedidos nuevos') : 'Sin pedidos nuevos'); }
    else if (puedeC) { c.href = '#/consultas'; c.className = 'estado app__estado ' + (AV.cons ? 'estado--alerta' : 'estado--ok'); c.innerHTML = ico(AV.cons ? 'bell' : 'check-circle') + (AV.cons ? AV.cons + (AV.cons === 1 ? ' consulta nueva' : ' consultas nuevas') : 'Sin consultas nuevas'); }
    else c.hidden = true;
    n.hidden = !AV.cuenta; n.textContent = AV.cuenta; n.className = 'campana__n' + (AV.hayRojo ? ' campana__n--rojo' : ''); $('#btn-avisos').setAttribute('aria-label', AV.cuenta ? 'Avisos: ' + AV.cuenta + ' pendientes' : 'Avisos: todo en orden');
    var b = { pedidos: [AV.nuevos, false], consultas: [AV.cons, false], stock: [AV.bajo, AV.cero > 0], compras: [AV.recibir, false] };
    Object.keys(b).forEach(function (k) { var e = $('#n-' + k); if (e) { e.hidden = !b[k][0]; e.textContent = b[k][0]; e.className = 'menu__n' + (b[k][1] ? ' menu__n--rojo' : ''); } });
    pop.innerHTML = '<div class="pop-avisos__cab"><strong>Avisos</strong><small>actualizado a las ' + hora5(new Date()) + '</small></div>' +
      (AV.items.length ? AV.items.map(function (x) { return '<a href="' + x.href + '" class="pop-aviso pop-aviso--' + x.nivel + '"><span class="pop-aviso__ic">' + ico(x.ic) + '</span><span>' + esc(x.txt) + '</span>' + ico('caret-right', 'pop-aviso__ir') + '</a>'; }).join('') : '<p class="pop-aviso__vacio">Todo en orden: no hay nada pendiente.</p>');
  };

  /* ============================ INICIO ============================
     Una sola pantalla con lo que más se usa. Cada tarjeta lleva a su sección. */
  function tile(href, ic, rotulo, valor, sub, ir, primero) {
    return '<a class="tile' + (primero ? ' tile--primero' : '') + '" href="' + href + '"><span class="tile__rotulo">' + ico(ic) + rotulo + '</span>' +
      '<strong class="tile__valor">' + valor + '</strong><span class="tile__sub">' + sub + '</span><span class="tile__ir">' + ir + ico('caret-right') + '</span></a>';
  }
  function cabPanel(titulo, href, ir) {
    return '<div class="panel__cab"><h3>' + titulo + '</h3><a class="ver" href="' + href + '">' + ir + ico('caret-right') + '</a></div>';
  }
  function filaPedido(p) {
    return '<li><a href="#/pedidos" data-acc="pedido" data-id="' + p.id + '"><span class="ult__n"><strong>#' + p.num + ' · ' + esc(p.cliente.nombre) + '</strong><small>' + esc(p.cliente.zonaNombre) + ' · ' + A.hace(p.ts) + '</small></span>' + P.badgePedido(p.estado) + '<span class="ult__t">' + F.din(p.total) + '</span></a></li>';
  }
  function filaConsulta(c) {
    return '<li><a href="#/consultas" data-acc="consulta" data-id="' + c.id + '"><span class="ult__n"><strong>' + esc(c.marca + ' ' + c.modelo) + (c.anio ? ' ' + c.anio : '') + '</strong><small>' + esc(c.nombre) + ' · ' + A.hace(c.ts) + '</small></span>' + P.badgeConsulta(c.estado) + '</a></li>';
  }
  P.rutas.inicio = {
    titulo: 'Inicio',
    entrar: function () { P.rutas.inicio.pintar(); },
    pintar: function () {
      var E = A.get(), ahora = new Date(), h = ahora.getHours(), saludo = h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
      var hoy = P.rango('hoy'), r7 = P.rango('7'), RH = P.reporte(hoy[0], hoy[1]), R7 = P.reporte(r7[0], r7[1]), AV = P.avisos();
      var puedeP = P.puede('pedidos'), puedeC = P.puede('consultas'), puedeS = P.puede('productos'), puedeR = P.puede('reportes');
      var tiles = [];
      if (puedeP) {
        tiles.push(tile('#/pedidos', 'receipt', 'Ventas de hoy', F.din(RH.total), RH.tickets + (RH.tickets === 1 ? ' pedido' : ' pedidos') + (RH.tickets ? ' · promedio ' + F.din(RH.promedio) : ''), 'Ver pedidos', true));
        tiles.push(tile('#/pedidos', 'shopping-bag', 'Pedidos', (AV.nuevos || AV.curso) ? '<span class="tile__estados">' + (AV.nuevos ? '<span class="est est--alerta"><strong>' + AV.nuevos + '</strong><small>Nuevos</small></span>' : '') + (AV.curso ? '<span class="est"><strong>' + AV.curso + '</strong><small>En curso</small></span>' : '') + '</span>' : '<span class="tile__ok">Todo al día</span>', '', 'Ver pedidos', false));
      }
      if (puedeC) {
        var resp = E.consultas.filter(function (c) { return c.estado === 'respondida'; }).length;
        tiles.push(tile('#/consultas', 'steering-wheel', 'Consultas', AV.cons ? '<span class="tile__estados"><span class="est est--alerta"><strong>' + AV.cons + '</strong><small>Sin responder</small></span>' + (resp ? '<span class="est"><strong>' + resp + '</strong><small>Respondidas</small></span>' : '') + '</span>' : '<span class="tile__ok">Todo respondido</span>', '', 'Ver consultas', !puedeP));
        if (!puedeP) {
          tiles.push(tile('#/consultas', 'check-circle', 'Respondidas', resp, 'esperando el cierre', 'Ver consultas', false));
          tiles.push(tile('#/consultas', 'clock', 'Cerradas', E.consultas.filter(function (c) { return c.estado === 'cerrada'; }).length, 'ya resueltas', 'Ver consultas', false));
        }
      }
      if (puedeS) {
        var re = AV.bajo - AV.cero;
        tiles.push(tile('#/stock', 'cube', 'Stock', AV.bajo ? '<span class="tile__estados">' + (re ? '<span class="est est--alerta"><strong>' + re + '</strong><small>Reponer</small></span>' : '') + (AV.cero ? '<span class="est est--error"><strong>' + AV.cero + '</strong><small>Sin stock</small></span>' : '') + '</span>' : '<span class="tile__ok">Todo en orden</span>', '', 'Ver stock', false));
      }
      var paneles = [], etq = [], tips = [], v = [], g = [], tot = 0;
      if (puedeR) {
        for (var d0 = r7[0]; d0 < r7[1]; d0 += DIA) { var x = R7.porDia[d0] || { total: 0, margen: 0 }; etq.push(P.diaCorto(d0)); tips.push(P.diaCorto(d0)); v.push(x.total); g.push(Math.max(0, Math.round(x.margen))); tot += x.total; }
        paneles.push('<section class="panel panel--grafico">' + cabPanel('Últimos 7 días', '#/reportes', 'Ver reportes') +
          '<div class="panel__cifras"><div><span class="cifra">' + F.din(tot) + '</span><span class="cifra-sub">vendido · ' + R7.tickets + ' pedidos</span></div>' +
          '<div class="panel__ref"><div class="leyenda-linea"><span><i style="background:var(--serie-1)"></i>Ventas</span><span><i style="background:var(--serie-2)"></i>Ganancia bruta</span></div>' + P.tablaDatos(etq.map(function (e, i) { return { etq: e, tip: tips[i], v: v[i] }; }), true) + '</div></div>' +
          '<div class="grafico grafico--llenar" id="g-ventas"></div>' +
          '<div class="mini-kpis"><div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--serie-1)">' + ico('shopping-bag') + '</span><div><small>Pedidos</small><strong>' + R7.tickets + '</strong></div></div>' +
          '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--serie-2)">' + ico('money') + '</span><div><small>Ganancia bruta</small><strong>' + F.din(R7.margen) + '</strong></div></div>' +
          '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--rosa)">' + ico('motorcycle') + '</span><div><small>Envíos cobrados</small><strong>' + F.din(R7.envios) + '</strong></div></div>' +
          '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--apagado)">' + ico('receipt') + '</span><div><small>Ticket promedio</small><strong>' + F.din(R7.promedio) + '</strong></div></div></div></section>');
      }
      if (puedeP) {
        var ult = E.pedidos.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 6);
        paneles.push('<section class="panel panel--ventas">' + cabPanel('Últimos pedidos', '#/pedidos', 'Ver todos') + (ult.length ? '<ul class="ult">' + ult.map(filaPedido).join('') + '</ul>' : '<p class="vacio">Todavía no hay pedidos.</p>') + '</section>');
      }
      if (puedeC && (!puedeP || !puedeR)) {
        var uc = E.consultas.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 6);
        paneles.push('<section class="panel panel--ventas">' + cabPanel('Últimas consultas', '#/consultas', 'Ver todas') + (uc.length ? '<ul class="ult">' + uc.map(filaConsulta).join('') + '</ul>' : '<p class="vacio">Todavía no hay consultas.</p>') + '</section>');
      }
      if (puedeS && !puedeR) {
        var rep = E.productos.filter(function (p) { return p.activo && A.nivelStock(p) !== 'bien'; }).sort(function (a, b) { return a.stock - b.stock; }).slice(0, 6);
        paneles.push('<section class="panel panel--ventas">' + cabPanel('Para reponer', '#/stock', 'Ver stock') + (rep.length ? '<ul class="ult">' + rep.map(function (p) { return '<li><a href="#/stock"><span class="ult__n"><strong>' + esc(p.nombre) + '</strong><small>mínimo ' + F.cant(p, p.minimo) + '</small></span>' + (p.stock <= 0 ? '<span class="badge badge--error">Sin stock</span>' : '<span class="badge badge--alerta">Reponer</span>') + '<span class="ult__t">' + F.cant(p, p.stock) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="vacio">No hay productos para reponer.</p>') + '</section>');
      }
      $('#vista').classList.remove('cuerpo--lista');
      $('#vista').innerHTML = '<div class="inicio" id="zona"><header class="inicio__cab"><h1>' + saludo + ', ' + esc(P.usuario.nombre.split(' ')[0]) + '</h1></header>' +
        '<div class="tiles' + (tiles.length === 3 ? ' tiles--3' : tiles.length === 2 ? ' tiles--2' : '') + '">' + tiles.join('') + '</div>' +
        '<div class="paneles' + (paneles.length === 1 ? ' paneles--1' : '') + '">' + paneles.join('') + '</div></div>';
      if (puedeR) P.area($('#g-ventas'), etq, [{ nombre: 'Ventas', color: 'var(--serie-1)', v: v }, { nombre: 'Ganancia bruta', color: 'var(--serie-2)', v: g }], { titulo: 'Ventas y ganancia bruta de los últimos 7 días', tips: tips, llenar: true });
    }
  };

  /* ============================ PEDIDOS ============================ */
  var SIGUIENTE = { nuevo: ['preparando', 'Empezar a preparar'], preparando: ['en_camino', 'Sale a reparto'], en_camino: ['entregado', 'Marcar entregado'] };
  var ESTADOS_F = [['activos', 'Pendientes'], ['nuevo', 'Nuevos'], ['preparando', 'Preparando'], ['en_camino', 'En camino'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados'], ['', 'Todos']];
  function itemsTxt(p) { return p.items.length + (p.items.length === 1 ? ' producto' : ' productos'); }
  P.rutas.pedidos = {
    titulo: 'Pedidos',
    entrar: function () {
      var S = P.est('pedidos', { est: 'activos', q: '' });
      P.cab('Pedidos', null, '<button type="button" class="btn btn--linea" data-acc="csv-pedidos">' + ico('download-simple') + 'Descargar CSV</button>',
        P.chips('est', ESTADOS_F, S.est, { nuevo: ' chip--alerta' }) + '<input class="entrada entrada--q" data-filtro="q" placeholder="N.º de pedido o cliente" value="' + esc(S.q) + '" aria-label="Buscar pedido">');
      P.rutas.pedidos.pintar();
    },
    lista: function () {
      var S = P.est('pedidos'), q = P.norm(S.q).trim().replace(/^#/, '');
      return A.get().pedidos.filter(function (p) {
        if (S.est === 'activos' ? (p.estado === 'entregado' || p.estado === 'cancelado') : (S.est && p.estado !== S.est)) return false;
        return !q || String(p.num).indexOf(q) >= 0 || P.norm(p.cliente.nombre).indexOf(q) >= 0;
      }).sort(function (a, b) { return (S.est === 'activos' || S.est === 'nuevo' || S.est === 'preparando' || S.est === 'en_camino') ? a.ts - b.ts : b.ts - a.ts; });
    },
    pintar: function () {
      var E = A.get(), S = P.est('pedidos'), cuenta = {}; A.ESTADOS.forEach(function (s) { cuenta[s] = E.pedidos.filter(function (p) { return p.estado === s; }).length; });
      P.rotular('est', { activos: 'Pendientes · ' + (cuenta.nuevo + cuenta.preparando + cuenta.en_camino), nuevo: 'Nuevos' + (cuenta.nuevo ? ' · ' + cuenta.nuevo : ''), preparando: 'Preparando' + (cuenta.preparando ? ' · ' + cuenta.preparando : ''), en_camino: 'En camino' + (cuenta.en_camino ? ' · ' + cuenta.en_camino : '') });
      var l = P.rutas.pedidos.lista(), tot = l.reduce(function (a, p) { return a + (p.estado === 'cancelado' ? 0 : p.total); }, 0), mostrar = l.slice(0, 100);
      P.zona('<p class="resumen"><strong>' + l.length + (l.length === 1 ? ' pedido' : ' pedidos') + '</strong> · ' + F.din(tot) + (l.length > 100 ? ' · se muestran los primeros 100' : '') + '</p>' +
        P.tabla([
          { t: 'Pedido', c: 't-titulo', f: function (p) { return '#' + p.num + '<small>' + F.fechaCorta(p.ts) + ' · ' + F.hora(p.ts) + ' · ' + A.hace(p.ts) + '</small>'; } },
          { t: 'Cliente', f: function (p) { return esc(p.cliente.nombre) + '<small>' + esc(p.cliente.zonaNombre) + ' · ' + esc(p.cliente.direccion) + '</small>'; } },
          { t: 'Productos', f: function (p) { return itemsTxt(p) + (p.mayor18 ? ' <span class="badge">+18</span>' : ''); } },
          { t: 'Total', c: 't-derecha', f: function (p) { return p.estado === 'cancelado' ? '<s class="suave">' + F.din(p.total) + '</s>' : F.din(p.total); } },
          { t: 'Estado', f: function (p) { return P.badgePedido(p.estado); } },
          { t: '', c: 't-acciones', f: function (p) { var s = SIGUIENTE[p.estado]; return '<button type="button" class="btn btn--chico btn--linea" data-acc="pedido" data-id="' + p.id + '">' + ico('eye') + 'Ver</button>' + (s ? ' <button type="button" class="btn btn--chico btn--tinta" data-acc="avanzar" data-id="' + p.id + '">' + s[1] + '</button>' : ''); } }
        ], mostrar, { vacio: 'No hay pedidos con este filtro.', clase: function (p) { return p.estado === 'cancelado' ? 'is-baja' : ''; } }));
    },
    ver: function (id) {
      var p = A.get().pedidos.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      var s = SIGUIENTE[p.estado], msg = 'Hola ' + p.cliente.nombre.split(' ')[0] + ', te escribimos de Ancap Santa María por tu pedido #' + p.num + '.';
      var acc = [{ texto: 'Cerrar', clase: 'btn--linea' }];
      if (p.estado !== 'cancelado' && p.estado !== 'entregado') acc.unshift({ texto: 'Cancelar pedido', clase: 'btn--peligro', cerrar: false, accion: function (ctl) { ctl.cerrar(); P.rutas.pedidos.cancelar(p.id); return false; } });
      if (s) acc.push({ texto: s[1], clase: 'btn--tinta', cerrar: false, accion: function (ctl) { ctl.cerrar(); P.acciones.avanzar(p.id); return false; } });
      UI.modal({
        titulo: 'Pedido #' + p.num, ancha: true, acciones: acc,
        cuerpo: '<p class="suave" style="margin-bottom:14px">' + A.fecha(p.ts) + ' · ' + P.badgePedido(p.estado) + '</p>' +
          '<section class="det-sec"><h3>Cliente</h3><p><strong>' + esc(p.cliente.nombre) + '</strong> · ' + esc(A.fmtCel(p.cliente.tel)) + '</p><p>' + esc(p.cliente.direccion) + ' · ' + esc(p.cliente.zonaNombre) + (p.cliente.referencia ? '<br><span class="suave">' + esc(p.cliente.referencia) + '</span>' : '') + '</p>' +
          '<div class="det-acc"><a class="btn btn--chico btn--linea" href="tel:' + esc(p.cliente.tel) + '">' + ico('phone') + 'Llamar</a><a class="btn btn--chico btn--linea" href="' + A.waLink(p.cliente.tel, msg) + '" target="_blank" rel="noopener">' + UI.marca('whatsapp') + 'WhatsApp</a></div></section>' +
          '<section class="det-sec"><h3>Productos</h3><ul>' + p.items.map(function (i) { return '<li class="linea-det"><span>' + esc(i.nombre) + ' <small class="num">× ' + (i.unidad === 'kg' ? A.cant(i.cant, 'kg') : i.cant) + '</small></span><span class="num">' + F.din(i.subtotal) + '</span></li>'; }).join('') +
          '<li class="linea-det"><span class="suave">Subtotal</span><span class="num">' + F.din(p.subtotal) + '</span></li><li class="linea-det"><span class="suave">Envío</span><span class="num">' + (p.envio ? F.din(p.envio) : 'Gratis') + '</span></li></ul>' +
          '<p class="resumen-pago"><span>Total</span><strong>' + F.din(p.total) + '</strong></p><p class="suave" style="font-size:14px">Pago de muestra, sin cobro real.</p>' +
          (p.mayor18 ? '<div class="nota nota--alerta" style="margin-top:12px">' + ico('warning-circle') + '<span>Lleva bebidas alcohólicas: el cliente confirmó que es mayor de 18. Pedile la cédula al entregar.</span></div>' : '') + '</section>' +
          '<section class="det-sec"><h3>Historial</h3><ul class="hist">' + p.historial.map(function (h) { return '<li><span>' + A.ESTADO_TXT[h.estado] + '</span><small>' + A.fecha(h.ts) + ' · ' + esc(h.quien) + '</small></li>'; }).join('') + '</ul></section>'
      });
    },
    cancelar: function (id) {
      var p = A.get().pedidos.filter(function (x) { return x.id === id; })[0];
      UI.confirmar('Cancelar el pedido #' + p.num, 'El stock de sus productos vuelve a la tienda. Queda anotado a tu nombre.', { ok: 'Cancelar pedido', cancelar: 'Volver', peligro: true }).then(function (si) {
        if (si) { UI.hacer(function () { return A.cambiarEstado(id, 'cancelado', P.quien()); }, 'Pedido #' + p.num + ' cancelado.'); P.refrescar(); }
      });
    },
    csv: function () {
      var f = [['Pedido', 'Fecha', 'Hora', 'Cliente', 'Celular', 'Zona', 'Dirección', 'Productos', 'Envío', 'Total', 'Estado']];
      P.rutas.pedidos.lista().forEach(function (p) { f.push([p.num, F.fechaCorta(p.ts), F.hora(p.ts), p.cliente.nombre, A.fmtCel(p.cliente.tel), p.cliente.zonaNombre, p.cliente.direccion, p.items.length, p.envio, p.total, A.ESTADO_TXT[p.estado]]); });
      UI.descargarCSV('pedidos-ancap-santa-maria.csv', f);
    }
  };
  P.acciones.pedido = function (id) { P.rutas.pedidos.ver(id); };
  P.acciones['csv-pedidos'] = function () { P.rutas.pedidos.csv(); };
  P.acciones.avanzar = function (id) {
    var p = A.get().pedidos.filter(function (x) { return x.id === id; })[0], s = p && SIGUIENTE[p.estado]; if (!s) return;
    UI.hacer(function () { return A.cambiarEstado(id, s[0], P.quien()); }, 'Pedido #' + p.num + ': ' + A.ESTADO_TXT[s[0]] + '.'); P.refrescar();
  };

  /* ============================ CONSULTAS DE VEHÍCULO ============================ */
  function servNombre(id) { var s = A.SERVICIOS.filter(function (x) { return x.id === id; })[0]; return s ? s.nombre : id; }
  function etiquetas(c) { return '<span class="etiquetas">' + c.servicios.map(function (s) { return '<span class="etq">' + esc(servNombre(s)) + '</span>'; }).join('') + '</span>'; }
  P.rutas.consultas = {
    titulo: 'Consultas',
    entrar: function () {
      var S = P.est('consultas', { est: 'nueva', q: '' });
      P.cab('Consultas de vehículos', null, null,
        P.chips('est', [['nueva', 'Nuevas'], ['respondida', 'Respondidas'], ['cerrada', 'Cerradas'], ['', 'Todas']], S.est, { nueva: ' chip--alerta' }) + '<input class="entrada entrada--q" data-filtro="q" placeholder="Buscar cliente o vehículo" value="' + esc(S.q) + '" aria-label="Buscar consulta">');
      P.rutas.consultas.pintar();
    },
    pintar: function () {
      var E = A.get(), S = P.est('consultas'), q = P.norm(S.q).trim(), n = function (e) { return E.consultas.filter(function (c) { return c.estado === e; }).length; };
      P.rotular('est', { nueva: 'Nuevas' + (n('nueva') ? ' · ' + n('nueva') : ''), respondida: 'Respondidas · ' + n('respondida'), cerrada: 'Cerradas · ' + n('cerrada') });
      var l = E.consultas.filter(function (c) { return (!S.est || c.estado === S.est) && (!q || P.norm(c.nombre + ' ' + c.marca + ' ' + c.modelo).indexOf(q) >= 0); }).sort(function (a, b) { return b.ts - a.ts; });
      P.zona('<p class="resumen"><strong>' + l.length + (l.length === 1 ? ' consulta' : ' consultas') + '</strong></p>' + P.tabla([
        { t: 'Vehículo', c: 't-titulo', f: function (c) { return esc(c.marca + ' ' + c.modelo) + (c.anio ? ' ' + c.anio : '') + '<small>#' + c.num + ' · ' + A.hace(c.ts) + '</small>'; } },
        { t: 'Cliente', f: function (c) { return esc(c.nombre) + '<small>' + esc(A.fmtCel(c.tel)) + '</small>'; } },
        { t: 'Qué necesita', f: function (c) { return etiquetas(c); } },
        { t: 'Estado', f: function (c) { return P.badgeConsulta(c.estado); } },
        { t: '', c: 't-acciones', f: function (c) { return '<button type="button" class="btn btn--chico ' + (c.estado === 'nueva' ? 'btn--tinta' : 'btn--linea') + '" data-acc="consulta" data-id="' + c.id + '">' + ico(c.estado === 'nueva' ? 'chat-circle' : 'eye') + (c.estado === 'nueva' ? 'Responder' : 'Ver') + '</button>'; } }
      ], l, { vacio: 'No hay consultas con este filtro.' }));
    },
    ver: function (id) {
      var c = A.get().consultas.filter(function (x) { return x.id === id; })[0]; if (!c) return;
      var msg = 'Hola ' + c.nombre.split(' ')[0] + ', te escribimos de Ancap Santa María por tu consulta del ' + c.marca + ' ' + c.modelo + '.';
      var acc = [{ texto: 'Cerrar ventana', clase: 'btn--linea' }];
      function poner(estado) { return function (ctl) { var notas = ctl.$('[name=notas]').value; UI.hacer(function () { return A.actualizarConsulta(c.id, { estado: estado, notas: notas }, P.quien()); }, 'Consulta actualizada.'); ctl.cerrar(); P.refrescar(); return false; }; }
      if (c.estado !== 'nueva') acc.push({ texto: 'Reabrir', clase: 'btn--linea', cerrar: false, accion: poner('nueva') });
      if (c.estado !== 'respondida') acc.push({ texto: 'Marcar respondida', clase: 'btn--linea', cerrar: false, accion: poner('respondida') });
      if (c.estado !== 'cerrada') acc.push({ texto: 'Cerrar consulta', clase: 'btn--linea', cerrar: false, accion: poner('cerrada') });
      acc.push({ texto: 'Guardar notas', clase: 'btn--tinta', cerrar: false, accion: function (ctl) { var notas = ctl.$('[name=notas]').value; UI.hacer(function () { return A.actualizarConsulta(c.id, { notas: notas }, P.quien()); }, 'Notas guardadas.'); ctl.cerrar(); P.refrescar(); return false; } });
      UI.modal({
        titulo: 'Consulta #' + c.num, ancha: true, acciones: acc,
        cuerpo: '<p class="suave" style="margin-bottom:14px">' + A.fecha(c.ts) + ' · ' + P.badgeConsulta(c.estado) + '</p>' +
          '<section class="det-sec"><h3>Vehículo</h3><p><strong>' + esc(c.marca + ' ' + c.modelo) + '</strong>' + (c.anio ? ' · ' + c.anio : '') + '</p><div style="margin-top:8px">' + etiquetas(c) + '</div>' + (c.mensaje ? '<blockquote class="cita">' + esc(c.mensaje) + '</blockquote>' : '') + '</section>' +
          '<section class="det-sec"><h3>Cliente</h3><p><strong>' + esc(c.nombre) + '</strong> · ' + esc(A.fmtCel(c.tel)) + '</p><div class="det-acc"><a class="btn btn--chico btn--linea" href="tel:' + esc(c.tel) + '">' + ico('phone') + 'Llamar</a><a class="btn btn--chico btn--linea" href="' + A.waLink(c.tel, msg) + '" target="_blank" rel="noopener">' + UI.marca('whatsapp') + 'WhatsApp</a></div></section>' +
          '<section class="det-sec"><label class="campo"><span>Notas internas</span><textarea name="notas" class="entrada" rows="3" placeholder="Qué se le respondió, presupuesto, turno…">' + esc(c.notas) + '</textarea></label></section>'
      });
    }
  };
  P.acciones.consulta = function (id) { P.rutas.consultas.ver(id); };

  /* ============================ PRODUCTOS ============================ */
  P.rutas.productos = {
    titulo: 'Productos',
    entrar: function () {
      var S = P.est('productos', { q: '', cat: '', est: '' }), admin = P.usuario.rol === 'admin';
      P.cab('Productos', null, admin ? '<button type="button" class="btn btn--acento" data-acc="producto-nuevo">' + ico('plus') + 'Nuevo producto</button>' : null,
        '<input class="entrada" data-filtro="q" placeholder="Buscar producto" value="' + esc(S.q) + '" aria-label="Buscar producto">' +
        '<select class="entrada" data-filtro="cat" aria-label="Categoría">' + UI.opciones(A.categorias(), S.cat, 'Todas las categorías') + '</select>' +
        '<select class="entrada" data-filtro="est" aria-label="Mostrar"><option value="">Todos</option><option value="oferta"' + (S.est === 'oferta' ? ' selected' : '') + '>En oferta</option><option value="oculto"' + (S.est === 'oculto' ? ' selected' : '') + '>Ocultos de la tienda</option><option value="alcohol"' + (S.est === 'alcohol' ? ' selected' : '') + '>Con alcohol (+18)</option></select>');
      P.rutas.productos.pintar();
    },
    pintar: function () {
      var S = P.est('productos'), q = P.norm(S.q).trim();
      var ps = A.productos().filter(function (p) {
        if (S.cat && p.cat !== S.cat) return false;
        if (S.est === 'oferta' && !(p.oferta && p.oferta < p.precio)) return false;
        if (S.est === 'oculto' && p.activo) return false;
        if (S.est === 'alcohol' && !p.alcohol) return false;
        return !q || P.norm(p.nombre + ' ' + p.cat).indexOf(q) >= 0;
      });
      var admin = P.usuario.rol === 'admin';
      P.zona('<p class="resumen"><strong>' + ps.length + (ps.length === 1 ? ' producto' : ' productos') + '</strong></p>' + P.tabla([
        { t: 'Producto', c: 't-titulo', f: function (p) { return P.celdaProd(p, esc(p.cat) + ' · ' + (p.unidad === 'kg' ? 'por kilo' : 'por unidad') + (p.alcohol ? ' · +18' : '')); } },
        { t: 'Precio', c: 't-derecha', f: function (p) { var of = p.oferta && p.oferta < p.precio; return of ? F.din(p.oferta) + '<small><s>' + F.din(p.precio) + '</s> · -' + Math.round((1 - p.oferta / p.precio) * 100) + ' %</small>' : F.din(p.precio) + (p.unidad === 'kg' ? '<small>por kilo</small>' : ''); } }
      ].concat(admin ? [
        { t: 'Costo', f: function (p) { return F.din(p.costo); } },
        { t: 'Margen', f: function (p) { var pr = A.precioDe(p); return pr ? Math.round((pr - p.costo) * 100 / pr) + ' %' : '—'; } }
      ] : []).concat([
        { t: 'Stock', f: function (p) { var s = F.cant(p, p.stock), n = A.nivelStock(p); return n === 'no' ? '<span class="badge badge--error">Sin stock</span>' : n === 'alerta' ? '<span class="badge badge--alerta">' + s + ' · bajo</span>' : s; } },
        { t: 'Estado', f: function (p) { return p.activo ? '<span class="badge badge--ok">En tienda</span>' : '<span class="badge">Oculto</span>'; } },
        { t: '', c: 't-acciones', f: function (p) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="producto" data-id="' + p.id + '">' + ico('pencil-simple') + 'Editar</button>'; } }
      ]), ps.slice(0, 150), { clase: function (p) { return p.activo ? '' : 'is-baja'; } }) + (ps.length > 150 ? '<p class="suave" style="margin-top:10px">Se muestran 150: afiná la búsqueda para ver el resto.</p>' : ''));
    },
    form: function (id) {
      var E = A.get(), nuevo = !id, admin = P.usuario.rol === 'admin', ro = admin ? '' : ' disabled';
      var p = id ? A.producto(id) : { nombre: '', cat: A.categorias()[0], unidad: 'u', precio: '', oferta: 0, costo: '', minimo: 5, stock: 0, prov: E.proveedores[0].id, activo: true, destacado: false, alcohol: false, foto: '' };
      var ctl = UI.modal({
        titulo: nuevo ? 'Nuevo producto' : 'Editar producto', ancha: true,
        cuerpo: (p.foto ? '<div class="foto-form">' + UI.foto(p, 'foto--grande') + '<small class="suave">Foto de ejemplo del producto</small></div>' : '') +
          '<label class="campo"><span>Nombre</span><input name="nombre" class="entrada" maxlength="40" value="' + esc(p.nombre) + '"' + ro + '></label>' +
          '<div class="fila-campos"><label class="campo"><span>Categoría</span><select name="cat" class="entrada"' + ro + '>' + UI.opciones(A.categorias(), p.cat) + '</select></label>' +
          '<label class="campo"><span>Se vende por</span><select name="unidad" class="entrada"' + (nuevo && admin ? '' : ' disabled') + '><option value="u"' + (p.unidad === 'u' ? ' selected' : '') + '>Unidad</option><option value="kg"' + (p.unidad === 'kg' ? ' selected' : '') + '>Kilo</option></select></label></div>' +
          '<div class="fila-campos"><label class="campo"><span>Precio de venta ($)</span><input name="precio" class="entrada" inputmode="decimal" value="' + esc(p.precio) + '"></label>' +
          '<label class="campo"><span>Precio de oferta ($)</span><input name="oferta" class="entrada" inputmode="decimal" value="' + (p.oferta || '') + '" placeholder="Sin oferta"></label></div>' +
          (admin ? '<div class="fila-campos"><label class="campo"><span>Costo ($)</span><input name="costo" class="entrada" inputmode="decimal" value="' + esc(p.costo) + '"></label><label class="campo"><span>Proveedor</span><select name="prov" class="entrada">' + UI.opciones(E.proveedores, p.prov) + '</select></label></div>' : '') +
          '<p class="suave" id="f-margen" style="margin:-4px 0 14px"></p>' +
          '<div class="fila-campos"><label class="campo"><span>' + (nuevo ? 'Stock inicial' : 'Stock contado') + (p.unidad === 'kg' ? ' (kg)' : '') + '</span><input name="stock" class="entrada" inputmode="decimal" value="' + esc(p.stock) + '">' + (nuevo ? '' : '<small>Si lo cambiás, queda anotado como ajuste.</small>') + '</label>' +
          '<label class="campo"><span>Avisar cuando quede menos de</span><input name="minimo" class="entrada" inputmode="decimal" value="' + esc(p.minimo) + '"' + ro + '></label></div>' +
          '<label class="interruptor"><span>Se muestra en la tienda</span><input type="checkbox" name="activo"' + (p.activo ? ' checked' : '') + '></label>' +
          (admin ? '<label class="interruptor"><span>Destacado en el inicio</span><input type="checkbox" name="destacado"' + (p.destacado ? ' checked' : '') + '></label><label class="interruptor"><span>Bebida alcohólica (solo mayores de 18)</span><input type="checkbox" name="alcohol"' + (p.alcohol ? ' checked' : '') + '></label>' : ''),
        acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }, { texto: 'Guardar', clase: 'btn--tinta', cerrar: false, accion: function () { return guardar(); } }]
      });
      function ver() {
        var v = UI.valores(ctl), pr = UI.aNumero(v.oferta) && UI.aNumero(v.oferta) < UI.aNumero(v.precio) ? UI.aNumero(v.oferta) : UI.aNumero(v.precio), c = UI.aNumero(v.costo);
        ctl.$('#f-margen').textContent = admin && pr ? 'Ganancia por ' + (p.unidad === 'kg' ? 'kilo' : 'unidad') + ': ' + F.din(pr - c) + ' (' + Math.round((pr - c) * 100 / pr) + ' % del precio)' : '';
      }
      ctl.cuerpo.addEventListener('input', ver); ver();
      function guardar() {
        var v = UI.valores(ctl), precio = UI.aNumero(v.precio), oferta = UI.aNumero(v.oferta), stock = UI.aNumero(v.stock);
        if (admin && String(v.nombre).trim().length < 2) { UI.toast('Escribí el nombre del producto.', 'error'); ctl.$('[name=nombre]').focus(); return false; }
        if (precio <= 0) { UI.toast('Escribí el precio de venta.', 'error'); ctl.$('[name=precio]').focus(); return false; }
        if (oferta && oferta >= precio) { UI.toast('El precio de oferta tiene que ser menor al precio.', 'error'); ctl.$('[name=oferta]').focus(); return false; }
        if (stock < 0) { UI.toast('El stock no puede ser negativo.', 'error'); return false; }
        var d = { id: id || undefined, precio: precio, oferta: oferta, activo: v.activo };
        if (admin) { d.nombre = v.nombre; d.cat = v.cat; d.costo = UI.aNumero(v.costo); d.minimo = UI.aNumero(v.minimo); d.prov = v.prov; d.destacado = v.destacado; d.alcohol = v.alcohol; if (nuevo) d.unidad = ctl.$('[name=unidad]').value; }
        var r = UI.hacer(function () { return A.guardarProducto(d, P.quien()); }); if (!r.ok) return false;
        var np = r.valor;
        if (nuevo) { if (stock) A.ajustarStock(np.id, stock, 'Stock inicial', P.quien()); } else if (stock !== p.stock) A.ajustarStock(np.id, stock, 'Conteo', P.quien());
        UI.toast('«' + np.nombre + '» guardado.', 'ok'); ctl.cerrar(); P.refrescar(); return false;
      }
    }
  };
  P.acciones.producto = function (id) { P.rutas.productos.form(id); };
  P.acciones['producto-nuevo'] = function () { P.rutas.productos.form(); };

  /* ============================ NAVEGACIÓN ============================ */
  var NAV = [
    [['inicio', 'house', 'Inicio', 'inicio'], ['pedidos', 'shopping-bag', 'Pedidos', 'pedidos'], ['consultas', 'steering-wheel', 'Consultas', 'consultas']],
    [['productos', 'tag', 'Productos', 'productos'], ['stock', 'cube', 'Stock', 'productos'], ['compras', 'clipboard-text', 'Compras', 'compras']],
    [['zonas', 'motorcycle', 'Zonas de envío', 'zonas'], ['ofertas', 'seal-percent', 'Ofertas y banners', 'ofertas'], ['clientes', 'users', 'Clientes', 'clientes'], ['reportes', 'chart-bar', 'Reportes', 'reportes']],
    [['equipo', 'shield-check', 'Equipo', 'equipo'], ['ajustes', 'gear', 'Ajustes', 'ajustes']]
  ];
  function menuHTML() {
    var grupos = NAV.map(function (g) { return g.filter(function (x) { return P.puede(x[3]); }); }).filter(function (g) { return g.length; });
    return grupos.map(function (g) {
      return g.map(function (x) { return '<a class="menu__link" data-vista="' + x[0] + '" href="#/' + x[0] + '">' + ico(x[1]) + x[2] + (/^(pedidos|consultas|stock|compras)$/.test(x[0]) ? '<span class="menu__n" id="n-' + x[0] + '" hidden></span>' : '') + '</a>'; }).join('');
    }).join('<div class="menu__sep"></div>') + '<div class="menu__sep"></div><a class="menu__link" href="../index.html" target="_blank" rel="noopener">' + ico('storefront') + 'Ver la tienda</a>';
  }
  P.refrescar = function () { var r = P.rutas[P.actual]; if (r && r.pintar) r.pintar(); P.pintarNav(); };
  function permisoDe(k) { return k === 'stock' ? 'productos' : k; }
  function ir() {
    var k = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
    if (!P.rutas[k] || !P.puede(permisoDe(k))) k = 'inicio';
    P.actual = k; P.rutas[k].entrar(); $('#miga').textContent = P.rutas[k].titulo;
    UI.$$('.menu__link[data-vista]').forEach(function (a) { if (a.dataset.vista === k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    cerrarMenu(); cerrarAvisos(); P.pintarNav(); document.title = P.rutas[k].titulo + ' · Panel · Ancap Santa María'; window.scrollTo(0, 0);
  }
  function cerrarMenu() { $('#menu').classList.remove('menu--abierto'); var b = $('#btn-menu'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function cerrarAvisos() { var p = $('#pop-avisos'), b = $('#btn-avisos'); if (p) p.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }

  document.addEventListener('click', function (e) {
    if (!P.usuario) return;
    var t = e.target, b = t.closest('#btn-avisos'), pop = $('#pop-avisos');
    if (pop) {
      if (b) { var abrir = pop.hidden; if (abrir) P.pintarNav(); pop.hidden = !abrir; b.setAttribute('aria-expanded', abrir ? 'true' : 'false'); return; }
      if (!t.closest('#pop-avisos') || t.closest('#pop-avisos a')) cerrarAvisos();
    }
    if (t.closest('#btn-menu')) { $('#menu').classList.add('menu--abierto'); $('#btn-menu').setAttribute('aria-expanded', 'true'); return; }
    if (t.closest('#menu-cerrar')) return cerrarMenu();
    if (t.closest('#salir')) { A.salir(); P.usuario = null; location.hash = ''; location.reload(); return; }
    var rg = t.closest('[data-rango]');
    if (rg) { P.est(P.actual).rango = rg.dataset.rango; UI.$$('[data-rango]').forEach(function (c) { c.setAttribute('aria-pressed', c === rg ? 'true' : 'false'); }); P.refrescar(); return; }
    var fc = t.closest('button[data-filtro]');
    if (fc) { P.est(P.actual)[fc.dataset.filtro] = fc.dataset.valor; UI.$$('.chip[data-filtro="' + fc.dataset.filtro + '"]').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.valor === fc.dataset.valor ? 'true' : 'false'); }); P.refrescar(); return; }
    var a = t.closest('[data-acc]'); if (!a || !P.acciones[a.dataset.acc]) return;
    if (a.tagName === 'A') e.preventDefault();
    P.acciones[a.dataset.acc](a.dataset.id, a);
  });
  document.addEventListener('input', function (e) {
    var f = e.target.closest('input[data-filtro], select[data-filtro]'); if (!f || !P.usuario) return;
    P.est(P.actual)[f.dataset.filtro] = f.value; P.refrescar();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { cerrarAvisos(); if (P.usuario && $('#menu').classList.contains('menu--abierto') && !UI.hayModal()) cerrarMenu(); }
  });
  window.addEventListener('hashchange', function () { if (P.usuario) ir(); });

  /* Cada vez que llegan datos nuevos (un pedido o una consulta desde la tienda en otra pestaña) la pantalla se redibuja.
     Si hay un formulario a medio completar (o el cursor está escribiendo en uno), NO se redibuja: se perdería lo escrito. */
  function escribiendo() {
    var z = $('#zona'); if (!z) return false;
    var a = document.activeElement; if (a && z.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
    return UI.$$('input, select, textarea', z).some(function (c) {
      if (c.type === 'checkbox' || c.type === 'radio') return c.checked !== c.defaultChecked;
      if (c.tagName === 'SELECT') { var d = 0; for (var i = 0; i < c.options.length; i++) if (c.options[i].defaultSelected) { d = i; break; } return c.selectedIndex !== d; }
      return c.value !== c.defaultValue;
    });
  }
  var vistos = { pedidos: {}, consultas: {} };
  function marcarVistos() { var E = A.get(); E.pedidos.forEach(function (p) { vistos.pedidos[p.id] = 1; }); E.consultas.forEach(function (c) { vistos.consultas[c.id] = 1; }); }
  function avisarNuevos() {
    var E = A.get(), hay = false;
    E.pedidos.forEach(function (p) { if (!vistos.pedidos[p.id]) { vistos.pedidos[p.id] = 1; if (P.puede('pedidos')) { hay = true; UI.toast('Pedido nuevo #' + p.num + ' · ' + p.cliente.nombre + ' · ' + F.din(p.total), 'nuevo'); } } });
    E.consultas.forEach(function (c) { if (!vistos.consultas[c.id]) { vistos.consultas[c.id] = 1; if (P.puede('consultas')) { hay = true; UI.toast('Consulta nueva #' + c.num + ' · ' + c.marca + ' ' + c.modelo, 'nuevo'); } } });
    if (hay && E.config.sonido) UI.beep();
  }

  /* ============================ INGRESO ============================
     Se toca el nombre y se escribe el PIN de 4 números (con el teclado de la pantalla o el del equipo). */
  function pintarIngreso() {
    var us = A.get().usuarios.slice().sort(function (a, b) { return (b.activo - a.activo) || (a.rol === 'admin' ? -1 : b.rol === 'admin' ? 1 : 0); });
    $('#usuarios').innerHTML = us.map(function (u) {
      return '<button type="button" class="usuario" data-id="' + esc(u.id) + '"' + (u.activo ? '' : ' disabled') + '><span class="avatar' + (u.rol === 'admin' ? ' avatar--acento' : '') + '">' + esc(UI.iniciales(u.nombre)) + '</span>' +
        '<span><span class="usuario__nombre">' + esc(u.nombre) + '</span><span class="usuario__rol">' + A.ROL_TXT[u.rol] + (u.activo ? '' : ' · sin acceso') + '</span></span>' + ico('caret-right', 'usuario__ir') + '</button>';
    }).join('');
  }
  function pedirPin(u) {
    var pin = '', cuerpo = document.createElement('div');
    cuerpo.innerHTML = '<p class="suave centro">' + esc(u.nombre) + ' · ' + A.ROL_TXT[u.rol] + '</p><div class="pin-puntos" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="pin-error" role="alert"></p>';
    var puntos = cuerpo.querySelectorAll('.pin-puntos i'), err = cuerpo.querySelector('.pin-error');
    function actualizar() { puntos.forEach(function (p, i) { p.classList.toggle('is-on', i < pin.length); }); }
    function tocar(k) {
      err.textContent = '';
      if (k === 'borrar') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
      actualizar();
      if (pin.length === 4) {
        var r = A.ingresar(u.id, pin);
        if (r) { ctl.cerrar(); arrancar(r); }
        else { err.textContent = 'El PIN no es correcto.'; pin = ''; setTimeout(actualizar, 250); UI.beep(false); }
      }
    }
    cuerpo.appendChild(UI.teclado(tocar));
    var ctl = UI.modal({ titulo: 'Escribí tu PIN', cuerpo: cuerpo });
    ctl.el.addEventListener('keydown', function (e) { if (/^\d$/.test(e.key)) { e.preventDefault(); tocar(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); tocar('borrar'); } });
    ctl.el.tabIndex = -1; ctl.el.focus();
  }

  function arrancar(u) {
    P.usuario = u; marcarVistos();
    $('#ingreso').hidden = true; $('#app').hidden = false; document.body.classList.add('panel-abierto');
    $('#menu-nav').innerHTML = menuHTML();
    $('#bar-avatar').textContent = UI.iniciales(u.nombre); $('#bar-nombre').textContent = u.nombre; $('#bar-rol').textContent = A.ROL_TXT[u.rol];
    $('#pie-nombre').textContent = u.nombre; $('#pie-rol').textContent = A.ROL_TXT[u.rol];
    UI.iniciarReloj(); ir();
  }
  P.iniciar = function () {
    A.suscribir(function (origen) {
      if (!P.usuario || origen !== 'otra') return;
      avisarNuevos();
      if (!UI.hayModal() && !escribiendo()) { P.alActualizar = true; try { P.refrescar(); } finally { P.alActualizar = false; } } else P.pintarNav();
    });
    setInterval(function () { if (P.usuario && !document.hidden) P.pintarNav(); }, 30000);
    document.addEventListener('click', function (e) { var b = e.target.closest('#usuarios .usuario[data-id]'); if (b) pedirPin(A.get().usuarios.filter(function (u) { return u.id === b.dataset.id; })[0]); });
    var u = A.sesion();
    if (u) arrancar(u); else { pintarIngreso(); $('#ingreso').hidden = false; $('#app').hidden = true; }
  };
})();
