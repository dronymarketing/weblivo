/* ============================================================
   LA CUCHA — tienda web y pedidos (LE.web)
   Usa la misma base que la caja y el panel (js/datos.js): un pedido de la
   tienda descuenta stock y queda anotado como venta del canal «web».
   Toda la plata va en centésimos, igual que en el resto del sistema.
   ============================================================ */
(function () {
  'use strict';
  var I = LE.interno, TZ = 'America/Montevideo', MIN = 60000;
  var KCART = 'lacucha_carrito_v1', KPERFIL = 'lacucha_cliente_v1', subs = [];
  var ESTADOS = ['nuevo', 'preparando', 'en_camino', 'entregado', 'cancelado'];
  var ESTADO_TXT = { nuevo: 'Nuevo', preparando: 'Preparando', en_camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' };
  function E() { return LE.estado; }
  function avisar(o) { subs.forEach(function (f) { try { f(o); } catch (e) { console.error(e); } }); }
  function guardar() { I.guardar(); avisar('local'); }
  document.addEventListener('le:datos', function () { avisar('otra'); });
  window.addEventListener('storage', function (ev) { if (ev.key === KCART) avisar('carrito'); });

  /* ---------- formatos ---------- */
  function f(o) { o.timeZone = TZ; return new Intl.DateTimeFormat('es-UY', o); }
  var fHora = f({ hour: '2-digit', minute: '2-digit', hour12: false }), fCorta = f({ day: 'numeric', month: 'short' });
  function hora(ts) { return fHora.format(new Date(ts)); }
  function fecha(ts) { return fCorta.format(new Date(ts)).replace('.', '') + ', ' + hora(ts); }
  function hace(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / MIN));
    if (m < 1) return 'recién'; if (m < 60) return 'hace ' + m + ' min';
    var h = Math.round(m / 60); if (h < 24) return 'hace ' + h + ' h';
    var d = Math.round(h / 24); return 'hace ' + d + (d === 1 ? ' día' : ' días');
  }
  function cant(n, u) { return u === 'kg' ? String(Math.round(n * 1000) / 1000).replace('.', ',') + ' kg' : String(n); }
  function celularUY(s) { var d = String(s || '').replace(/\D/g, ''); if (d.indexOf('598') === 0) d = '0' + d.slice(3); return /^09\d{7}$/.test(d) ? d : ''; }
  function fmtCel(d) { d = celularUY(d); return d ? d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function waLink(tel, texto) { var d = celularUY(tel); return d ? 'https://wa.me/598' + d.slice(1) + '?text=' + encodeURIComponent(texto || '') : '#'; }

  function prod(id) { return I.porId(E().productos, id); }
  function paso(p) { return p.unidad === 'kg' ? 0.5 : 1; }
  function tope(p) { return Math.max(0, Math.floor(p.stock / paso(p) + 1e-6) * paso(p)); }   // lo máximo que se puede pedir

  /* ---------- carrito del visitante ---------- */
  function leer() { try { var c = JSON.parse(localStorage.getItem(KCART)); return c && typeof c === 'object' ? c : {}; } catch (e) { return {}; } }
  function escribir(c) { try { localStorage.setItem(KCART, JSON.stringify(c)); } catch (e) { } avisar('carrito'); }
  function lineas() {
    var c = leer(), out = [];
    Object.keys(c).forEach(function (id) { var p = prod(id); if (p && p.activo && c[id] > 0) out.push({ p: p, cant: c[id], precio: LE.precioDe(p), subtotal: I.aPesos(LE.precioDe(p) * c[id]) }); });
    return out;
  }
  var carrito = {
    get: leer, lineas: lineas,
    cantidad: function (id) { return leer()[id] || 0; },
    total: function () { return lineas().reduce(function (a, l) { return a + l.subtotal; }, 0); },
    unidades: function () { return lineas().length; },
    sumar: function (id, delta) {
      var p = prod(id); if (!p || !p.activo) return 0;
      var c = leer(), n = Math.min(tope(p), Math.round(((c[id] || 0) + delta * paso(p)) * 1000) / 1000);
      if (n <= 0) delete c[id]; else c[id] = n;
      escribir(c); return c[id] || 0;
    },
    fijar: function (id, n) { var c = leer(); if (n > 0) c[id] = n; else delete c[id]; escribir(c); },
    quitar: function (id) { var c = leer(); delete c[id]; escribir(c); },
    vaciar: function () { escribir({}); }
  };

  /* ---------- datos del cliente: por ahora viven en su navegador ---------- */
  function validar(d) {
    var r = { nombre: String(d.nombre || '').trim().slice(0, 80), tel: celularUY(d.tel), direccion: String(d.direccion || '').trim().slice(0, 120) }, err = {};
    if (r.nombre.length < 2) err.nombre = 'Escribí tu nombre.';
    if (!r.tel) err.tel = 'Escribí un celular uruguayo, por ejemplo 099 123 456.';
    if (r.direccion.length < 4) err.direccion = 'Escribí la calle y el número.';
    r.err = err; return r;
  }
  var perfil = {
    get: function () { try { var p = JSON.parse(localStorage.getItem(KPERFIL)); return p && p.tel ? p : null; } catch (e) { return null; } },
    guardar: function (d) {
      var r = validar(d); if (Object.keys(r.err).length) return { ok: false, campos: r.err, error: 'Revisá los datos marcados.' };
      var p = { nombre: r.nombre, tel: r.tel, direccion: r.direccion, zona: d.zona || '' };
      try { localStorage.setItem(KPERFIL, JSON.stringify(p)); } catch (e) { }
      avisar('perfil'); return { ok: true, perfil: p };
    },
    borrar: function () { try { localStorage.removeItem(KPERFIL); } catch (e) { } avisar('perfil'); },
    pedidos: function () { var p = perfil.get(); if (!p) return []; I.recargar(); return E().pedidos.filter(function (x) { return x.cliente.tel === p.tel; }).sort(function (a, b) { return b.ts - a.ts; }); }
  };

  /* ---------- pedidos de la tienda ---------- */
  function crearPedido(d) {
    I.recargar();
    if (E().config.pausada) return { ok: false, error: 'En este momento no estamos tomando pedidos. Probá de nuevo en un rato.' };
    var ls = lineas(); if (!ls.length) return { ok: false, error: 'El carrito está vacío.' };
    var r = validar(d), err = r.err, z = I.porId(E().zonas, d.zona);
    if (!z || !z.activa) err.zona = 'Elegí tu zona.';
    if (Object.keys(err).length) return { ok: false, campos: err, error: 'Revisá los datos marcados.' };
    for (var i = 0; i < ls.length; i++) if (ls[i].p.stock < ls[i].cant) return { ok: false, error: '«' + ls[i].p.nombre + '» ya no tiene stock suficiente. Ajustá el carrito.' };
    var sub = ls.reduce(function (a, l) { return a + l.subtotal; }, 0);
    if (sub < z.minimo) return { ok: false, error: 'El pedido mínimo para ' + z.nombre + ' es ' + LE.fmt.din(z.minimo) + '.' };
    var env = z.gratisDesde > 0 && sub >= z.gratisDesde ? 0 : z.costo, ahora = Date.now(), u = I.ubicar(z, r.direccion);
    var ped = { id: I.uid('ped'), num: ++E().contador.pedido, ts: ahora,
      cliente: { nombre: r.nombre, tel: r.tel, direccion: r.direccion, referencia: String(d.referencia || '').trim().slice(0, 160), zona: z.id, zonaNombre: z.nombre, lat: u.lat, lng: u.lng },
      items: ls.map(function (l) { return { id: l.p.id, nombre: l.p.nombre, unidad: l.p.unidad, cant: l.cant, precio: l.precio, subtotal: l.subtotal }; }),
      subtotal: sub, envio: env, total: sub + env, pago: { medio: 'mercadopago', estado: 'pagado', muestra: true }, estado: 'nuevo', historial: [{ estado: 'nuevo', ts: ahora, quien: 'Cliente' }] };
    var v = I.ventaDePedido(ped); v.num = ++E().contador.venta; ped.venta = v.id; E().ventas.push(v);
    ls.forEach(function (l) { I.movStock(l.p, -l.cant, 'venta', 'Pedido web #' + ped.num, 'Tienda web'); });
    E().pedidos.push(ped); I.anotar('Entró el pedido web #' + ped.num + ' (' + LE.fmt.din(ped.total) + ')', 'Tienda web');
    guardar(); carrito.vaciar();
    return { ok: true, pedido: ped };
  }
  function buscarPedido(num, tel) {
    I.recargar(); var t = celularUY(tel), n = parseInt(String(num).replace(/\D/g, ''), 10);
    return t ? E().pedidos.filter(function (p) { return p.num === n && p.cliente.tel === t; })[0] || null : null;
  }
  /* Cuándo llega, según el paso en el que va */
  function llegada(p) {
    var viaje = I.trayecto(E().negocio, p.cliente).min * MIN, h = function (e) { var x = p.historial.filter(function (y) { return y.estado === e; }).pop(); return x ? x.ts : 0; };
    if (p.estado === 'entregado') return h('entregado');
    if (p.estado === 'en_camino') return h('en_camino') + viaje;
    if (p.estado === 'preparando') return (p.aceptado || h('preparando')) + (p.prep || 25) * MIN + viaje;
    return p.ts + 25 * MIN + viaje;
  }

  /* ---------- lo que hace el panel ---------- */
  function cambiarEstado(id, estado, extra) {
    var u = I.exigir('admin', 'caja'); I.recargar(); extra = extra || {};
    var p = I.porId(E().pedidos, id); if (!p || ESTADOS.indexOf(estado) < 0 || p.estado === estado) return p;
    if (p.estado === 'cancelado') throw new Error('Este pedido ya está cancelado.');
    if (p.estado === 'entregado' && estado !== 'cancelado') throw new Error('Este pedido ya está entregado.');
    var ahora = Date.now(), h = { estado: estado, ts: ahora, quien: u.nombre };
    if (estado === 'cancelado') {
      if (!String(extra.motivo || '').trim()) throw new Error('Elegí el motivo.');
      h.motivo = String(extra.motivo).trim();
      p.items.forEach(function (it) { var pr = prod(it.id); if (pr) I.movStock(pr, it.cant, 'anulacion', 'Canceló pedido web #' + p.num); });
      var v = I.porId(E().ventas, p.venta); if (v && v.estado === 'ok') { v.estado = 'anulada'; v.anuladaPor = u.nombre; v.motivo = 'Pedido web cancelado: ' + h.motivo; }
    }
    if (estado === 'en_camino') { p.cadete = String(extra.cadete || '').trim() || (E().config.cadetes || [])[0] || ''; if (p.cadete) h.cadete = p.cadete; }
    if (estado === 'preparando') { p.aceptado = ahora; p.prep = Math.max(5, Math.round(+extra.prep || 25)); }
    p.estado = estado; p.historial.push(h);
    I.anotar('Pedido web #' + p.num + ': ' + ESTADO_TXT[estado] + (h.motivo ? ' (' + h.motivo + ')' : '')); guardar(); return p;
  }
  function sumarPrep(id, min) {
    I.exigir('admin', 'caja'); I.recargar(); var p = I.porId(E().pedidos, id); if (!p || p.estado !== 'preparando') return p;
    p.prep = (p.prep || 25) + Math.max(1, Math.round(min || 5)); guardar(); return p;
  }
  function pausar(si) { I.exigir('admin', 'caja'); I.recargar(); E().config.pausada = !!si; I.anotar(si ? 'Pausó los pedidos de la web' : 'Reanudó los pedidos de la web'); guardar(); return !!si; }
  function cadetes(lista) { I.exigir('admin'); I.recargar(); E().config.cadetes = lista.map(function (x) { return String(x).trim(); }).filter(Boolean); guardar(); }
  function guardarZona(d) {
    I.exigir('admin'); I.recargar(); var n = String(d.nombre || '').trim(); if (n.length < 2) throw new Error('Escribí el nombre de la zona.');
    var z = d.id ? I.porId(E().zonas, d.id) : null, nueva = !z;
    if (nueva) { z = { id: I.uid('z'), activa: true }; E().zonas.push(z); }
    z.nombre = n; ['costo', 'minimo', 'gratisDesde'].forEach(function (k) { z[k] = Math.max(0, I.aPesos(+d[k] || 0)); }); if (d.activa != null) z.activa = !!d.activa;
    I.anotar((nueva ? 'Agregó' : 'Actualizó') + ' la zona ' + n); guardar(); return z;
  }
  function borrarZona(id) { I.exigir('admin'); I.recargar(); var z = I.porId(E().zonas, id); if (!z) return; E().zonas = E().zonas.filter(function (x) { return x !== z; }); I.anotar('Eliminó la zona ' + z.nombre); guardar(); }
  function guardarBanner(d) {
    I.exigir('admin'); I.recargar(); if (d.titulo != null && String(d.titulo).trim().length < 2) throw new Error('Escribí el título del banner.');
    var b = d.id ? I.porId(E().banners, d.id) : null, nuevo = !b;
    if (nuevo) { b = { id: I.uid('b'), activo: true }; E().banners.push(b); }
    ['titulo', 'texto', 'boton', 'cat', 'href', 'tono'].forEach(function (k) { if (d[k] != null) b[k] = String(d[k]).trim(); }); if (d.activo != null) b.activo = !!d.activo;
    I.anotar((nuevo ? 'Agregó' : 'Actualizó') + ' el banner «' + b.titulo + '»'); guardar(); return b;
  }
  function borrarBanner(id) { I.exigir('admin'); I.recargar(); var b = I.porId(E().banners, id); if (!b) return; E().banners = E().banners.filter(function (x) { return x !== b; }); I.anotar('Eliminó el banner «' + b.titulo + '»'); guardar(); }
  function clientes() {
    I.exigir('admin'); var m = {};
    E().pedidos.forEach(function (p) {
      var k = p.cliente, c = m[k.tel] = m[k.tel] || { tel: k.tel, pedidos: 0, total: 0, ultimo: 0, lista: [] };
      c.lista.push(p); if (p.estado !== 'cancelado') { c.pedidos++; c.total += p.total; }
      if (p.ts > c.ultimo) { c.ultimo = p.ts; c.nombre = k.nombre; c.direccion = k.direccion; c.zona = k.zonaNombre; }
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.ultimo - a.ultimo; });
  }

  LE.web = {
    ESTADOS: ESTADOS, ESTADO_TXT: ESTADO_TXT, MEDIOS: { mercadopago: 'Mercado Pago' }, LOCAL: I.LOCAL,
    pesos: LE.fmt.din, cant: cant, esc: esc, hora: hora, fecha: fecha, hace: hace, celularUY: celularUY, fmtCel: fmtCel, waLink: waLink,
    get: E, recargar: I.recargar, suscribir: function (fn) { subs.push(fn); },
    negocio: function () { return E().negocio; }, categorias: function () { return E().categorias; }, productos: function () { return E().productos.filter(function (p) { return p.activo; }); },
    producto: prod, precioDe: LE.precioDe, tope: tope, paso: paso,
    zonas: function () { return E().zonas; }, banners: function () { return E().banners; },
    carrito: carrito, perfil: perfil, crearPedido: crearPedido, buscarPedido: buscarPedido, llegada: llegada,
    ubicar: I.ubicar, trayecto: I.trayecto, nuevos: function () { return E().pedidos.filter(function (p) { return p.estado === 'nuevo'; }).length; },
    cambiarEstado: cambiarEstado, sumarPrep: sumarPrep, pausar: pausar, cadetes: cadetes, guardarZona: guardarZona, borrarZona: borrarZona, guardarBanner: guardarBanner, borrarBanner: borrarBanner, clientes: clientes
  };
})();
