# Conectar La Cucha con Supabase

Hasta que hagas esto, el sistema funciona con **datos de ejemplo** que viven solo en el navegador.
Con la conexión, los productos, las ventas, el stock y las cuentas pasan a una **base de datos real** en la nube,
y todas las terminales (la tienda web, la caja, el celular de la administración) ven lo mismo.

Son 5 pasos y toman unos 20 minutos. **Nada de esto se manda por chat**: las contraseñas se escriben solo en Supabase.

## 1. Crear el proyecto

1. Entrá a [supabase.com](https://supabase.com) y creá una cuenta (o usá la que ya tengas).
2. **New project**. Nombre: `la-cucha`. Región: **South America (São Paulo)**, la más cercana a Uruguay.
3. Elegí una **contraseña de la base de datos** y guardala en un lugar seguro (un gestor de contraseñas). No se pega en ningún lado.
4. **Plan:** el gratuito **se pausa tras una semana sin uso** y no sirve para un comercio que vende todos los días.
   Para el local real conviene el plan **Pro** (incluye copias de seguridad diarias). Para probar, el gratuito alcanza.

## 2. Configurar el ingreso de las personas

En el proyecto: **Authentication → Sign In / Providers → Email**:

- **Confirm email: apagado.** (Si queda prendido, las personas no pueden crear su cuenta sin recibir un email.)
- **Allow new users to sign up: prendido** (después de que todos tengan su cuenta podés apagarlo).

En **Authentication → URL Configuration**:

- **Site URL:** `https://livo.com.uy/lacucha/`
- **Redirect URLs:** agregá `https://livo.com.uy/lacucha/**`

## 3. Crear las tablas (una sola vez)

1. En el proyecto: **SQL Editor → New query**.
2. Abrí el archivo `supabase/esquema.sql`, copiá **todo** el contenido, pegalo y tocá **Run**.
   Tiene que decir *Success. No rows returned*. Se puede volver a correr sin romper nada.
3. *(Solo para probar)* Si querés ver el sistema lleno de productos, corré también `supabase/semilla-ejemplo.sql`
   (81 productos de ejemplo con fotos, 10 zonas y 5 banners). **No lo corras en la base definitiva del local.**

## 4. Pasarle los dos datos al sistema

En el proyecto: **Project Settings → API**. Copiá:

- **Project URL** (algo como `https://abcdefghijklmnop.supabase.co`)
- **Publishable key** (empieza con `sb_publishable_…`; en proyectos más viejos se llama *anon public*)

Pegalos en `js/config.js`:

```js
window.LE_CONFIG = {
  url: 'https://abcdefghijklmnop.supabase.co',
  clave: 'sb_publishable_...',
  vivo: true,
  whatsapp: false
};
```

> La *publishable key* es **pública por diseño**: la seguridad la dan las reglas de la base y las cuentas de cada persona.
> **Nunca** pegues la *secret key* ni la contraseña de la base de datos.

## 5. Crear las cuentas

1. Abrí `livo.com.uy/lacucha/ingreso/` → **Crear cuenta nueva** con el email de quien administra.
   **La primera cuenta que se crea queda como Administración.** **Hacelo apenas se conecte:** la tienda es pública y hasta que exista esa cuenta cualquiera podría crearla.
2. Cada persona del equipo crea su cuenta de la misma forma. Queda como **«Sin acceso»**.
3. En el panel → **Equipo**, la administración la edita, le elige el rol (**Caja** o **Administración**) y la activa.

## Antes de abrir al público

- Cargar los productos, precios, zonas, teléfono y horario reales, y borrar los de ejemplo.
- **El cobro online no está conectado:** el pedido entra, descuenta stock y suma a las ventas, pero no se cobra nada.
  En el panel figura «A confirmar». Falta Mercado Pago.
- Copias de seguridad propias: usar como base `laestrella/supabase/kit-respaldos/`.

## Qué puede hacer el público (sin cuenta)

Solo tres funciones: `tienda_catalogo` (nunca muestra costos, proveedores ni RUT), `tienda_crear_pedido` (precios, envío y stock
los decide la base) y `tienda_pedido` (hace falta el número **y** el celular). Topes por hora: 5 pedidos por celular, 10 por conexión
y 20 búsquedas fallidas. Las tablas no se pueden leer directamente.
