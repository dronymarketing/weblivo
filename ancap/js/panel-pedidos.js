/* ============================================================
   ANCAP SANTA MARÍA — panel · PEDIDOS (en vivo) y VENTAS
   Pedidos: tablero para atender los pedidos que entran por la tienda,
   con mapa del domicilio, hora, productos, forma de pago y los botones
   de cada paso (aceptar → preparar → reparto → entregado).
   Ventas: el listado de todo lo vendido, para llevar el control.
   Se carga después de panel.js y antes de panel-gestion.js.
   ============================================================ */
(function () {
  'use strict';
  if (!window.PANEL) return;
  var P = window.PANEL, A = window.AG, $ = UI.$, esc = UI.esc, F = P.F, ico = UI.ico, MIN = 60000;

  /* ---------- Utilidades ---------- */
  function pedido(id) { return A.get().pedidos.filter(function (x) { return x.id === id; })[0]; }
  function pagoDe(p) { return p.pago || { medio: 'mercadopago', estado: 'pagado' }; }
  function viaje(p) { return A.trayecto(A.get().negocio, p.cliente); }
  function ubic(p) { return p.cliente.lat != null ? p.cliente : A.ubicar({ lat: A.ESTACION.lat, lng: A.ESTACION.lng }, p.cliente.direccion); }
  function primero(n) { return String(n || '').split(' ')[0]; }
  function cuando(p, estado) { var h = p.historial.filter(function (x) { return x.estado === estado; })[0]; return h ? h.ts : null; }
  function hhmm(ts) { return F.hora(ts); }
  function mmss(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var BADGE_MEDIO = { mercadopago: 'credit-card', tarjeta: 'credit-card', efectivo: 'money' };

  /* Cuenta regresiva (o de espera) de cada pedido. k: esp = espera sin aceptar · prep = hasta que esté listo · ruta = hasta que llega */
  function calcTiempo(k, t) {
    var d = Date.now() - t;
    if (k === 'esp') return { txt: 'Esperando ' + mmss(d), cls: d > 4 * MIN ? 'rojo' : d > 2 * MIN ? 'ambar' : 'nuevo' };
    var rest = -d, m = Math.ceil(Math.abs(rest) / MIN);
    if (k === 'prep') return rest >= 0 ? { txt: 'Listo en ' + m + ' min', cls: m <= 4 ? 'ambar' : 'ok' } : { txt: 'Atrasado ' + m + ' min', cls: 'rojo' };
    return rest >= 0 ? { txt: 'Llega en ' + m + ' min', cls: m <= 3 ? 'ambar' : 'ok' } : { txt: 'Demorado ' + m + ' min', cls: 'rojo' };
  }
  function chipTiempo(p) {
    var k, t;
    if (p.estado === 'nuevo') { k = 'esp'; t = p.ts; }
    else if (p.estado === 'preparando') { k = 'prep'; t = (p.aceptado || p.ts) + (p.prep || 25) * MIN; }
    else if (p.estado === 'en_camino') { k = 'ruta'; t = (cuando(p, 'en_camino') || Date.now()) + viaje(p).min * MIN; }
    else return '';
    var c = calcTiempo(k, t);
    return '<span class="tiempo tiempo--' + c.cls + '" data-k="' + k + '" data-t="' + t + '">' + ico('clock') + '<b>' + c.txt + '</b></span>';
  }
  function tick() {
    if (P.actual !== 'pedidos' || document.hidden) return;
    UI.$$('.tiempo[data-k]').forEach(function (e) {
      var c = calcTiempo(e.dataset.k, +e.dataset.t); e.className = 'tiempo tiempo--' + c.cls;
      var b = e.querySelector('b'); if (b && b.textContent !== c.txt) b.textContent = c.txt;
    });
    if ((tick.n = (tick.n || 0) + 1) % 10 === 0) UI.moverMotos();
  }
  setInterval(tick, 1000);

  /* ---------- Piezas de la tarjeta ---------- */
  function mapaPedido(p, asp, pie) {
    var v = viaje(p), o = { a: A.ESTACION, b: ubic(p), aspecto: asp, pie: pie !== false ? ico('motorcycle') + v.km.toString().replace('.', ',') + ' km · ' + v.min + ' min' : '' };
    if (p.estado === 'en_camino') { var sal = cuando(p, 'en_camino') || Date.now(); o.moto = (Date.now() - sal) / (v.min * MIN); o.motoIni = sal; o.motoDur = v.min; }
    return UI.mapa(o);
  }
  function bloqueCliente(p, completo) {
    var c = p.cliente, msg = 'Hola ' + primero(c.nombre) + ', te escribimos de Ancap Santa María por tu pedido #' + p.num + '.';
    var enMapa = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent((ubic(p).lat) + ',' + (ubic(p).lng));
    return '<div class="ped__cliente"><span class="avatar">' + esc(UI.iniciales(c.nombre)) + '</span>' +
      '<div class="ped__datos"><strong>' + esc(c.nombre) + '</strong><span class="ped__dir">' + ico('map-pin') + esc(c.direccion) + ' · ' + esc(c.zonaNombre) + '</span>' +
      (c.referencia ? '<span class="ped__ref">' + ico('note-pencil') + esc(c.referencia) + '</span>' : '') + '</div>' +
      '<div class="ped__contacto"><a class="btn btn--chico btn--linea" href="tel:' + esc(c.tel) + '" aria-label="Llamar a ' + esc(primero(c.nombre)) + '">' + ico('phone') + 'Llamar</a>' +
      '<a class="btn btn--chico btn--linea" href="' + A.waLink(c.tel, msg) + '" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">' + UI.marca('whatsapp') + 'WhatsApp</a>' +
      (completo ? '<a class="btn btn--chico btn--linea" href="' + enMapa + '" target="_blank" rel="noopener" aria-label="Cómo llegar">' + ico('navigation-arrow') + 'Cómo llegar</a>' : '') + '</div></div>';
  }
  function filaItem(i) {
    return '<li class="ped__item"><span class="ped__cant">' + (i.unidad === 'kg' ? A.cant(i.cant, 'kg') : i.cant + '×') + '</span>' + UI.foto(A.producto(i.id), 'foto--mini') + '<span class="ped__item-n">' + esc(i.nombre) + '</span><span class="num">' + F.din(i.subtotal) + '</span></li>';
  }
  function bloqueItems(p, todos) {
    var it = p.items, ver = todos ? it : it.slice(0, 3), mas = todos ? [] : it.slice(3);
    return '<ul class="ped__items">' + ver.map(filaItem).join('') + '</ul>' +
      (mas.length ? '<details class="ped__mas"><summary>Ver ' + mas.length + (mas.length === 1 ? ' producto más' : ' productos más') + '</summary><ul class="ped__items">' + mas.map(filaItem).join('') + '</ul></details>' : '');
  }
  /* El recuadro más importante para el repartidor: cobra o no cobra */
  function bloquePago(p) {
    var g = pagoDe(p), tot = F.din(p.total), icono = ico(BADGE_MEDIO[g.medio] || 'credit-card');
    var tit, sub, cls, pill;
    if (g.medio === 'efectivo') {
      if (g.estado === 'pagado') { cls = 'efectivo ok'; tit = 'Efectivo'; sub = 'Cobrado al entregar'; pill = 'Cobrado'; }
      else {
        cls = 'efectivo'; tit = 'Cobrar ' + tot; pill = 'Efectivo';
        var paga = g.paga && g.paga > p.total ? g.paga : 0; sub = paga ? 'Paga con ' + F.din(paga) + ' · vuelto <b>' + F.din(paga - p.total) + '</b>' : 'En la puerta · paga justo';
      }
    } else if (g.medio === 'tarjeta') { cls = 'tarjeta ok'; tit = 'Tarjeta'; sub = esc(g.detalle || 'Tarjeta'); pill = 'Pagado'; }
    else { cls = 'mp ok'; tit = 'Mercado Pago'; sub = 'No cobrar nada al cliente'; pill = 'Pagado'; }
    return '<div class="ped__pago ped__pago--' + cls + '"><span class="ped__pago-ic">' + icono + '</span><div class="ped__pago-t"><strong>' + tit + '</strong><small>' + sub + '</small></div><span class="ped__pago-pill">' + pill + '</span></div>';
  }
  function bloqueTotales(p) {
    return '<dl class="ped__tot"><div><dt>Productos</dt><dd>' + F.din(p.subtotal) + '</dd></div><div><dt>Envío</dt><dd>' + (p.envio ? F.din(p.envio) : 'Gratis') + '</dd></div><div class="ped__tot-t"><dt>Total</dt><dd>' + F.din(p.total) + '</dd></div></dl>';
  }

  /* ---------- La tarjeta del tablero ---------- */
  function tarjeta(p, S) {
    var v = viaje(p), id = ' data-id="' + p.id + '"', acc = '';
    if (p.estado === 'nuevo') {
      var sel = (S.prep && S.prep[p.id]) || 25;
      acc = '<div class="ped__prep"><span>Lo preparamos en</span><div class="ped__mins" role="group" aria-label="Tiempo de preparación">' + [15, 25, 35, 45].map(function (m) { return '<button type="button" class="min" data-acc="prep-sel"' + id + ' data-min="' + m + '" aria-pressed="' + (sel === m) + '">' + m + '<small>min</small></button>'; }).join('') + '</div></div>' +
        '<div class="ped__botones"><button type="button" class="btn btn--linea ped__rechazar" data-acc="rechazar"' + id + '>' + ico('x') + 'Rechazar</button><button type="button" class="btn btn--grande ped__aceptar" data-acc="aceptar"' + id + '>' + ico('check') + 'Aceptar pedido</button></div>';
    } else if (p.estado === 'preparando') {
      acc = '<div class="ped__botones"><button type="button" class="btn btn--linea" data-acc="mas-prep"' + id + '>' + ico('plus') + '5 min</button><button type="button" class="btn btn--grande ped__sale" data-acc="avanzar"' + id + '>' + ico('motorcycle') + 'Listo · sale a reparto</button></div>';
    } else if (p.estado === 'en_camino') {
      acc = '<div class="ped__botones"><a class="btn btn--linea" href="tel:' + esc(p.cliente.tel) + '">' + ico('phone') + 'Llamar</a><button type="button" class="btn btn--grande ped__entregado" data-acc="avanzar"' + id + '>' + ico('check-circle') + 'Marcar entregado</button></div>';
    }
    return '<article class="ped ped--' + p.estado + '"' + id + '>' +
      '<header class="ped__cab"><div class="ped__num"><strong>#' + p.num + '</strong><span>' + ico('motorcycle') + 'Delivery</span></div>' +
      '<div class="ped__hora"><strong>' + hhmm(p.ts) + '</strong><small>' + A.hace(p.ts) + '</small></div>' + chipTiempo(p) + '</header>' +
      mapaPedido(p, 1.95) + bloqueCliente(p) + bloqueItems(p) + bloquePago(p) + bloqueTotales(p) +
      (p.mayor18 ? '<div class="nota nota--alerta">' + ico('warning-circle') + '<span>Lleva alcohol: pedile la cédula al entregar.</span></div>' : '') +
      acc + '<button type="button" class="ped__detalle" data-acc="pedido"' + id + '>' + ico('receipt') + 'Ver detalle del pedido' + ico('caret-right') + '</button></article>';
  }
  function tarjetaListo(p) {
    var cancel = p.estado === 'cancelado', h = cuando(p, p.estado), g = pagoDe(p);
    return '<article class="ped ped--listo' + (cancel ? ' ped--cancelado' : '') + '" data-id="' + p.id + '"><button type="button" class="ped__fila" data-acc="pedido" data-id="' + p.id + '"><span class="ped__num"><strong>#' + p.num + '</strong></span>' +
      '<span class="ped__fila-d"><strong>' + esc(p.cliente.nombre) + '</strong><small>' + esc(p.cliente.zonaNombre) + ' · ' + (cancel ? 'cancelado ' : 'entregado ') + hhmm(h || p.ts) + '</small></span>' +
      '<span class="ped__fila-p">' + ico(BADGE_MEDIO[g.medio]) + esc(A.MEDIOS[g.medio]) + '</span><span class="ped__fila-t">' + (cancel ? '<s>' + F.din(p.total) + '</s>' : F.din(p.total)) + '</span></button></article>';
  }

  /* ============================ PEDIDOS (tablero en vivo) ============================ */
  var COLS = [
    { k: 'nuevo', t: 'Nuevos', ic: 'bell', vacio: 'No hay pedidos nuevos. Cuando entre uno, suena el aviso.' },
    { k: 'preparando', t: 'En preparación', ic: 'package', vacio: 'No hay pedidos en preparación.' },
    { k: 'en_camino', t: 'En camino', ic: 'motorcycle', vacio: 'No hay pedidos en reparto.' },
    { k: 'listo', t: 'Listos hoy', ic: 'check-circle', vacio: 'Todavía no se entregó ningún pedido hoy.' }
  ];
  function grupos() {
    var E = A.get(), h0 = P.inicioDia(Date.now()), g = { nuevo: [], preparando: [], en_camino: [], listo: [] };
    E.pedidos.forEach(function (p) {
      if (p.estado === 'entregado' || p.estado === 'cancelado') { if ((cuando(p, p.estado) || p.ts) >= h0) g.listo.push(p); } else g[p.estado].push(p);
    });
    g.nuevo.sort(function (a, b) { return a.ts - b.ts; });
    g.preparando.sort(function (a, b) { return ((a.aceptado || a.ts) + (a.prep || 25) * MIN) - ((b.aceptado || b.ts) + (b.prep || 25) * MIN); });
    g.en_camino.sort(function (a, b) { return (cuando(a, 'en_camino') || 0) - (cuando(b, 'en_camino') || 0); });
    g.listo.sort(function (a, b) { return (cuando(b, b.estado) || b.ts) - (cuando(a, a.estado) || a.ts); });
    return g;
  }
  P.rutas.pedidos = {
    titulo: 'Pedidos',
    entrar: function () {
      var cfg = A.get().config;
      P.cab('Pedidos', '<span class="vivo"><i></i>En vivo · se actualiza solo</span>',
        '<button type="button" class="pausa' + (cfg.pausada ? ' pausa--si' : '') + '" data-acc="pausar" aria-pressed="' + !!cfg.pausada + '"><span class="pausa__sw"><i></i></span><span class="pausa__t"><strong>' + (cfg.pausada ? 'Pedidos pausados' : 'Recibiendo pedidos') + '</strong><small>' + (cfg.pausada ? 'Tocá para reanudar' : 'Tocá para pausar') + '</small></span></button>' +
        (P.puede('ventas') ? '<a class="btn btn--linea" href="#/ventas">' + ico('receipt') + 'Ver ventas</a>' : ''));
      $('#vista').classList.add('cuerpo--tablero');
      P.rutas.pedidos.pintar();
    },
    pintar: function () {
      var E = A.get(), S = P.est('pedidos', { col: null, prep: {} }), g = grupos(), pausada = E.config.pausada, h = '';
      $('#vista').classList.add('cuerpo--tablero');
      /* botón de pausa: se actualiza en su lugar */
      var bp = $('.pausa'); if (bp) { bp.classList.toggle('pausa--si', !!pausada); bp.setAttribute('aria-pressed', !!pausada); bp.querySelector('strong').textContent = pausada ? 'Pedidos pausados' : 'Recibiendo pedidos'; bp.querySelector('small').textContent = pausada ? 'Tocá para reanudar' : 'Tocá para pausar'; }
      if (!S.col) S.col = g.nuevo.length ? 'nuevo' : g.preparando.length ? 'preparando' : g.en_camino.length ? 'en_camino' : 'nuevo';
      /* aviso grande de pedidos nuevos */
      if (pausada) h += '<div class="aviso-ped aviso-ped--pausa" role="status">' + ico('prohibit') + '<div><strong>La tienda no está recibiendo pedidos</strong><span>Los clientes ven un cartel de que están pausados. Los que ya entraron los podés seguir atendiendo.</span></div><button type="button" class="btn btn--grande" data-acc="pausar">Reanudar</button></div>';
      if (g.nuevo.length) {
        var viejo = Date.now() - g.nuevo[0].ts;
        h += '<div class="aviso-ped" role="status">' + ico('bell', 'aviso-ped__campana') + '<div><strong>' + g.nuevo.length + (g.nuevo.length === 1 ? ' pedido nuevo esperando' : ' pedidos nuevos esperando') + '</strong><span>Aceptalos para que el cliente sepa que ya lo estás preparando' + (viejo > 2 * MIN ? ' · el primero espera hace ' + Math.floor(viejo / MIN) + ' min' : '') + '.</span></div></div>';
      }
      /* pestañas (celular y tablet) */
      h += '<div class="tabs-ped" role="tablist">' + COLS.map(function (c) { return '<button type="button" class="tab-ped tab-ped--' + c.k + '" role="tab" data-acc="col" data-id="' + c.k + '" aria-selected="' + (S.col === c.k) + '">' + ico(c.ic) + '<span>' + c.t + '</span><b>' + g[c.k].length + '</b></button>'; }).join('') + '</div>';
      h += '<div class="tablero">' + COLS.map(function (c) {
        var l = g[c.k];
        return '<section class="col col--' + c.k + (S.col === c.k ? ' is-activa' : '') + '" data-col="' + c.k + '"><header class="col__cab">' + ico(c.ic) + '<h2>' + c.t + '</h2><b>' + l.length + '</b></header>' +
          '<div class="col__lista">' + (l.length ? l.map(function (p) { return c.k === 'listo' ? tarjetaListo(p) : tarjeta(p, S); }).join('') : '<div class="col__vacio">' + ico(c.ic) + '<p>' + c.vacio + '</p></div>') + '</div></section>';
      }).join('') + '</div>';
      P.zona(h);
    },
    ver: function (id) { P.verPedido(id); }
  };

  P.acciones.col = function (id) {
    var S = P.est('pedidos'); S.col = id;
    UI.$$('.tab-ped').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.id === id); });
    UI.$$('.col').forEach(function (c) { c.classList.toggle('is-activa', c.dataset.col === id); });
  };
  P.acciones['prep-sel'] = function (id, el) {
    var S = P.est('pedidos'); (S.prep || (S.prep = {}))[id] = +el.dataset.min;
    UI.$$('.min[data-id="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', b === el); });
  };
  P.acciones.aceptar = function (id) {
    var p = pedido(id), S = P.est('pedidos'), m = (S.prep && S.prep[id]) || 25; if (!p || p.estado !== 'nuevo') return;
    UI.hacer(function () { return A.cambiarEstado(id, 'preparando', P.quien(), { prep: m }); }, 'Pedido #' + p.num + ' aceptado: listo en ' + m + ' min.'); P.refrescar();
  };
  P.acciones['mas-prep'] = function (id) {
    var p = pedido(id); if (!p) return;
    UI.hacer(function () { return A.sumarPrep(id, 5, P.quien()); }, 'Pedido #' + p.num + ': 5 minutos más de preparación.'); P.refrescar();
  };
  P.acciones.avanzar = function (id) {
    var p = pedido(id), sig = p && { nuevo: 'preparando', preparando: 'en_camino', en_camino: 'entregado' }[p.estado]; if (!sig) return;
    var txt = { preparando: 'aceptado', en_camino: 'sale a reparto', entregado: 'entregado' }[sig];
    UI.hacer(function () { return A.cambiarEstado(id, sig, P.quien()); }, 'Pedido #' + p.num + ': ' + txt + '.'); P.refrescar();
  };
  P.acciones.pedido = function (id) { P.verPedido(id); };
  P.acciones.pausar = function () {
    var cfg = A.get().config, nuevo = !cfg.pausada;
    function hacer() { UI.hacer(function () { return A.pausar(nuevo, P.quien()); }, nuevo ? 'La tienda dejó de recibir pedidos.' : 'La tienda vuelve a recibir pedidos.'); P.rutas.pedidos.pintar(); P.pintarNav(); }
    if (!nuevo) return hacer();
    UI.confirmar('Pausar los pedidos', 'La tienda va a mostrar que no está tomando pedidos hasta que la reanudes. Los pedidos que ya entraron siguen igual.', { ok: 'Pausar', cancelar: 'Seguir recibiendo', peligro: true }).then(function (si) { if (si) hacer(); });
  };
  var MOTIVOS = ['No tenemos algún producto', 'Estamos muy ocupados', 'Fuera de la zona de reparto', 'No se pudo cobrar', 'El cliente pidió cancelar', 'Otro motivo'];
  P.rechazar = function (id) {
    var p = pedido(id); if (!p) return;
    UI.modal({
      titulo: 'Rechazar el pedido #' + p.num, cuerpo: '<p class="suave" style="margin-bottom:12px">El stock vuelve a la tienda y el cliente ve el motivo. Queda anotado a tu nombre.</p><div class="motivos">' +
        MOTIVOS.map(function (m, i) { return '<label class="motivo"><input type="radio" name="motivo" value="' + esc(m) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(m) + '</span></label>'; }).join('') + '</div>',
      acciones: [{ texto: 'Volver', clase: 'btn--linea' }, { texto: 'Rechazar pedido', clase: 'btn--peligro', cerrar: false, accion: function (ctl) {
        var m = (ctl.$('input[name=motivo]:checked') || {}).value || 'Otro motivo';
        UI.hacer(function () { return A.cambiarEstado(id, 'cancelado', P.quien(), { motivo: m }); }, 'Pedido #' + p.num + ' rechazado.'); ctl.cerrar(); P.refrescar(); return false;
      } }]
    });
  };
  P.acciones.rechazar = function (id) { P.rechazar(id); };

  /* ---------- Detalle completo (desde Pedidos y desde Ventas) ---------- */
  P.verPedido = function (id) {
    var p = pedido(id); if (!p) return;
    var sig = { nuevo: ['preparando', 'Aceptar pedido'], preparando: ['en_camino', 'Sale a reparto'], en_camino: ['entregado', 'Marcar entregado'] }[p.estado];
    var acc = [{ texto: 'Cerrar', clase: 'btn--linea' }];
    if (p.estado !== 'cancelado' && p.estado !== 'entregado') acc.unshift({ texto: 'Rechazar / cancelar', clase: 'btn--peligro', cerrar: false, accion: function (ctl) { ctl.cerrar(); P.rechazar(p.id); return false; } });
    if (sig) acc.push({ texto: sig[1], clase: 'btn--tinta', cerrar: false, accion: function (ctl) { ctl.cerrar(); P.acciones[p.estado === 'nuevo' ? 'aceptar' : 'avanzar'](p.id); return false; } });
    var g = pagoDe(p);
    UI.modal({
      titulo: 'Pedido #' + p.num, ancha: true, acciones: acc,
      cuerpo: '<div class="det-cab"><span>' + A.fecha(p.ts) + '</span>' + P.badgePedido(p.estado) + chipTiempo(p) + '</div>' +
        mapaPedido(p, 2.3) +
        '<section class="det-sec det-sec--c"><h3>Cliente y domicilio</h3>' + bloqueCliente(p, true) + '</section>' +
        '<section class="det-sec"><h3>Productos</h3>' + bloqueItems(p, true) + bloqueTotales(p) + (p.mayor18 ? '<div class="nota nota--alerta">' + ico('warning-circle') + '<span>Lleva bebidas alcohólicas: el cliente confirmó que es mayor de 18. Pedile la cédula al entregar.</span></div>' : '') + '</section>' +
        '<section class="det-sec"><h3>Pago</h3>' + bloquePago(p) + '<p class="suave" style="font-size:13.5px;margin-top:8px">' + (g.medio === 'efectivo' ? 'El pago en efectivo se cobra en la puerta.' : 'Pago de muestra: no se cobró ningún importe real.') + '</p></section>' +
        '<section class="det-sec"><h3>Historial</h3><ul class="hist">' + p.historial.map(function (x) { return '<li><span>' + A.ESTADO_TXT[x.estado] + (x.motivo ? ' · ' + esc(x.motivo) : '') + '</span><small>' + A.fecha(x.ts) + ' · ' + esc(x.quien) + '</small></li>'; }).join('') + '</ul></section>'
    });
  };

  /* ============================ VENTAS (listado y control) ============================ */
  var ESTADOS_V = [['', 'Todos'], ['entregado', 'Entregados'], ['curso', 'En curso'], ['cancelado', 'Cancelados']];
  var MEDIOS_V = [['', 'Todos los pagos'], ['mercadopago', 'Mercado Pago'], ['tarjeta', 'Tarjeta'], ['efectivo', 'Efectivo']];
  P.rutas.ventas = {
    titulo: 'Ventas',
    entrar: function () {
      var S = P.est('ventas', { rango: '7', est: '', medio: '', q: '' });
      P.cab('Ventas', 'Todo lo que se vendió: cuánto, a quién y cómo pagó.', '<button type="button" class="btn btn--linea" data-acc="csv-ventas">' + ico('download-simple') + 'Descargar CSV</button>',
        '<div class="filtros__fila filtros__fila--rueda">' + P.chipsRango(S.rango) + '</div><div class="filtros__fila filtros__fila--rueda">' + P.chips('est', ESTADOS_V, S.est) + '</div><div class="filtros__fila filtros__fila--rueda">' + P.chips('medio', MEDIOS_V, S.medio) +
        '</div><div class="filtros__fila"><input class="entrada entrada--q" data-filtro="q" placeholder="N.º de pedido o cliente" value="' + esc(S.q) + '" aria-label="Buscar venta"></div>');
      P.rutas.ventas.pintar();
    },
    lista: function () {
      var S = P.est('ventas'), r = P.rango(S.rango || '7'), q = P.norm(S.q).trim().replace(/^#/, '');
      return A.get().pedidos.filter(function (p) {
        if (p.ts < r[0] || p.ts >= r[1]) return false;
        if (S.est === 'curso' ? (p.estado === 'entregado' || p.estado === 'cancelado') : (S.est && p.estado !== S.est)) return false;
        if (S.medio && pagoDe(p).medio !== S.medio) return false;
        return !q || String(p.num).indexOf(q) >= 0 || P.norm(p.cliente.nombre).indexOf(q) >= 0;
      }).sort(function (a, b) { return b.ts - a.ts; });
    },
    pintar: function () {
      var l = P.rutas.ventas.lista(), val = l.filter(function (p) { return p.estado !== 'cancelado'; }), tot = val.reduce(function (a, p) { return a + p.total; }, 0);
      var canc = l.filter(function (p) { return p.estado === 'cancelado'; }), cobrar = val.filter(function (p) { return pagoDe(p).medio === 'efectivo' && pagoDe(p).estado !== 'pagado'; });
      var por = { mercadopago: [0, 0], tarjeta: [0, 0], efectivo: [0, 0] }; val.forEach(function (p) { var m = por[pagoDe(p).medio]; if (m) { m[0] += p.total; m[1]++; } });
      var barras = ['mercadopago', 'tarjeta', 'efectivo'].map(function (k) {
        var pc = tot ? Math.round(por[k][0] * 100 / tot) : 0;
        return '<li class="vb vb--' + k + '"><span class="vb__t">' + ico(BADGE_MEDIO[k]) + A.MEDIOS[k] + '</span><span class="vb__b"><i style="width:' + pc + '%"></i></span><span class="vb__n">' + F.din(por[k][0]) + '<small>' + pc + ' % · ' + por[k][1] + (por[k][1] === 1 ? ' pedido' : ' pedidos') + '</small></span></li>';
      }).join('');
      P.zona('<div class="kpis kpis--ventas">' +
        '<div class="kpi kpi--grande"><div class="kpi__rotulo">Vendido</div><div class="kpi__valor">' + F.din(tot) + '</div><div class="kpi__sub">' + val.length + (val.length === 1 ? ' pedido' : ' pedidos') + ' · ticket promedio ' + (val.length ? F.din(Math.round(tot / val.length)) : '—') + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Efectivo por cobrar</div><div class="kpi__valor">' + F.din(cobrar.reduce(function (a, p) { return a + p.total; }, 0)) + '</div><div class="kpi__sub">' + cobrar.length + (cobrar.length === 1 ? ' pedido en la calle' : ' pedidos en la calle') + '</div></div>' +
        '<div class="kpi' + (canc.length ? ' kpi--error' : '') + '"><div class="kpi__rotulo">Cancelados</div><div class="kpi__valor">' + canc.length + '</div><div class="kpi__sub">' + F.din(canc.reduce(function (a, p) { return a + p.total; }, 0)) + ' sin vender</div></div>' +
        '<div class="kpi kpi--pagos"><div class="kpi__rotulo">Cómo pagaron</div><ul class="vb-lista">' + barras + '</ul></div></div>' +
        P.tabla([
          { t: 'Pedido', c: 't-titulo', f: function (p) { return '#' + p.num + '<small>' + F.fechaCorta(p.ts) + ' · ' + hhmm(p.ts) + '</small>'; } },
          { t: 'Cliente', f: function (p) { return esc(p.cliente.nombre) + '<small>' + esc(p.cliente.zonaNombre) + ' · ' + esc(p.cliente.direccion) + '</small>'; } },
          { t: 'Pago', f: function (p) { var g = pagoDe(p); return '<span class="pago-celda pago-celda--' + g.medio + '">' + ico(BADGE_MEDIO[g.medio]) + '<span>' + esc(A.MEDIOS[g.medio]) + '<small>' + (g.estado === 'pagado' ? 'Pagado' : 'Por cobrar') + '</small></span></span>'; } },
          { t: 'Productos', f: function (p) { return p.items.length + (p.items.length === 1 ? ' producto' : ' productos') + (p.mayor18 ? ' <span class="badge">+18</span>' : ''); } },
          { t: 'Total', c: 't-derecha', f: function (p) { return p.estado === 'cancelado' ? '<s class="suave">' + F.din(p.total) + '</s>' : F.din(p.total); } },
          { t: 'Estado', f: function (p) { return P.badgePedido(p.estado); } },
          { t: '', c: 't-acciones', f: function (p) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="pedido" data-id="' + p.id + '">' + ico('eye') + 'Ver</button>'; } }
        ], l.slice(0, 200), { vacio: 'No hay ventas con estos filtros.', clase: function (p) { return p.estado === 'cancelado' ? 'is-baja' : ''; } }));
    },
    csv: function () {
      var f = [['Pedido', 'Fecha', 'Hora', 'Cliente', 'Celular', 'Zona', 'Dirección', 'Productos', 'Envío', 'Total', 'Forma de pago', 'Pago', 'Estado']];
      P.rutas.ventas.lista().forEach(function (p) { var g = pagoDe(p); f.push([p.num, F.fechaCorta(p.ts), hhmm(p.ts), p.cliente.nombre, A.fmtCel(p.cliente.tel), p.cliente.zonaNombre, p.cliente.direccion, p.items.length, p.envio, p.total, A.MEDIOS[g.medio], g.estado === 'pagado' ? 'Pagado' : 'Por cobrar', A.ESTADO_TXT[p.estado]]); });
      UI.descargarCSV('ventas-ancap-santa-maria.csv', f);
    }
  };
  P.acciones['csv-ventas'] = function () { P.rutas.ventas.csv(); };
})();
