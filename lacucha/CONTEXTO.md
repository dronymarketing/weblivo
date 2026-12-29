# La Cucha — tienda en línea, caja y panel

Pet shop. Un solo sistema con tres partes que comparten los mismos datos:

| Parte | Dirección | Para quién |
|---|---|---|
| Tienda | `/lacucha/` (inicio, `tienda.html`, `checkout.html`, `pedido.html`) | Clientes |
| Caja | `/lacucha/caja/` | Quien cobra en el local |
| Panel | `/lacucha/panel/` | Administración |

Se entra al sistema por `/lacucha/ingreso/`. PIN de muestra: Administración `1234`, Caja 1 `1111`, Caja 2 `2222`.

## De dónde sale

- **Caja y panel:** calco de `laestrella/`, adaptado a pet shop y con los pedidos de la web adentro.
- **Tienda:** misma jerarquía y armado que `ancap/` (encabezado, categorías, banners, estantes, menú, carrito,
  checkout, seguimiento). Colores, logo, fotos y textos son propios.
- El borrador anterior con este nombre se borró entero.

## Cómo se controlan las ventas

- Un pedido de la web descuenta stock y queda como venta con canal **Web**; lo del mostrador es canal **Local**.
- Panel → **Pedidos web**: nuevo → preparando → en camino → entregado. Cancelar pide motivo, devuelve el stock y anula la venta.
- Ventas, Inicio y Reportes separan Local y Web. Lo web no entra al efectivo del cajón.
- **Ofertas y banners** y **Zonas de envío** cambian la tienda al instante. El precio de oferta vale en la web y en la caja.
- El rol Caja no entra al panel.

## Archivos

- `js/datos.js`: datos y reglas (`LE`). Montos en **centésimos**. `js/catalogo.js`: 81 productos de muestra.
- `js/web.js`: lo que usan la tienda y los pedidos (`LE.web`). `js/tienda.js`: las cuatro páginas públicas.
- `js/panel*.js`, `js/caja.js`, `js/login.js`, `js/ui.js`, `js/ticket.js`: el sistema interno.
- `css/`: sistema interno. `css/tienda/`: tienda. Cada una con `movil.css` y `escritorio.css` (desde 768 px).
- Íconos: `js/iconos.js` (Lucide) en el sistema, `js/tienda-iconos.js` (Phosphor) en la tienda.
- Al tocar un CSS o JS hay que subir su `?v=` en los HTML.
- Datos en el navegador: `lacucha_v1` (todo), `lacucha_sesion_v1`, `lacucha_carrito_v1`, `lacucha_cliente_v1`, `lacucha_perfil_v1`.

## Colores

Petróleo `#0B4F55` dominante, `#0A3338` oscuro, naranja `#FF8A3D` solo como fondo con texto oscuro. Letra Figtree en la tienda,
Inter Tight en el sistema.

## Es de muestra

Productos, precios, stock, proveedores, ventas, pedidos, clientes, zonas y costos de envío. El checkout **no cobra**. Hasta
conectar la base, los datos viven en cada navegador: un pedido hecho en un celular **no** aparece en el panel de otro aparato.

## PENDIENTE (dato del cliente)

- Teléfono, WhatsApp, horario e Instagram: vacíos en Ajustes; la tienda los oculta hasta que se carguen.
- **Confirmar la dirección**: «Avenida del Parque 502, Parque Carrasco» sale de un directorio de calles y coincide con las
  coordenadas del local, pero no la confirmó el negocio.
- Logo real (hoy: huella de librería y nombre escrito), fotos propias, lista de productos y precios.
- Zonas y costos de envío, nombres del equipo y del reparto.
- Medio de cobro en línea y situación de facturación (el ticket sale como comprobante interno).

## Último paso: Supabase

`js/nube.js` ya sabe trabajar conectado para la caja y el panel (viene de La Estrella) y está apagado: `js/config.js` va vacío.
Al conectarlo:

1. Proyecto **propio** de La Cucha. No reutilizar el de La Estrella.
2. Partir de `laestrella/supabase/` y sumar lo que allá no existe: `pedidos` (con ítems e historial), `zonas`, `banners`, clientes de la
   web, y en productos `oferta`, `mascota` y `destacado`; en ventas, el canal.
3. Crear el pedido con una función del servidor que tome precios, stock y envío de la base, nunca del navegador.
4. Permisos: el público solo lee productos activos, zonas y banners, y ve un pedido con número y celular. Los costos no se exponen.
5. Cargar `lib/supabase.min.js` y la conexión también en las páginas de la tienda, y conectar ahí `js/web.js`.
6. Recién después, el cobro en línea, con la confirmación recibida por el servidor.

Créditos de las fotos: `img/productos/CREDITOS.md`.
