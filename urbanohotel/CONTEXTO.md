# Hotel Urbano — borrador

Hotel 3 estrellas en Andes 1491 esq. Av. Uruguay, Montevideo, frente al Teatro del Sodre.
Web actual: urbanomontevideo.com (Squarespace). De ahí salen los textos, precios, reseñas y fotos.

## Decisiones de la entrevista (10/12/2026)

- **Referencias:** Los Paraísos (armado de hotel: tarifas claras, comodidades con íconos,
  reserva por WhatsApp) y Rhodium (arquitectura: secciones numeradas, 40px arriba y abajo,
  hero fijo, foto a sangre, pie). De Rhodium no se toman colores ni tipografías.
  Pedido de Santi: cosas estilo Booking (selector de fechas, fichas de habitación bien armadas)
  y ningún detalle que delate IA.
- **Tipo:** una sola página con anclas. Menú = orden de las secciones:
  01 Habitaciones · 02 El hotel · 03 Servicios · 04 Recorrido · 05 Ubicación · 06 Contacto
  (Santi invirtió 01 y 02 el 11/12).
- **Estética:** de cero. **Color:** cuantizado de las 34 fotos propias del hotel
  (`css/tokens-proyecto.css`): lino `#F4F1EC`, arena `#E6E0D6`, petróleo `#1E5C5E` (textiles),
  tinta `#16130F` (logo), roble `#A59077` solo en filetes.
- **Registro:** inmobiliaria y arquitectura, foto protagonista.
- **Tipografía:** Barlow Condensed 500 en mayúsculas (títulos, repite la letra del logo) + Karla.
  Locales en `fonts/`.
- **Movimiento: paquete «HBA».** D hero fijo (sticky) · C reveal atado al scroll en las fotos a sangre ·
  E galería anclada en Recorrido · F color por sección (`data-tema`) ·
  H galerías con fundido (Splide) en las habitaciones. Apariciones con GSAP `scrub`.
  La galería anclada iba a ir en Habitaciones; se movió a Recorrido porque anclar las fichas no deja
  compararlas. El 12/12 se acortó su recorrido a la mitad (Santi: «reducí el scroll»): 0,45 de pantalla
  por foto en celular y 0,55 en escritorio.
- **Color por sección (12/12):** cada sección pinta su propio fondo, así el corte de color cae justo
  en el borde entre una y otra (antes cambiaba el fondo de toda la página a mitad de pantalla y el
  corte quedaba en cualquier lado). El nav toma el color de la sección que tiene debajo, con texto y
  logo al tono (logo negro sobre lino y arena, blanco sobre petróleo y tinta), igual que la barra de
  arriba de Android (`theme-color`). La barra de reserva del celular toma el color de la sección que
  tiene detrás. Sobre petróleo, los botones pasan a lino. Lógica en `pintarBarras()` de main.js.
- **Hero (11/12):** antetítulo solo «Montevideo»; buscador con un solo campo de fechas
  (ícono de calendario, «Llegada — Salida», como Booking) + huéspedes; cue «Ver más» con círculo
  y flecha, como Rhodium.
- **Pie (11/12):** como Rhodium: Secciones en dos columnas + Contacto con íconos, logo centrado
  chico y legal. La barra de reserva del celular se esconde cuando asoma el pie.
- **Glass:** sí, solo sobre foto (nav sobre el hero, buscador, rótulos).
- **Nav:** por defecto. Celular: logo + «Reservar» + hamburguesa con panel desde la derecha.
  Escritorio: links en línea.
- **Acción principal:** reservar online (checkout propio, ver abajo). WhatsApp +598 96 402 276 queda
  solo para consultas (Contacto, pie).

## Reserva (estilo Booking)

- El hotel no tiene motor de reservas: no hay disponibilidad real. El buscador (hero, resumen de
  Habitaciones y barra fija del celular) guarda llegada, salida, adultos y niños.
- Cada ficha calcula noches × tarifa y el botón «Reservar» lleva a `reserva.html` con la elección
  en la URL (hab, plan, precio, foto, llegada, salida, adultos, ninos). Sin fechas, abre el calendario.
- Capacidad: Matrimonial y Twin hasta 2 adultos, Triple hasta 3. Si no entran, la ficha lo dice.
- En pantalla se aclara: «Reservás online en dos pasos: tus datos y el pago».

## Checkout (`reserva.html` + `js/reserva.js`, 12/12)

- Santi pidió que la reserva no sea por WhatsApp sino con pasarela de pago (todavía sin definir).
- Paso 1 «Tus datos»: nombre, apellido, email, teléfono con prefijo, país, documento (CI/DNI/pasaporte),
  hora estimada de llegada, pedidos especiales, aceptar condiciones. Validación en español en el
  navegador; los datos se guardan en `sessionStorage` para no perderlos al volver.
- Paso 2 «Pago»: repaso del huésped (con «Editar») + espacio reservado para la pasarela y botón
  «Pagar» deshabilitado. Paso 3 «Confirmación» figura en los pasos, sin pantalla todavía.
- Resumen de la estadía a la derecha en escritorio (fijo al bajar), arriba en celular.
- Si la URL viene incompleta, muestra «Elegí tu estadía» con botón a Habitaciones.
- **PENDIENTE:** elegir proveedor (Mercado Pago, dLocal, Stripe, etc.) e integrarlo en `.pasarela`.
  El precio viaja en la URL: el servidor de la pasarela tiene que recalcular el total con sus propias
  tarifas y no confiar en lo que manda el navegador. Falta también la pantalla de confirmación y el
  aviso por mail al hotel y al huésped.
- «Ver detalles» abre una hoja (desde abajo en celular, ventana centrada en escritorio) armada con el
  contenido de la ficha (`<template class="hab__detalle">`): el texto vive una sola vez en el HTML.

## Datos: de dónde salen

- Web actual: dirección, teléfonos (2902 0482, 096 402 276), mail, Instagram, habitaciones, precios
  (USD 50 sin desayuno / 60 con desayuno; Triple USD 75), servicios, traslado, las dos reseñas.
- Investigados (Kayak, Hotels.com, Skyscanner, Planet of Hotels): check-in 15 h, check-out 11:30 h
  (otras fuentes dicen 14 h y 10 h), 20 m² en Matrimonial y Twin, niños hasta 6 años sin cargo.
- **DE MUESTRA** (Santi pidió inventar para presentar, 10/12; marcado así en el código, no en pantalla):
  Triple de 26 m², Triple con desayuno a USD 90 (y los USD 75 tomados como sin desayuno),
  cancelación gratis con 48 h de aviso, mascotas no, pagos en efectivo y tarjetas.
- No se inventan reseñas ni puntajes: las dos que hay son las reales de la web actual.

## A confirmar con el hotel antes de publicar

- Todo lo marcado DE MUESTRA y los datos investigados de arriba.
- Qué fotos son de cada tipo de habitación: se repartieron a ojo entre las de la web actual.
- Foto horizontal del lobby en buena resolución (en escritorio se usan dos verticales lado a lado).
- Logo en SVG (el que hay es PNG de la web actual, `img/logo-blanco.png`).
- Caché: cada vez que cambian CSS o JS, subir el `?v=` en index.html y reserva.html.

## Fotos descartadas de la web actual

- Paisajes de montaña (no son del hotel).
- Las que tienen pegado el círculo de Squarespace y las del vidrio con el cartel viejo «Urban Express».
