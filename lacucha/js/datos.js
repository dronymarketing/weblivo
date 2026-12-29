/* ============================================================
   LA CUCHA — datos del sistema (local + tienda web, una sola base)
   Los datos de ejemplo viven solo en este navegador (localStorage).
   Las funciones de LE.* hacen lo que después harán las funciones del
   servidor en Supabase (como crear_reserva / cerrar_caja en Parking):
   controlan el rol, calculan los importes y anotan en la auditoría.
   Cuando se conecte la base real, la pantalla no cambia: se cambia esto.
   Montos en CENTAVOS (enteros). Cantidades por peso en kg (3 decimales).
   ============================================================ */
(function () {
  'use strict';

  // Modo conectado: si js/config.js tiene la dirección y la clave de Supabase, los datos viven en la nube
  var NUBE = !!(window.LE_CONFIG && window.LE_CONFIG.url && window.LE_CONFIG.clave);
  // La tienda guarda su copia aparte: no pisa la de la caja o el panel si se abren en el mismo aparato
  var TIENDA = !/\/(caja|panel|ingreso)(\/|$)/.test(location.pathname);
  var KEY = NUBE ? (TIENDA ? 'lacucha_tienda_v1' : 'lacucha_nube_v1') : 'lacucha_v1';
  var KEY_SESION = 'lacucha_sesion_v1';
  var KEY_PERFIL = 'lacucha_perfil_v1';
  var DIA = 86400000, HORA = 3600000;

  /* ---------- utilidades ---------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function uid(p) {
    if (NUBE && window.crypto && crypto.randomUUID) return crypto.randomUUID(); // la base exige identificadores únicos universales
    return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function inicioDia(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function r2(n) { return Math.round(n); }
  function aPesos(c) { return Math.round(c / 100) * 100; }   // todo importe se redondea a pesos enteros (no se usan centavos)
  function ean13Digito(d12) { var s = 0; for (var i = 0; i < 12; i++) s += (+d12[i]) * (i % 2 ? 3 : 1); return String((10 - s % 10) % 10); }
  function ean13(d12) { return d12 + ean13Digito(d12); }
  function eanValido(c) { return /^\d{13}$/.test(c) && ean13Digito(c.slice(0, 12)) === c[12]; }
  function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }

  /* ---------- formatos ---------- */
  var nf0 = new Intl.NumberFormat('es-UY', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nf3 = new Intl.NumberFormat('es-UY', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  var fmt = {
    /* Sin centavos: los importes se muestran siempre en pesos enteros */
    din: function (c, signo) { c = c || 0; var a = Math.round(Math.abs(c) / 100); var s = a === 0 ? '' : (c < 0 ? '-' : (signo ? '+' : '')); return s + '$ ' + nf0.format(a); },
    kg: function (n) { return nf3.format(n) + ' kg'; },
    cant: function (n) { return Math.round(n) === n ? String(n) : nf3.format(n); },
    fecha: function (ts) { return new Date(ts).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', year: 'numeric' }); },
    fechaCorta: function (ts) { return new Date(ts).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit' }); },
    dia: function (ts) { return new Date(ts).toLocaleDateString('es-UY', { weekday: 'short', day: 'numeric' }).replace('.', ''); },
    hora: function (ts) { return new Date(ts).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false }); },
    fechaHora: function (ts) { return fmt.fecha(ts) + ' ' + fmt.hora(ts); },
    num: function (n) { return pad(n, 6); },
    dur: function (ms) { var m = Math.round(ms / 60000); return Math.floor(m / 60) + ' h ' + pad(m % 60, 2) + ' min'; }
  };
  var MEDIOS = { efectivo: 'Efectivo', debito: 'Débito', credito: 'Crédito', qr: 'QR', web: 'Mercado Pago (web)' };
  function cerosMedios() { var o = {}; Object.keys(MEDIOS).forEach(function (m) { o[m] = 0; }); return o; }
  /* Precio que se cobra hoy, en la caja y en la web: el de oferta si hay una cargada y es menor */
  function precioDe(p) { return p.oferta > 0 && p.oferta < p.precio ? p.oferta : p.precio; }

  /* ---------- catálogo de muestra (js/catalogo.js) ---------- */
  var CAT = window.LC_CATALOGO, CATALOGO = CAT.productos;

  /* ---------- tienda web: zonas, banners y ubicación ---------- */
  var LOCAL = { lat: -34.8557895, lng: -56.0004586 };   // del lugar «La Cucha Pet shop» en Google Maps
  // PENDIENTE: zonas y costos reales. [nombre, envío $, pedido mínimo $, envío gratis desde $, centro aproximado]
  var ZONAS = [
    ['Parque Carrasco', 60, 300, 1500, -34.8600, -56.0060], ['Shangrilá', 80, 400, 1800, -34.8560, -55.9850], ['San José de Carrasco', 90, 400, 1800, -34.8480, -55.9720],
    ['Barra de Carrasco', 90, 400, 1800, -34.8720, -56.0270], ['Paso Carrasco', 90, 400, 1800, -34.8600, -56.0480], ['Lagomar', 110, 500, 2200, -34.8390, -55.9600],
    ['Solymar', 130, 500, 2500, -34.8280, -55.9430], ['Carrasco', 130, 600, 2500, -34.8800, -56.0560], ['Punta Gorda', 150, 700, 3000, -34.8900, -56.0780], ['Malvín', 170, 800, 3000, -34.8900, -56.1010]
  ];
  var BANNERS = [
    { id: 'b1', titulo: 'Todo para tu mascota, en tu puerta', texto: 'Alimento, juguetes y accesorios con envío a tu barrio.', boton: 'Hacer mi pedido', cat: '', href: 'tienda.html', tono: 'perro', activo: true },
    { id: 'b2', titulo: 'Snacks y premios', texto: 'Para el que se portó bien. Y para el otro también.', boton: 'Ver snacks', cat: 'Snacks y premios', href: '', tono: 'snacks', activo: true },
    { id: 'b3', titulo: 'Juguetes que aguantan', texto: 'Cuerdas, pelotas y peluches con chifle.', boton: 'Ver juguetes', cat: 'Juguetes', href: '', tono: 'productos', activo: true },
    { id: 'b4', titulo: 'El rincón del gato', texto: 'Alimento, arena sanitaria, rascadores y camas.', boton: 'Ver para gatos', cat: '', href: 'tienda.html?m=gato', tono: 'gato', activo: true },
    { id: 'b5', titulo: 'Hora de dormir', texto: 'Camas, colchonetas y cuchas para todos los tamaños.', boton: 'Ver camas', cat: 'Camas y comederos', href: '', tono: 'productos', activo: true }
  ];
  function hashTxt(t) { var h = 2166136261; t = String(t || ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  /* Sin servicio de direcciones, el domicilio se estima dentro del barrio de forma estable (misma dirección, mismo punto) */
  function ubicar(zona, dir) {
    var c = zona && zona.lat != null ? zona : LOCAL, a = hashTxt(dir), b = hashTxt('x' + dir);
    return { lat: Math.round((c.lat + (a - .5) * .006) * 1e6) / 1e6, lng: Math.round((c.lng + (b - .5) * .009) * 1e6) / 1e6 };
  }
  function distKm(a, b) {
    var r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  /* km por calle (la recta por 1,3) y minutos de reparto (unos 24 km/h con paradas) */
  function trayecto(a, b) { var km = Math.round(distKm(a, b) * 1.3 * 10) / 10; return { km: km, min: Math.max(4, Math.round(km / 24 * 60) + 2) }; }
  /* Cada pedido de la web es también una venta: así entra en Ventas, Inicio y Reportes. No pasa por el turno de caja. */
  function ventaDePedido(ped) {
    return { id: uid('v'), num: 0, ts: ped.ts, turno: null, cajeroId: null, cajero: 'Tienda web', web: ped.num, pedido: ped.id,
      items: ped.items.map(function (i) { var p = porId(E_items(), i.id); return { p: i.id, n: i.nombre, c: i.cant, u: i.precio, s: i.subtotal, iva: p ? p.iva : 22, k: p ? p.costo : 0 }; }),
      envio: ped.envio, total: ped.total, pagos: [{ m: 'web', monto: ped.total }], recibido: 0, vuelto: 0, estado: 'ok', sync: true };
  }
  var E_sembrando = null; function E_items() { return (E_sembrando || E).productos; }

  function nuevoEstado() {
    return {
      version: 2,
      negocio: {
        nombre: 'La Cucha', rubro: 'Pet shop',
        direccion: 'Avenida del Parque 502', barrio: 'Parque Carrasco, Ciudad de la Costa',   // PENDIENTE: confirmar
        telefono: '', whatsapp: '', instagram: '', horario: '',   // PENDIENTE: mientras estén vacíos, la tienda no los muestra
        mapa: 'https://www.google.com/maps/place/La+Cucha+Pet+shop/@-34.8614642,-55.9972422,14.38z/data=!4m6!3m5!1s0x959f88f241177dff:0xca214c76315f90a!8m2!3d-34.8557895!4d-56.0004586!16s%2Fg%2F11g8nwjjs7',
        lat: LOCAL.lat, lng: LOCAL.lng,
        rut: '', regimen: 'monotributo', pie: '¡Gracias por tu compra!',
        medios: { efectivo: true, debito: true, credito: true, qr: false },
        balanza: { prefijo: '20', modo: 'peso' },
        facturaElectronica: false
      },
      usuarios: [
        // PENDIENTE: nombres reales
        { id: 'u_admin', nombre: 'Administración', rol: 'admin', pin: '1234', activo: true, email: '' },
        { id: 'u_caja', nombre: 'Caja 1', rol: 'caja', pin: '1111', activo: true, email: '' },
        { id: 'u_caja2', nombre: 'Caja 2', rol: 'caja', pin: '2222', activo: true, email: '' }
      ],
      categorias: CAT.categorias.slice(),
      proveedores: CAT.proveedores.map(function (v) { return { id: v[0], nombre: v[1], contacto: v[2], telefono: v[3], email: v[4], rubro: v[5], activo: true }; }),
      productos: [], ventas: [], turnos: [], movCaja: [], movStock: [], compras: [], asistencias: [], auditoria: [],
      deudores: [], pagosDeuda: [], avisosDeuda: [],
      /* Tienda web */
      pedidos: [],
      zonas: ZONAS.map(function (z, i) { return { id: 'z' + (i + 1), nombre: z[0], costo: z[1] * 100, minimo: z[2] * 100, gratisDesde: z[3] * 100, lat: z[4], lng: z[5], activa: true }; }),
      banners: BANNERS.map(function (b) { var o = {}; for (var k in b) o[k] = b[k]; return o; }),
      config: { pausada: false, sonido: true, cadetes: ['Reparto 1', 'Reparto 2'] },   // PENDIENTE: quiénes reparten
      contador: { venta: 0, compra: 0, pedido: 1000 }
    };
  }

  // Modo conectado: arranca sin nada; todo lo trae el servidor
  function estadoVacio() {
    var e = nuevoEstado();
    e.usuarios = []; e.zonas = []; e.banners = []; e.config.cadetes = []; e.clientesWeb = []; e.categorias = []; e.proveedores = []; e.outbox = []; e.rechazadas = []; e.mensual = []; e.sinCargar = []; e.codigosCola = []; e.ultAct = null; e.offline = false;
    return e;
  }

  /* ---------- siembra de datos de muestra ---------- */
  function sembrar() {
    var rnd = mulberry32(20261116);
    var E = nuevoEstado();
    var ahora = Date.now(), hoy0 = inicioDia(ahora);

    // Productos
    CATALOGO.forEach(function (c, i) {
      var kg = c[2] === 'kg';
      var p = {
        id: 'p' + pad(i + 1, 3), codigo: kg ? '' : (c[12] || ean13('773' + pad(100000000 + i * 7919, 9))), plu: c[8] || '',
        nombre: c[1], cat: c[0], unidad: c[2], costo: c[3] * 100, precio: c[4] * 100, iva: c[5],
        minimo: c[6], prov: c[7], activo: true, stock: 0, foto: 'img/productos/p' + pad(i + 1, 3) + '.webp',
        mascota: c[9] || '', destacado: !!c[10], oferta: (c[11] || 0) * 100
      };
      var f = 1.2 + rnd() * 3.2; p.stock = kg ? Math.round(c[6] * f * 1000) / 1000 : Math.round(c[6] * f);
      E.productos.push(p);
    });
    // Algunos productos por debajo del mínimo, para mostrar las alertas
    ['Friskies Active perro 4 kg', 'Dentastix x28', 'Catsan Natural 5 L', 'Alimento gato suelto', 'Bolsitas para paseo x80', 'Dreamies salmón 60 g'].forEach(function (n, i) {
      var p = E.productos.filter(function (x) { return x.nombre === n; })[0];
      if (p) p.stock = p.unidad === 'kg' ? Math.round(p.minimo * (0.3 + i * 0.1) * 1000) / 1000 : Math.max(0, Math.round(p.minimo * (0.25 + i * 0.08)));
    });
    var sinStock = E.productos.filter(function (x) { return x.nombre === 'Bozal de nailon'; })[0]; if (sinStock) sinStock.stock = 0;

    var pesos = E.productos.map(function (p) { return (p.unidad === 'kg' ? 4 : 1) * (p.destacado ? 1.8 : 1) / Math.sqrt(p.precio); });
    var sumaPesos = pesos.reduce(function (a, b) { return a + b; }, 0);
    function elegirProducto() { var r = rnd() * sumaPesos, i = 0; while (i < pesos.length - 1 && r > pesos[i]) { r -= pesos[i]; i++; } return E.productos[i]; }

    var cajeros = { par: E.usuarios[1], impar: E.usuarios[2] };
    var duena = E.usuarios[0];
    var factorDia = [1.25, .8, .85, .9, 1, 1.15, 1.3]; // dom, lun, mar, mié, jue, vie, sáb

    for (var d = 29; d >= 0; d--) {
      var dia0 = hoy0 - d * DIA, dow = new Date(dia0).getDay();
      var turnos = [{ n: 'mañana', h0: 9, h1: 14.5 }, { n: 'tarde', h0: 14.5, h1: 20 }];
      turnos.forEach(function (tn, ti) {
        var apertura = dia0 + tn.h0 * HORA - r2(rnd() * 8) * 60000;
        var cierre = dia0 + tn.h1 * HORA + r2(rnd() * 12) * 60000;
        if (d === 0) { if (apertura > ahora - HORA) return; cierre = Math.min(cierre, ahora - 15 * 60000); }
        var cajero = ((dow + ti) % 2) ? cajeros.impar : cajeros.par;
        var base = 200000 + r2(rnd() * 6) * 10000; // $ 2.000 a $ 2.500
        var turno = { id: uid('t'), apertura: apertura, base: base, turno: tn.n, abrioId: cajero.id, abrio: cajero.nombre, cierre: cierre, esperado: 0, contado: 0, cerroId: cajero.id, cerro: cajero.nombre };
        var cant = r2((tn.h1 - tn.h0) * 2.6 * factorDia[dow] * (.8 + rnd() * .4));
        var tiempos = []; for (var k = 0; k < cant; k++) tiempos.push(apertura + 6 * 60000 + rnd() * (cierre - apertura - 12 * 60000));
        tiempos.sort(function (a, b) { return a - b; });
        var efectivo = 0;
        tiempos.forEach(function (ts) {
          var n = 1 + Math.floor(rnd() * rnd() * 4), items = [], vistos = {}, total = 0;
          for (var j = 0; j < n; j++) {
            var p = elegirProducto(); if (vistos[p.id]) continue; vistos[p.id] = 1;
            var c = p.unidad === 'kg' ? (1 + Math.floor(rnd() * 8)) / 2 : (rnd() < .86 ? 1 : 2);
            var pu = precioDe(p), s = aPesos(pu * c); total += s;
            items.push({ p: p.id, n: p.nombre, c: c, u: pu, s: s, iva: p.iva, k: p.costo });
          }
          if (!items.length) return;
          E.contador.venta++;
          var rr = rnd(), pagos, recibido = 0, vuelto = 0;
          if (rr < .46) { var paso = total > 150000 ? 50000 : total > 50000 ? 10000 : 5000; recibido = Math.ceil(total / paso) * paso + (rnd() < .3 ? paso : 0); if (rnd() < .3) recibido = total; vuelto = recibido - total; pagos = [{ m: 'efectivo', monto: total }]; }
          else if (rr < .76) pagos = [{ m: 'debito', monto: total }];
          else if (rr < .87) pagos = [{ m: 'credito', monto: total }];
          else pagos = [{ m: 'debito', monto: total }];
          var v = { id: uid('v'), num: E.contador.venta, ts: ts, turno: turno.id, cajeroId: cajero.id, cajero: cajero.nombre, items: items, total: total, pagos: pagos, recibido: recibido, vuelto: vuelto, estado: 'ok', sync: true };
          if (rnd() < .012 && d > 0) { v.estado = 'anulada'; v.anuladaPor = duena.nombre; v.motivo = 'Error de cobro'; }
          E.ventas.push(v);
          if (v.estado === 'ok') pagos.forEach(function (pg) { if (pg.m === 'efectivo') efectivo += pg.monto; });
        });
        // Retiros de la jornada
        var egresos = 0;
        if (rnd() < .6) { var m = (3 + r2(rnd() * 6)) * 100000; if (base + efectivo - egresos - m >= 0) { egresos += m; E.movCaja.push({ id: uid('m'), turno: turno.id, ts: apertura + (cierre - apertura) * .7, concepto: 'Retiro para administración', monto: -m, usuario: cajero.nombre }); } }
        if (rnd() < .3) { var m2 = (4 + r2(rnd() * 8)) * 5000; if (base + efectivo - egresos - m2 >= 0) { egresos += m2; E.movCaja.push({ id: uid('m'), turno: turno.id, ts: apertura + (cierre - apertura) * .4, concepto: 'Pago de reparto', monto: -m2, usuario: cajero.nombre }); } }
        turno.esperado = base + efectivo - egresos;
        var dif = rnd() < .68 ? 0 : r2((rnd() * 70 - 45) / 5) * 500;
        turno.contado = turno.esperado + dif;
        if (d === 0 && false) turno.cierre = null;
        E.turnos.push(turno);
        // Asistencia del turno
        E.asistencias.push({ id: uid('a'), usuarioId: cajero.id, nombre: cajero.nombre, entrada: apertura - r2(rnd() * 9) * 60000, salida: cierre + r2(rnd() * 14) * 60000 });
      });
      if (dow !== 0 && (d > 0 || ahora - (hoy0 + 8 * HORA) > 4 * HORA)) {
        var salida = d === 0 ? (ahora < dia0 + 15 * HORA ? null : dia0 + 14 * HORA + r2(rnd() * 30) * 60000) : dia0 + (13.5 + rnd() * 5) * HORA;
        E.asistencias.push({ id: uid('a'), usuarioId: duena.id, nombre: duena.nombre, entrada: dia0 + (7.6 + rnd() * .5) * HORA, salida: salida });
      }
    }
    sembrarPedidos(E, rnd, ahora, hoy0);
    E.ventas.sort(function (a, b) { return a.ts - b.ts; });
    var tot30 = E.ventas.reduce(function (a, v) { return a + (v.estado === 'ok' ? v.total : 0); }, 0), tk30 = E.ventas.filter(function (v) { return v.estado === 'ok'; }).length || 1;
    E.mensual = []; // últimos 12 meses completos, resumidos
    for (var mm = 12; mm >= 1; mm--) {
      var fm = new Date(); fm.setDate(1); fm.setHours(0, 0, 0, 0); fm.setMonth(fm.getMonth() - mm);
      var crec = .72 + .28 * ((12 - mm) / 11), est = [1.04, .9, .95, .97, 1, .96, .94, .97, 1, 1.02, 1.05, 1.18][fm.getMonth()];
      var tm = Math.round(tot30 * crec * est * (.94 + rnd() * .12));
      E.mensual.push({ ts: fm.getTime(), total: tm, margen: Math.round(tm * (.27 + rnd() * .04)), tickets: Math.round(tk30 * crec * est) });
    }
    E.contador.venta = E.ventas.length; E.ventas.forEach(function (v, i) { v.num = i + 1; });

    // Compras de muestra
    function compra(dias, prov, items, recibida, pagada) {
      E.contador.compra++;
      var its = items.map(function (it) { var p = E.productos.filter(function (x) { return x.nombre === it[0]; })[0]; return { p: p.id, n: p.nombre, c: it[1], k: p.costo }; });
      var total = its.reduce(function (a, i) { return a + r2(i.c * i.k); }, 0);
      var ts = hoy0 - dias * DIA + 10 * HORA;
      var c = { id: uid('c'), num: E.contador.compra, ts: ts, prov: prov, items: its, total: total, recibida: recibida, recibidaTs: recibida ? ts + DIA : null, pagada: pagada, nota: '' };
      E.compras.push(c);
      if (recibida) its.forEach(function (i) { E.movStock.push({ id: uid('s'), ts: c.recibidaTs, p: i.p, n: i.n, cant: i.c, tipo: 'compra', ref: 'Compra C-' + pad(c.num, 4), usuario: 'Administración' }); });
    }
    compra(12, 'v1', [['Friskies Active perro 4 kg', 12], ['Alimento perro suelto', 45], ['Whiskas gato adulto 800 g', 24]], true, true);
    compra(9, 'v2', [['Catsan Natural 5 L', 18], ['Toallitas húmedas x60', 12]], true, true);
    compra(7, 'v3', [['Peluches con cuerda', 12], ['Pelota de goma', 24], ['Cama redonda rosa', 4]], true, true);
    compra(4, 'v1', [['Dentastix x28', 18], ['Dreamies salmón 60 g', 24], ['Sheba Classics 85 g', 48]], true, false);
    compra(1, 'v1', [['Friskies Active perro 4 kg', 12], ['Alimento gato suelto', 30], ['Dentastix x28', 18]], false, false);
    // Ajustes
    [['Alimento perro suelto', -0.8, 'Bolsa rota'], ['Pelota de goma', -2, 'Falla de fábrica'], ['Bozal de nailon', -1, 'Costura rota']].forEach(function (a, i) {
      var p = E.productos.filter(function (x) { return x.nombre === a[0]; })[0];
      E.movStock.push({ id: uid('s'), ts: hoy0 - (5 - i) * DIA + 17 * HORA, p: p.id, n: p.nombre, cant: a[1], tipo: 'ajuste', ref: a[2], usuario: 'Administración' });
    });
    E.movStock.sort(function (a, b) { return a.ts - b.ts; });

    // Auditoría de muestra
    [[28, 'Administración', 'Creó la cuenta de administración'], [9, 'Administración', 'Cambió el precio de Dentastix x28: $ 560 → $ 590'],
     [4, 'Administración', 'Cambió el precio de Catsan Natural 5 L: $ 455 → $ 480'], [2, 'Administración', 'Registró la compra C-0005 a ' + CAT.proveedores[0][1]], [1, 'Caja 1', 'Abrió la caja del turno mañana con $ 2.500']
    ].forEach(function (a) { E.auditoria.push({ id: uid('x'), ts: hoy0 - a[0] * DIA + 9 * HORA, usuario: a[1], accion: a[2] }); });
    E_sembrando = null; return E;
  }
  /* Pedidos de la web de los últimos 14 días, más algunos recién entrados para ver el tablero en marcha. Nombres inventados. */
  function sembrarPedidos(E, rnd, ahora, hoy0) {
    var NOM = ['Lucía', 'Martín', 'Camila', 'Joaquín', 'Florencia', 'Matías', 'Sofía', 'Agustín', 'Carolina', 'Diego', 'Natalia', 'Gonzalo', 'Paula', 'Federico'], APE = ['Rodríguez', 'Pereira', 'González', 'Silva', 'Martínez', 'Cabrera', 'Fernández', 'Núñez', 'Píriz', 'Acosta', 'Olivera'];
    var CALLES = ['Av. a la Playa', 'Av. Calcagno', 'Buenos Aires', 'Los Pinos', 'Las Acacias', 'Río de Janeiro', 'Montevideo', 'La Paz'], REFS = ['', '', '', 'Tocar timbre dos veces', 'Portón negro', 'Hay perro, llamar al llegar', 'Casa de rejas verdes'];
    var MIN = 60000; E_sembrando = E;
    for (var d = 13; d >= 0; d--) {
      var cuantos = 2 + Math.floor(rnd() * 4) + (d === 0 ? 3 : 0);
      for (var k = 0; k < cuantos; k++) {
        var fresco = d === 0 && k < 5, ts = fresco ? ahora - [1, 5, 14, 33, 41][k] * MIN : hoy0 - d * DIA + (9 + rnd() * 11) * HORA;
        if (d === 0 && !fresco && ts > ahora - 130 * MIN) continue;
        var ci = Math.floor(rnd() * 22), z = E.zonas[Math.floor(rnd() * rnd() * E.zonas.length)], dir = CALLES[ci % CALLES.length] + ' ' + (100 + (ci * 37) % 1900), items = [], vistos = {}, n = 1 + Math.floor(rnd() * 4), sub = 0;
        for (var j = 0; j < n || (sub < z.minimo && j < 20); j++) {
          var p = E.productos[Math.floor(rnd() * E.productos.length)]; if (vistos[p.id]) continue; vistos[p.id] = 1;
          var c = p.unidad === 'kg' ? 1 + Math.floor(rnd() * 5) : (rnd() < .8 ? 1 : 2), pu = precioDe(p), s = aPesos(pu * c); sub += s;
          items.push({ id: p.id, nombre: p.nombre, unidad: p.unidad, cant: c, precio: pu, subtotal: s });
        }
        var env = sub >= z.gratisDesde ? 0 : z.costo, u = ubicar(z, dir), edad = (ahora - ts) / MIN;
        var ped = { id: uid('ped') + d + k, num: 0, ts: ts, cliente: { nombre: NOM[ci % NOM.length] + ' ' + APE[(ci * 5) % APE.length], tel: '099' + pad(100000 + ci * 137, 6), direccion: dir, referencia: REFS[Math.floor(rnd() * REFS.length)], zona: z.id, zonaNombre: z.nombre, lat: u.lat, lng: u.lng },
          items: items, subtotal: sub, envio: env, total: sub + env, pago: { medio: 'mercadopago', estado: 'pagado' }, estado: 'entregado', historial: [{ estado: 'nuevo', ts: ts, quien: 'Cliente' }] };
        if (d > 0 && rnd() < .05) ped.estado = 'cancelado'; else if (edad < 8) ped.estado = 'nuevo'; else if (edad < 30) ped.estado = 'preparando'; else if (edad < 60) ped.estado = 'en_camino';
        var viaje = trayecto(LOCAL, ped.cliente).min, prep = ped.estado === 'preparando' ? Math.floor(edad) + 8 : ped.estado === 'en_camino' ? Math.floor(edad) - 6 : 15 + 5 * Math.floor(rnd() * 3);
        if (ped.estado === 'cancelado') ped.historial.push({ estado: 'cancelado', ts: ts + 6 * MIN, quien: 'Administración', motivo: 'No tenemos algún producto' });
        else if (ped.estado !== 'nuevo') { ped.prep = prep; ped.aceptado = ts + 2 * MIN; ped.historial.push({ estado: 'preparando', ts: ts + 2 * MIN, quien: 'Administración' }); }
        if (ped.estado === 'en_camino' || ped.estado === 'entregado') { ped.cadete = E.config.cadetes[Math.floor(rnd() * 2)]; ped.historial.push({ estado: 'en_camino', ts: ts + (2 + prep) * MIN, quien: 'Administración', cadete: ped.cadete }); }
        if (ped.estado === 'entregado') ped.historial.push({ estado: 'entregado', ts: ts + (2 + prep + viaje) * MIN, quien: 'Administración' });
        E.pedidos.push(ped);
      }
    }
    E.pedidos.sort(function (a, b) { return a.ts - b.ts; });
    E.pedidos.forEach(function (p, i) {
      p.num = 1001 + i; var v = ventaDePedido(p); p.venta = v.id; v.id = p.venta = 'vw' + p.num;
      if (p.estado === 'cancelado') { v.estado = 'anulada'; v.anuladaPor = 'Administración'; v.motivo = 'Pedido web cancelado'; }
      E.ventas.push(v);
    });
    E.contador.pedido = 1000 + E.pedidos.length;
  }

  /* ---------- estado ---------- */
  var E = null;
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (e) { /* sin almacenamiento: sigue en memoria */ } }
  function cargar() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) {
        var o = JSON.parse(s);
        if (o && o.version === 2) {
          return o;
        }
      }
    } catch (e) { }
    return null;
  }
  function iniciar() {
    E = cargar();
    if (!E) { E = NUBE ? estadoVacio() : sembrar(); guardar(); }
    E.sinCargar = E.sinCargar || []; E.codigosCola = E.codigosCola || [];
    E.deudores = E.deudores || []; E.pagosDeuda = E.pagosDeuda || []; E.avisosDeuda = E.avisosDeuda || [];
    E.pedidos = E.pedidos || []; E.zonas = E.zonas || []; E.banners = E.banners || []; E.config = E.config || { pausada: false, sonido: true, cadetes: [] };
    if (NUBE) { E.offline = false; E.outbox = E.outbox || []; E.rechazadas = E.rechazadas || []; }
    LE.estado = E;
    /* Demo: si la caja (otra pestaña o ventana del mismo navegador) guarda algo, este panel lo toma al instante y se redibuja */
    if (!NUBE) window.addEventListener('storage', function (ev) {
      if (ev.key !== KEY || !ev.newValue) return;
      var n = cargar(); if (!n) return;
      n.sinCargar = n.sinCargar || []; n.codigosCola = n.codigosCola || []; E = n; LE.estado = n;
      try { document.dispatchEvent(new CustomEvent('le:datos')); } catch (e) { }
    });
    return E;
  }

  function yo() {
    if (NUBE) { try { var pf = JSON.parse(localStorage.getItem(KEY_PERFIL)); return pf && pf.activo ? pf : null; } catch (e) { return null; } }
    try { var id = localStorage.getItem(KEY_SESION); if (!id) return null; var u = E.usuarios.filter(function (x) { return x.id === id && x.activo; })[0]; return u || null; } catch (e) { return null; } }
  function exigir() { var roles = [].slice.call(arguments), u = yo(); if (!u || roles.indexOf(u.rol) < 0) throw new Error('No tenés permiso para hacer esto.'); return u; }
  function anotar(accion, nombre) { var u = yo(); E.auditoria.push({ id: uid('x'), ts: Date.now(), usuario: nombre || (u ? u.nombre : 'Sistema'), accion: String(accion).slice(0, 300) }); }
  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function turnoAbierto() { for (var i = E.turnos.length - 1; i >= 0; i--) if (!E.turnos[i].cierre) return E.turnos[i]; return null; }
  function turnoNombre() { var d = new Date(); return d.getHours() + d.getMinutes() / 60 < 14.5 ? 'mañana' : 'tarde'; }
  /* Aviso de WhatsApp cuando el saldo cruza el 80 % del límite o el límite (en modo conectado lo crea el servidor) */
  function avisarDeudor(d, antes, despues) {
    if (NUBE || !d.limite) return;
    var tipo = (antes < d.limite && despues >= d.limite) ? 'limite' : (antes * 10 < d.limite * 8 && despues * 10 >= d.limite * 8) ? 'cerca' : null; if (!tipo) return;
    var neg = E.negocio.nombre, msg = 'Hola ' + d.nombre + ', te escribimos de ' + neg + '. Tu cuenta está en ' + fmt.din(despues) + (tipo === 'limite' ? ' y llegó al límite de ' + fmt.din(d.limite) + '. Pasá a abonar cuando puedas para seguir comprando a cuenta. ¡Gracias!' : ' y te estás acercando a tu límite de ' + fmt.din(d.limite) + '. Pasá a abonar cuando puedas. ¡Gracias!');
    E.avisosDeuda.push({ id: uid('a'), deudor: d.id, tipo: tipo, mensaje: msg, telefono: d.telefono, ts: Date.now(), estado: String(d.telefono || '').trim() ? 'pendiente' : 'error', detalle: String(d.telefono || '').trim() ? '' : 'El deudor no tiene teléfono cargado' });
  }
  function movStock(p, cant, tipo, ref, quien) { p.stock = Math.round((p.stock + cant) * 1000) / 1000; var u = yo(); E.movStock.push({ id: uid('s'), ts: Date.now(), p: p.id, n: p.nombre, cant: cant, tipo: tipo, ref: ref || '', usuario: quien || (u ? u.nombre : 'Sistema') }); }

  /* ---------- API ---------- */
  var LE = {
    estado: null, nubeActiva: NUBE, KEY_PERFIL: KEY_PERFIL, fmt: fmt, MEDIOS: MEDIOS, precioDe: precioDe, ean13: ean13, eanValido: eanValido, uid: uid, inicioDia: inicioDia, pad: pad,
    init: iniciar,
    /* Lo que necesita js/web.js (tienda y pedidos) */
    interno: { guardar: guardar, exigir: exigir, uid: uid, porId: porId, aPesos: aPesos, movStock: movStock, anotar: anotar, ventaDePedido: ventaDePedido, ubicar: ubicar, trayecto: trayecto, distKm: distKm, LOCAL: LOCAL, recargar: function () { if (NUBE) return E; var n = cargar(); if (n) { E = n; LE.estado = n; } return E; } },
    reset: function () { if (NUBE) return; E = sembrar(); LE.estado = E; guardar(); try { localStorage.removeItem(KEY_SESION); } catch (e) { } },
    guardar: guardar,
    red: { get offline() { return !!E.offline; }, set offline(v) { E.offline = !!v; guardar(); } },

    /* Sesión */
    usuario: function () { return yo(); },
    usuarios: function () { return E.usuarios; },
    entrar: function (id, pin) {
      var u = porId(E.usuarios, id);
      if (!u || !u.activo) return { ok: false, error: 'Esta cuenta no está activa.' };
      if (String(pin) !== u.pin) return { ok: false, error: 'PIN incorrecto.' };
      try { localStorage.setItem(KEY_SESION, id); } catch (e) { }
      return { ok: true, usuario: u };
    },
    salir: function () { try { localStorage.removeItem(KEY_SESION); } catch (e) { } },
    exigir: exigir,
    anotar: function (a) { anotar(a); guardar(); },
    negocio: function () { return E.negocio; },
    guardarNegocio: function (d) {
      exigir('admin'); var n = E.negocio;
      ['nombre', 'rubro', 'direccion', 'barrio', 'horario', 'telefono', 'whatsapp', 'instagram', 'rut', 'pie', 'regimen'].forEach(function (k) { if (d[k] != null) n[k] = String(d[k]).slice(0, 120); });
      if (d.medios) n.medios = d.medios; if (d.balanza) n.balanza = d.balanza;
      anotar('Cambió los ajustes del negocio'); guardar();
    },

    /* Productos */
    categorias: function () { return E.categorias; },
    productos: function (soloActivos) { return soloActivos ? E.productos.filter(function (p) { return p.activo; }) : E.productos; },
    producto: function (id) { return porId(E.productos, id); },
    proveedor: function (id) { return porId(E.proveedores, id); },
    buscar: function (q) {
      q = String(q || '').trim().toLowerCase(); if (!q) return [];
      var sin = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
      var qq = sin(q);
      return E.productos.filter(function (p) { return p.activo && (sin(p.nombre).indexOf(qq) >= 0 || p.codigo.indexOf(q) === 0 || (p.plu && p.plu.indexOf(q) === 0)); });
    },
    /* Lo que "escribe" el lector: EAN-13, código de balanza o PLU */
    escaneo: function (texto) {
      var t = String(texto || '').trim(); if (!t) return { tipo: 'vacio' };
      var b = E.negocio.balanza, pre = b.prefijo;
      if (/^\d{13}$/.test(t) && t.indexOf(pre) === 0 && eanValido(t)) {
        var plu = t.slice(2, 7), valor = parseInt(t.slice(7, 12), 10);
        var p = E.productos.filter(function (x) { return x.plu === plu; })[0];
        if (!p) return { tipo: 'desconocido', texto: t, motivo: 'Código de balanza sin producto (PLU ' + plu + ')' };
        if (!p.activo) return { tipo: 'baja', producto: p };
        var cant = b.modo === 'peso' ? valor / 1000 : (valor / precioDe(p));
        return { tipo: 'balanza', producto: p, cant: Math.round(cant * 1000) / 1000, total: b.modo === 'precio' ? valor : null };
      }
      var q = E.productos.filter(function (x) { return x.codigo && x.codigo === t; })[0];
      if (q) return q.activo ? { tipo: 'producto', producto: q } : { tipo: 'baja', producto: q };
      return { tipo: 'desconocido', texto: t, motivo: 'Código no encontrado' };
    },
    codigoBalanza: function (p, kg) { var b = E.negocio.balanza; return ean13(b.prefijo + p.plu + pad(Math.round(kg * 1000), 5)); },
    guardarProducto: function (d) {
      var u0 = exigir('admin', 'caja');
      if (u0.rol === 'caja') {   // la caja cambia el precio y el mínimo de un producto que ya existe; lo demás es de administración
        var q = d.id ? porId(E.productos, d.id) : null; if (!q) throw new Error('Solo administración crea productos.');
        var pr = aPesos(+d.precio); if (!(pr > 0)) throw new Error('El precio tiene que ser mayor que cero.');
        if (q.precio !== pr) anotar('Cambió el precio de ' + q.nombre + ': ' + fmt.din(q.precio) + ' → ' + fmt.din(pr)); else anotar('Cambió el mínimo de ' + q.nombre);
        q.precio = pr; if (d.minimo != null) q.minimo = Math.max(0, +d.minimo || 0); guardar(); return q;
      }
      var nombre = String(d.nombre || '').trim(); if (nombre.length < 2) throw new Error('Escribí el nombre del producto.');
      if (nombre.length > 28) throw new Error('El nombre no puede pasar de 28 letras (para que entre en el ticket).');
      var precio = aPesos(+d.precio), costo = aPesos(+d.costo || 0);
      if (!(precio > 0)) throw new Error('El precio tiene que ser mayor que cero.');
      var cod = String(d.codigo || '').trim();
      if (d.unidad === 'u' && cod && !/^\d{8,14}$/.test(cod)) throw new Error('El código de barras tiene que tener entre 8 y 14 números.');
      if (cod) { var dup = E.productos.filter(function (x) { return x.codigo === cod && x.id !== d.id; })[0]; if (dup) throw new Error('Ese código ya lo tiene "' + dup.nombre + '".'); }
      var plu = String(d.plu || '').trim();
      if (d.unidad === 'kg') { if (!/^\d{5}$/.test(plu)) throw new Error('El PLU de balanza son 5 números.'); var d2 = E.productos.filter(function (x) { return x.plu === plu && x.id !== d.id; })[0]; if (d2) throw new Error('Ese PLU ya lo tiene "' + d2.nombre + '".'); }
      var p = d.id ? porId(E.productos, d.id) : null;
      if (p) {
        if (p.precio !== precio) anotar('Cambió el precio de ' + p.nombre + ': ' + fmt.din(p.precio) + ' → ' + fmt.din(precio));
        else anotar('Editó el producto ' + p.nombre);
      } else { p = { id: 'p' + pad(E.productos.length + 1, 3) + Date.now().toString(36).slice(-3), stock: 0, activo: true, foto: '' }; E.productos.push(p); anotar('Creó el producto ' + nombre); }
      p.nombre = nombre; p.cat = d.cat; p.unidad = d.unidad; p.codigo = d.unidad === 'kg' ? '' : cod; p.plu = d.unidad === 'kg' ? plu : '';
      p.precio = precio; p.costo = costo; p.iva = +d.iva; p.minimo = +d.minimo || 0; p.prov = d.prov || '';
      if (d.mascota != null) p.mascota = d.mascota; if (d.destacado != null) p.destacado = !!d.destacado;
      if (d.oferta != null) { var of = aPesos(+d.oferta || 0); if (of && of >= precio) throw new Error('El precio de oferta tiene que ser menor que el precio normal.'); p.oferta = Math.max(0, of); }
      if (d.stockInicial != null && !d.id) p.stock = +d.stockInicial || 0;
      if (p.codigo) E.sinCargar = (E.sinCargar || []).filter(function (x) { return x.codigo !== p.codigo; });
      guardar(); return p;
    },
    /* Códigos escaneados en la caja que no están cargados: se anotan para que Administración los cargue. */
    registrarCodigo: function (codigo, ts) {
      var c = String(codigo || '').trim(); if (!/^\d{8,14}$/.test(c)) return null;
      if (E.productos.some(function (x) { return x.codigo === c; })) return null;
      var t = ts || Date.now(), u = (LE.usuario() || {}).nombre || '', f = E.sinCargar.filter(function (x) { return x.codigo === c; })[0];
      if (f) { f.veces++; f.ultima = Math.max(f.ultima, t); f.por = u; }
      else if (E.sinCargar.length < 500) { f = { codigo: c, veces: 1, primera: t, ultima: t, por: u }; E.sinCargar.push(f); }
      guardar(); return f || null;
    },
    codigosSinCargar: function () { exigir('admin'); return E.sinCargar.slice().sort(function (a, b) { return b.ultima - a.ultima; }); },
    descartarCodigo: function (codigo) { exigir('admin'); E.sinCargar = E.sinCargar.filter(function (x) { return x.codigo !== codigo; }); guardar(); },
    ajustarMinimo: function (id, minimo) {
      exigir('admin', 'caja'); var p = porId(E.productos, id), m = Math.round((+minimo || 0) * 1000) / 1000;
      if (!(m >= 0)) throw new Error('El mínimo no puede ser negativo.');
      if (m !== p.minimo) anotar('Cambió el mínimo de ' + p.nombre + ': ' + p.minimo + ' → ' + m);
      p.minimo = m; guardar(); return p;
    },
    activarProducto: function (id, activo) { exigir('admin'); var p = porId(E.productos, id); p.activo = !!activo; anotar((activo ? 'Reactivó ' : 'Dio de baja ') + p.nombre); guardar(); },

    /* Stock */
    ajustarStock: function (id, delta, motivo) {
      exigir('admin', 'caja'); var p = porId(E.productos, id); if (!p) throw new Error('Producto no encontrado.');
      delta = +delta; if (!delta) throw new Error('Escribí cuánto sumar o restar.'); if (!String(motivo || '').trim()) throw new Error('Escribí el motivo.');
      movStock(p, delta, 'ajuste', motivo); anotar('Ajustó el stock de ' + p.nombre + ' (' + (delta > 0 ? '+' : '') + fmt.cant(delta) + '): ' + motivo); guardar();
    },
    movimientosStock: function (limite) { return E.movStock.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, limite || 200); },
    /* Nivel de stock: 'cero' (no hay) · 'alerta' (menos que el mínimo) · 'ok' (el mínimo o más). Tener justo el mínimo está bien. */
    /* Medios que se muestran en los resúmenes del día: el QR solo si está habilitado en Ajustes o si hubo cobros con QR en ese período */
    mediosVista: function (porMedio) { var h = E.negocio.medios || {}; return Object.keys(MEDIOS).filter(function (m) { return m === 'web' ? !!(porMedio && porMedio.web > 0) : m !== 'qr' || h.qr || (porMedio && porMedio.qr > 0); }); },
    nivelStock: function (p) { return p.stock <= 0 ? 'cero' : p.stock < p.minimo ? 'alerta' : 'ok'; },
    stockBajo: function () { return E.productos.filter(function (p) { return p.activo && LE.nivelStock(p) !== 'ok'; }).sort(function (a, b) { return (a.stock / (a.minimo || 1)) - (b.stock / (b.minimo || 1)); }); },

    /* Proveedores y compras */
    proveedores: function () { return E.proveedores; },
    guardarProveedor: function (d) {
      exigir('admin'); var n = String(d.nombre || '').trim(); if (n.length < 2) throw new Error('Escribí el nombre del proveedor.');
      var v = d.id ? porId(E.proveedores, d.id) : null;
      if (!v) { v = { id: 'v' + (E.proveedores.length + 1) + Date.now().toString(36).slice(-3), activo: true }; E.proveedores.push(v); anotar('Creó el proveedor ' + n); } else anotar('Editó el proveedor ' + n);
      v.nombre = n; v.contacto = d.contacto || ''; v.telefono = d.telefono || ''; v.email = d.email || ''; v.rubro = d.rubro || ''; guardar(); return v;
    },
    compras: function () { return E.compras.slice().sort(function (a, b) { return b.ts - a.ts; }); },
    guardarCompra: function (d) {
      exigir('admin'); if (!d.prov) throw new Error('Elegí el proveedor.');
      var its = (d.items || []).filter(function (i) { return i.p && +i.c > 0; }).map(function (i) { var p = porId(E.productos, i.p); return { p: p.id, n: p.nombre, c: +i.c, k: Math.round(+i.k) }; });
      if (!its.length) throw new Error('Agregá al menos un producto.');
      E.contador.compra++; var total = its.reduce(function (a, i) { return a + r2(i.c * i.k); }, 0);
      var c = { id: uid('c'), num: E.contador.compra, ts: Date.now(), prov: d.prov, items: its, total: total, recibida: false, recibidaTs: null, pagada: false, nota: d.nota || '' };
      E.compras.push(c); anotar('Registró la compra C-' + pad(c.num, 4) + ' a ' + porId(E.proveedores, d.prov).nombre + ' por ' + fmt.din(total)); guardar(); return c;
    },
    recibirCompra: function (id) {
      exigir('admin'); var c = porId(E.compras, id); if (!c || c.recibida) throw new Error('Esta compra ya fue recibida.');
      c.items.forEach(function (i) { var p = porId(E.productos, i.p); if (p) { movStock(p, i.c, 'compra', 'Compra C-' + pad(c.num, 4)); if (i.k > 0 && p.costo !== i.k) p.costo = i.k; } });
      c.recibida = true; c.recibidaTs = Date.now(); anotar('Recibió la compra C-' + pad(c.num, 4) + ' (el stock subió)'); guardar();
    },
    pagarCompra: function (id) { exigir('admin'); var c = porId(E.compras, id); c.pagada = true; anotar('Marcó como paga la compra C-' + pad(c.num, 4)); guardar(); },

    /* Caja */
    turnoAbierto: turnoAbierto,
    turnos: function () { return E.turnos.slice().sort(function (a, b) { return b.apertura - a.apertura; }); },
    movimientosCaja: function (turnoId) { return E.movCaja.filter(function (m) { return m.turno === turnoId; }); },
    abrirCaja: function (base) {
      var u = exigir('admin', 'caja'); if (turnoAbierto()) throw new Error('Ya hay una caja abierta: primero cerrá la del turno anterior.');
      base = Math.round(+base); if (!(base >= 0)) throw new Error('Escribí con cuánto efectivo se abre.');
      var t = { id: uid('t'), apertura: Date.now(), base: base, turno: turnoNombre(), abrioId: u.id, abrio: u.nombre, cierre: null, esperado: null, contado: null, cerroId: null, cerro: null };
      E.turnos.push(t); anotar('Abrió la caja del turno ' + t.turno + ' con ' + fmt.din(base)); guardar(); return t;
    },
    egresoCaja: function (concepto, monto) {
      var u = exigir('admin', 'caja'), t = turnoAbierto(); if (!t) throw new Error('No hay una caja abierta.');
      monto = Math.round(+monto); concepto = String(concepto || '').trim();
      if (concepto.length < 2 || !(monto > 0)) throw new Error('Completá el concepto y el monto.');
      var disp = LE.efectivoEsperado(t); if (monto > disp) throw new Error('No hay tanto efectivo en la caja (hay ' + fmt.din(disp) + ').');
      E.movCaja.push({ id: uid('m'), turno: t.id, ts: Date.now(), concepto: concepto, monto: -monto, usuario: u.nombre });
      anotar('Retiró ' + fmt.din(monto) + ' de la caja: ' + concepto); guardar();
    },
    efectivoEsperado: function (t) {
      var ef = 0; E.ventas.forEach(function (v) { if (v.turno === t.id && v.estado === 'ok') v.pagos.forEach(function (p) { if (p.m === 'efectivo') ef += p.monto; }); });
      var eg = 0; E.movCaja.forEach(function (m) { if (m.turno === t.id) eg += m.monto; });
      var dp = 0; (E.pagosDeuda || []).forEach(function (g) { if (g.turno === t.id && g.medio === 'efectivo') dp += g.monto; });   // lo que pagaron los deudores en efectivo
      return t.base + ef + eg + dp;
    },
    resumenTurno: function (t) {
      var porMedio = cerosMedios(), n = 0, total = 0;
      var fiado = { tickets: 0, total: 0 };
      E.ventas.forEach(function (v) { if (v.turno === t.id && v.estado === 'ok') { if (v.fiado) { fiado.tickets++; fiado.total += v.total; return; } n++; total += v.total; v.pagos.forEach(function (p) { porMedio[p.m] += p.monto; }); } });
      var retiros = 0; E.movCaja.forEach(function (m) { if (m.turno === t.id) retiros += -m.monto; });
      var cobrosDeuda = { total: 0, porMedio: cerosMedios(), n: 0 };
      (E.pagosDeuda || []).forEach(function (g) { if (g.turno === t.id) { cobrosDeuda.total += g.monto; cobrosDeuda.n++; cobrosDeuda.porMedio[g.medio] += g.monto; } });
      return { tickets: n, total: total, porMedio: porMedio, retiros: retiros, fiado: fiado, cobrosDeuda: cobrosDeuda };
    },
    cerrarCaja: function (contado) {
      var u = exigir('admin', 'caja'), t = turnoAbierto(); if (!t) throw new Error('No hay una caja abierta.');
      contado = Math.round(+contado); if (!(contado >= 0)) throw new Error('Escribí cuánto efectivo contaste.');
      t.esperado = LE.efectivoEsperado(t); t.contado = contado; t.cierre = Date.now(); t.cerroId = u.id; t.cerro = u.nombre;
      var dif = contado - t.esperado;
      anotar('Cerró la caja del turno ' + t.turno + ': esperado ' + fmt.din(t.esperado) + ', contado ' + fmt.din(contado) + (dif ? ' (diferencia ' + fmt.din(dif, true) + ')' : ''));
      guardar(); return { esperado: t.esperado, contado: contado, diferencia: dif };
    },

    /* Ventas */
    pendientes: function () { return E.ventas.filter(function (v) { return v.sync === false; }); },
    sincronizar: function () {
      if (E.offline) throw new Error('Sin conexión: no se puede enviar todavía.');
      var p = LE.pendientes(); p.forEach(function (v) { v.sync = true; });
      if (p.length) { anotar('Se enviaron ' + p.length + ' ventas guardadas en la caja', 'Sistema'); guardar(); } return p.length;
    },
    crearVenta: function (d) {
      var u = exigir('admin', 'caja'), t = turnoAbierto(); if (!t) throw new Error('Abrí la caja antes de vender.');
      var ya = porId(E.ventas, d.id); if (ya) return ya; // idempotente: si se reintenta, no duplica
      if (!d.items || !d.items.length) throw new Error('El ticket está vacío.');
      var deu = d.deudor ? porId(E.deudores, d.deudor) : null;
      if (d.deudor && (!deu || !deu.activo)) throw new Error('Esa persona ya no está en la lista de deudores.');
      var items = d.items.map(function (i) {
        var p = porId(E.productos, i.p); if (!p || !p.activo) throw new Error('El producto "' + (i.n || '') + '" ya no está disponible.');
        var c = p.unidad === 'kg' ? Math.round(+i.c * 1000) / 1000 : Math.round(+i.c); if (!(c > 0)) throw new Error('Cantidad inválida en ' + p.nombre + '.');
        return { p: p.id, n: p.nombre, c: c, u: precioDe(p), s: aPesos(precioDe(p) * c), iva: p.iva, k: p.costo }; // el precio sale del servidor, no de la pantalla
      });
      var total = items.reduce(function (a, i) { return a + i.s; }, 0);
      if (deu && deu.limite > 0 && (deu.saldo || 0) + total > deu.limite && u.rol !== 'admin') throw new Error(deu.nombre + ' pasaría su límite de ' + fmt.din(deu.limite) + ' (debe ' + fmt.din(deu.saldo || 0) + ' y esta compra es de ' + fmt.din(total) + '). Avisale a administración.');
      var pagos = (d.pagos || []).map(function (p) { return { m: p.m, monto: Math.round(+p.monto) }; }).filter(function (p) { return p.monto > 0; });
      var pagado = pagos.reduce(function (a, p) { return a + p.monto; }, 0);
      if (deu && pagos.length) throw new Error('Una venta a cuenta no lleva pagos.');
      pagos.forEach(function (p) { if (!MEDIOS[p.m] || !E.negocio.medios[p.m]) throw new Error('Medio de pago no habilitado.'); });
      var ef = pagos.filter(function (p) { return p.m === 'efectivo'; }).reduce(function (a, p) { return a + p.monto; }, 0);
      if (!deu && pagado < total) throw new Error('Falta cobrar ' + fmt.din(total - pagado) + '.');
      if (!deu && pagado > total) throw new Error('El cobro no coincide con el total.');
      // El efectivo recibido puede ser más que lo cobrado en efectivo: la diferencia es el vuelto
      var recibido = ef ? Math.round(+d.recibido || ef) : 0;
      if (ef && recibido < ef) throw new Error('El efectivo recibido es menor al cobrado.');
      var vuelto = ef ? recibido - ef : 0;
      E.contador.venta++;
      var v = { id: d.id || uid('v'), num: E.contador.venta, ts: Date.now(), turno: t.id, cajeroId: u.id, cajero: u.nombre, items: items, total: total, pagos: pagos, recibido: recibido, vuelto: vuelto, estado: 'ok', sync: !E.offline };
      if (deu) { v.fiado = true; v.deudor = deu.id; v.deudorNombre = deu.nombre; }
      E.ventas.push(v);
      if (deu) { var antes = deu.saldo || 0; deu.saldo = antes + total; avisarDeudor(deu, antes, deu.saldo); anotar('Fió ' + fmt.din(total) + ' a ' + deu.nombre + ' (ticket ' + fmt.num(v.num) + ')' + (deu.limite > 0 && deu.saldo > deu.limite ? ' por encima de su límite' : '')); }
      items.forEach(function (i) { movStock(porId(E.productos, i.p), -i.c, 'venta', 'Ticket ' + fmt.num(v.num)); });
      guardar(); return v;
    },
    /* ---------- Deudores (compras a cuenta) ---------- */
    deudores: function (todos) { return E.deudores.filter(function (d) { return todos || d.activo; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); }); },
    deudor: function (id) { return porId(E.deudores, id); },
    /* 'ok' · 'cerca' (usó el 80 % del límite) · 'limite' (llegó al límite). Límite 0 = sin límite. */
    nivelDeudor: function (d, saldo) { var s = saldo == null ? (d.saldo || 0) : saldo; if (!d.limite) return 'ok'; return s >= d.limite ? 'limite' : s * 10 >= d.limite * 8 ? 'cerca' : 'ok'; },
    totalDeudas: function () { return E.deudores.reduce(function (a, d) { return a + Math.max(0, d.saldo || 0); }, 0); },
    fiadoDelDia: function (ts) { var d0 = inicioDia(ts || Date.now()), r = { total: 0, tickets: 0 }; E.ventas.forEach(function (v) { if (v.fiado && v.estado === 'ok' && inicioDia(v.ts) === d0) { r.total += v.total; r.tickets++; } }); return r; },
    /* Solo administración da de alta o cambia deudores (la caja los elige para fiar, nada más). Nadie los borra: se dan de baja. */
    guardarDeudor: function (d) {
      var u = exigir('admin'), admin = true;
      var nombre = String(d.nombre || '').trim(); if (nombre.length < 2) throw new Error('Escribí el nombre.');
      var tel = String(d.telefono || '').trim(); if (!/^[0-9 +()-]{0,30}$/.test(tel)) throw new Error('El teléfono solo puede llevar números.');
      var lim = Math.max(0, aPesos(+d.limite || 0)), x = d.id ? porId(E.deudores, d.id) : null;
      if (d.id && !x) throw new Error('Deudor no encontrado.');
      if (x) { x.nombre = nombre; x.telefono = tel; x.limite = lim; if (d.activo != null) x.activo = !!d.activo; anotar('Editó al deudor ' + nombre + ' (límite ' + fmt.din(lim) + (x.activo ? '' : ', dado de baja') + ')'); }
      else { x = { id: uid('d'), nombre: nombre, telefono: tel, limite: lim, activo: true, saldo: 0 }; E.deudores.push(x); anotar('Agregó al deudor ' + nombre); }
      guardar(); return x;
    },
    /* El pago de una deuda entra en la caja del turno abierto (el efectivo suma al efectivo esperado) */
    cobrarDeuda: function (d) {
      var u = exigir('admin', 'caja'), t = turnoAbierto(); if (!t) throw new Error('Abrí la caja para cobrar una deuda.');
      var x = porId(E.deudores, d.deudor); if (!x) throw new Error('Deudor no encontrado.');
      if (d.id && porId(E.pagosDeuda, d.id)) return porId(E.pagosDeuda, d.id);
      var medio = d.medio || 'efectivo', monto = Math.round(+d.monto);
      if (!MEDIOS[medio] || !E.negocio.medios[medio]) throw new Error('Medio de pago no habilitado.');
      if (!(monto > 0)) throw new Error('Escribí cuánto pagó.');
      if (monto > (x.saldo || 0)) throw new Error('La deuda es de ' + fmt.din(x.saldo || 0) + '.');
      var g = { id: d.id || uid('g'), deudor: x.id, turno: t.id, ts: Date.now(), monto: monto, medio: medio, usuario: u.nombre };
      E.pagosDeuda.push(g); x.saldo -= monto;
      anotar('Cobró ' + fmt.din(monto) + ' de la deuda de ' + x.nombre + ' (' + medio + ')'); guardar(); return g;
    },
    pagosDeudor: function (id) { return E.pagosDeuda.filter(function (g) { return g.deudor === id; }); },
    avisosDeuda: function () { return E.avisosDeuda.slice().sort(function (a, b) { return b.ts - a.ts; }); },
    marcarAviso: function (id, estado, detalle) { exigir('admin'); var a = porId(E.avisosDeuda, id); if (a) { a.estado = estado; a.detalle = detalle || ''; guardar(); } },
    anularVenta: function (id, motivo) {
      exigir('admin'); var v = porId(E.ventas, id); if (!v || v.estado !== 'ok') throw new Error('Esta venta ya está anulada.');
      if (v.pedido) throw new Error('Es un pedido de la web: cancelalo desde Pedidos web.');
      if (!String(motivo || '').trim()) throw new Error('Escribí el motivo de la anulación.');
      var t = porId(E.turnos, v.turno); if (t && t.cierre) { /* se anula igual: queda marcada para el próximo cierre */ }
      v.estado = 'anulada'; v.anuladaPor = yo().nombre; v.motivo = motivo;
      if (v.fiado) { var dd = porId(E.deudores, v.deudor); if (dd) dd.saldo = (dd.saldo || 0) - v.total; }
      v.items.forEach(function (i) { var p = porId(E.productos, i.p); if (p) movStock(p, i.c, 'anulacion', 'Anuló ticket ' + fmt.num(v.num)); });
      anotar('Anuló el ticket ' + fmt.num(v.num) + ' (' + fmt.din(v.total) + '): ' + motivo); guardar();
    },
    venta: function (id) { return porId(E.ventas, id); },
    ventas: function (desde, hasta) { return E.ventas.filter(function (v) { return v.ts >= desde && v.ts < hasta; }); },
    ultimaVenta: function () { for (var i = E.ventas.length - 1; i >= 0; i--) if (!E.ventas[i].web) return E.ventas[i]; return null; },

    /* Equipo */
    guardarUsuario: function (d) {
      var yo_ = exigir('admin'); var n = String(d.nombre || '').trim(); if (n.length < 2) throw new Error('Escribí el nombre.');
      if (!/^\d{4}$/.test(String(d.pin || ''))) throw new Error('El PIN son 4 números.');
      if (E.usuarios.some(function (x) { return x.pin === String(d.pin) && x.id !== d.id && x.activo; })) throw new Error('Ese PIN ya lo usa otra persona.');
      var u = d.id ? porId(E.usuarios, d.id) : null;
      if (u) {
        if (u.id === yo_.id && (u.rol !== d.rol || u.activo !== !!d.activo)) throw new Error('No podés cambiar tu propio rol ni desactivarte.');
        if (u.rol === 'admin' && (d.rol !== 'admin' || !d.activo) && E.usuarios.filter(function (x) { return x.rol === 'admin' && x.activo; }).length < 2) throw new Error('Tiene que quedar al menos una cuenta de administración activa.');
        if (u.rol !== d.rol || u.activo !== !!d.activo) anotar((d.activo && !u.activo ? 'Activó a ' : !d.activo && u.activo ? 'Desactivó a ' : 'Cambió el rol de ') + u.nombre + ' (' + d.rol + ')'); else anotar('Editó a ' + u.nombre);
      } else { u = { id: 'u_' + Date.now().toString(36) }; E.usuarios.push(u); anotar('Creó la cuenta de ' + n + ' (' + d.rol + ')'); }
      u.nombre = n; u.rol = d.rol; u.pin = String(d.pin); u.activo = !!d.activo; u.email = d.email || ''; guardar(); return u;
    },
    asistenciaAbierta: function (uid_) { for (var i = E.asistencias.length - 1; i >= 0; i--) { var a = E.asistencias[i]; if (a.usuarioId === uid_ && !a.salida) return a; } return null; },
    marcarAsistencia: function () {
      var u = exigir('admin', 'caja'), a = LE.asistenciaAbierta(u.id);
      if (a) { a.salida = Date.now(); anotar('Terminó la jornada'); guardar(); return { estado: 'salida', a: a }; }
      a = { id: uid('a'), usuarioId: u.id, nombre: u.nombre, entrada: Date.now(), salida: null }; E.asistencias.push(a); anotar('Empezó la jornada'); guardar(); return { estado: 'entrada', a: a };
    },
    asistencias: function (desde, hasta) { return E.asistencias.filter(function (a) { return a.entrada >= desde && a.entrada < hasta; }).sort(function (a, b) { return b.entrada - a.entrada; }); },
    auditoria: function (limite) { return E.auditoria.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, limite || 200); },

    mensual: function () { return E.mensual || []; },

    /* Reportes */
    reporte: function (desde, hasta) {
      var vs = LE.ventas(desde, hasta), R = { desde: desde, hasta: hasta, total: 0, tickets: 0, costo: 0, iva: 0, anuladas: 0, anuladasTotal: 0, porMedio: cerosMedios(), porCat: {}, porProd: {}, porCajero: {}, porDia: {}, porHora: [] };
      for (var h = 0; h < 24; h++) R.porHora.push({ total: 0, tickets: 0, margen: 0 });
      R.fiado = { total: 0, tickets: 0 }; R.envios = 0; R.local = { total: 0, tickets: 0 }; R.web = { total: 0, tickets: 0 };
      vs.forEach(function (v) {
        if (v.fiado) { if (v.estado === 'ok') { R.fiado.total += v.total; R.fiado.tickets++; } return; }   // a cuenta: descuenta stock, pero no es plata que entró
        if (v.estado !== 'ok') { R.anuladas++; R.anuladasTotal += v.total; return; }
        R.total += v.total; R.tickets++; R.envios += v.envio || 0; var canal = v.web ? R.web : R.local; canal.total += v.total; canal.tickets++;
        var costoV = v.items.reduce(function (a, i) { return a + r2(i.k * i.c); }, 0), margenV = v.total - (v.envio || 0) - costoV;   // el envío no es ganancia
        v.pagos.forEach(function (p) { R.porMedio[p.m] += p.monto; });
        var d0 = inicioDia(v.ts); (R.porDia[d0] = R.porDia[d0] || { dia: d0, total: 0, tickets: 0, margen: 0 }); R.porDia[d0].total += v.total; R.porDia[d0].tickets++; R.porDia[d0].margen += margenV;
        var hh = new Date(v.ts).getHours(); R.porHora[hh].total += v.total; R.porHora[hh].tickets++; R.porHora[hh].margen += margenV;
        var c = R.porCajero[v.cajero] = R.porCajero[v.cajero] || { nombre: v.cajero, total: 0, tickets: 0 }; c.total += v.total; c.tickets++;
        v.items.forEach(function (i) {
          var p = porId(E.productos, i.p), cat = p ? p.cat : 'Otros';
          R.costo += r2(i.k * i.c); R.iva += i.s - r2(i.s * 100 / (100 + i.iva));
          var pc = R.porCat[cat] = R.porCat[cat] || { nombre: cat, total: 0, costo: 0 }; pc.total += i.s; pc.costo += r2(i.k * i.c);
          var pp = R.porProd[i.p] = R.porProd[i.p] || { id: i.p, nombre: i.n, cat: cat, cant: 0, total: 0, costo: 0, unidad: p ? p.unidad : 'u' }; pp.cant += i.c; pp.total += i.s; pp.costo += r2(i.k * i.c);
        });
      });
      R.promedio = R.tickets ? Math.round(R.total / R.tickets) : 0; R.margen = R.total - R.envios - R.costo; R.ventas = vs;
      return R;
    }
  };

  window.LE = LE;
  iniciar();
})();
