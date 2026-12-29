/* ============================================================
   LA CUCHA — conexión con la base de datos (Supabase)
   PENDIENTE: todavía sin conectar. Con estos dos datos vacíos el sistema
   funciona con datos de ejemplo guardados en este navegador.
   La clave que va acá es la «publishable» (pública por diseño). NUNCA pegar
   la «secret key» ni la contraseña de la base.
   ============================================================ */
window.LE_CONFIG = {
  url: '',
  clave: '',
  vivo: true,        // avisos en tiempo real entre la tienda, la caja y el panel
  whatsapp: false    // poner true cuando el servicio de WhatsApp esté conectado
};
// Solo si hay conexión configurada se carga la librería de Supabase (del propio proyecto)
(function () {
  var c = window.LE_CONFIG;
  if (c.url && c.clave) { var b = /\/(caja|panel|ingreso)(\/|$)/.test(location.pathname) ? '../' : ''; document.write('<script src="' + b + 'lib/supabase.min.js?v=1"><\/script>'); }
})();
