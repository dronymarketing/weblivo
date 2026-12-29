/* ============================================================
   LA CUCHA — la tienda conectada a Supabase
   Solo se activa si js/config.js tiene la dirección y la clave. El visitante
   no tiene cuenta: puede ver la tienda, hacer un pedido y seguir el suyo.
   Precios, envío y stock los decide el servidor.
   ============================================================ */
(function () {
  'use strict';
  if (!window.LE || !LE.nubeActiva || !LE.web) return;
  LE.init();
  var C = window.LE_CONFIG, W = LE.web, I = LE.interno, KMIOS = 'lacucha_mis_pedidos_v1', pedidoId = null, subs = [];
  if (!window.supabase) { W.cargar = function () { return Promise.reject(new Error('Falta la librería.')); }; return; }
  var sb = window.supabase.createClient(C.url, C.clave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  var SIN_RED = 'No pudimos conectarnos. Revisá tu internet y probá de nuevo.';

  function rpc(nombre, args) {
    var corte = new Promise(function (_, no) { setTimeout(function () { no(new Error(SIN_RED)); }, 15000); });
    return Promise.race([sb.rpc(nombre, args || {}), corte]).then(function (r) { if (r.error) { console.error(nombre, r.error); throw new Error(SIN_RED); } return r.data; }, function () { throw new Error(SIN_RED); });
  }
  var suscribir0 = W.suscribir; W.suscribir = function (fn) { subs.push(fn); suscribir0(fn); };
  function avisar(o) { subs.forEach(function (f) { f(o); }); }

  W.cargar = function () {
    return rpc('tienda_catalogo').then(function (b) {
      var E = LE.estado;
      ['negocio', 'categorias', 'productos', 'zonas', 'banners'].forEach(function (k) { E[k] = b[k]; }); E.config.pausada = b.pausada;
      I.guardar();
      /* si bajó el stock de algo que está en el carrito, se ajusta la cantidad */
      W.carrito.lineas().forEach(function (l) { if (l.cant > W.tope(l.p)) W.carrito.fijar(l.p.id, W.tope(l.p)); });
    });
  };

  /* Pedidos hechos en este navegador: número y celular, para volver a verlos */
  function mios() { try { return JSON.parse(localStorage.getItem(KMIOS)) || []; } catch (e) { return []; } }
  function recordar(p) {
    var l = mios().filter(function (x) { return x.num !== p.num; }); l.unshift({ num: p.num, tel: p.cliente.tel, ts: p.ts, total: p.total, estado: p.estado });
    try { localStorage.setItem(KMIOS, JSON.stringify(l.slice(0, 20))); } catch (e) { }
  }
  W.perfil.pedidos = function () { var p = W.perfil.get(); return p ? mios().filter(function (x) { return x.tel === p.tel; }) : []; };
  var borrar0 = W.perfil.borrar; W.perfil.borrar = function () { try { localStorage.removeItem(KMIOS); } catch (e) { } borrar0(); };

  W.crearPedido = function (d) {
    var ls = W.carrito.lineas(), sub = W.carrito.total(), z = I.porId(W.zonas(), d.zona), env = z ? (z.gratisDesde > 0 && sub >= z.gratisDesde ? 0 : z.costo) : 0;
    if (!ls.length) return Promise.resolve({ ok: false, error: 'El carrito está vacío.' });
    pedidoId = pedidoId || LE.uid();   // si se corta internet y se reintenta, el servidor reconoce el mismo pedido
    return rpc('tienda_crear_pedido', { p: { id: pedidoId, nombre: d.nombre, tel: d.tel, direccion: d.direccion, referencia: d.referencia || '', zona: d.zona || '', total: z ? sub + env : null,
      items: ls.map(function (l) { return { id: l.p.id, cant: l.cant }; }) } }).then(function (r) {
      if (r.ok) { pedidoId = null; recordar(r.pedido); W.carrito.vaciar(); return avisarLocal().then(function () { return r; }); }
      if (r.cambio) return W.cargar().then(function () { avisar('nube'); return r; }, function () { return r; });
      return r;
    });
  };
  W.buscarPedido = function (num, tel) {
    var n = parseInt(String(num).replace(/\D/g, ''), 10), t = W.celularUY(tel); if (!n || !t) return Promise.resolve(null);
    return rpc('tienda_pedido', { p_num: n, p_tel: t }).then(function (p) { if (p) recordar(p); return p; });
  };
  /* Aviso vacío para que el panel se entere al instante (si no llega, el panel igual consulta cada 8 segundos) */
  function avisarLocal() {
    if (!C.vivo || !sb.channel) return Promise.resolve();
    var envio; try { var c = sb.channel('la-cucha-cambios'); envio = c.httpSend ? c.httpSend('cambio', {}) : null; } catch (e) { }
    return Promise.race([Promise.resolve(envio).catch(function () { }), new Promise(function (si) { setTimeout(si, 700); })]);
  }
})();
