/* =====================================================================
   CONFIGURACIÓN DE LA MARCA — este es el único archivo que hace falta
   tocar para cambiar nombre, contacto, redes, horarios y fuente de datos.
   ===================================================================== */
window.CONFIG = {
  marca: 'Cultura Matera',
  rubro: 'Mates · Yerba · Accesorios',

  // Solo números, con código de país. Ej. Argentina: '5491123456789'
  // Vacío = WhatsApp abre el mensaje y la persona elige a quién enviarlo.
  whatsapp: '5492302444951',
  // El mismo número, como se muestra en pantalla.
  telefono: '+54 9 2302 44-4951',

  // URL completas. Vacío = se avisa que la red aún no está configurada.
  redes: { instagram: '', facebook: '', tiktok: '' },

  email: '',

  // Dirección del local. El botón del mapa la busca en Google Maps.
  direccion: 'Piérola 32, General Alvear, Mendoza',
  // Opcional: enlace exacto copiado desde Google Maps ("Compartir"). Vacío = busca la dirección.
  mapaUrl: '',
  zona: 'Argentina · Envíos a coordinar por WhatsApp',

  // Opcional: dejar [] para ocultar.
  horarios: ['Lunes a viernes, 9 a 18 h', 'Sábados, 10 a 13 h'],

  // Vacío = usa los datos de demostración de data.js.
  // Con la URL de la aplicación web de Apps Script, lee desde Google Sheets.
  apiUrl: '',

  // Enlace al documento privado (lo protege Google, no este sitio).
  sheetUrl: ''
};
