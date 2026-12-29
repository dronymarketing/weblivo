/* ============================================================
   LA CUCHA — tienda (inicio, tienda, checkout, pedido)
   El encabezado, la barra inferior del celular, el carrito lateral y el pie se
   arman acá, una sola vez, para no repetirlos en cada HTML.
   ============================================================ */
(function () {
  'use strict';
  if (!window.LE || !LE.web) return;
  if (!LE.estado) LE.init();
  var A = LE.web;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = A.esc, pesos = A.pesos;
  var pagina = document.body.getAttribute('data-pagina') || '';
  if (pagina === 'tienda') { var mq = new URLSearchParams(location.search).get('m'); if (mq === 'perro' || mq === 'gato') pagina = mq; }   // marca la pestaña que corresponde
  var N = null;

  function ic(id, cls) { return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function ib(id) { return '<svg class="icon-brand" aria-hidden="true"><use href="#b-' + id + '"/></svg>'; }
  function qs() { var o = {}; new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); return o; }
  function url(cat) { return 'tienda.html?cat=' + encodeURIComponent(cat); }
  function cantTxt(p, n) { return p.unidad === 'kg' ? A.cant(n, 'kg') : String(n); }
  function precioTxt(p) { return pesos(A.precioDe(p)) + (p.unidad === 'kg' ? ' / kg' : ''); }
  function foco(el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }

  var ENVIOS = 'Envíos a Canelones y Montevideo';
  /* Lo que falta cargar en Ajustes (teléfono, WhatsApp, horario, Instagram) no se muestra */
  function contacto(cls) {
    if (N.whatsapp) return '<a class="btn ' + cls + '" href="' + A.waLink(N.whatsapp, 'Hola, quiero hacer una consulta.') + '" target="_blank" rel="noopener">' + ib('whatsapp') + 'Escribir por WhatsApp</a>';
    if (N.telefono) return '<a class="btn ' + cls + '" href="tel:' + esc(N.telefono.replace(/[^+0-9]/g, '')) + '">' + ic('phone') + 'Llamar al ' + esc(N.telefono) + '</a>';
    return '';
  }
  function fotoCat(c) {
    var l = A.productos().filter(function (x) { return x.cat === c && x.foto; }), p = l.filter(function (x) { return x.destacado; })[0] || l[0]; return p ? p.foto : '';
  }
  function cuentaCat(c) { var n = A.productos().filter(function (x) { return x.cat === c; }).length; return n + (n === 1 ? ' producto' : ' productos'); }

  /* ---------- tarjeta de producto ---------- */
  function tarjeta(p) {
    var of = p.oferta && p.oferta < p.precio, pct = of ? Math.round((1 - p.oferta / p.precio) * 100) : 0;
    return '<article class="prod" data-id="' + p.id + '">' +
      '<div class="prod__foto">' + (p.foto ? '<img src="' + p.foto + '" alt="' + esc(p.nombre) + '" loading="lazy" width="256" height="256">' : '<span class="prod__sinfoto">' + ic('image', 'icon--xl') + '<small>Foto pendiente</small></span>') + (of ? '<span class="prod__tag">-' + pct + '%</span>' : '') + '</div>' +
      '<div class="prod__cuerpo"><h3 class="prod__nombre">' + esc(p.nombre) + '</h3>' +
      '<p class="prod__precio num"><strong>' + precioTxt(p) + '</strong>' + (of ? '<s>' + pesos(p.precio) + '</s>' : '') + '</p></div>' +
      '<div class="prod__accion" data-accion></div></article>';
  }
  function accionHTML(p) {
    var n = A.carrito.cantidad(p.id);
    if (!p.activo || A.tope(p) <= 0) return '<button class="btn btn--borde btn--chico btn--ancho" disabled>Sin stock</button>';
    if (n <= 0) return '<button class="btn btn--acento btn--chico btn--ancho" data-mas="' + p.id + '">' + ic('plus') + 'Agregar</button>';
    return '<div class="paso"><button class="paso__b" data-menos="' + p.id + '" aria-label="Quitar uno">' + ic('minus') + '</button>' +
      '<span class="paso__n num" aria-live="polite">' + cantTxt(p, n) + '</span>' +
      '<button class="paso__b" data-mas="' + p.id + '" aria-label="Agregar uno"' + (n >= A.tope(p) ? ' disabled' : '') + '>' + ic('plus') + '</button></div>';
  }
  function pintarAcciones(raiz) {
    $$('.prod', raiz).forEach(function (el) { var p = A.producto(el.getAttribute('data-id')); var a = $('[data-accion]', el); if (p && a) a.innerHTML = accionHTML(p); });
  }

  /* ---------- encabezado, barra inferior, carrito, pie ---------- */
  function logo(extra) {
    return '<span class="logo' + (extra || '') + '"><svg class="logo__svg" viewBox="0 0 4580 1000" aria-hidden="true"><use href="#lc-logo"/></svg></span>';
  }
  function chrome() {
    var lnk = function (h, t, k) { return '<a href="' + h + '"' + (pagina === k ? ' aria-current="page"' : '') + '>' + t + '</a>'; };
    var cab = document.createElement('header'); cab.className = 'cab'; cab.id = 'cab';
    cab.innerHTML =
      '<div class="cab__franja"><div class="cont cab__franja-i"><span class="cab__franja-l">' + (N.horario ? '<span>' + ic('clock') + esc(N.horario) + '</span>' : '') + (N.direccion ? '<span class="cab__franja-dir">' + ic('map-pin') + esc(N.direccion + (N.barrio ? ', ' + N.barrio : '')) + '</span>' : '') + '</span>' +
      '<span class="cab__franja-d"><span>' + ic('motorcycle') + ENVIOS + '</span>' + (N.telefono ? '<a href="tel:' + esc(N.telefono.replace(/[^+0-9]/g, '')) + '">' + ic('phone') + esc(N.telefono) + '</a>' : '') + '</span></div></div>' +
      '<div class="cont cab__fila">' +
      '<a class="cab__logo" href="index.html" aria-label="La Cucha, ir al inicio">' + logo() + '</a>' +
      '<button class="cab__menu" id="btn-menu" aria-label="Categorías" aria-expanded="false" aria-controls="hoja-menu">' + ic('list', 'icon--g') + '<span class="cab__menu-t">Menú</span></button>' +
      '<form class="busca" role="search" action="tienda.html" id="form-busca">' + ic('magnifying-glass') + '<label class="sr-only" for="q">Buscar productos</label><input id="q" name="q" type="search" placeholder="Buscar" autocomplete="off"></form>' +
      '<nav class="cab__links" aria-label="Principal">' + lnk('tienda.html', 'Tienda', 'tienda') + '<button type="button" class="cab__cats" id="btn-cats" aria-expanded="false" aria-controls="hoja-menu">Categorías' + ic('caret-down') + '</button>' + lnk('tienda.html?m=perro', 'Perros', 'perro') + lnk('tienda.html?m=gato', 'Gatos', 'gato') + '</nav>' +
      '<button class="cab__usuario" id="btn-cuenta" aria-label="Mi cuenta">' + ic('user', 'icon--g') + '<span class="cab__usuario-p" data-perfil-punto hidden></span></button>' +
      '<button class="cab__carrito" id="btn-carrito" aria-label="Abrir el carrito">' + ic('shopping-cart', 'icon--g') + '<span class="cab__carrito-t num" data-total></span><span class="badge num" data-badge hidden></span></button>' +
      '<a class="btn btn--acento cab__pedido" href="pedido.html" aria-label="Mi pedido"' + (pagina === 'pedido' ? ' aria-current="page"' : '') + '>' + ic('package') + '<span class="cab__pedido-t">Mi pedido</span></a>' +
      '</div>';
    document.body.insertBefore(cab, document.body.firstChild.nextSibling || null);

    var tabs = document.createElement('nav'); tabs.className = 'tabs'; tabs.setAttribute('aria-label', 'Secciones');
    var tab = function (h, i, t, k) { return '<a href="' + h + '"' + (pagina === k ? ' aria-current="page"' : '') + '>' + ic(pagina === k ? i + '-fill' : i, 'icon--g') + '<span>' + t + '</span></a>'; };
    tabs.innerHTML = tab('index.html', 'house', 'Inicio', 'inicio') + tab('tienda.html?m=perro', 'dog', 'Perros', 'perro') +
      '<a class="tabs__fab" href="tienda.html?oferta=1" aria-label="Ofertas">' + ic('seal-percent-fill', 'icon--g') + '</a>' +
      tab('tienda.html?m=gato', 'cat', 'Gatos', 'gato') + tab('pedido.html', 'package', 'Pedido', 'pedido');
    document.body.appendChild(tabs);

    var hoja = document.createElement('div'); hoja.className = 'hoja'; hoja.id = 'hoja-menu'; hoja.hidden = true; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Menú'); hoja.setAttribute('aria-modal', 'true');
    var mundo = function (h, i, txt, ok) { return '<li><a class="mundo' + (ok ? ' mundo--actual' : '') + '" href="' + h + '"><span class="mundo__i">' + ic(i, 'icon--g') + '</span><span class="mundo__t">' + txt + '</span>' + (ok ? '<span class="mundo__a">Estás acá' + ic('check') + '</span>' : '') + '</a></li>'; };
    var cats = A.categorias(), ofs = A.productos().filter(function (p) { return p.activo && p.oferta && p.oferta < p.precio; });
    var mini = function (c) { var f = fotoCat(c); return '<span class="hoja__mini">' + (f ? '<img src="' + f + '" alt="" width="48" height="48" loading="lazy">' : '') + '</span>'; };
    hoja.innerHTML = '<div class="hoja__velo" data-cerrar></div><div class="hoja__panel"><div class="hoja__cab"><span class="hoja__logo">' + logo() + '</span><button class="hoja__x" data-cerrar aria-label="Cerrar el menú">' + ic('x', 'icon--g') + '</button></div><div class="hoja__cuerpo">' +
      '<form class="hoja__busca hoja__m" role="search" action="tienda.html"><label class="sr-only" for="q-menu">Buscar productos</label><input id="q-menu" name="q" type="search" placeholder="Buscar productos" autocomplete="off">' + ic('magnifying-glass') + '</form>' +
      '<button class="btn btn--acento btn--ancho hoja__m hoja__cuenta" type="button" data-cuenta>Ingresar o crear cuenta</button>' +
      '<a class="hoja__fila hoja__m" href="index.html"' + (pagina === 'inicio' ? ' aria-current="page"' : '') + '>' + ic('house', 'icon--g') + 'Inicio</a>' +
      '<p class="hoja__rotulo hoja__m">Comprá para</p><ul class="hoja__mundos hoja__m">' + mundo('tienda.html', 'storefront', 'Toda la tienda', pagina === 'tienda' || pagina === 'checkout') + mundo('tienda.html?m=perro', 'dog', 'Perros', pagina === 'perro') + mundo('tienda.html?m=gato', 'cat', 'Gatos', pagina === 'gato') + mundo('pedido.html', 'package', 'Mi pedido', pagina === 'pedido') + '</ul>' +
      '<a class="hoja__envio hoja__m" href="tienda.html">' + ic('motorcycle', 'icon--g') + '<span><small>Entregamos en:</small>Canelones y Montevideo</span>' + ic('caret-right') + '</a>' +
      '<div class="hoja__cats"><p class="hoja__rotulo">Categorías</p>' +
      '<ul class="hoja__lista">' + cats.map(function (c, i) { return '<li style="--k:' + i + '"><a href="' + url(c) + '">' + mini(c) + '<span class="hoja__t">' + esc(c) + '<small>' + cuentaCat(c) + '</small></span>' + ic('caret-right') + '</a></li>'; }).join('') + '</ul></div>' +
      '<ul class="hoja__lista hoja__lista--sec hoja__m"><li style="--k:14"><a href="tienda.html?oferta=1">' + ic('seal-percent') + 'Ofertas' + ic('caret-right') + '</a></li><li style="--k:15"><a href="pedido.html">' + ic('package') + 'Seguir mi pedido' + ic('caret-right') + '</a></li><li style="--k:16"><a href="#ubicacion">' + ic('map-pin') + 'Cómo llegar' + ic('caret-right') + '</a></li>' + (N.telefono ? '<li style="--k:17"><a href="tel:' + esc(N.telefono.replace(/[^+0-9]/g, '')) + '">' + ic('phone') + 'Llamar al ' + esc(N.telefono) + ic('caret-right') + '</a></li>' : '') + '</ul>' +
      '<div class="hoja__dest hoja__d">' +
      '<a class="dest dest--of" href="tienda.html?oferta=1"><span class="dest__i">' + ic('seal-percent', 'icon--g') + '</span><span class="dest__t">Ofertas de la semana</span><span class="dest__s">' + ofs.length + ' productos con precio rebajado</span><span class="dest__b">Ver ofertas' + ic('arrow-right') + '</span></a>' +
      '<a class="dest dest--gato" href="tienda.html?m=gato"><span class="dest__i">' + ic('cat', 'icon--g') + '</span><span class="dest__t">El rincón del gato</span><span class="dest__s">Alimento, arena, rascadores y camas</span><span class="dest__b">Ver para gatos' + ic('arrow-right') + '</span></a>' +
      '<a class="dest dest--mini" href="#ubicacion">' + ic('map-pin') + '<span>' + esc(N.direccion || 'Ver en el mapa') + '</span></a></div>' +
      '</div></div>';
    document.body.appendChild(hoja);

    var cu = document.createElement('div'); cu.className = 'sheet'; cu.id = 'sheet-cuenta'; cu.hidden = true; cu.setAttribute('role', 'dialog'); cu.setAttribute('aria-modal', 'true'); cu.setAttribute('aria-label', 'Mi cuenta');
    cu.innerHTML = '<div class="sheet__velo" data-cerrar></div><div class="sheet__panel"><div class="sheet__cab"><h2>Mi cuenta</h2><button class="hoja__x" data-cerrar aria-label="Cerrar">' + ic('x', 'icon--g') + '</button></div><div class="sheet__cuerpo" id="cuenta-cuerpo"></div></div>';
    document.body.appendChild(cu);

    var car = document.createElement('div'); car.className = 'cart'; car.id = 'cart'; car.hidden = true; car.setAttribute('role', 'dialog'); car.setAttribute('aria-modal', 'true'); car.setAttribute('aria-label', 'Carrito');
    car.innerHTML = '<div class="cart__velo" data-cerrar></div><aside class="cart__panel"><div class="cart__cab"><h2>Tu carrito</h2><button class="hoja__x" data-cerrar aria-label="Cerrar el carrito">' + ic('x', 'icon--g') + '</button></div><div class="cart__cuerpo" id="cart-cuerpo"></div><div class="cart__pie" id="cart-pie"></div></aside>';
    document.body.appendChild(car);

    var pie = document.createElement('footer'); pie.className = 'pie'; pie.id = 'ubicacion';
    pie.innerHTML = '<div class="pie__raya" aria-hidden="true"></div><div class="cont"><div class="pie__columnas">' +
      '<div class="pie__datos"><h3 class="pie__titulo">Visitanos</h3><p class="pie__dir">' + esc(N.direccion) + '<br>' + esc(N.barrio) + '</p>' + (N.horario ? '<p class="pie__hora">' + ic('clock') + esc(N.horario) + '</p>' : '') +
      '<div class="pie__btns">' + contacto('btn--acento') + '<a class="btn ' + (contacto('') ? 'btn--fantasma' : 'btn--acento') + '" href="' + N.mapa + '" target="_blank" rel="noopener">' + ic('map-pin') + 'Cómo llegar</a></div></div>' +
      '<div class="mapa pie__mapa"><iframe src="https://maps.google.com/maps?q=' + N.lat + ',' + N.lng + '&amp;z=16&amp;hl=es&amp;output=embed" title="Mapa: La Cucha" loading="lazy" tabindex="-1" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
      '<a class="pie__mapa-a" href="' + N.mapa + '" target="_blank" rel="noopener" aria-label="Abrir la ubicación de La Cucha en Google Maps"></a></div>' +
      '<div class="pie__contacto"><nav class="pie__col" aria-label="Comprar"><h3 class="pie__titulo">Comprar</h3><a href="tienda.html">Toda la tienda</a><a href="tienda.html?oferta=1">Ofertas</a><a href="pedido.html">Seguir mi pedido</a></nav>' +
      '<nav class="pie__col" aria-label="Por mascota"><h3 class="pie__titulo">Por mascota</h3><a href="tienda.html?m=perro">Perros</a><a href="tienda.html?m=gato">Gatos</a><a href="tienda.html?m=otras">Otras mascotas</a></nav>' +
      (N.telefono || N.whatsapp || N.instagram ? '<div class="pie__col"><h3 class="pie__titulo">Contacto</h3>' +
      (N.telefono ? '<a href="tel:' + esc(N.telefono.replace(/[^+0-9]/g, '')) + '">' + ic('phone') + esc(N.telefono) + '</a>' : '') +
      (N.whatsapp ? '<a href="' + A.waLink(N.whatsapp, 'Hola, quiero hacer una consulta.') + '" target="_blank" rel="noopener">' + ib('whatsapp') + 'WhatsApp</a>' : '') +
      (N.instagram ? '<a href="https://instagram.com/' + esc(N.instagram.replace(/^@/, '')) + '" target="_blank" rel="noopener">' + ib('instagram') + '@' + esc(N.instagram.replace(/^@/, '')) + '</a>' : '') + '</div>' : '') + '</div></div>' +
      '<div class="pie__logo">' + logo() + '</div>' +
      '<div class="pie__legal"><p><a href="ingreso/">Acceso del equipo</a></p></div></div>';
    document.body.appendChild(pie);

  }

  /* ---------- hojas (menú) y carrito lateral ---------- */
  var ultimoFoco = null;
  /* suave: el menú de Categorías que abre al pasar el mouse. No traba el scroll ni mueve el foco. */
  function abrir(el, disparador, suave) {
    clearTimeout(el._t); ultimoFoco = suave ? null : (disparador || document.activeElement); el.hidden = false;
    el.classList.toggle('hoja--hover', !!suave);
    if (!suave) document.documentElement.classList.add('bloqueado');
    requestAnimationFrame(function () { el.classList.add('abierto'); if (suave) return; var f = $('button, a, input', el.querySelector('.hoja__panel, .cart__panel, .sheet__panel')); if (f) foco(f); });
  }
  function cerrar(el) {
    el.classList.remove('abierto'); $$('#btn-menu, #btn-cats').forEach(function (bm) { bm.setAttribute('aria-expanded', 'false'); });
    if (!abiertas().length) document.documentElement.classList.remove('bloqueado');
    clearTimeout(el._t); el._t = setTimeout(function () { if (!el.classList.contains('abierto')) { el.hidden = true; el.classList.remove('hoja--hover'); } }, 350);
    if (ultimoFoco && !el.classList.contains('hoja--hover')) foco(ultimoFoco);
  }
  function abiertas() { return $$('.hoja.abierto, .cart.abierto, .sheet.abierto'); }

  /* ---------- Mi cuenta (por ahora se guarda en este navegador) ---------- */
  function campoC(nombre, etq, valor, extra) { return '<label class="campo"><span>' + etq + '</span><input name="' + nombre + '" value="' + esc(valor || '') + '" ' + (extra || '') + '></label>'; }
  function formCuenta(p) {
    return '<form id="form-cuenta" novalidate><p class="suave">Guardá tus datos y los completamos solos cuando hacés un pedido.</p>' +
      campoC('nombre', 'Nombre', p && p.nombre, 'autocomplete="name"') + campoC('tel', 'Celular', p && p.tel ? A.fmtCel(p.tel) : '', 'type="tel" inputmode="tel" placeholder="099 123 456" autocomplete="tel"') +
      campoC('direccion', 'Calle y número', p && p.direccion, 'autocomplete="street-address"') +
      '<label class="campo"><span>Zona</span><select name="zona"><option value="">Elegí tu zona</option>' + A.zonas().filter(function (z) { return z.activa; }).map(function (z) { return '<option value="' + z.id + '"' + (p && p.zona === z.id ? ' selected' : '') + '>' + esc(z.nombre) + '</option>'; }).join('') + '</select></label>' +
      '<p class="aviso-caja aviso-caja--error" id="cuenta-error" role="alert" hidden></p><button class="btn btn--ancho" type="submit">Guardar mis datos</button></form>';
  }
  function pintarCuenta(editar) {
    var p = A.perfil.get(), c = $('#cuenta-cuerpo'); if (!c) return;
    if (!p || editar) { c.innerHTML = formCuenta(p); return; }
    var ps = A.perfil.pedidos().slice(0, 5);
    c.innerHTML = '<div class="cuenta__hola"><span class="cuenta__ini">' + esc(p.nombre.charAt(0).toUpperCase()) + '</span><div><strong>Hola, ' + esc(p.nombre.split(' ')[0]) + '</strong><small>' + esc(A.fmtCel(p.tel)) + ' · ' + esc(p.direccion) + '</small></div></div>' +
      '<h3>Mis pedidos</h3>' + (ps.length ? '<ul class="cuenta__peds">' + ps.map(function (x) { return '<li><a href="pedido.html?n=' + x.num + '" data-pedido="' + x.num + '"><span><strong>#' + x.num + '</strong><small>' + A.fecha(x.ts) + '</small></span><span class="num">' + pesos(x.total) + '</span><span class="pill pill--' + x.estado + '">' + A.ESTADO_TXT[x.estado] + '</span></a></li>'; }).join('') + '</ul>' : '<p class="suave">Todavía no hiciste pedidos con este celular.</p>') +
      '<div class="cuenta__acc"><button class="btn btn--borde" type="button" data-cuenta-editar>Editar mis datos</button><button class="btn btn--borde btn--peligro-b" type="button" data-cuenta-borrar>Borrar mis datos</button></div>';
  }
  function marcarPerfil() { var on = !!A.perfil.get(); $$('[data-perfil-punto]').forEach(function (d) { d.hidden = !on; }); }
  function abrirCuenta(disparador) {
    var m = $('#hoja-menu'); if (m && m.classList.contains('abierto')) cerrar(m);
    pintarCuenta(false); abrir($('#sheet-cuenta'), disparador);
  }

  function pintarCarrito() {
    var l = A.carrito.lineas(), sub = A.carrito.total(), n = l.length;
    $$('[data-badge]').forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    $$('[data-total]').forEach(function (t) { t.textContent = n ? pesos(sub) : ''; });
    var cuerpo = $('#cart-cuerpo'), pie = $('#cart-pie'); if (!cuerpo) return;
    if (!n) {
      cuerpo.innerHTML = '<div class="vacio">' + ic('shopping-bag', 'icon--xl') + '<p><strong>Todavía no hay nada.</strong></p><p>Elegí productos en la tienda y quedan acá.</p><a class="btn btn--borde" href="tienda.html">Ir a la tienda</a></div>';
      pie.innerHTML = ''; return;
    }
    cuerpo.innerHTML = '<ul class="lineas">' + l.map(function (x) {
      return '<li class="linea" data-id="' + x.p.id + '">' + (x.p.foto ? '<img src="' + x.p.foto + '" alt="" width="56" height="56">' : '<span class="linea__sf">' + ic('image') + '</span>') + '<div class="linea__t"><p class="linea__n">' + esc(x.p.nombre) + '</p><p class="linea__p num">' + precioTxt(x.p) + '</p></div>' +
        '<div class="paso paso--chico"><button class="paso__b" data-menos="' + x.p.id + '" aria-label="Quitar uno de ' + esc(x.p.nombre) + '">' + ic('minus') + '</button><span class="paso__n num">' + cantTxt(x.p, x.cant) + '</span><button class="paso__b" data-mas="' + x.p.id + '" aria-label="Agregar uno de ' + esc(x.p.nombre) + '"' + (x.cant >= A.tope(x.p) ? ' disabled' : '') + '>' + ic('plus') + '</button></div>' +
        '<p class="linea__s num">' + pesos(x.subtotal) + '</p><button class="linea__x" data-quitar="' + x.p.id + '" aria-label="Sacar ' + esc(x.p.nombre) + ' del carrito">' + ic('trash') + '</button></li>';
    }).join('') + '</ul>';
    pie.innerHTML = '<div class="cart__sub"><span>Subtotal</span><strong class="num">' + pesos(sub) + '</strong></div><p class="cart__nota">El envío se calcula al elegir tu zona.' + '</p><a class="btn btn--acento btn--ancho" href="checkout.html">Seguir al pago</a>';
  }

  function eventos() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-mas],[data-menos],[data-quitar],[data-cerrar],[data-cuenta],[data-cuenta-editar],[data-cuenta-borrar],[data-pedido],#btn-cuenta,#btn-menu,#btn-cats,#btn-carrito,#btn-carrito-2'); if (!t) return;
      if (t.hasAttribute('data-mas')) { A.carrito.sumar(t.getAttribute('data-mas'), 1); rebote(); }
      else if (t.hasAttribute('data-menos')) A.carrito.sumar(t.getAttribute('data-menos'), -1);
      else if (t.hasAttribute('data-quitar')) A.carrito.quitar(t.getAttribute('data-quitar'));
      else if (t.hasAttribute('data-cerrar')) { var h = t.closest('.hoja, .cart, .sheet'); if (h) cerrar(h); }
      else if (t.hasAttribute('data-cuenta') || t.id === 'btn-cuenta') abrirCuenta(t.id === 'btn-cuenta' ? t : $('#btn-cuenta'));
      else if (t.hasAttribute('data-cuenta-editar')) pintarCuenta(true);
      else if (t.hasAttribute('data-cuenta-borrar')) { A.perfil.borrar(); pintarCuenta(false); marcarPerfil(); }
      else if (t.hasAttribute('data-pedido')) { var pf = A.perfil.get(); try { sessionStorage.setItem('lacucha_ultimo', JSON.stringify({ n: t.getAttribute('data-pedido'), t: pf && pf.tel })); } catch (x) { } }
      else if (t.id === 'btn-menu' || t.id === 'btn-cats') { var hm = $('#hoja-menu'); if (hm.classList.contains('abierto')) { if (!(t.id === 'btn-cats' && conMouse())) cerrar(hm); } else { abrir(hm, t); t.setAttribute('aria-expanded', 'true'); } }
      else abrir($('#cart'), t);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { abiertas().forEach(cerrar); var b = $('#btn-menu'); if (b) b.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('submit', function (e) {
      var f = e.target.closest('#form-cuenta'); if (!f) return; e.preventDefault();
      $$('.campo--error', f).forEach(function (c) { c.classList.remove('campo--error'); var er = $('.error', c); if (er) er.remove(); });
      var r = A.perfil.guardar({ nombre: f.nombre.value, tel: f.tel.value, direccion: f.direccion.value, zona: f.zona.value });
      if (!r.ok) { $('#cuenta-error').textContent = r.error; $('#cuenta-error').hidden = false; Object.keys(r.campos).forEach(function (k) { var c = f[k] && f[k].closest('.campo'); if (c) { c.classList.add('campo--error'); c.insertAdjacentHTML('beforeend', '<span class="error">' + esc(r.campos[k]) + '</span>'); } }); return; }
      marcarPerfil(); pintarCuenta(false);
    });
    megaMenu();
    $$('.hoja__lista a, .hoja__fila, .hoja__mundos a, .hoja__envio, .dest').forEach(function (a) { a.addEventListener('click', function () { var h = a.closest('.hoja'); if (h) cerrar(h); }); });
    /* al corregir un dato, su error se va */
    ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { var c = e.target.closest && e.target.closest('.campo--error'); if (!c) return; c.classList.remove('campo--error'); var er = $('.error', c); if (er) er.remove(); var f = c.closest('form'), av = f && $('.aviso-caja--error', f); if (av && !$('.campo--error', f)) av.hidden = true; }); });
    A.suscribir(function (o) { pintarCarrito(); pintarAcciones(document); marcarPerfil(); if (window.__refrescar) window.__refrescar(o); });
  }
  /* ---------- Categorías en escritorio: se abre al pasar el mouse, sin trabar el scroll ni cambiar el ancho ---------- */
  function conMouse() { return matchMedia('(min-width: 768px) and (hover: hover)').matches; }
  function megaMenu() {
    var hm = $('#hoja-menu'), btn = $('#btn-cats'), panel = $('.hoja__panel', hm), espera = null, y0 = 0;
    if (!hm || !btn) return;
    function entrar() { if (!conMouse()) return; clearTimeout(espera); if (hm.classList.contains('abierto')) return; y0 = window.scrollY; abrir(hm, btn, true); btn.setAttribute('aria-expanded', 'true'); }
    function salir() { if (!conMouse() || !hm.classList.contains('hoja--hover')) return; clearTimeout(espera); espera = setTimeout(function () { if (hm.classList.contains('hoja--hover')) cerrar(hm); }, 240); }
    btn.addEventListener('mouseenter', entrar); btn.addEventListener('mouseleave', salir);
    panel.addEventListener('mouseenter', function () { clearTimeout(espera); }); panel.addEventListener('mouseleave', salir);
    window.addEventListener('scroll', function () { if (hm.classList.contains('hoja--hover') && hm.classList.contains('abierto') && Math.abs(window.scrollY - y0) > 40) cerrar(hm); }, { passive: true });
  }
  function rebote() { $$('[data-badge]').forEach(function (b) { b.classList.remove('rebote'); void b.offsetWidth; b.classList.add('rebote'); }); }

  /* ---------- encabezado: se achica al scrollear (franja afuera, fila de 88 a 76) y alto real de la pantalla ---------- */
  function cabecera() {
    var raiz = document.documentElement, compacta = false, pendiente = false;
    function medir() { raiz.style.setProperty('--vh100', (window.visualViewport ? window.visualViewport.height : window.innerHeight) + 'px'); }
    var ancho = window.innerWidth;
    medir();
    window.addEventListener('resize', function () { if (window.innerWidth !== ancho) { ancho = window.innerWidth; medir(); } });   // la barra del navegador no cambia el ancho: no se vuelve a medir
    window.addEventListener('orientationchange', medir);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', medir);
    function estado() { var y = window.scrollY || window.pageYOffset, c = compacta ? y > 20 : y > 80; if (c !== compacta) { compacta = c; raiz.classList.toggle('cab-compacta', c); } pendiente = false; }
    window.addEventListener('scroll', function () { if (!pendiente) { pendiente = true; window.requestAnimationFrame(estado); } }, { passive: true });
    estado();
  }

  /* ---------- apariciones al entrar en pantalla ---------- */
  function reveal() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = $$('.rev'); if (!els.length) return;
    document.documentElement.classList.add('js-reveal');
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('visto'); io.unobserve(x.target); } }); }, { threshold: .15 });
    els.forEach(function (el, i) { el.style.setProperty('--i', el.getAttribute('data-i') || 0); io.observe(el); });
  }

  /* ---------- INICIO ---------- */
  function bannerHTML(b, prods) {
    var h = b.href || (b.cat ? url(b.cat) : 'tienda.html'), extra = '', tono = b.tono || 'productos';
    if (tono === 'productos') {
      var l = prods.filter(function (p) { return p.foto && p.stock > 0 && (!b.cat || p.cat === b.cat); });
      l.sort(function (x, y) { return (y.oferta ? 1 : 0) - (x.oferta ? 1 : 0); });
      var f = l.slice(0, 3), desde = l.length ? Math.min.apply(null, l.map(A.precioDe)) : 0;
      extra = '<div class="banner__fotos" aria-hidden="true">' + f.map(function (p) { return '<span><img src="' + p.foto + '" alt="" width="120" height="120" loading="lazy"></span>'; }).join('') + '</div>' +
        (desde ? '<span class="banner__sello" aria-hidden="true">Desde<strong class="num">' + pesos(desde) + '</strong></span>' : '');
    }
    return '<a class="banner banner--' + esc(tono) + '" href="' + esc(h) + '"><div class="banner__i"><div class="banner__t"><h3>' + esc(b.titulo) + '</h3><p>' + esc(b.texto) + '</p><span class="btn btn--chico btn--claro">' + esc(b.boton || 'Ver más') + '</span></div></div>' + extra + '</a>';
  }
  /* Carrusel sin fin: se copian la última y la primera a los costados, así al llegar al final sigue hacia la derecha */
  function carrusel() {
    var pista = $('#banners'), puntos = $('#puntos'), reales = $$('.banner', pista); if (!reales.length) return;
    var n = reales.length, reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    puntos.innerHTML = reales.map(function (_, i) { return '<button class="ban__p" aria-label="Ir al banner ' + (i + 1) + '"></button>'; }).join('');
    if (n > 1) {
      var cu = reales[n - 1].cloneNode(true), cp = reales[0].cloneNode(true);
      [cu, cp].forEach(function (c) { c.setAttribute('aria-hidden', 'true'); c.setAttribute('tabindex', '-1'); c.classList.add('banner--copia'); });
      pista.insertBefore(cu, pista.firstChild); pista.appendChild(cp);
    }
    var todos = $$('.banner', pista), ps = $$('.ban__p', puntos), pausa = false, cur = n > 1 ? 1 : 0, quieto = 0;
    function pad() { return parseFloat(getComputedStyle(pista).paddingLeft) || 0; }
    function pos(k) { return todos[k].offsetLeft - pad(); }
    function saltar(k) { pista.style.scrollSnapType = 'none'; pista.scrollLeft = pos(k); void pista.offsetWidth; pista.style.scrollSnapType = ''; cur = k; marcar(); }
    function marcar() {
      var base = pista.getBoundingClientRect().left + pad(), mejor = 1e9;
      todos.forEach(function (it, i) { var d = Math.abs(it.getBoundingClientRect().left - base); if (d < mejor) { mejor = d; cur = i; } });
      var real = n > 1 ? (cur - 1 + n) % n : 0;
      ps.forEach(function (p, i) { p.setAttribute('aria-current', i === real ? 'true' : 'false'); });
    }
    function asentar() {   // cuando el scroll termina sobre una copia, se vuelve al original sin que se note
      if (n < 2) return;
      if (cur === 0) saltar(n); else if (cur === n + 1) saltar(1);
    }
    function ir(k) { k = Math.max(0, Math.min(todos.length - 1, k)); pista.scrollTo({ left: pos(k), behavior: reducido ? 'auto' : 'smooth' }); if (reducido) { cur = k; asentar(); } }
    pista.addEventListener('scroll', function () { window.requestAnimationFrame(marcar); clearTimeout(quieto); quieto = setTimeout(asentar, 140); }, { passive: true });
    puntos.addEventListener('click', function (e) { var b = e.target.closest('.ban__p'); if (b) ir(ps.indexOf(b) + (n > 1 ? 1 : 0)); });
    $('#ban-ant').addEventListener('click', function () { ir(cur - 1); });
    $('#ban-sig').addEventListener('click', function () { ir(cur + 1); });
    if (n < 2) { $('#ban-ant').hidden = true; $('#ban-sig').hidden = true; }
    var caja = pista.closest('.ban');
    ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { caja.addEventListener(ev, function () { pausa = true; }, { passive: true }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { caja.addEventListener(ev, function () { pausa = false; }); });
    window.addEventListener('resize', function () { saltar(cur); });
    saltar(cur);
    if (n > 1 && !reducido) setInterval(function () { if (!pausa && !document.hidden) ir(cur + 1); }, 6500);
  }

  /* Estantes del inicio: una fila de productos por categoría */
  var ORDEN_EST = ['Alimento para perros', 'Alimento para gatos', 'Snacks y premios', 'Juguetes', 'Camas y comederos', 'Arena sanitaria', 'Higiene y baño', 'Paseo y transporte', 'Otras mascotas'];
  function estante(titulo, href, tarjetas, extra) {
    return '<section class="est' + (extra ? ' ' + extra : '') + '"><div class="cont"><div class="est__cab"><h2>' + esc(titulo) + '</h2><a class="ver" href="' + esc(href) + '">Ver todo' + ic('caret-right') + '</a></div><div class="est__fila">' + tarjetas + '</div></div></section>';
  }
  function enOferta(p) { return p.oferta && p.oferta < p.precio; }
  function inicio() {
    var prods = A.productos().filter(function (p) { return p.activo; });
    $('#cats').innerHTML = A.categorias().map(function (c) {
      var f = fotoCat(c);
      return '<a class="cat" href="' + url(c) + '"><span class="cat__o">' + (f ? '<img src="' + f + '" alt="" width="64" height="64" loading="lazy">' : '') + '</span><span class="cat__n">' + esc(c) + '</span></a>';
    }).join('');
    $('#banners').innerHTML = A.banners().filter(function (b) { return b.activo; }).map(function (b) { return bannerHTML(b, prods); }).join('');
    carrusel();
    var h = '', ofs = prods.filter(function (p) { return enOferta(p) && p.stock > 0; });
    if (ofs.length) h += estante('Ofertas de la semana', 'tienda.html?oferta=1', ofs.slice(0, 8).map(tarjeta).join(''), 'est--of');
    var cats = A.categorias().slice().sort(function (a, b) { var x = ORDEN_EST.indexOf(a), y = ORDEN_EST.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    cats.forEach(function (c) {
      var l = prods.filter(function (p) { return p.cat === c && p.stock > 0; });
      l.sort(function (a, b) { return ((enOferta(b) ? 2 : 0) + (b.destacado ? 1 : 0)) - ((enOferta(a) ? 2 : 0) + (a.destacado ? 1 : 0)); });
      if (l.length) h += estante(c, url(c), l.slice(0, 8).map(tarjeta).join(''));
    });
    var cont = $('#estantes'); cont.innerHTML = h; pintarAcciones(cont);
    var ant = $('#cats-ant'), sig = $('#cats-sig'), cs = $('#cats');
    if (ant) { ant.addEventListener('click', function () { cs.scrollBy({ left: -cs.clientWidth * .8, behavior: 'smooth' }); }); sig.addEventListener('click', function () { cs.scrollBy({ left: cs.clientWidth * .8, behavior: 'smooth' }); }); }
  }

  /* ---------- CATÁLOGO ---------- */
  function catalogo() {
    var P = qs(), estado = { q: P.q || '', cat: P.cat || '', m: /^(perro|gato|otras)$/.test(P.m) ? P.m : '', oferta: P.oferta === '1', orden: P.orden || 'rel' };
    var lista = $('#lista'), cuenta = $('#cuenta'), titulo = $('#titulo-cat');
    var chips = $('#chips'), MASC = { perro: 'Para perros', gato: 'Para gatos', otras: 'Otras mascotas' };
    $('#mascota').value = estado.m;
    /* solo las categorías que tienen algo para la mascota elegida */
    function pintarChips() {
      var cs = A.categorias().filter(function (c) { return !estado.m || A.productos().some(function (p) { return p.cat === c && (!p.mascota || p.mascota === estado.m); }); });
      if (estado.cat && cs.indexOf(estado.cat) < 0) estado.cat = '';
      chips.innerHTML = '<button class="chip" data-cat="">Todo</button>' + cs.map(function (c) { return '<button class="chip" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
    }
    pintarChips();
    $('#orden').value = estado.orden; $('#solo-ofertas').checked = estado.oferta; $('#q').value = estado.q;
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function pintar() {
      var q = norm(estado.q.trim());
      var r = A.productos().filter(function (p) {
        if (!p.activo) return false; if (estado.cat && p.cat !== estado.cat) return false; if (estado.m && p.mascota && p.mascota !== estado.m) return false; if (estado.oferta && !(p.oferta && p.oferta < p.precio)) return false;
        return !q || norm(p.nombre + ' ' + p.cat).indexOf(q) >= 0;
      });
      r.sort(function (a, b) { return (b.stock > 0) - (a.stock > 0) || !!b.destacado - !!a.destacado; });
      if (estado.orden === 'menor') r.sort(function (a, b) { return A.precioDe(a) - A.precioDe(b); });
      else if (estado.orden === 'mayor') r.sort(function (a, b) { return A.precioDe(b) - A.precioDe(a); });
      else if (estado.orden === 'az') r.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
      var tot = r.length;
      titulo.textContent = estado.oferta ? 'Ofertas' : (estado.cat || (estado.m ? MASC[estado.m] : (q ? 'Resultados' : 'Toda la tienda')));
      cuenta.textContent = tot + (tot === 1 ? ' producto' : ' productos');
      $$('.chip', chips).forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-cat') === estado.cat ? 'true' : 'false'); });
      lista.innerHTML = tot ? r.map(tarjeta).join('') : '<div class="vacio vacio--ancho">' + ic('magnifying-glass', 'icon--xl') + '<p><strong>No encontramos' + (estado.q ? ' «' + esc(estado.q) + '»' : ' productos') + '.</strong></p><p>Probá con otra palabra o mirá todas las categorías.</p><button class="btn btn--borde" id="ver-todo">Ver todo</button></div>';
      pintarAcciones(lista);
      var u = new URLSearchParams(); if (estado.q) u.set('q', estado.q); if (estado.cat) u.set('cat', estado.cat); if (estado.m) u.set('m', estado.m); if (estado.oferta) u.set('oferta', '1'); if (estado.orden !== 'rel') u.set('orden', estado.orden);
      history.replaceState(null, '', 'tienda.html' + (u.toString() ? '?' + u.toString() : ''));
    }
    chips.addEventListener('click', function (e) { var c = e.target.closest('.chip'); if (!c) return; estado.cat = c.getAttribute('data-cat'); pintar(); });
    $('#mascota').addEventListener('change', function (e) { estado.m = e.target.value; pintarChips(); pintar(); });
    $('#orden').addEventListener('change', function (e) { estado.orden = e.target.value; pintar(); });
    $('#solo-ofertas').addEventListener('change', function (e) { estado.oferta = e.target.checked; pintar(); });
    document.addEventListener('click', function (e) { if (e.target.closest('#ver-todo')) { estado.q = ''; estado.cat = ''; estado.m = ''; $('#mascota').value = ''; estado.oferta = false; $('#q').value = ''; $('#solo-ofertas').checked = false; pintarChips(); pintar(); } });
    $('#form-busca').addEventListener('submit', function (e) { e.preventDefault(); estado.q = $('#q').value; pintar(); });
    var busc = $('#q'); busc.addEventListener('input', function () { estado.q = busc.value; pintar(); });
    window.__refrescar = function (o) { if (o === 'nube') { pintarChips(); pintar(); } else pintarAcciones(lista); };
    pintar();
  }

  /* ---------- CHECKOUT ---------- */
  function checkout() {
    var cont = $('#checkout'), form = $('#form-pedido');
    function resumen() {
      var l = A.carrito.lineas(), sub = A.carrito.total(), zid = $('#zona').value, z = A.zonas().filter(function (x) { return x.id === zid; })[0];
      var env = z ? (z.gratisDesde > 0 && sub >= z.gratisDesde ? 0 : z.costo) : 0, falta = z && sub < z.minimo ? z.minimo - sub : 0;
      $('#res-items').innerHTML = l.map(function (x) { return '<li><span>' + esc(x.p.nombre) + ' <small class="num">× ' + cantTxt(x.p, x.cant) + '</small></span><span class="num">' + pesos(x.subtotal) + '</span></li>'; }).join('');
      $('#res-sub').textContent = pesos(sub);
      $('#res-env').textContent = z ? (env === 0 ? 'Gratis' : pesos(env)) : 'Elegí tu zona';
      $('#res-total').textContent = pesos(sub + env);
      $('#res-aviso').innerHTML = z && falta ? ic('warning-circle') + 'Para ' + esc(z.nombre) + ' el pedido mínimo es ' + pesos(z.minimo) + '. Te faltan ' + pesos(falta) + '.' : (z && z.gratisDesde && sub < z.gratisDesde ? ic('motorcycle') + 'Te faltan ' + pesos(z.gratisDesde - sub) + ' para el envío gratis.' : '');
      $('#res-aviso').hidden = !$('#res-aviso').innerHTML;
      $('#btn-pagar').textContent = 'Confirmar pedido · ' + pesos(sub + env);
    }
    function pintar() {
      if (!A.carrito.lineas().length) { cont.hidden = true; $('#vacio').hidden = false; return; }
      cont.hidden = false; $('#vacio').hidden = true; resumen();
    }
    $('#zona').innerHTML = '<option value="">Elegí tu zona</option>' + A.zonas().filter(function (z) { return z.activa; }).map(function (z) { return '<option value="' + z.id + '">' + esc(z.nombre) + ' · envío ' + pesos(z.costo) + '</option>'; }).join('');
    var pf = A.perfil.get(); if (pf) { form.nombre.value = pf.nombre; form.tel.value = A.fmtCel(pf.tel); form.direccion.value = pf.direccion; if (pf.zona) $('#zona').value = pf.zona; }
    $('#zona').addEventListener('change', resumen);
    window.__refrescar = pintar;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      $$('.campo--error', form).forEach(function (c) { c.classList.remove('campo--error'); var er = $('.error', c); if (er) er.remove(); });
      var d = { nombre: form.nombre.value, tel: form.tel.value, direccion: form.direccion.value, referencia: form.referencia.value, zona: form.zona.value };
      var btn = $('#btn-pagar'); if (btn.disabled) return; btn.disabled = true;
      Promise.resolve(A.crearPedido(d)).catch(function (x) { return { ok: false, error: x.message }; }).then(function (r) {
      btn.disabled = false;
      if (!r.ok) {
        $('#form-error').textContent = r.error; $('#form-error').hidden = false;
        Object.keys(r.campos || {}).forEach(function (k) { var campo = form[k] && form[k].closest('.campo'); if (campo) { campo.classList.add('campo--error'); campo.insertAdjacentHTML('beforeend', '<span class="error">' + esc(r.campos[k]) + '</span>'); } });
        var primero = $('.campo--error input, .campo--error select', form); if (primero) foco(primero); else $('#form-error').scrollIntoView({ block: 'center' });
        return;
      }
      try { sessionStorage.setItem('lacucha_ultimo', JSON.stringify({ n: r.pedido.num, t: r.pedido.cliente.tel })); } catch (x) { }
      location.href = 'pedido.html?n=' + r.pedido.num;
      });
    });
    pintar();
  }

  /* ---------- SEGUIMIENTO ---------- */
  var MINUTO = 60000, RUTAS = {};
  function iniciales(n) { var p = String(n || '').trim().split(/\s+/); return ((p[0] || '').charAt(0) + (p[1] || '').charAt(0)).toUpperCase(); }
  function ultimo(p, est) { var h = p.historial.filter(function (x) { return x.estado === est; }).pop(); return h ? h.ts : 0; }
  function kmEntre(a, b) { var k = 111.32, dx = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) * Math.PI / 360), dy = (b[0] - a[0]) * k; return Math.sqrt(dx * dx + dy * dy); }
  /* punto del recorrido a una fracción (0 a 1) de su largo */
  function puntoEn(ruta, f) {
    var tot = 0, i, seg = [];
    for (i = 1; i < ruta.length; i++) { var d = kmEntre(ruta[i - 1], ruta[i]); seg.push(d); tot += d; }
    var obj = tot * Math.max(0, Math.min(1, f)), acu = 0;
    for (i = 0; i < seg.length; i++) {
      if (acu + seg[i] >= obj) { var t = seg[i] ? (obj - acu) / seg[i] : 0; return [ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * t, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * t]; }
      acu += seg[i];
    }
    return ruta[ruta.length - 1];
  }

  function pedido() {
    var form = $('#form-seguir'), caja = $('#seguimiento'), main = $('main'), actual = null, firmaVista = '', mapa = null, lineaRuta = null, marcaCad = null, ptoRuta = null;

    function firma(p) { return [p.num, p.estado, p.prep || '', p.aceptado || '', p.cadete || '', p.historial.length].join('|'); }
    function hh(ts) { return ts ? A.hora(ts) : ''; }
    function llegaEn(p) {
      var rest = (A.llegada(p) - Date.now()) / MINUTO;
      if (rest <= 2) return 'Llega en un momento';
      var lo = Math.max(1, Math.round(rest - 3)), hi = Math.round(rest + 5);
      return 'Llega en ' + lo + ' a ' + hi + ' min';
    }
    function ficha(p) {
      var est = p.estado, nom = esc((p.cliente.nombre || '').split(' ')[0]);
      return ({
        nuevo: ['Estamos por empezar', 'Ya recibimos tu pedido, ' + nom + '. En un momento lo empezamos a preparar.'],
        preparando: ['Preparando tu pedido', 'Lo estamos armando en el local. Cuando salga, vas a ver el recorrido en el mapa.'],
        en_camino: [p.cadete ? esc(p.cadete) + ' va en camino' : 'Tu pedido va en camino', 'Seguilo en el mapa. Tené el celular a mano por si te llama.'],
        entregado: ['Pedido entregado', 'Gracias por pedir en La Cucha.']
      })[est];
    }

    /* ----- mapa con Leaflet: el local, la casa y, cuando sale el pedido, el cadete ----- */
    function icono(cls, icon, txt) {
      return L.divIcon({ className: 'pin-wrap', iconSize: [0, 0], html: '<span class="pin ' + cls + '">' + ic(icon) + '</span>' + (txt ? '<span class="pin__t">' + txt + '</span>' : '') });
    }
    function dibujarRuta(p) {
      if (!mapa) return;
      if (lineaRuta) { mapa.removeLayer(lineaRuta); lineaRuta = null; }
      var r = ptoRuta; lineaRuta = L.layerGroup([L.polyline(r, { color: '#fff', weight: 10, opacity: .95, lineCap: 'round', lineJoin: 'round' }), L.polyline(r, { color: '#007B78', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' })]).addTo(mapa);
      mapa.fitBounds(L.latLngBounds(r), { padding: [52, 52], animate: false });
    }
    function iniciarMapa(p) {
      var el = $('#seg-mapa'); if (!el || !window.L) return;
      var a = [N.lat, N.lng], b = [p.cliente.lat, p.cliente.lng];
      mapa = L.map(el, { zoomControl: false, dragging: false, touchZoom: false, doubleClickZoom: false, scrollWheelZoom: false, boxZoom: false, keyboard: false, tap: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mapa);
      ptoRuta = RUTAS[p.num] || [a, b];
      L.marker(a, { icon: icono('pin--est', 'storefront-fill', 'La Cucha'), interactive: false, keyboard: false }).addTo(mapa);
      L.marker(b, { icon: icono('pin--casa', 'house-fill', 'Tu casa'), interactive: false, keyboard: false }).addTo(mapa);
      dibujarRuta(p);
      if (!RUTAS[p.num]) {
        var num = p.num;
        fetch('https://router.project-osrm.org/route/v1/driving/' + a[1] + ',' + a[0] + ';' + b[1] + ',' + b[0] + '?overview=full&geometries=geojson')
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j.routes || !j.routes[0]) return;
            var pts = j.routes[0].geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
            if (pts.length < 2) return;
            RUTAS[num] = [a].concat(pts, [b]);
            if (actual && actual.num === num) { ptoRuta = RUTAS[num]; dibujarRuta(actual); vivo(); }
          }).catch(function () { });
      }
    }

    /* ----- lo que cambia segundo a segundo: el cadete en el mapa y el tiempo que falta ----- */
    function vivo() {
      var p = actual; if (!p) return;
      var eta = $('#seg-eta'); if (eta && (p.estado === 'nuevo' || p.estado === 'preparando' || p.estado === 'en_camino')) eta.textContent = llegaEn(p);
      var hora = $('#seg-hora'); if (hora && p.estado !== 'entregado') hora.textContent = 'Hora estimada ' + hh(A.llegada(p));
      if (!mapa) return;
      if (p.estado === 'en_camino') {
        var ini = ultimo(p, 'en_camino'), dur = Math.max(1, A.trayecto(N, p.cliente).min) * MINUTO, f = Math.min(.96, Math.max(.03, (Date.now() - ini) / dur));
        var pos = puntoEn(ptoRuta, f);
        if (!marcaCad) marcaCad = L.marker(pos, { icon: icono('pin--cad', 'motorcycle'), interactive: false, keyboard: false, zIndexOffset: 500 }).addTo(mapa); else marcaCad.setLatLng(pos);
      } else if (marcaCad) { mapa.removeLayer(marcaCad); marcaCad = null; }
    }

    function paso(estado, titulo, sub, hora, p, idx) {
      var orden = ['nuevo', 'preparando', 'en_camino', 'entregado'], act = orden.indexOf(p.estado), mia = orden.indexOf(estado);
      var cls = mia < act || p.estado === 'entregado' ? 'hecho' : (mia === act ? 'actual' : '');
      return '<li class="' + cls + '"><span class="tl__p">' + (cls === 'hecho' ? ic('check') : '') + '</span><div class="tl__c"><strong>' + titulo + '</strong>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><span class="tl__h num">' + (cls ? hora : '') + '</span></li>';
    }

    function mostrar(p) {
      var f = firma(p);
      actual = p; caja.hidden = false; form.hidden = true; main.classList.add('pag--ancha');
      if (f === firmaVista) { vivo(); return; }
      firmaVista = f;
      if (mapa) { mapa.remove(); mapa = null; marcaCad = null; lineaRuta = null; }
      var est = p.estado, cancel = est === 'cancelado', fi = ficha(p), orden = ['nuevo', 'preparando', 'en_camino', 'entregado'], act = orden.indexOf(est);
      var ec = est === 'en_camino';
      var cab = '<div class="rec"><span class="rec__ok">' + ic('check') + '</span><div class="rec__t"><h1>Pedido recibido</h1><p>' + A.fecha(p.ts) + ' · ' + esc(p.cliente.nombre) + '</p></div><span class="rec__n num">#' + p.num + '</span></div>';
      if (cancel) {
        caja.innerHTML = cab + '<div class="aviso-caja aviso-caja--error seg__canc">' + ic('x-circle') + '<span>Este pedido se canceló. Si pagaste, te devolvemos el importe.</span></div>' +
          '<div class="seg__acc">' + contacto('btn--acento btn--ancho') + '<button class="btn btn--borde btn--ancho" id="otro-pedido">Buscar otro pedido</button></div>';
        enlazar(); return;
      }
      var estado = '<section class="est"><p class="est__sup">' + (est === 'entregado' ? 'Entregado a las ' + hh(ultimo(p, 'entregado')) : 'Llegada estimada') + '</p>' +
        (est === 'entregado' ? '' : '<p class="est__t" id="seg-eta">' + llegaEn(p) + '</p><p class="est__h" id="seg-hora">Hora estimada ' + hh(A.llegada(p)) + '</p>') +
        '<div class="barra" aria-hidden="true">' + orden.map(function (o, i) { return '<i class="' + (i < act || est === 'entregado' ? 'hecho' : (i === act ? 'actual' : '')) + '"></i>'; }).join('') + '</div>' +
        '<h2 class="est__fase">' + fi[0] + '</h2><p class="est__d">' + fi[1] + '</p></section>';
      var gm = 'https://www.google.com/maps/dir/?api=1&origin=' + N.lat + ',' + N.lng + '&destination=' + p.cliente.lat + ',' + p.cliente.lng;
      var mapaH = '<section class="smap"><div id="seg-mapa" class="smap__m" role="img" aria-label="Mapa con el local y tu casa"></div>' +
        '<span class="smap__chip' + (ec ? ' smap__chip--vivo' : '') + '">' + (ec ? '<i></i>En vivo' : (est === 'entregado' ? ic('check-circle') + 'Entregado' : ic('clock') + 'Todavía no salió')) + '</span>' +
        '<a class="smap__gm" href="' + gm + '" target="_blank" rel="noopener">' + ic('arrow-up-right') + 'Google Maps</a></section>';
      var cadH = '<section class="cad' + (p.cadete ? '' : ' cad--espera') + '"><span class="cad__av">' + (p.cadete ? esc(iniciales(p.cadete)) : ic('motorcycle')) + '</span>' +
        '<div class="cad__t"><strong>' + (p.cadete ? esc(p.cadete) : 'Tu reparto') + '</strong><small>' + (est === 'entregado' ? 'Entregó tu pedido' : (ec ? 'Reparto de La Cucha' : 'Lo asignamos cuando tu pedido sale del local')) + '</small></div></section>';
      var tl = '<section class="seg__bloque"><h2>Seguimiento</h2><ol class="tl">' +
        paso('nuevo', 'Pedido recibido', (p.pago && p.pago.muestra ? 'Ya lo tiene el local' : 'Pago confirmado con Mercado Pago'), hh(p.ts), p) +
        paso('preparando', 'Preparando tu pedido', est === 'preparando' ? 'Listo en unos ' + Math.max(1, Math.round(((p.aceptado || ultimo(p, 'preparando')) + (p.prep || 25) * MINUTO - Date.now()) / MINUTO)) + ' min' : (act > 1 ? 'Armado en el local' : 'Arrancamos en cuanto lo veamos'), hh(ultimo(p, 'preparando')), p) +
        paso('en_camino', 'En camino', p.cadete ? 'Lo lleva ' + esc(p.cadete) + '' : 'Sale con el reparto', hh(ultimo(p, 'en_camino')), p) +
        paso('entregado', 'Entregado', est === 'entregado' ? 'Que lo disfrutes' : 'Llegada estimada ' + hh(A.llegada(p)), hh(ultimo(p, 'entregado')), p) + '</ol></section>';
      var items = '<section class="seg__bloque"><h2>Lo que pediste</h2><ul class="its">' + p.items.map(function (i) {
        var pr = A.producto(i.id);
        return '<li>' + (pr && pr.foto ? '<img src="' + pr.foto + '" alt="" width="64" height="64" loading="lazy">' : '<span class="its__sf">' + ic('image') + '</span>') +
          '<div class="its__t"><strong>' + esc(i.nombre) + '</strong><small class="num">' + (i.unidad === 'kg' ? A.cant(i.cant, 'kg') : i.cant + (i.cant === 1 ? ' unidad' : ' unidades')) + '</small></div><span class="num its__p">' + pesos(i.subtotal) + '</span></li>';
      }).join('') + '</ul><dl class="res__tot"><div><dt>Subtotal</dt><dd class="num">' + pesos(p.subtotal) + '</dd></div><div><dt>Envío</dt><dd class="num">' + (p.envio ? pesos(p.envio) : 'Gratis') + '</dd></div><div class="res__total"><dt>Total</dt><dd class="num">' + pesos(p.total) + '</dd></div></dl></section>';
      var donde = '<section class="seg__bloque"><h2>Entrega y pago</h2><div class="dato">' + ic('map-pin') + '<div><strong>' + esc(p.cliente.direccion) + '</strong><small>' + esc(p.cliente.zonaNombre) + (p.cliente.referencia ? ' · ' + esc(p.cliente.referencia) : '') + '</small></div></div>' +
        '<div class="dato dato--ok">' + ic('check-circle') + '<div><strong>' + (p.pago && p.pago.muestra ? 'Mercado Pago' : 'Pagado con Mercado Pago') + '</strong><small>' + pesos(p.total) + (p.pago && p.pago.muestra ? '' : ' · no tenés que pagar nada al recibirlo') + '</small></div></div></section>';
      caja.innerHTML = cab + '<div class="seg__g"><div class="seg__izq">' + estado + mapaH + cadH + '</div><div class="seg__der">' + tl + items + donde +
        '<div class="seg__acc">' + contacto('btn--borde btn--ancho') + '<button class="btn btn--borde btn--ancho" id="otro-pedido">Buscar otro pedido</button></div></div></div>';
      enlazar();
      iniciarMapa(p); vivo();
    }
    function enlazar() {
      var o = $('#otro-pedido'); if (o) o.addEventListener('click', function () { actual = null; firmaVista = ''; if (mapa) { mapa.remove(); mapa = null; } caja.hidden = true; form.hidden = false; main.classList.remove('pag--ancha'); history.replaceState(null, '', 'pedido.html'); });
    }
    function buscar(n, t) {
      Promise.resolve(A.buscarPedido(n, t)).then(function (p) {
      if (!p) { $('#seg-error').textContent = 'No encontramos ese pedido. Revisá el número y el celular con el que lo hiciste.'; $('#seg-error').hidden = false; return; }
      $('#seg-error').hidden = true; mostrar(p);
      }, function (x) { $('#seg-error').textContent = x.message; $('#seg-error').hidden = false; });
    }
    var pidiendo = false, ultimaVez = 0;
    function refrescar() {
      if (!actual || pidiendo) return; vivo();
      if (LE.nubeActiva) { if (actual.estado === 'cancelado' || Date.now() - ultimaVez < (actual.estado === 'entregado' ? 60000 : 8000)) return; }   // conectado, se consulta cada 8 segundos
      pidiendo = true; ultimaVez = Date.now(); var de = actual.num;
      Promise.resolve(A.buscarPedido(actual.num, actual.cliente.tel)).then(function (p) { pidiendo = false; if (p && actual && actual.num === de) mostrar(p); }, function () { pidiendo = false; });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); buscar(form.num.value, form.tel.value); });
    window.__refrescar = LE.nubeActiva ? null : refrescar;
    setInterval(function () { if (!document.hidden) refrescar(); }, 2000);
    var P = qs(), ult = null; try { ult = JSON.parse(sessionStorage.getItem('lacucha_ultimo')); } catch (e) { }
    if (P.n) { form.num.value = P.n; if (ult && String(ult.n) === P.n) buscar(ult.n, ult.t); }
  }

  /* ---------- arranque ---------- */
  function arrancar() {
    N = A.negocio(); document.documentElement.classList.remove('cargando');
    chrome(); cabecera(); eventos(); pintarCarrito(); marcarPerfil();
    ({ inicio: inicio, tienda: catalogo, perro: catalogo, gato: catalogo, checkout: checkout, pedido: pedido }[pagina] || function () { })();
    reveal();
  }
  if (!LE.nubeActiva) { arrancar(); return; }
  /* Conectado: primero se piden los datos. Si no hay internet, se muestra lo último que se vio. */
  document.documentElement.classList.add('cargando');
  A.cargar().then(arrancar, function () {
    if (A.get().productos.length) return arrancar();
    document.documentElement.classList.remove('cargando');
    $('main').innerHTML = '<div class="vacio vacio--ancho">' + ic('warning-circle', 'icon--xl') + '<p><strong>No pudimos cargar la tienda.</strong></p><p>Revisá tu conexión y probá de nuevo.</p><button class="btn" type="button" onclick="location.reload()">Reintentar</button></div>';
  });
})();
