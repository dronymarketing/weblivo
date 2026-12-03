/* ============================================================
   ANCAP SANTA MARÍA — panel de administración · gestión
   Stock, compras, zonas de envío, ofertas y banners, clientes,
   reportes, equipo y ajustes. Al final arranca el panel.
   ============================================================ */
(function () {
  'use strict';
  if (!window.PANEL) return;
  var P = window.PANEL, A = window.AG, $ = UI.$, esc = UI.esc, F = P.F, ico = UI.ico, DIA = 864e5, tabs = P.tabs;
  function nivelZona(p) { var n = A.nivelStock(p); return n === 'no' ? 'cero' : n === 'bien' ? 'ok' : 'alerta'; }

  /* ============================ STOCK ============================ */
  /* Barra de nivel: tres zonas sobre el recorrido (rojo = no hay, amarillo = alerta, hasta el mínimo; verde = por encima del mínimo).
     El recorrido llega al doble del mínimo; la parte llena muestra cuánto hay y toma el color de su zona. */
  function barraNivel(p) {
    var min = Math.max(p.minimo || 0, 0), q = Math.max(p.stock, 0), tope = Math.max(min * 2, 1), cap = 7;
    var x = function (v) { return cap + (100 - cap) * v / tope; };
    var zona = nivelZona(p), lleno = q <= 0 ? cap : x(Math.min(q, tope));
    var txt = zona === 'cero' ? 'No hay' : zona === 'alerta' ? 'Alerta: hay ' + F.cant(p, p.stock) + ', el mínimo es ' + F.cant(p, p.minimo) : 'Bien: hay ' + F.cant(p, p.stock) + ', el mínimo es ' + F.cant(p, p.minimo);
    return '<span class="nivel nivel--' + zona + '" role="img" aria-label="' + esc(txt) + '" title="Mínimo: ' + esc(F.cant(p, p.minimo)) + '">' +
      '<i class="nivel__z nivel__z--r" style="left:0;width:' + cap + '%"></i><i class="nivel__z nivel__z--a" style="left:' + cap + '%;width:' + (x(min) - cap) + '%"></i><i class="nivel__z nivel__z--v" style="left:' + x(min) + '%;right:0"></i>' +
      '<b class="nivel__lleno" style="width:' + lleno + '%"></b></span>';
  }
  P.rutas.stock = {
    titulo: 'Stock',
    entrar: function () {
      var S = P.est('stock', { tab: 'existencias', f: '', q: '' });
      P.cab('Stock', null, null,
        tabs([['existencias', 'Existencias'], ['movimientos', 'Movimientos']], S.tab) +
        (S.tab === 'existencias' ? '<button type="button" class="chip" data-filtro="f" data-valor="" aria-pressed="' + (S.f === '') + '">Todos</button><button type="button" class="chip chip--alerta" data-filtro="f" data-valor="bajo" aria-pressed="' + (S.f === 'bajo') + '">Por reponer</button><button type="button" class="chip chip--error" data-filtro="f" data-valor="cero" aria-pressed="' + (S.f === 'cero') + '">Sin stock</button><input class="entrada" data-filtro="q" placeholder="Buscar producto" value="' + esc(S.q) + '" aria-label="Buscar producto">' : ''));
      P.rutas.stock.pintar();
    },
    pintar: function () {
      var S = P.est('stock');
      if (S.tab === 'movimientos') {
        var tipo = function (m) { return /^Pedido/.test(m.motivo) ? ['Pedido', ''] : /^Compra/.test(m.motivo) ? ['Compra', 'badge--ok'] : /cancel/i.test(m.motivo) ? ['Cancelación', 'badge--acento'] : ['Ajuste', 'badge--alerta']; };
        return P.zona(P.tabla([
          { t: 'Producto', c: 't-titulo', f: function (m) { var p = A.producto(m.prod); return esc(p ? p.nombre : m.prod) + '<small>' + A.fecha(m.ts) + ' · ' + esc(m.quien) + '</small>'; } },
          { t: 'Cantidad', c: 't-derecha', f: function (m) { var p = A.producto(m.prod), u = p ? p.unidad : 'u'; return '<span style="color:' + (m.delta < 0 ? 'var(--error)' : 'var(--ok)') + '">' + (m.delta > 0 ? '+' : '−') + A.cant(Math.abs(m.delta), u) + '</span>'; } },
          { t: 'Tipo', f: function (m) { var t = tipo(m); return '<span class="badge ' + t[1] + '">' + t[0] + '</span>'; } },
          { t: 'Detalle', f: function (m) { return esc(m.motivo); } }
        ], A.get().movStock.slice(0, 150), { vacio: 'Todavía no hay movimientos.' }));
      }
      var q = P.norm(S.q).trim(), all = A.productos().filter(function (p) { return p.activo; });
      var ps = all.filter(function (p) {
        if (S.f === 'bajo' && A.nivelStock(p) === 'bien') return false; if (S.f === 'cero' && p.stock > 0) return false;
        return !q || P.norm(p.nombre).indexOf(q) >= 0;
      }).sort(function (a, b) { return (a.stock / (a.minimo || 1)) - (b.stock / (b.minimo || 1)); });
      var valor = all.reduce(function (a, p) { return a + Math.round(Math.max(0, p.stock) * p.costo); }, 0), bajo = all.filter(function (p) { return A.nivelStock(p) !== 'bien'; }).length, cero = all.filter(function (p) { return p.stock <= 0; }).length;
      var admin = P.usuario.rol === 'admin';
      P.zona('<div class="kpis">' + (admin ? '<div class="kpi"><div class="kpi__rotulo">Valor del stock (a costo)</div><div class="kpi__valor">' + F.din(valor) + '</div></div>' : '') +
        '<button type="button" class="kpi kpi--link' + (bajo ? ' kpi--alerta' : '') + '" data-filtro="f" data-valor="bajo"><span class="kpi__rotulo">Por reponer</span><span class="kpi__valor">' + bajo + '</span><span class="kpi__ir">Ver cuáles ›</span></button>' +
        '<button type="button" class="kpi kpi--link' + (cero ? ' kpi--error' : '') + '" data-filtro="f" data-valor="cero"><span class="kpi__rotulo">Sin stock</span><span class="kpi__valor">' + cero + '</span><span class="kpi__ir">Ver cuáles ›</span></button>' +
        '<div class="kpi"><div class="kpi__rotulo">Productos en tienda</div><div class="kpi__valor">' + all.length + '</div></div></div>' +
        P.tabla([
          { t: 'Producto', c: 't-titulo', f: function (p) { return P.celdaProd(p, esc(p.cat)); } },
          { t: 'Disponible', f: function (p) { return '<span class="disp"><strong>' + F.cant(p, p.stock) + '</strong>' + barraNivel(p) + '</span>'; } },
          { t: 'Estado', f: function (p) { return p.stock <= 0 ? '<span class="badge badge--error">Sin stock</span>' : A.nivelStock(p) === 'alerta' ? '<span class="badge badge--alerta">Reponer</span>' : '<span class="badge badge--ok">Bien</span>'; } },
          { t: 'Mínimo', f: function (p) { return F.cant(p, p.minimo); } }
        ].concat(admin ? [{ t: 'Valor', f: function (p) { return F.din(Math.round(Math.max(0, p.stock) * p.costo)); } }] : []).concat([
          { t: '', c: 't-acciones', f: function (p) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="ajustar" data-id="' + p.id + '">' + ico('note-pencil') + (admin ? 'Ajustar' : 'Contar') + '</button>'; } }
        ]), ps.slice(0, 150), { vacio: 'No hay productos con este filtro.' }));
    }
  };
  /* Ajustar = poner el mínimo de cada producto (cuándo avisar que hay que reponer). El conteo de lo que hay se hace desde acá mismo. */
  P.acciones.ajustar = function (id) {
    var p = A.producto(id), kg = p.unidad === 'kg';
    if (P.usuario.rol !== 'admin') return P.acciones.contar(id);
    var ctl = UI.modal({
      titulo: 'Ajustar mínimo', cuerpo: '<div class="ajuste-prod">' + UI.foto(p, 'foto--mini') + '<div><strong>' + esc(p.nombre) + '</strong><small class="suave">' + esc(p.cat) + ' · hay ' + F.cant(p, p.stock) + '</small></div></div>' +
        '<label class="campo"><span>Avisar que hay que reponer cuando quede menos de' + (kg ? ' (kg)' : ' (unidades)') + '</span><input name="minimo" class="entrada" inputmode="decimal" autocomplete="off" value="' + String(p.minimo).replace('.', ',') + '"></label>' +
        '<div id="aj-nivel" class="ajuste-nivel"></div><p id="aj-txt" class="suave" style="margin:8px 0 4px"></p>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }, { texto: 'Contar stock', clase: 'btn--linea', cerrar: false, accion: function (c) { c.cerrar(); P.acciones.contar(id); return false; } },
        { texto: 'Guardar', clase: 'btn--tinta', cerrar: false, accion: function () {
          var m = UI.aNumero(ctl.$('[name=minimo]').value);
          var r = UI.hacer(function () { return A.guardarProducto({ id: id, minimo: m }, P.quien()); }, 'Mínimo guardado.'); if (r.ok) { ctl.cerrar(); P.refrescar(); } return false; } }]
    });
    function ver() {
      var m = Math.max(0, UI.aNumero(ctl.$('[name=minimo]').value) || 0), q = { stock: p.stock, minimo: m, unidad: p.unidad }, z = nivelZona(q);
      ctl.$('#aj-nivel').innerHTML = barraNivel(q);
      ctl.$('#aj-txt').textContent = z === 'cero' ? 'Hoy no hay stock.' : z === 'alerta' ? 'Con este mínimo, hoy sale en alerta: hay ' + F.cant(p, p.stock) + ' y el mínimo es ' + F.cant(p, m) + '.' : 'Con este mínimo, hoy está bien: hay ' + F.cant(p, p.stock) + '.';
    }
    ctl.$('[name=minimo]').addEventListener('input', ver); ver(); ctl.$('[name=minimo]').select();
  };
  P.acciones.contar = function (id) {
    var p = A.producto(id), kg = p.unidad === 'kg';
    var ctl = UI.modal({
      titulo: 'Contar stock', cuerpo: '<p><strong>' + esc(p.nombre) + '</strong></p><p class="suave" style="margin:4px 0 14px">En el sistema hay ' + F.cant(p, p.stock) + '</p>' +
        '<label class="campo"><span>Cuánto hay realmente (contado en el estante)</span><input name="real" class="entrada" inputmode="decimal" value="' + String(p.stock).replace('.', ',') + '"></label><p id="aj-dif" class="suave" style="margin:-6px 0 14px"></p>' +
        '<label class="campo"><span>Motivo</span><select name="motivo" class="entrada"><option>Conteo de inventario</option><option>Vencido o en mal estado</option><option>Rotura</option><option>Merma</option><option>Faltante sin explicar</option><option>Error de carga</option></select></label>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }, { texto: 'Guardar ajuste', clase: 'btn--tinta', cerrar: false, accion: function () {
        var v = UI.valores(ctl), real = Math.max(0, UI.aNumero(v.real));
        var r = UI.hacer(function () { return A.ajustarStock(id, real, v.motivo, P.quien()); }, 'Stock ajustado.'); if (r.ok) { ctl.cerrar(); P.refrescar(); } return false; } }]
    });
    function dif() { var d = Math.round((UI.aNumero(ctl.$('[name=real]').value) - p.stock) * 1000) / 1000; ctl.$('#aj-dif').textContent = d ? 'Diferencia: ' + (d > 0 ? '+' : '−') + A.cant(Math.abs(d), kg ? 'kg' : 'u') : 'Sin diferencia'; }
    ctl.$('[name=real]').addEventListener('input', dif); dif(); ctl.$('[name=real]').select();
  };

  /* ============================ COMPRAS A PROVEEDORES ============================ */
  function totalCompra(c) { return c.items.reduce(function (a, i) { return a + i.cant * i.costo; }, 0); }
  function nomProv(id) { var v = A.get().proveedores.filter(function (x) { return x.id === id; })[0]; return v ? v.nombre : id; }
  /* Estado de una compra en tres pasos: pedida → recibida → paga. Los pasos hechos se llenan; con los tres, todo en verde. */
  function pasosCompra(c) {
    var rec = c.estado === 'recibida', hechos = [true, rec, !!c.pagada], todo = rec && c.pagada, ts = c.recibida || c.ts;
    var txt = todo ? '<strong>Completa</strong> · recibida ' + F.fechaCorta(ts) : !rec ? '<strong>Pedida</strong>' + (c.pagada ? ' · ya paga' : ' · a pagar') : '<strong>Recibida</strong> ' + F.fechaCorta(ts) + ' · a pagar';
    return '<span class="pasos' + (todo ? ' pasos--ok' : '') + '" role="img" aria-label="' + esc(todo ? 'Completa' : !rec ? 'Pedida, sin recibir' : 'Recibida, falta pagar') + '"><span class="pasos__barra"><i class="' + (hechos[0] ? 'on' : '') + '" title="Pedida"></i><i class="' + (hechos[1] ? 'on' : '') + '" title="Recibida"></i><i class="' + (hechos[2] ? 'on' : '') + '" title="Paga"></i></span><small>' + txt + '</small></span>';
  }
  P.rutas.compras = {
    titulo: 'Compras',
    entrar: function () {
      var S = P.est('compras', { tab: 'compras', f: '' });
      P.cab('Compras', null, S.tab === 'compras' ? '<button type="button" class="btn btn--acento" data-acc="compra-nueva">' + ico('plus') + 'Nueva compra</button>' : null,
        tabs([['compras', 'Compras'], ['proveedores', 'Proveedores']], S.tab) + (S.tab === 'compras' ? P.chips('f', [['', 'Todas'], ['recibir', 'Por recibir'], ['pagar', 'Por pagar']], S.f) : ''));
      P.rutas.compras.pintar();
    },
    pintar: function () {
      var S = P.est('compras'), E = A.get();
      if (S.tab === 'proveedores') {
        return P.zona(P.tabla([
          { t: 'Proveedor', c: 't-titulo', f: function (v) { return esc(v.nombre) + '<small>' + esc(v.rubro || '') + '</small>'; } },
          { t: 'Productos', f: function (v) { return E.productos.filter(function (p) { return p.prov === v.id; }).length; } },
          { t: 'Compras', f: function (v) { return E.compras.filter(function (c) { return c.prov === v.id; }).length; } },
          { t: 'Comprado', c: 't-derecha', f: function (v) { return F.din(E.compras.filter(function (c) { return c.prov === v.id; }).reduce(function (a, c) { return a + totalCompra(c); }, 0)); } }
        ], E.proveedores, { vacio: 'Todavía no hay proveedores.' }));
      }
      var cs = E.compras, pend = cs.filter(function (c) { return c.estado !== 'recibida'; }), porPagar = cs.filter(function (c) { return c.estado === 'recibida' && !c.pagada; });
      var debe = porPagar.reduce(function (a, c) { return a + totalCompra(c); }, 0), m30 = cs.filter(function (c) { return c.ts > Date.now() - 30 * DIA; }).reduce(function (a, c) { return a + totalCompra(c); }, 0);
      var lista = S.f === 'recibir' ? pend : S.f === 'pagar' ? porPagar : cs;
      var link = function (v, rot, val, sub) { return '<button type="button" class="kpi kpi--link" data-filtro="f" data-valor="' + v + '"><span class="kpi__rotulo">' + rot + '</span><span class="kpi__valor">' + val + '</span><span class="kpi__ir">' + sub + ' ›</span></button>'; };
      P.zona('<div class="kpis">' + link('recibir', 'Pedidas sin recibir', pend.length, 'Ver cuáles') + link('pagar', 'Para pagar a proveedores', F.din(debe), porPagar.length + (porPagar.length === 1 ? ' compra' : ' compras')) + '<div class="kpi"><div class="kpi__rotulo">Comprado en 30 días</div><div class="kpi__valor">' + F.din(m30) + '</div></div></div>' +
        P.tabla([
          { t: 'Compra', c: 't-titulo', f: function (c) { return '#' + c.num + ' · ' + esc(nomProv(c.prov)) + '<small>' + F.fechaCorta(c.ts) + ' · ' + c.items.length + (c.items.length === 1 ? ' producto' : ' productos') + '</small>'; } },
          { t: 'Total', c: 't-derecha', f: function (c) { return F.din(totalCompra(c)); } },
          { t: 'Estado', f: function (c) { return pasosCompra(c); } },
          { t: '', c: 't-acciones', f: function (c) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="compra" data-id="' + c.id + '">' + ico('eye') + 'Ver</button>' + (c.estado === 'recibida' ? '' : ' <button type="button" class="btn btn--chico btn--tinta" data-acc="recibir" data-id="' + c.id + '">' + ico('package') + 'Recibir</button>') + (c.pagada ? '' : ' <button type="button" class="btn btn--chico btn--linea" data-acc="pagar" data-id="' + c.id + '">' + ico('money') + 'Marcar paga</button>'); } }
        ], lista, { vacio: cs.length ? 'No hay compras con este filtro.' : 'Todavía no registraste compras.' }));
    }
  };
  P.acciones.compra = function (id) {
    var c = A.get().compras.filter(function (x) { return x.id === id; })[0];
    UI.modal({ titulo: 'Compra #' + c.num, cuerpo: '<p class="suave" style="margin-bottom:12px">' + esc(nomProv(c.prov)) + ' · ' + A.fecha(c.ts) + '</p><ul class="permisos">' + c.items.map(function (i) { var p = A.producto(i.id); return '<li><span style="flex:1">' + esc(i.nombre) + '</span><span class="num">' + (p && p.unidad === 'kg' ? A.cant(i.cant, 'kg') : i.cant) + ' × ' + F.din(i.costo) + '</span></li>'; }).join('') + '<li><strong style="flex:1">Total</strong><strong class="num">' + F.din(totalCompra(c)) + '</strong></li></ul>', acciones: [{ texto: 'Cerrar', clase: 'btn--tinta' }] });
  };
  P.acciones.recibir = function (id) {
    var c = A.get().compras.filter(function (x) { return x.id === id; })[0];
    UI.confirmar('Recibir la compra', 'Llegaron los ' + c.items.length + ' productos de la compra #' + c.num + '. El stock sube.', { ok: 'Sí, recibir' }).then(function (si) { if (si) { UI.hacer(function () { return A.recibirCompra(id, P.quien()); }, 'Compra recibida: el stock subió.'); P.refrescar(); } });
  };
  P.acciones.pagar = function (id) { UI.hacer(function () { return A.pagarCompra(id, P.quien()); }, 'Compra marcada como paga.'); P.refrescar(); };
  function itemsCompra(prov) {
    return A.productos().filter(function (p) { return p.prov === prov; }).map(function (p) {
      var sug = A.nivelStock(p) !== 'bien' ? Math.max(0, Math.ceil(p.minimo * 2 - p.stock)) : 0;
      return '<label class="fila-cant"><span><strong>' + esc(p.nombre) + '</strong><small class="suave num">Stock ' + A.cant(p.stock, p.unidad) + ' · mín ' + A.cant(p.minimo, p.unidad) + ' · costo ' + F.din(p.costo) + '</small></span><input name="q_' + p.id + '" class="entrada" inputmode="decimal" value="' + (sug || '') + '" placeholder="0" aria-label="Cantidad de ' + esc(p.nombre) + '"></label>';
    }).join('');
  }
  P.acciones['compra-nueva'] = function () {
    var E = A.get(), p0 = E.proveedores[0].id;
    var ctl = UI.modal({
      titulo: 'Nueva compra', ancha: true,
      cuerpo: '<label class="campo"><span>Proveedor</span><select name="prov" class="entrada">' + UI.opciones(E.proveedores.map(function (v) { return { id: v.id, nombre: v.nombre + (v.rubro ? ' · ' + v.rubro : '') }; }), p0) + '</select></label><p class="suave" style="margin:2px 0 12px;font-size:14px">Ya está cargado lo que falta para llegar al doble del mínimo. Cambiá las cantidades como quieras.</p><div class="filas-cant" id="crows">' + itemsCompra(p0) + '</div>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }, { texto: 'Pedir al proveedor', clase: 'btn--tinta', cerrar: false, accion: function () {
        var prov = ctl.$('[name=prov]').value;
        var items = A.productos().filter(function (p) { return p.prov === prov; }).map(function (p) { var i = ctl.$('[name=q_' + p.id + ']'); return { id: p.id, cant: UI.aNumero(i && i.value) }; }).filter(function (i) { return i.cant > 0; });
        if (!items.length) { UI.toast('Poné la cantidad de al menos un producto.', 'error'); return false; }
        var c = A.crearCompra({ prov: prov, items: items }, P.quien()); UI.toast('Compra #' + c.num + ' pedida.', 'ok'); ctl.cerrar(); P.refrescar(); return false; } }]
    });
    ctl.$('[name=prov]').addEventListener('change', function (e) { ctl.$('#crows').innerHTML = itemsCompra(e.target.value); });
  };

  /* ============================ ZONAS DE ENVÍO ============================ */
  P.rutas.zonas = {
    titulo: 'Zonas de envío',
    entrar: function () {
      P.cab('Zonas de envío', 'Cada zona tiene su costo de envío, su pedido mínimo y, si querés, un monto desde el cual el envío es gratis.', '<button type="button" class="btn btn--acento" data-acc="zona-nueva">' + ico('plus') + 'Nueva zona</button>');
      P.rutas.zonas.pintar();
    },
    pintar: function () {
      var zs = A.zonas(), act = zs.filter(function (z) { return z.activa; }), hace7 = Date.now() - 7 * DIA;
      var envios = A.get().pedidos.filter(function (p) { return p.ts >= hace7 && p.estado !== 'cancelado'; });
      var barato = act.length ? Math.min.apply(null, act.map(function (z) { return z.costo; })) : 0;
      P.zona('<div class="kpis"><div class="kpi"><div class="kpi__rotulo">Zonas activas</div><div class="kpi__valor">' + act.length + '</div><div class="kpi__sub">de ' + zs.length + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Envío más barato</div><div class="kpi__valor">' + F.din(barato) + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Pedidos a domicilio · 7 días</div><div class="kpi__valor">' + envios.length + '</div></div></div>' +
        P.tabla([
          { t: 'Zona', c: 't-titulo', f: function (z) { return esc(z.nombre) + '<small>' + (z.gratisDesde ? 'envío gratis desde ' + F.din(z.gratisDesde) : 'sin envío gratis') + '</small>'; } },
          { t: 'Envío', c: 't-derecha', f: function (z) { return F.din(z.costo); } },
          { t: 'Mínimo', f: function (z) { return F.din(z.minimo); } },
          { t: 'Pedidos · 7 días', f: function (z) { return envios.filter(function (p) { return p.cliente.zona === z.id; }).length; } },
          { t: 'Estado', f: function (z) { return z.activa ? '<span class="badge badge--ok">Activa</span>' : '<span class="badge">Pausada</span>'; } },
          { t: '', c: 't-acciones', f: function (z) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="zona" data-id="' + z.id + '">' + ico('pencil-simple') + 'Editar</button>'; } }
        ], zs, { vacio: 'Todavía no hay zonas de envío.', clase: function (z) { return z.activa ? '' : 'is-baja'; } }));
    }
  };
  function formZona(id) {
    var z = id ? A.zonas().filter(function (x) { return x.id === id; })[0] : { nombre: '', costo: '', minimo: '', gratisDesde: '', activa: true };
    var ctl = UI.modal({
      titulo: id ? 'Editar zona' : 'Nueva zona',
      cuerpo: '<label class="campo"><span>Nombre de la zona</span><input name="nombre" class="entrada" maxlength="40" value="' + esc(z.nombre) + '"></label>' +
        '<div class="fila-campos"><label class="campo"><span>Costo del envío ($)</span><input name="costo" class="entrada" inputmode="numeric" value="' + esc(z.costo) + '"></label><label class="campo"><span>Pedido mínimo ($)</span><input name="minimo" class="entrada" inputmode="numeric" value="' + esc(z.minimo) + '"></label></div>' +
        '<label class="campo"><span>Envío gratis desde ($)</span><input name="gratisDesde" class="entrada" inputmode="numeric" value="' + (z.gratisDesde || '') + '" placeholder="Sin envío gratis"></label>' +
        '<label class="interruptor"><span>Zona activa (la tienda la ofrece)</span><input type="checkbox" name="activa"' + (z.activa ? ' checked' : '') + '></label>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }].concat(id ? [{ texto: 'Eliminar', clase: 'btn--peligro', cerrar: false, accion: function (c) { c.cerrar(); UI.confirmar('Eliminar la zona', 'Los pedidos anteriores no cambian. La tienda deja de ofrecerla.', { ok: 'Eliminar', peligro: true }).then(function (si) { if (si) { UI.hacer(function () { return A.borrarZona(id, P.quien()); }, 'Zona eliminada.'); P.refrescar(); } }); return false; } }] : []).concat([{ texto: 'Guardar', clase: 'btn--tinta', cerrar: false, accion: function () {
        var v = UI.valores(ctl);
        if (String(v.nombre).trim().length < 2) { UI.toast('Escribí el nombre de la zona.', 'error'); return false; }
        if (v.costo === '' || UI.aNumero(v.costo) < 0) { UI.toast('Escribí el costo del envío.', 'error'); return false; }
        if (v.minimo === '' || UI.aNumero(v.minimo) < 0) { UI.toast('Escribí el pedido mínimo.', 'error'); return false; }
        UI.hacer(function () { return A.guardarZona({ id: id || undefined, nombre: v.nombre, costo: UI.aNumero(v.costo), minimo: UI.aNumero(v.minimo), gratisDesde: UI.aNumero(v.gratisDesde), activa: v.activa }, P.quien()); }, 'Zona guardada.'); ctl.cerrar(); P.refrescar(); return false; } }])
    });
  }
  P.acciones['zona-nueva'] = function () { formZona(); }; P.acciones.zona = function (id) { formZona(id); };

  /* ============================ OFERTAS Y BANNERS ============================ */
  P.rutas.ofertas = {
    titulo: 'Ofertas y banners',
    entrar: function () {
      P.cab('Ofertas y banners', 'Los banners salen arriba en el inicio de la tienda. El precio de oferta se carga en cada producto.', '<button type="button" class="btn btn--acento" data-acc="banner-nuevo">' + ico('plus') + 'Nuevo banner</button>');
      P.rutas.ofertas.pintar();
    },
    pintar: function () {
      var E = A.get(), of = E.productos.filter(function (p) { return p.oferta && p.oferta < p.precio; });
      var destino = function (b) { return b.href ? 'Ubicación y mapa' : b.cat ? b.cat : 'Toda la tienda'; };
      P.zona('<div class="paneles paneles--ofertas"><section class="panel"><div class="panel__cab"><h3>Banners del inicio</h3><span class="suave num">' + E.banners.length + '</span></div><div class="panel__lista">' + P.tabla([
        { t: 'Banner', c: 't-titulo', f: function (b) { return '<span class="celda-banner"><span class="banmuestra banmuestra--' + esc(b.tono || 'azul') + '" aria-hidden="true"></span><span>' + esc(b.titulo) + '<small>Botón «' + esc(b.boton || '') + '» · lleva a ' + esc(destino(b).toLowerCase()) + '</small></span></span>'; } },
        { t: 'Estado', f: function (b) { return b.activo ? '<span class="badge badge--ok">Visible</span>' : '<span class="badge">Oculto</span>'; } },
        { t: '', c: 't-acciones', f: function (b) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="banner" data-id="' + b.id + '">' + ico('pencil-simple') + 'Editar</button>'; } }
      ], E.banners, { vacio: 'Todavía no hay banners.', clase: function (b) { return b.activo ? '' : 'is-baja'; } }) + '</div></section>' +
        '<section class="panel"><div class="panel__cab"><h3>Productos en oferta</h3><span class="suave num">' + of.length + '</span></div><div class="panel__lista">' + P.tabla([
          { t: 'Producto', c: 't-titulo', f: function (p) { return P.celdaProd(p, esc(p.cat)); } },
          { t: 'Precio', c: 't-derecha', f: function (p) { return F.din(p.oferta) + '<small><s>' + F.din(p.precio) + '</s> · -' + Math.round((1 - p.oferta / p.precio) * 100) + ' %</small>'; } },
          { t: '', c: 't-acciones', f: function (p) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="oferta-quitar" data-id="' + p.id + '">Quitar oferta</button>'; } }
        ], of, { vacio: 'No hay productos en oferta.' }) + '</div></section></div>');
    }
  };
  function formBanner(id) {
    var b = id ? A.banners().filter(function (x) { return x.id === id; })[0] : { titulo: '', texto: '', boton: 'Ver más', cat: '', href: '', tono: 'azul', activo: true };
    var dest = b.href ? 'ubicacion' : (b.cat || '');
    var ctl = UI.modal({
      titulo: id ? 'Editar banner' : 'Nuevo banner',
      cuerpo: '<label class="campo"><span>Título</span><input name="titulo" class="entrada" maxlength="34" value="' + esc(b.titulo) + '"></label><label class="campo"><span>Texto</span><input name="texto" class="entrada" maxlength="60" value="' + esc(b.texto) + '"></label>' +
        '<div class="fila-campos"><label class="campo"><span>Texto del botón</span><input name="boton" class="entrada" maxlength="18" value="' + esc(b.boton) + '"></label>' +
        '<label class="campo"><span>Lleva a</span><select name="dest" class="entrada"><option value="">Toda la tienda</option><option value="ubicacion"' + (dest === 'ubicacion' ? ' selected' : '') + '>Ubicación y mapa</option>' + A.categorias().concat(['Taller y gomería']).map(function (c) { return '<option value="' + esc(c) + '"' + (dest === c ? ' selected' : '') + '>Categoría: ' + esc(c) + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="campo"><span>Color</span><select name="tono" class="entrada">' + [['azul', 'Azul con foto de la tienda'], ['amarillo', 'Amarillo con productos de la categoría'], ['oscuro', 'Oscuro con foto del taller'], ['estacion', 'Azul con foto de la estación']].map(function (t) { return '<option value="' + t[0] + '"' + (b.tono === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="interruptor"><span>Se muestra en el inicio</span><input type="checkbox" name="activo"' + (b.activo ? ' checked' : '') + '></label>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }].concat(id ? [{ texto: 'Eliminar', clase: 'btn--peligro', cerrar: false, accion: function (c) { c.cerrar(); UI.confirmar('Eliminar el banner', 'Deja de verse en el inicio de la tienda.', { ok: 'Eliminar', peligro: true }).then(function (si) { if (si) { UI.hacer(function () { return A.borrarBanner(id, P.quien()); }, 'Banner eliminado.'); P.refrescar(); } }); return false; } }] : []).concat([{ texto: 'Guardar', clase: 'btn--tinta', cerrar: false, accion: function () {
        var v = UI.valores(ctl);
        if (String(v.titulo).trim().length < 2) { UI.toast('Escribí el título del banner.', 'error'); return false; }
        UI.hacer(function () { return A.guardarBanner({ id: id || undefined, titulo: v.titulo, texto: v.texto, boton: v.boton || 'Ver más', tono: v.tono, cat: v.dest === 'ubicacion' ? '' : v.dest, href: v.dest === 'ubicacion' ? '#ubicacion' : '', activo: v.activo }, P.quien()); }, 'Banner guardado.'); ctl.cerrar(); P.refrescar(); return false; } }])
    });
  }
  P.acciones['banner-nuevo'] = function () { formBanner(); }; P.acciones.banner = function (id) { formBanner(id); };
  P.acciones['oferta-quitar'] = function (id) { UI.hacer(function () { return A.guardarProducto({ id: id, oferta: 0 }, P.quien()); }, 'Oferta quitada.'); P.refrescar(); };

  /* ============================ CLIENTES ============================ */
  P.rutas.clientes = {
    titulo: 'Clientes',
    entrar: function () {
      var S = P.est('clientes', { q: '' });
      P.cab('Clientes', null, null, '<input class="entrada" data-filtro="q" placeholder="Buscar por nombre, celular o zona" value="' + esc(S.q) + '" aria-label="Buscar cliente">');
      P.rutas.clientes.pintar();
    },
    pintar: function () {
      var S = P.est('clientes'), q = P.norm(S.q).trim(), todos = A.clientes();
      var l = todos.filter(function (c) { return !q || P.norm(c.nombre + ' ' + c.tel + ' ' + c.zona).indexOf(q) >= 0; });
      var tot = todos.reduce(function (a, c) { return a + c.total; }, 0), ped = todos.reduce(function (a, c) { return a + c.pedidos; }, 0), mes = Date.now() - 30 * DIA;
      var nuevos = todos.filter(function (c) { return c.lista.every(function (p) { return p.ts > mes; }); }).length;
      P.zona('<div class="kpis"><div class="kpi"><div class="kpi__rotulo">Clientes</div><div class="kpi__valor">' + todos.length + '</div></div><div class="kpi"><div class="kpi__rotulo">Nuevos · 30 días</div><div class="kpi__valor">' + nuevos + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Compra promedio</div><div class="kpi__valor">' + F.din(ped ? tot / ped : 0) + '</div></div></div>' + P.tabla([
        { t: 'Cliente', c: 't-titulo', f: function (c) { return esc(c.nombre) + '<small>' + esc(A.fmtCel(c.tel)) + '</small>'; } },
        { t: 'Zona', f: function (c) { return esc(c.zona); } },
        { t: 'Pedidos', f: function (c) { return c.pedidos; } },
        { t: 'Total comprado', c: 't-derecha', f: function (c) { return F.din(c.total); } },
        { t: 'Último', f: function (c) { return A.hace(c.ultimo); } },
        { t: '', c: 't-acciones', f: function (c) { return '<button type="button" class="btn btn--chico btn--linea" data-acc="cliente" data-id="' + esc(c.tel) + '">' + ico('eye') + 'Ver</button>'; } }
      ], l, { vacio: 'No hay clientes con ese nombre.' }));
    }
  };
  P.acciones.cliente = function (tel) {
    var c = A.clientes().filter(function (x) { return x.tel === tel; })[0]; if (!c) return;
    UI.modal({
      titulo: c.nombre, ancha: true, acciones: [{ texto: 'Cerrar', clase: 'btn--tinta' }],
      cuerpo: '<p><strong>' + esc(A.fmtCel(c.tel)) + '</strong></p><p class="suave">' + esc(c.direccion) + ' · ' + esc(c.zona) + '</p>' +
        '<div class="det-acc"><a class="btn btn--chico btn--linea" href="tel:' + esc(c.tel) + '">' + ico('phone') + 'Llamar</a><a class="btn btn--chico btn--linea" href="' + A.waLink(c.tel, 'Hola ' + c.nombre.split(' ')[0] + ', te escribimos de Ancap Santa María.') + '" target="_blank" rel="noopener">' + UI.marca('whatsapp') + 'WhatsApp</a></div>' +
        '<div class="grid grid--3" style="margin-top:16px"><div class="kpi"><div class="kpi__rotulo">Pedidos</div><div class="kpi__valor">' + c.pedidos + '</div></div><div class="kpi"><div class="kpi__rotulo">Total comprado</div><div class="kpi__valor">' + F.din(c.total) + '</div></div><div class="kpi"><div class="kpi__rotulo">Compra promedio</div><div class="kpi__valor">' + F.din(c.pedidos ? c.total / c.pedidos : 0) + '</div></div></div>' +
        '<section class="det-sec" style="margin-top:18px"><h3>Pedidos</h3><ul>' + c.lista.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 8).map(function (p) { return '<li class="linea-det"><span><strong>#' + p.num + '</strong> <small>' + A.fecha(p.ts) + '</small></span><span class="num">' + F.din(p.total) + ' ' + P.badgePedido(p.estado) + '</span></li>'; }).join('') + '</ul></section>'
    });
  };

  /* ============================ REPORTES ============================ */
  P.rutas.reportes = {
    titulo: 'Reportes',
    entrar: function () {
      var S = P.est('reportes', { rango: '7', tab: 'productos' });
      P.cab('Reportes', null, '<button type="button" class="btn btn--linea" data-acc="csv-productos">' + ico('download-simple') + 'Descargar productos (CSV)</button>', P.chipsRango(S.rango));
      P.rutas.reportes.pintar();
    },
    pintar: function () {
      var S = P.est('reportes'), r = P.rango(S.rango), R = P.reporte(r[0], r[1]), len = r[1] - r[0], Rp = P.reporte(r[0] - len, r[0]);
      var delta = Rp.total ? Math.round((R.total - Rp.total) * 100 / Rp.total) : null;
      var porHora = S.rango === 'hoy' || S.rango === 'ayer', datos = [];
      if (porHora) { for (var h = 6; h <= 23; h++) datos.push({ etq: h + 'h', v: R.porHora[h].total, tip: h + ':00 a ' + h + ':59 · ' + R.porHora[h].tickets + (R.porHora[h].tickets === 1 ? ' pedido' : ' pedidos') }); }
      else { var d0 = r[0]; while (d0 < r[1]) { var x = R.porDia[d0] || { total: 0, tickets: 0 }; datos.push({ etq: P.diaCorto(d0), v: x.total, tip: P.diaCorto(d0) + ' · ' + x.tickets + (x.tickets === 1 ? ' pedido' : ' pedidos'), hoy: d0 === P.inicioDia(Date.now()) }); d0 += DIA; } }
      var cats = Object.keys(R.porCat).map(function (k) { return R.porCat[k]; }).sort(function (a, b) { return b.total - a.total; });
      var prods = Object.keys(R.porProd).map(function (k) { return R.porProd[k]; }).sort(function (a, b) { return b.total - a.total; });
      var zonas = Object.keys(R.porZona).map(function (k) { return R.porZona[k]; }).sort(function (a, b) { return b.total - a.total; });
      var tab = S.tab || 'productos';
      P.rutas.reportes.ult = prods;
      var contenido = tab === 'categorias' ? P.tabla([
          { t: 'Categoría', c: 't-titulo', f: function (c) { return esc(c.nombre); } }, { t: 'Vendido', c: 't-derecha', f: function (c) { return F.din(c.total); } },
          { t: 'Parte', f: function (c) { return P.pct(c.total, R.total - R.envios); } }, { t: 'Margen', f: function (c) { return P.pct(c.total - c.costo, c.total); } }], cats, { vacio: 'Sin ventas en este período.' })
        : tab === 'zonas' ? (zonas.length ? '<div class="panel__pad">' + P.ranking(zonas.map(function (z) { return { n: z.nombre + ' · ' + z.pedidos + (z.pedidos === 1 ? ' pedido' : ' pedidos'), v: z.total, t: z.total }; }), function (i) { return F.din(i.t); }) + '</div>' : '<p class="vacio">Sin ventas en este período.</p>')
        : P.tabla([
          { t: 'Producto', c: 't-titulo', f: function (p) { return esc(p.nombre) + '<small>' + esc(p.cat) + '</small>'; } }, { t: 'Vendido', c: 't-derecha', f: function (p) { return F.din(p.total); } },
          { t: 'Cantidad', f: function (p) { return p.unidad === 'kg' ? A.cant(p.cant, 'kg') : p.cant; } }, { t: 'Ganancia', f: function (p) { return F.din(Math.round(p.total - p.costo)); } }], prods.slice(0, 15), { vacio: 'Sin ventas en este período.' });
      P.zona('<div class="kpis kpis--rep"><div class="kpi kpi--grande"><div class="kpi__rotulo">Ventas del período</div><div class="kpi__valor">' + F.din(R.total) + '</div><div class="kpi__sub">' + R.tickets + (R.tickets === 1 ? ' pedido' : ' pedidos') + (delta !== null ? ' · ' + (delta >= 0 ? '+' : '−') + Math.abs(delta) + ' % frente al período anterior' : '') + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Ticket promedio</div><div class="kpi__valor">' + F.din(R.promedio) + '</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Ganancia bruta</div><div class="kpi__valor">' + F.din(Math.round(R.margen)) + '</div><div class="kpi__sub">' + P.pct(R.margen, R.total - R.envios) + ' de lo vendido</div></div>' +
        '<div class="kpi"><div class="kpi__rotulo">Pedidos cancelados</div><div class="kpi__valor">' + R.cancelados + '</div><div class="kpi__sub">' + F.din(R.canceladosTotal) + '</div></div></div>' +
        '<div class="paneles paneles--rep"><section class="panel panel--grafico"><div class="panel__cab"><h3>' + (porHora ? 'Ventas por hora' : 'Ventas por día') + '</h3>' + P.tablaDatos(datos, true) + '</div>' +
        '<div class="grafico grafico--llenar" id="g-rep"></div>' +
        '<div class="mini-kpis"><div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--serie-1)">' + ico('shopping-bag') + '</span><div><small>Pedidos</small><strong>' + R.tickets + '</strong></div></div>' +
        '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--serie-2)">' + ico('motorcycle') + '</span><div><small>Envíos cobrados</small><strong>' + F.din(R.envios) + '</strong></div></div>' +
        '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--rosa)">' + ico('map-pin') + '</span><div><small>Zona principal</small><strong>' + esc(zonas[0] ? zonas[0].nombre : '—') + '</strong></div></div>' +
        '<div class="mini-kpi"><span class="mini-kpi__ic" style="--c:var(--apagado)">' + ico('tag') + '</span><div><small>Productos distintos</small><strong>' + prods.length + '</strong></div></div></div></section>' +
        '<section class="panel"><div class="panel__cab panel__cab--tabs">' + tabs([['productos', 'Más vendidos'], ['categorias', 'Categorías'], ['zonas', 'Zonas']], tab) + '</div><div class="panel__lista">' + contenido + '</div></section></div>');
      P.barras($('#g-rep'), datos, { titulo: porHora ? 'Ventas por hora' : 'Ventas por día', llenar: true });
    },
    csv: function () {
      var f = [['Producto', 'Categoría', 'Cantidad', 'Vendido', 'Costo', 'Ganancia']];
      (P.rutas.reportes.ult || []).forEach(function (p) { f.push([p.nombre, p.cat, String(p.cant).replace('.', ','), Math.round(p.total), Math.round(p.costo), Math.round(p.total - p.costo)]); });
      UI.descargarCSV('productos-ancap-santa-maria.csv', f);
    }
  };
  P.acciones['csv-productos'] = function () { P.rutas.reportes.csv(); };

  /* ============================ EQUIPO ============================ */
  var SEC_TXT = { inicio: 'Inicio', pedidos: 'Pedidos', consultas: 'Consultas de vehículos', productos: 'Productos y stock', zonas: 'Zonas de envío', ofertas: 'Ofertas y banners', clientes: 'Clientes', reportes: 'Reportes', compras: 'Compras', equipo: 'Equipo', registro: 'Registro', ajustes: 'Ajustes' };
  P.rutas.equipo = {
    titulo: 'Equipo',
    entrar: function () {
      var S = P.est('equipo', { tab: 'personas', f: '', q: '' });
      P.cab('Equipo y permisos', null, S.tab === 'personas' ? '<button type="button" class="btn btn--acento" data-acc="persona-nueva">' + ico('plus') + 'Nueva persona</button>' : null,
        tabs([['personas', 'Personas'], ['registro', 'Registro']], S.tab) + (S.tab === 'personas' ? P.chips('f', [['', 'Todas'], ['con', 'Con acceso'], ['sin', 'Sin acceso']], S.f) : '<input class="entrada" data-filtro="q" placeholder="Buscar por persona o acción" value="' + esc(S.q) + '" aria-label="Buscar en el registro">'));
      P.rutas.equipo.pintar();
    },
    pintar: function () {
      var S = P.est('equipo'), E = A.get();
      if (S.tab === 'registro') {
        var q = P.norm(S.q).trim(), lg = E.registro.filter(function (r) { return !q || P.norm(r.quien + ' ' + r.accion).indexOf(q) >= 0; }).slice(0, 150);
        return P.zona(P.tabla([
          { t: 'Cuándo', c: 't-titulo', f: function (r) { return A.fecha(r.ts) + '<small>' + esc(r.quien) + '</small>'; } }, { t: 'Qué hizo', f: function (r) { return esc(r.accion); } }], lg, { vacio: 'No hay movimientos con ese texto.' }));
      }
      var todos = E.usuarios, us = todos.filter(function (u) { return S.f === 'con' ? u.activo : S.f === 'sin' ? !u.activo : true; });
      var con = todos.filter(function (u) { return u.activo; }).length, sin = todos.length - con;
      var permiso = function (si, t) { return '<li><span class="' + (si ? 'si' : 'no') + '">' + ico(si ? 'check-circle' : 'prohibit') + '</span><span>' + t + '</span></li>'; };
      var ROLES = [['admin', 'shield-check', 'Acceso total'], ['mostrador', 'shopping-bag', 'Pedidos y stock'], ['taller', 'steering-wheel', 'Consultas de vehículos']];
      P.zona('<div class="kpis"><div class="kpi"><div class="kpi__rotulo">Personas con acceso</div><div class="kpi__valor">' + con + '</div></div>' +
        (sin ? '<button type="button" class="kpi kpi--link" data-filtro="f" data-valor="sin"><span class="kpi__rotulo">Sin acceso</span><span class="kpi__valor">' + sin + '</span><span class="kpi__ir">Ver cuáles ›</span></button>' : '<div class="kpi"><div class="kpi__rotulo">Sin acceso</div><div class="kpi__valor">0</div></div>') + '</div>' +
        '<div class="paneles paneles--equipo"><section class="panel"><div class="panel__cab"><h3>Personas</h3></div><div class="panel__lista">' + P.tabla([
          { t: 'Persona', c: 't-titulo', f: function (u) { return '<span class="celda-prod"><span class="avatar avatar--chico' + (u.rol === 'admin' ? ' avatar--acento' : '') + '">' + esc(UI.iniciales(u.nombre)) + '</span><span>' + esc(u.nombre) + '<small>' + A.ROL_TXT[u.rol] + '</small></span></span>'; } },
          { t: 'Rol', f: function (u) { return '<span class="badge ' + (u.rol === 'admin' ? 'badge--acento' : 'badge--rosa') + '">' + (u.rol === 'admin' ? 'Administración' : u.rol === 'mostrador' ? 'Mostrador' : 'Taller') + '</span>'; } },
          { t: 'Acceso', f: function (u) { return u.activo ? '<span class="badge badge--ok">Activa</span>' : '<span class="badge badge--error">Sin acceso</span>'; } },
          { t: '', c: 't-acciones', f: function (u) { return '<button type="button" class="btn btn--icono btn--chico btn--linea" data-acc="persona" data-id="' + u.id + '" aria-label="Editar a ' + esc(u.nombre) + '" title="Editar">' + ico('pencil-simple') + '</button>'; } }
        ], us, { clase: function (u) { return u.activo ? '' : 'is-baja'; }, vacio: 'No hay personas con este filtro.' }) + '</div></section>' +
        '<section class="panel"><div class="panel__cab"><h3>Qué puede hacer cada rol</h3></div><div class="panel__lista panel__pad">' + ROLES.map(function (r) {
          var si = Object.keys(SEC_TXT).filter(function (k) { return A.puede(r[0], k); }), no = Object.keys(SEC_TXT).filter(function (k) { return !A.puede(r[0], k); });
          return '<h4 class="rol-tit">' + ico(r[1]) + (r[0] === 'admin' ? 'Administración · control total' : r[0] === 'mostrador' ? 'Mostrador · pedidos y stock' : 'Taller · consultas de vehículos') + '</h4><ul class="permisos">' +
            si.map(function (k) { return permiso(true, SEC_TXT[k]); }).join('') + (no.length ? permiso(false, 'No ve: ' + no.map(function (k) { return SEC_TXT[k].toLowerCase(); }).join(', ')) : '') + '</ul>';
        }).join('') + '</div></section></div>');
    }
  };
  function formPersona(id) {
    var u = id ? A.get().usuarios.filter(function (x) { return x.id === id; })[0] : { nombre: '', rol: 'mostrador', activo: true }, yo = id === P.usuario.id;
    var ctl = UI.modal({
      titulo: id ? 'Editar persona' : 'Nueva persona',
      cuerpo: '<label class="campo"><span>Nombre y apellido</span><input name="nombre" class="entrada" maxlength="60" value="' + esc(u.nombre) + '"></label>' +
        '<div class="fila-campos"><label class="campo"><span>Rol</span><select name="rol" class="entrada"' + (yo ? ' disabled' : '') + '>' + [['admin', 'Acceso total'], ['mostrador', 'Pedidos y stock'], ['taller', 'Consultas de vehículos']].map(function (r) { return '<option value="' + r[0] + '"' + (u.rol === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' + (yo ? '<small>No podés cambiar tu propio rol.</small>' : '') + '</label>' +
        '<label class="campo"><span>PIN (4 números)</span><input name="pin" class="entrada" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="' + (id ? 'Vacío = no cambia' : '0000') + '"></label></div>' +
        '<label class="interruptor"><span>Tiene acceso al panel' + (yo ? ' (no podés desactivarte)' : '') + '</span><input type="checkbox" name="activo"' + (u.activo ? ' checked' : '') + (yo ? ' disabled' : '') + '></label>',
      acciones: [{ texto: 'Cancelar', clase: 'btn--linea' }, { texto: 'Guardar', clase: 'btn--tinta', cerrar: false, accion: function () {
        var v = UI.valores(ctl); if (yo) { v.rol = u.rol; v.activo = u.activo; }
        if (String(v.nombre).trim().length < 2) { UI.toast('Escribí el nombre.', 'error'); return false; }
        if ((!id || v.pin) && !/^\d{4}$/.test(v.pin)) { UI.toast('El PIN son 4 números.', 'error'); ctl.$('[name=pin]').focus(); return false; }
        UI.hacer(function () { return A.guardarUsuario({ id: id || undefined, nombre: v.nombre, rol: v.rol, pin: v.pin, activo: v.activo }, P.quien()); }, 'Cambios guardados.'); ctl.cerrar(); P.refrescar(); return false; } }]
    });
  }
  P.acciones['persona-nueva'] = function () { formPersona(); }; P.acciones.persona = function (id) { formPersona(id); };

  /* ============================ AJUSTES ============================ */
  P.rutas.ajustes = {
    titulo: 'Ajustes',
    entrar: function () {
      var S = P.est('ajustes', { tab: 'local' });
      P.cab('Ajustes', null, null, tabs([['local', 'El local'], ['avisos', 'Avisos al dueño'], ['sistema', 'Sistema']], S.tab));
      P.rutas.ajustes.pintar();
    },
    pintar: function () {
      var S = P.est('ajustes'), E = A.get(), N = E.negocio, D = E.config.dueno, ev = D.eventos;
      var cab = function (t) { return '<div class="panel__cab"><h3>' + t + '</h3></div>'; };
      if (S.tab === 'avisos') {
        var evs = [['pedido', 'Entra un pedido nuevo'], ['consulta', 'Entra una consulta de vehículo'], ['stock', 'Un producto baja del mínimo'], ['cancelado', 'Se cancela un pedido']];
        P.zona('<div class="paneles paneles--form paneles--iguales"><section class="panel panel--form">' + cab('A quién se le avisa') + '<form id="f-avisos"><p class="suave" style="font-size:14px;margin-bottom:12px">Los celulares de esta lista reciben un mensaje por WhatsApp cuando pasa algo importante. Nunca por cada venta.</p>' +
          '<label class="campo"><span>Celulares (uno por línea)</span><textarea name="celulares" class="entrada" rows="3" placeholder="099 123 456">' + esc(D.celulares.map(A.fmtCel).join('\n')) + '</textarea></label>' +
          evs.map(function (e) { return '<label class="interruptor"><span>' + e[1] + '</span><input type="checkbox" name="ev_' + e[0] + '"' + (ev[e[0]] ? ' checked' : '') + '></label>'; }).join('') +
          '<label class="interruptor"><span>Sonar en el panel cuando entra un pedido o una consulta</span><input type="checkbox" name="sonido"' + (E.config.sonido ? ' checked' : '') + '></label>' +
          '<p class="nota" style="margin:14px 0">' + ico('info') + '<span>En este borrador el envío es simulado: los avisos quedan en la lista de al lado. El envío real se conecta a WhatsApp Business más adelante.</span></p><button type="button" class="btn btn--tinta" data-acc="guardar-avisos">Guardar</button></form></section>' +
          '<section class="panel panel--form">' + cab('Últimos avisos') + (E.avisos.length ? '<ul class="avisos-wa">' + E.avisos.slice(0, 8).map(function (a) { return '<li><div class="aw__cab"><strong>' + esc(a.texto) + '</strong></div><small>' + A.hace(a.ts) + '</small></li>'; }).join('') + '</ul>' : '<p class="vacio">Todavía no hay avisos.</p>') + '</section></div>');
      } else if (S.tab === 'sistema') {
        P.zona('<div class="paneles paneles--form paneles--iguales"><section class="panel panel--form">' + cab('Datos de ejemplo') + '<p class="suave" style="margin-bottom:12px">Productos, pedidos, clientes y consultas son de ejemplo y viven solo en este navegador. Podés volver al estado inicial: se borra todo lo que cargaste.</p><button type="button" class="btn btn--peligro" data-acc="reiniciar">' + ico('clock-counter-clockwise') + 'Volver a los datos de ejemplo</button></section>' +
          '<section class="panel panel--form">' + cab('Fotos y créditos') + '<p class="suave" style="font-size:14px;line-height:1.55">Las fotos del taller y la estación son de bancos de imágenes libres, y las de los productos son de ejemplo. La lista completa está en <span class="mono">img/CREDITOS.md</span>.</p></section></div>');
      } else {
        P.zona('<div class="paneles paneles--form"><section class="panel panel--form">' + cab('Datos del local') + '<form id="f-neg"><div class="campos-2">' +
          '<label class="campo campo--ancho"><span>Dirección</span><input name="direccion" class="entrada" maxlength="120" value="' + esc(N.direccion) + '"></label>' +
          '<label class="campo"><span>Teléfono fijo</span><input name="telefono" class="entrada" maxlength="30" value="' + esc(N.telefono) + '"></label>' +
          '<label class="campo"><span>WhatsApp (celular)</span><input name="whatsapp" class="entrada" inputmode="tel" maxlength="20" value="' + esc(N.whatsapp) + '" placeholder="099 123 456"></label>' +
          '<label class="campo"><span>Instagram (sin @)</span><input name="instagram" class="entrada" maxlength="40" value="' + esc(N.instagram) + '"></label>' +
          '<label class="campo"><span>Horario</span><input name="horario" class="entrada" maxlength="60" value="' + esc(N.horario) + '"></label></div>' +
          '<p class="suave" style="font-size:14px;margin:12px 0">Cuando se carga el WhatsApp, aparece el botón de WhatsApp en la tienda.</p><button type="button" class="btn btn--tinta" data-acc="guardar-local">Guardar</button></form></section>' +
          '<section class="panel panel--form">' + cab('Así se ve en la tienda') + '<ul class="permisos" id="prev-local"></ul></section></div>');
        var f = $('#f-neg'), pre = function () {
          $('#prev-local').innerHTML = [['map-pin', f.direccion.value], ['phone', f.telefono.value ? 'Tel. ' + f.telefono.value : ''], ['clock', f.horario.value], ['chat-circle', f.whatsapp.value ? 'WhatsApp ' + f.whatsapp.value : 'Sin WhatsApp: el botón no aparece']].filter(function (x) { return x[1]; }).map(function (x) { return '<li><span class="si">' + ico(x[0]) + '</span><span>' + esc(x[1]) + '</span></li>'; }).join('');
        };
        f.addEventListener('input', pre); pre();
      }
    }
  };
  P.acciones['guardar-local'] = function () {
    var f = $('#f-neg'), wa = f.whatsapp.value.trim();
    if (wa && !A.celularUY(wa)) return UI.toast('El WhatsApp tiene que ser un celular uruguayo, por ejemplo 099 123 456.', 'error');
    UI.hacer(function () { return A.guardarAjustes({ negocio: { direccion: f.direccion.value.trim(), telefono: f.telefono.value.trim(), whatsapp: wa ? A.celularUY(wa) : '', instagram: f.instagram.value.trim().replace(/^@/, ''), horario: f.horario.value.trim() } }, P.quien()); }, 'Datos del local guardados.'); P.refrescar();
  };
  P.acciones['guardar-avisos'] = function () {
    var f = $('#f-avisos'), cels = f.celulares.value.split(/\n|,/).map(function (s) { return s.trim(); }).filter(Boolean), malos = cels.filter(function (c) { return !A.celularUY(c); });
    if (malos.length) return UI.toast('Revisá los celulares: tienen que ser uruguayos, por ejemplo 099 123 456.', 'error');
    UI.hacer(function () { return A.guardarAjustes({ dueno: { celulares: cels.map(A.celularUY), eventos: { pedido: f.ev_pedido.checked, consulta: f.ev_consulta.checked, stock: f.ev_stock.checked, cancelado: f.ev_cancelado.checked } }, sonido: f.sonido.checked }, P.quien()); }, 'Avisos guardados.'); P.refrescar();
  };
  P.acciones.reiniciar = function () { UI.confirmar('Volver a los datos de ejemplo', 'Se borran los cambios y vuelven los datos de ejemplo.', { ok: 'Volver al ejemplo', peligro: true }).then(function (si) { if (si) { A.reiniciar(); UI.toast('Datos de ejemplo restaurados.', 'ok'); P.refrescar(); } }); };

  P.iniciar();
})();
