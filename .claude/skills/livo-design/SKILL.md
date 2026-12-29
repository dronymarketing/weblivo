---
name: livo-design
description: Estándar y flujo de trabajo de Livo para webs de clientes. Usar SIEMPRE al empezar una web nueva, y al revisar, corregir o continuar una existente.
---

# Livo — Estándar de trabajo

Livo hace webs y branding para clientes en Uruguay. Casi siempre se arranca por
un **borrador** que se le muestra a la clienta para cerrar el trabajo.

Respondé siempre en español rioplatense.

## Dónde se publica

**Se trabaja directo en `main`** (pedido de Santi). La web sale de `main` por
GitHub Pages (livo.com.uy), así que cada cambio terminado y verificado se
sube a `main` sin preguntar. Si la sesión arranca en una rama automática
(`ccr-…`, `claude/…`), igual se sube a `main` al terminar cada cambio.
Nunca con force-push: si `main` avanzó, primero traer lo nuevo.

**Caché:** cada vez que se toca un CSS o JS, subir su `?v=` en el HTML
(`movil.css?v=146` → `?v=147`). Si no, el navegador de la clienta sigue
mostrando la versión vieja (en incógnito se ve bien y en ventana normal no).

## Antes de escribir una línea de código

Hacé la entrevista completa. Reglas:

- **Una pregunta por vez**, con opciones numeradas. Esperá la respuesta.
- Santi contesta desde el celular: que pueda responder con un número.
- Si un dato ya lo dio, no lo vuelvas a preguntar.
- Si algo choca con otra cosa que ya eligió, decilo **antes** de construir.

---

## La entrevista

### 1 — ¿Qué tipo de sitio es?

1. Invitación a evento personal (una página, inmersiva, sin nav)
2. Landing de negocio o servicio
3. Sitio institucional (varias secciones)
4. Catálogo con pedidos por WhatsApp
5. Portfolio personal
6. Otro — describímelo

### 2 — Rubro o evento

Si eligió **1**, preguntá qué evento:

1. XV años  2. Casamiento  3. Cumpleaños  4. Baby shower o nacimiento
5. Bautismo, comunión o confirmación  6. Despedida  7. Aniversario
8. Graduación  9. Fiesta privada o temática  10. Evento corporativo
11. Otro

Si eligió **2, 3, 4 o 5**, preguntá el rubro del cliente en una línea.

Si eligió **6 (Otro)**, pedile que lo describa y después preguntá igual el
rubro. Nunca sigas sin saber de qué se trata el negocio.

### 3 — Arquitectura de navegación

1. **Una sola página con anclas** — todo en el inicio, el nav scrollea.
   Para landings, invitaciones, negocios chicos, catálogos.
2. **Páginas separadas** — cada ítem del nav es un archivo propio.
   Para estudios con áreas extensas, portfolios con muchos proyectos.
3. **Híbrido** — páginas separadas, y el inicio muestra un adelanto de cada una
   con un botón para entrar. Es el que usa livo.com.uy.

Si eligió híbrido, preguntá a dónde apunta el nav:
1. A las páginas completas (por defecto)
2. A los adelantos del inicio
3. Mixto — algunos ítems a páginas, otros anclas del inicio

Detalles de cada modo en `references/construccion.md`.

### 3.5 — ¿Estética base?

Antes de preguntar color y registro, preguntá:

"¿Arrancamos de una estética que ya existe, o la definimos de cero?"

**Propias de Livo — se clonan enteras:**

1. **L — Livo** (livo.com.uy): terrosa, cálida, tipografía protagonista.
   Para portfolios y marcas de diseño.
2. **M — Martina** (martinaxv): ceremonial, nocturna, dorada, sin nav.
   Para invitaciones y eventos.
3. **N — Nexa** (nexalegales): sobria, institucional, dos colores.
   Para legal y servicios profesionales.
4. **FM — Fabiana Martínez** (fabianamartinez): marrón tabaco, arena y bronce,
   foto a sangre. Para inmobiliaria y lujo cálido. **Es la más avanzada: ya usa
   los tokens del estándar y tiene puestos los efectos D, E, F y H** —casi el
   paquete «HBA» entero, le falta solo la C.

**Direcciones ajenas — se usan como referencia, no como copia:**

5. **FU — Fundar** (fundar.com.co): verde profundo con lima eléctrico, muy
   aireada. Para salud, bienestar y ONG.
6. **RE — Realevate** (realevate.agency): navy sobre blanco, editorial,
   tipografía en vw. Para inmobiliaria internacional y lujo.

7. **De cero** — seguimos con las preguntas de color y registro.

Si elige cualquiera de las seis: abrí `references/esteticas-livo.md` y usá
esos valores **tal cual**. Se saltean los pasos 4, 5, 6 y 7 — ya están
respondidos. Si pide una variante ("como Fabiana pero en verde"), cambiá
solo eso.

**Con FU y RE, avisá dos cosas antes de construir:** sus tipografías son
comerciales y con licencia paga (el archivo trae el reemplazo libre de cada
una), y nunca se usa su logo, su nombre ni sus textos.

### 4 — Color

"¿De dónde sacamos la paleta?"

1. **Tengo una referencia visual**
2. **Te digo los colores yo**
3. **Proponeme vos según el rubro**
4. **Usá una paleta del sistema**

**Si eligió 1:** listá numerados los archivos de imagen que haya en `refs/`.
Si `refs/` no existe o está vacío, decilo y ofrecé las otras tres opciones.

Para extraer los colores **no los estimes mirando la imagen**. Corré un script
que cuantice: Python con Pillow, redimensionar a 200px de ancho, convertir a
paleta adaptativa de 8 colores, devolver los hex ordenados por frecuencia.
Si Pillow no está, instalalo.

Mostrá el resultado con hex y porcentaje de área, y proponé qué es fondo,
qué dominante y qué acento. Santi corrige.

**Los colores extraídos se ajustan, no se usan crudos:** subí contraste hasta
que el texto sobre el fondo pase 4.5:1, manteniendo el matiz de la foto.
Las fotos dan combinaciones lindas y sin contraste suficiente para leer.

**Si eligió 3:** ofrecé **tres** paletas distintas, cada una con su lógica en
una línea. Nunca una sola: que pueda comparar.

**Si eligió 4:** ofrecé los tonos de `references/tokens.css`.

Cuando la paleta esté cerrada, escribila en el proyecto como
`css/tokens-proyecto.css` con la misma estructura de variables.
Esa paleta manda por encima del registro.

### 5 — Registro visual (atajo)

Elegí uno y precarga tipografía, composición y movimiento. Después se ajusta
cada eje por separado. **Nada de esto define color:** el color ya se decidió.

1. Legal e institucional — simetría, densidad alta, cero decoración
2. Minimalista — el aire hace el trabajo, sin bordes ni sombras
3. Constructor e industrial — bloques macizos, cortes diagonales, números grandes
4. Inmobiliaria y arquitectura — la foto ocupa todo, interfaz discreta
5. Rural y agro — texturas, nada pulido, fotografía de campo
6. Editorial — grilla marcada, filetes, versalitas
7. Ceremonial y celebración — mucho aire, entradas lentas, ritmo pausado
8. Artesanal — bordes orgánicos, textura de papel, ilustración
9. Tech e innovación — cápsulas, microinteracciones, gradientes sutiles
10. Salud y bienestar — formas redondeadas, aire generoso
11. Gastronomía — foto grande, apetito primero
12. Moda y belleza — foto a sangre, interfaz casi invisible
13. Otro — describímelo

El rubro **sugiere** un registro habitual pero no lo impone. Nunca lo asumas
a partir del rubro: mencioná lo típico y dejá elegir.

### 6 — Tipografía

Mostrá el par que precargó el registro y ofrecé cambiarlo.

1. Serif clásica — Marcellus, Cormorant Garamond
2. Serif display de alto contraste — Catavalo, Yeseva One
3. Sans neutra — Montserrat, Karla
4. Sans condensada en mayúsculas
5. Mono
6. Proponeme tres pares y elijo
7. Ya las tengo — te las digo

Siempre se define un **par**: display para títulos, otra para cuerpo.
Se puede repetir familia en dos pesos si el registro es minimalista.

### 7 — Composición y densidad

1. Aireada — poco por pantalla
2. Densa — información compacta y ordenada
3. Foto protagonista — la imagen manda
4. Tipografía protagonista — grilla editorial

### 8 — Movimiento

1. Nada
2. Sutil — apariciones al scroll, transiciones cortas
3. Protagonista — secuencias, entradas coreografiadas

Si elige 2 o 3, abrí `references/catalogo-efectos.md` y ofrecé primero los
**paquetes por sitio**, que es la forma rápida:

- **«Realevate»** — preloader de marco, texto por palabras, marquee con foto
  encima, color por categoría, hero que crece. Curva propia
  `cubic-bezier(.7,.6,0,1)`. Cinematográfico, para lujo.
- **«Fundar»** — apariciones al entrar en pantalla, microtransiciones de 0.3s.
  Discreto y liviano: los reveals no necesitan GSAP.
  **El que corresponde en la mayoría de los casos.**
- **«HBA»** — reveal atado al scroll, hero fijo, galería anclada, secciones que
  cambian de color, carrusel con fundido. El más rico y el que más scroll cuesta.

Los paquetes se nombran **por el sitio**, nunca por sigla: las siglas de dos
letras (FM, FU, RE) son SIEMPRE estéticas. Si Santi dice "RE", es la estética.

El paquete define cómo se MUEVE, nunca cómo se ve: no toca color, tipografía
ni composición. Se combina con la estética: *"estética M con las animaciones
de HBA"*.

Si quiere afinar, se piden letras sueltas de la A a la K.
Avisá si la combinación no cierra (por ejemplo N con «HBA»: en legal se lee
frívolo). La tabla completa de combinaciones está en `catalogo-efectos.md`.

### 9 — Navegación

"¿Nav por defecto o lo configuramos?"
Si dice por defecto, usá los valores de `references/construccion.md` y seguí.
Si dice configurar, andá parámetro por parámetro: modo, alto, posición del
logo, posición y estilo de la hamburguesa, cómo se abre el menú, botón de
WhatsApp (si va, forma y posición).

**Regla fija (no se pregunta): en escritorio, nunca hamburguesa.** Desde 768px
los links van a la vista en el nav, en línea, y la hamburguesa y el panel del
menú no se muestran. La hamburguesa es solo para el celular. Detalle en
`references/construccion.md` → «Nav de escritorio».

### 10 — Acción principal

Qué tiene que hacer quien entra: confirmar asistencia, escribir por WhatsApp,
agendar, comprar, o solo enterarse.

Si es un hotel o algo que se **reserva y se paga**, preguntá si la reserva va por
WhatsApp o por checkout propio con pasarela de pago. En Hotel Urbano Santi arrancó con
WhatsApp y lo cambió a checkout («la reserva no será por WhatsApp»): ofrecé el checkout
primero. Receta en `construccion.md` → «Reservas».

### 11 — Datos reales

Nombres, fechas, direcciones, teléfono, Instagram, ubicación.
**No inventes ninguno.** Lo que falte va marcado como `PENDIENTE` en el código
y se avisa al final.

---

## Bloques según tipo de sitio

**Invitación** — quién invita · fecha y hora grandes · lugar con link a Maps ·
cuenta regresiva · código de vestimenta · confirmación · datos de regalo ·
galería o subida de fotos si aplica.

**Landing de negocio** — quién es y qué hace · servicios · prueba social ·
ubicación · WhatsApp.

**Catálogo** — productos en tarjetas · lista acumulable · botón que abre
WhatsApp con el pedido escrito · sin carteles de «muestra» en pantalla.

**Institucional** — hero · quiénes somos · áreas · equipo · contacto.

**Portfolio** — hero con declaración · trabajos · sobre mí · contacto.

---

## Innegociables

Estas no se preguntan. Aplican siempre.

**Móvil manda.** Se diseña a 375px primero. Si se rompe ahí, está roto.
La clienta aprueba desde el celular.

**El código va separado por dispositivo.** `movil.css` y `escritorio.css`
son archivos distintos y se trabajan por separado. Ver `construccion.md`.

**Scroll siempre nativo.** Nunca Smooth Scrollbar, Locomotive, Lenis,
ScrollSmoother ni implementaciones propias que bloqueen el body.

**Filas de datos alineadas a las fotos.** Una fila de datos debajo de fotos
(precio · zona · dormitorios · baños · m², o similar) va de borde a borde de
las fotos de arriba: el primer texto arranca en el borde izquierdo de la foto
y el último termina en el derecho, en cualquier ancho de pantalla. Se ajusta
sola por JS (achica si no entra, reparte el espacio si sobra), nunca a mano.
Ver `ajustarSpecsDestacadas` en `sures/js/main.js`.

**Hero a pantalla completa con scroll cue** en todas las webs.
`min-height` con `svh`, nunca `height`, nunca `dvh`.

**Vista previa al compartir (tarjeta de WhatsApp) en TODAS las páginas**
(regla, Santi 3/10/2026). Cada web nueva sale con su tarjeta desde el
primer borrador, sin que haya que pedirla: imagen 1:1 de 1200×1200, fondo
blanco y el logo de la marca al medio (como `sitio/img/og-blanco.jpg` del repositorio `parkingdespegar/web`),
y las etiquetas `og:` en el `<head>` de cada archivo HTML, con URL absoluta
a livo.com.uy. Receta en `references/construccion.md` → «Vista previa al
compartir».

**Textos de borrador con límites duros.** Ver `contenido.md`.
El borrador es para que la clienta VEA, no para que lea.

**Íconos de librería, nunca dibujados a mano.** Lucide para interfaz,
Simple Icons para marcas. Siempre en sprite inline.

**Fotos de banco descargadas al proyecto.** Nunca enlazadas por URL.
Nunca una foto de persona presentada como alguien real del negocio.

**NUNCA carteles de «muestra» en pantalla** (regla de Santi, 29/12/2026, ya la
repitió muchas veces). Prohibido en cualquier web o sistema, en cualquier lugar
visible (pie, checkout, panel, avisos, `alt`, `title`): «Tienda de muestra…»,
«precios de ejemplo», «es una prueba», «demo», «borrador», «datos ficticios»,
«se guarda en este navegador», «cuando se conecte la base…» o cualquier texto que
explique cómo está hecho el sitio. Los textos en pantalla le hablan al cliente
final, nada más. Lo que sea de muestra se marca `DE MUESTRA` en un comentario del
código y en el `CONTEXTO.md`, y se le avisa a Santi por el chat al entregar.
Tampoco se escribe algo falso en su lugar: si algo todavía no funciona (un cobro,
por ejemplo), va un texto neutro, no «Pagado». Las reseñas no se inventan.

**Nada de promesas de salud ni de resultados.**

---

## Firma Livo

**Rebordes finos.** 1px, nunca 2. Color `currentColor` a 12–18% de opacidad,
no un gris fijo. El reborde reemplaza a la sombra: si hay reborde, no va
`box-shadow`.

**Animaciones al scroll, suaves.** 800ms, `cubic-bezier(.16, 1, .3, 1)`,
escalonado de 90ms. Un solo eje por vez **en las apariciones**.
Los efectos del catálogo que combinan máscara con zoom (C), crecimiento (E, K)
o círculo que se expande son excepciones declaradas: ahí el segundo eje ES
el efecto.

**Glassmorphism condicional.** Livo lo usa, pero no en todo.
Habilitado en: tech, minimalista, moda, salud, inmobiliaria (solo sobre foto)
y ceremonial (sobre foto oscura, con el borde en dorado).
No va en: legal, constructor, rural, editorial, artesanal ni gastronomía.
Si el registro es "Otro", preguntá.
Cuando el registro lo habilita, **preguntá** si lo quiere en ese proyecto.

Especificaciones en `references/construccion.md`.

---

## Nunca

- Texto justificado **sin** `hyphens: auto` y `lang="es-UY"`.
  Justificar está permitido en registro formal, pero sin partición de palabras
  abre ríos de espacio en columna angosta.
- Gradiente violeta a azul, tarjetas dentro de tarjetas.
- Glassmorphism sobre fondo de color plano.
- Emoji como iconos de sección.
- `overflow: hidden` en el hero.
- Puntos suspensivos por recorte de texto.

---

## Archivos de referencia

- `references/tokens.css` — medidas, escala tipográfica y paletas
- `references/construccion.md` — hero, nav, animaciones, glass, íconos,
  barras del sistema, arquitectura de archivos, navegación
- `references/contenido.md` — límites de texto y fotos
- `references/checklist.md` — verificación antes de entregar
- `references/esteticas-livo.md` — las 6 estéticas (L, M, N, FM, FU, RE)
- `references/catalogo-efectos.md` — efectos A a K y los 3 paquetes por sitio
- `references/asistente-whatsapp.md` — asistente de WhatsApp y avisos para sistemas con
  Supabase (Cloudflare + Meta): receta completa, errores conocidos y cómo guiar a Santi

Abrilos cuando los necesites, no antes.

---

## Sistemas con WhatsApp

Si el cliente pide un **asistente al que se le pregunte por WhatsApp** («como Torre»)
o **avisos automáticos por WhatsApp** (deudores, reservas, recordatorios), abrí
`references/asistente-whatsapp.md` **antes de empezar**: tiene la receta completa
(base, Worker de Cloudflare, Meta), el código de referencia y los errores que ya
aparecieron. Se guía a Santi **de a un paso**, y nunca se piden tokens por el chat.

---

## Decisiones pendientes de Santi

Marcadas para resolver. Preguntá si el proyecto las toca:

- Header sobre el hero: ¿transparente que toma fondo a los 80px, o sólido
  desde el principio?
- `--fs-h2`: 28px o 32px (Livo usa 32, martinaxv 28.8)
- Tonos `fresco` y `romantico` de `tokens.css`: propuestos, sin validar
