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

Todo en turquesa, por luminosidad: profundo `#064A47` (pie, precios), marca `#007B78` (barra, botones), vivo `#2FD3C0` (acento: solo de
fondo, con texto oscuro), claro `#DDF5F1`. Rojo y ámbar solo para errores y avisos. Logo real calcado a vector: `img/logo.svg`,
`img/isotipo.svg` y `js/logo.js` (el que usan las pantallas). **Nunca carteles de «muestra» en pantalla** (pedido de Santi). Letra Figtree en la tienda,
Inter Tight en el sistema.

## Es de muestra

Productos, precios, stock, proveedores, ventas, pedidos, clientes, zonas y costos de envío. El checkout **no cobra**. Hasta
conectar la base, los datos viven en cada navegador: un pedido hecho en un celular **no** aparece en el panel de otro aparato.

## PENDIENTE (dato del cliente)

- Teléfono, WhatsApp, horario e Instagram: vacíos en Ajustes; la tienda los oculta hasta que se carguen.
- **Confirmar la dirección**: «Avenida del Parque 502, Parque Carrasco» sale de un directorio de calles y coincide con las
  coordenadas del local, pero no la confirmó el negocio.
- Fotos propias, lista de productos y precios.
- Zonas y costos de envío, nombres del equipo y del reparto.
- Medio de cobro en línea y situación de facturación (el ticket sale como comprobante interno).

## Supabase

Código y base listos y probados contra un PostgreSQL local; **falta crear el proyecto y pegar los dos datos en `js/config.js`**. Guía: `supabase/LEEME.md`.
Mientras `config.js` esté vacío, todo funciona con los datos del navegador.

- `supabase/esquema.sql` (se puede repetir) y `supabase/semilla-ejemplo.sql`.
- `js/nube.js`: caja y panel. `js/nube-tienda.js`: la tienda, sin cuenta; guarda su copia aparte (`lacucha_tienda_v1`).
- El pago queda con `muestra: true`: no se cobra nada. Falta Mercado Pago y la subida de fotos de productos desde el panel.
