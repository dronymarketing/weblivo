# Ancap Santa María — tienda online + panel de atrás

Estación de servicio en **Av. Gral. José Garibaldi 1902, esquina José L. Terra (Goes, Montevideo)**, abierta las 24 horas.
Es un **sistema**, no una web de presentación: una **tienda** de estación de servicio (lubricantes, accesorios, cafetería, bebidas, kiosco) donde la gente compra y paga online con envío a domicilio,
un **taller y gomería** que se muestra como una categoría más de la tienda (con consulta por formulario), y un **panel de atrás** donde el negocio recibe y gestiona todo.
Referencia de estructura (no copia): Parking Despegar, dos paneles sobre la misma base. La carpeta se llama `ancap/` (dirección: **livo.com.uy/ancap**; el proyecto se bautizó «Ancap Garibaldi»).
El nombre en pantalla es **Ancap Santa María**, que es como figura en directorios.

## Decisiones (Santi)

- **Compra:** pedido dentro de la web, **pago online**. El medio de pago todavía no está definido: hoy es un **pago de muestra**
  (no hay campos de tarjeta; el botón confirma el pedido). Queda preparado para Mercado Pago.
- **Entrega:** solo **envío a domicilio**, **por zona o barrio**: cada zona tiene costo, pedido mínimo y monto desde el cual el envío es gratis.
- **Panel de atrás (rehecho el 3/12 igual que el de La Estrella: menú lateral claro + barra con migas, reloj, estado, campana y usuario; rutas `#/vista`; sin caja ni deudores):**
  PINs de prueba: Administración 1234 · Mostrador 1111 · Taller 2222. Permisos: Mostrador ve Inicio, Pedidos, Ventas, Productos, Stock y Clientes; Taller solo Inicio y Consultas.
- **Panel «completo»:** pedidos (aviso en vivo), consultas de vehículos, productos y stock, zonas, ofertas y banners, clientes, reportes,
  compras a proveedores, equipo con roles, registro de movimientos, ajustes y avisos al dueño por WhatsApp.
- **Servicios del vehículo:** confirmados por la clienta: venta de **cubiertas**, **alineación y balanceo**, **taller mecánico**, abiertos 24 h.
  Salieron de directorios y están **sin confirmar** (marcados `PENDIENTE` en `js/datos.js`): **gomería, lavadero, lubricentro**.
  **Son parte de la tienda** (decisión del 3/12): la categoría «Taller y gomería» muestra cada servicio como una tarjeta con foto y el botón **Consultar**, que abre una **ventana** con el formulario (marca, modelo, año, qué necesita; el servicio elegido viene marcado) y la consulta entra al panel. Hay una sección «Para tu vehículo» en el inicio, un círculo en las categorías, una tarjeta en el menú de Categorías, un link «Taller» en el nav y una pestaña «Taller» en el celular. Ya no existe `servicios.html`.
- **Marca:** se usa el **logo oficial de ANCAP** (bajado de ancap.com.uy, con autorización de Santi/la clienta) junto a «Santa María». Colores: **azul `#00457C`** y
  **amarillo `#F8B810`** (el amarillo del logo; solo como fondo con texto `#1A1A1A`, 10,6:1), celeste `#0077A2`, grises de ancap.com.uy. El naranja `#FE7903` del CSS de ANCAP
  quedó solo para avisos. Tipografía: **Montserrat** (variable 100–900, libre y autoalojada) para todo: fina (300) en textos grandes como subtítulos de banners y párrafos de sección, gruesa (800) en títulos, precios y botones
  (Ancap usa Helvetica Neue LT Std, de pago). Franja de marca amarillo/azul en tramos desparejos, cinta amarilla con la flecha de ANCAP, sellos de descuento azul con letra amarilla.
- **Primera pantalla = la tienda** (pedido de Santi, sin hero fotográfico): **móvil** como la imagen de referencia (encabezado azul con buscador y carrito, categorías en círculos
  sobre el azul, hoja blanca con esquinas redondeadas, banner de ofertas con carrusel, tarjetas de producto asomando, barra inferior con botón central de ofertas);
  **escritorio** como Tienda Inglesa (franja superior, logo + MENÚ + buscador ancho + carrito + «Mi pedido», píldoras de accesos, banner a todo el ancho con flechas, puntos y marco de
  franjas, categorías en círculos celestes con flecha). Tienda Inglesa bloquea la lectura automática (403): se tomó la estructura y los colores de la captura que pasó Santi.
- **Bebidas de Ancap Puntos (26/11):** Santi pasó capturas de `ancapuntos.com.uy/bebidas.html` y se cargaron **8 productos** en la categoría «Vinos y licores» (gin, whiskies, vinos y un set de copas) con su
  **título, foto y precio de VENTA**; los puntos se ignoran a pedido suyo. Son datos reales de ese catálogo (stock y mínimo de ejemplo). Como llevan alcohol, los productos tienen marca **+18** y,
  si el carrito incluye alguno, el checkout exige confirmar que es mayor de 18 (el pedido queda con `mayor18` y el panel avisa que hay que pedir la cédula al entregar).
  **PENDIENTE:** confirmar con la clienta/contador el texto legal de venta de alcohol y si el envío de alcohol a domicilio tiene horarios o restricciones. Faltan el resto de las categorías de Ancap Puntos (se cargan igual que estas, con capturas).
- **Productos de Tienda Inglesa / Express (26/11):** Santi pasó capturas de bebidas y snacks y se cargaron **34 productos** (24 en «Bebidas», 10 en «Kiosco y golosinas»: Coca-Cola, Salus, Vitale,
  Sprite, Schweppes, Pepsi, Citric, Paso de los Toros, snacks) con **título, foto y precio**; donde la fuente mostraba «Antes $ X» quedó como oferta real (Coca-Cola Zero 250 ml, Citric 1,5 L, Paso de los
  Toros pomelo). Las promos de pack («2x$289», «3x$199») no se cargaron. Los precios son de esa fuente en esa fecha: **PENDIENTE** confirmar los precios propios de la estación. Se **sacaron los 7 genéricos de La Estrella** que repetían los de marca (aguas, colas, refresco de naranja, jugo, papas fritas): el catálogo queda en 122 productos.
- **Cuenta del visitante:** ícono de usuario a la izquierda del carrito. Abre «Mi cuenta»: guarda nombre, celular, dirección y zona **en este navegador** (sin contraseña), completa el checkout solo y lista los pedidos
  hechos con ese celular. **PENDIENTE (base real):** registro e ingreso con mail y contraseña, cuentas por aparato, direcciones múltiples.
- **Menú de la hamburguesa (celular):** cajón lateral a la manera de Tienda Express: buscador, botón «Ingresar o crear cuenta», Inicio, «Cambiá de sección» (Tienda, Mi pedido, con «Estás acá» en la actual),
  tarjeta «Entregamos en», categorías y accesos. En escritorio no hay hamburguesa: «Categorías» es un link del nav que **abre al pasar el mouse** (no al hacer clic) un menú grande con las categorías (miniatura y cantidad), una tarjeta de Ofertas y otra de Taller y gomería. Ese menú no traba el scroll ni cambia el ancho de la página (`scrollbar-gutter: stable`); en pantallas táctiles se abre al tocar. Se quitó el ícono de teléfono del encabezado (el número sigue en el menú, el pie y la franja de escritorio).
- **Ancap Puntos:** `ancapuntos.com.uy/estaciones-ancap` muestra una verificación anti-robots y no se pudo leer. Es el programa de canje de la tarjeta BROU ANCAP (catálogo de 200+ productos y
  canje por combustible). **PENDIENTE:** que Santi pegue o capture esa página (productos, estaciones) y, si la estación participa, sumar «Sumá ANCAPuntos» a la tienda.
- **Íconos: Phosphor** (MIT, phosphoricons.com), no Lucide: regular en los grandes, bold en los chicos (más, menos, cerrar, flechas), fill en las pestañas activas; WhatsApp e Instagram de Simple Icons. El envío es una **motocicleta**;
  los servicios usan neumático, volante, motor y llave. Todo en un sprite inline (`js/iconos.js`).
- **Escritorio con los estándares de diseño de Parking Despegar** (pedido de Santi, 3/12; solo el sistema, no colores ni estética; leídos de `parkingdespegar/web`, `sitio/css/escritorio.css`):
  contenedor de **1520 px** con margen lateral fluido `clamp(40px, 4.5vw, 88px)` y una sola línea de alineación (`--lado`); letra fluida con `clamp()`; botones de **56 px**, en mayúscula, 13 px;
  margen vertical de sección de **40 px** siempre; **secciones de pantalla exacta** (`min-height: calc(var(--vh100) - var(--nav-alto))`, `--vh100` medido por JS): encabezado a la izquierda, contenido a la derecha,
  el botón apoyado abajo, y la sección siguiente invierte los lados (`.pcuerpo` / `.pcuerpo--inv`); la portada del inicio también mide una pantalla exacta; **nav fijo** que arriba mide 124 (franja 36 + fila 88) y al
  scrollear se achica a **76** (clase `cab-compacta` en `<html>`); **links a la vista, sin hamburguesa** (Tienda · Categorías ▾ · Taller) con subrayado que crece; en tablet el logo queda solo con la marca
  y el nav se simplifica; divisores de 1 px en lugar de tarjetas anidadas; resumen **sticky** en el checkout (formulario 1,5fr / resumen 1fr, campos de a dos); pie con los datos y enlaces a la izquierda y el **mapa grande a la derecha** (como Parking Despegar), con **un solo logo** («ANCAP | Santa María») centrado abajo. No hay secciones de «Llegamos a tu barrio» ni «Cómo llegar» en el inicio: las zonas y costos se ven al hacer el pedido y la ubicación está en el pie (`#ubicacion`).
  **No se tomó** (es su estética, no su estándar): colores, tipografías, botones cápsula, radios de 24 px, nav transparente→vidrio→sólido, escena 3D.
- **Márgenes laterales en móvil de 14 px** (antes 24) para que el contenido sea más ancho; en escritorio siguen en 40 px.
- Paquete de movimiento **«Fundar»** (apariciones al entrar en pantalla, microtransiciones de 0,3 s). Sin glassmorphism. 

## Estructura

```
ancap/
  index.html        inicio: promos, banners, categorías, destacados, ofertas, taller y gomería (el pie lleva el mapa)
  tienda.html       catálogo: filtros por categoría, ofertas, orden, búsqueda
  checkout.html     datos, zona (calcula envío y mínimo), pago de muestra
  pedido.html       seguimiento: número + celular → recibido / preparando / en camino / entregado (se actualiza en vivo)
  panel/index.html  panel de atrás (PIN por usuario)
  css/              tokens.css (Livo) · tokens-proyecto.css (paleta Ancap) · base.css · movil.css (sin media queries) · escritorio.css (≥768px)
                    · alturas.css (solo pantallas bajas, ≤660px de alto)
                    · panel (misma arquitectura que el de La Estrella): panel-tokens.css (nombres de tokens de La Estrella mapeados a la paleta Ancap) · panel-base.css · panel-movil.css · panel-escritorio.css (≥768px)
  js/               datos.js (datos y reglas, localStorage) · catalogo.js (112 productos de estación) · tienda.js (tienda: arma encabezado, barra inferior, carrito y pie)
                    · ui.js (ventanas, avisos, gráficos, tablas que pasan a tarjetas en el celular) · panel.js (núcleo, menú, campana, ingreso con PIN, Inicio, Consultas) · panel-pedidos.js (Pedidos en vivo y Ventas)
                    · panel-gestion.js (Productos, Stock, Compras, Zonas, Ofertas, Clientes, Reportes, Equipo, Ajustes; arranca el panel con P.iniciar()) · iconos.js (sprite)
  img/              estacion.jpg, servicios/, productos/ (fotos de bancos libres e ilustraciones propias; ver CREDITOS), og-blanco.jpg, favicon.png · CREDITOS.md
```

El encabezado, la barra inferior, el carrito lateral y el pie **se arman por JS** (`tienda.js`) para no repetirlos en cada HTML. Si algún día hay que
verlos sin JS, pasan a marcado fijo en cada archivo.

## Cómo funciona el borrador

- **Todo vive en el navegador** (`localStorage`, clave `ag_v12`). Tienda y panel comparten datos: un pedido hecho en la tienda **aparece en el panel**
  abierto en otra pestaña **del mismo navegador** (BroadcastChannel + evento `storage`) con aviso y sonido, y el cambio de estado se ve en el seguimiento.
  Entre aparatos distintos no se comparte nada: para eso hace falta la base real.
- **Datos de ejemplo** (declarados en pantalla, en el pie): 112 productos de estación con foto (bancos de imágenes libres) (precios, costos y stock inventados), 10 zonas de envío con costos
  inventados, ~14 días de pedidos y clientes de ejemplo, consultas, compras a proveedores. Los pedidos se generan **relativos a cuando se abre** por primera vez,
  así siempre hay nuevos, en preparación y en camino. «Ajustes → Volver a los datos de ejemplo» los restaura.
- **Roles** (PIN de ejemplo, visibles en el ingreso del borrador): Administración `1234` (todo), Mostrador `1111` (pedidos, productos con precio/oferta/stock, clientes),
  Taller `2222` (solo consultas). **Los permisos hoy solo los aplica la pantalla**; con Supabase pasan al servidor (funciones `security definer` + RLS, como en La Estrella).
- **Avisos al dueño por WhatsApp:** simulados (campana del panel). Eventos: pedido nuevo, consulta nueva, stock bajo, pedido cancelado; nunca cada venta.
  El envío real se arma como en La Estrella / Parking Despegar (Worker de Cloudflare + WhatsApp Business de Meta).
- Stock: baja al confirmar el pedido, vuelve si se cancela, sube al recibir una compra. «Para reponer» = por debajo del mínimo.

## PENDIENTES (para cerrar con la clienta)

- **WhatsApp** (celular de 9 dígitos) e **Instagram**: se cargan en Panel → Ajustes y aparecen solos. Los celulares que aparecen en directorios vienen con 8 dígitos: no se usaron.
- **Servicios sin confirmar:** gomería, lavadero, lubricentro (hoy aparecen igual en el taller; sacarlos desde `SERVICIOS` en `js/datos.js` si la clienta no los ofrece).
- **Zonas de envío reales** con costo, mínimo y monto de envío gratis (las 10 actuales son de ejemplo).
- **Productos reales** de la estación y sus fotos: el catálogo actual (112) es de muestra, pensado como el de una estación (lubricantes, aditivos, accesorios y limpieza del auto, cafetería, kiosco, mate, gas y carbón, hielo, pilas) con fotos de bancos libres. Hay que reemplazarlo por el real. Los productos nuevos sin foto muestran «Foto pendiente».
- **Fotos reales** de la estación y del taller (las de muestra son de banco; la de la estación está recortada para que no se vea la marca de otra petrolera).
- **Medio de pago:** definir (Mercado Pago es lo más usado) y conectar. No hay formulario de tarjeta en el borrador a propósito.
- **Nombres reales del equipo** (hoy «Administración», «Mostrador», «Taller») y PINs.
- Factura / comprobante: confirmar con el contador qué corresponde emitir en ventas online.

## Para pasar a producción

1. Base real (Supabase) con el mismo criterio que La Estrella: RLS sin políticas y toda lectura/escritura por funciones del servidor.
2. Pago real + confirmación por webhook (el pedido entra al panel recién cuando el pago está acreditado).
3. Worker de WhatsApp para los avisos al dueño y, si se quiere, el asistente que contesta consultas.
4. Fotos y catálogo reales; borrar los datos de ejemplo.
5. Quitar `noindex` cuando se publique, y subir el `?v=` de cada CSS/JS que se toque (cache).

## Verificado (Playwright, 26/11/2026)

375 px y 1280 px sin scroll horizontal ni errores de consola; barrido de alturas del hero (560–900 px de alto, 360 y 375 de ancho, y 1280×600–900): el hero mide
exactamente una pantalla y el scroll cue no queda tapado; flujo de compra completo (carrito → checkout con validaciones → pedido → seguimiento); consulta de vehículo;
aviso en vivo en el panel; permisos por rol; sin JavaScript y con «reducir movimiento» el contenido se ve igual; sin imágenes rotas ni ids duplicados.
**Sin probar en un celular real** (la barra de direcciones de Chrome Android no se reproduce en el navegador de pruebas).

## Pedidos (tablero en vivo) y Ventas
- **Pedidos** (`js/panel-pedidos.js`, `css/panel-pedidos*.css`) es un tablero en vivo con dos secciones: *Nuevos* (azul) y *En curso* (turquesa, junta «preparando» y «en camino»). Los pedidos entran
  **ya pagados**: no hay aceptar ni rechazar (para eso está el interruptor «Recibiendo pedidos», que **pausa la tienda**). Cada tarjeta muestra hora, cuenta regresiva, **mapa del domicilio**,
  cliente con llamar / WhatsApp / cómo llegar, productos con foto, **recuadro de pago** (Mercado Pago o tarjeta), totales y un solo botón para el paso que sigue:
  *Empezar a preparar → Listo · sale a reparto → Marcar entregado*. Lo ya entregado o cancelado sale del tablero y queda en Ventas.
- **Ventas** es el listado de todo lo vendido (antes era Pedidos): rango (hoy/ayer/7/30 días/mes), estado, forma de pago y búsqueda; indicadores de lo vendido, envíos cobrados,
  cancelados y reparto por forma de pago; descarga CSV; tocar un pedido abre el detalle completo (mapa, cliente, productos, pago, tiempos de cada paso e historial) ; **la estación sí puede cancelar un pedido** desde el detalle (pide el motivo; el stock vuelve a la tienda y hay que devolverle el dinero al cliente); **el cliente no puede cancelar** desde la tienda: solo ve el estado de su pedido.
- **Pago:** **solo compra web, sin efectivo** (decisión provisoria hasta hablar con el cliente: si quisiera efectivo al recibir, habría que sumar la opción en el checkout, `crearPedido` y el recuadro de pago del tablero). El checkout muestra Mercado Pago (la conexión real queda pendiente). Cada pedido guarda `pago: {medio, estado, detalle?}`.
- **Mapa** (`UI.mapa`): el mismo mapa incrustado de Google Maps que el del pie de la tienda, con el domicilio marcado y todo el cuadro como enlace que abre ese punto en Google Maps
  (así es como el cliente va a elegir su ubicación). **Las coordenadas del domicilio son estimadas** (centro del barrio + variación fija por dirección) porque hoy el checkout pide
  solo calle y número: para producción hay que guardar la ubicación que el cliente marque en Google Maps (o geocodificar la dirección) en `cliente.lat/lng`.
- **Colores:** cada sección va teñida y con reborde de su color (azul / turquesa); el aviso de pedidos nuevos usa el degradé azul a turquesa.
- **Ganancia bruta:** está en el tile «Ventas de hoy» de Inicio (y en Ventas), solo para quien ve Reportes (Administración). Es lo vendido en productos, sin el envío, menos el costo de cada producto; el porcentaje es sobre el total vendido.

## Seguimiento del pedido (cliente)
- `pedido.html` abre solo después de comprar: check verde «Pedido recibido», llegada estimada, mapa con la estación y la casa (Leaflet + OpenStreetMap, `js/leaflet.js` y `css/leaflet.css` locales; la ruta sale del servicio público de OSRM y, si falla, es una línea recta), tarjeta del cadete, línea de tiempo y productos con foto. Se actualiza solo cuando el panel cambia el estado.
- El cadete aparece en el mapa cuando el panel marca «Listo · sale a reparto» (pide elegir quién lo lleva; la lista de cadetes se edita en Ajustes › El local). Su posición se calcula con el tiempo del trayecto (`A.trayecto`): es una estimación, no un GPS.
- Para producción: usar un proveedor de mapas con cuenta propia (los mosaicos públicos de OSM no son para tráfico comercial) y guardar la ubicación real que marque el cliente en lugar de la estimada.

## Inicio de la tienda (escritorio y celular)
- En escritorio: fila de accesos rápidos a lo que más vende la estación (Ofertas, Lubricantes, Cafetería y panificados, Bebidas, Parrilla y gas, Accesorios, Cubiertas y taller), banner con carrusel y debajo un estante por categoría (cinco productos y «Ver todo»). Sin los círculos de categorías ni las secciones de pantalla completa.
- El carrusel es sin fin: copia la última y la primera a los costados y vuelve al original sin que se vea el salto, así de la última pasa a la primera hacia la derecha. Flechas a los costados (a la altura del margen del contenido) y puntos abajo al medio.
- En celular se mantienen los círculos de categorías arriba y los estantes pasan a filas con scroll horizontal.
