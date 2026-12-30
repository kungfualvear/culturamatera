/**
 * API de solo lectura para el catálogo. Se pega en el documento de Google Sheets
 * (Extensiones > Apps Script). La hoja debe llamarse "Productos" y tener en la
 * fila 1 los nombres de columna de plantilla-productos.csv.
 *
 * Implementar > Nueva implementación > Aplicación web
 *   Ejecutar como: yo (propietario)     Quién tiene acceso: cualquier persona
 * Pegar la URL resultante en config.js → apiUrl.
 *
 * El documento sigue siendo privado: solo se publican las columnas de CAMPOS.
 */
const HOJA = 'Productos';
const CAMPOS = ['id', 'nombre', 'categoria', 'subcategoria', 'precio', 'precio_anterior',
  'descripcion', 'material', 'color', 'dimensiones', 'imagenes', 'destacado', 'novedad',
  'promocion', 'disponible', 'orden', 'incluye'];

function doGet() {
  const filas = SpreadsheetApp.getActive().getSheetByName(HOJA).getDataRange().getValues();
  const columnas = filas.shift().map(function (c) { return String(c).trim().toLowerCase(); });

  const productos = filas
    .map(function (fila) {
      const producto = {};
      CAMPOS.forEach(function (campo) {
        const i = columnas.indexOf(campo);
        if (i >= 0) producto[campo] = fila[i];
      });
      return producto;
    })
    .filter(function (p) { return p.nombre; });

  return ContentService.createTextOutput(JSON.stringify({ productos: productos }))
    .setMimeType(ContentService.MimeType.JSON);
}
