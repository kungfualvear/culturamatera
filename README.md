# Cultura Matera · Catálogo (demo)

Catálogo estático en HTML, CSS y JavaScript puro. No es una tienda: no hay carrito, pagos ni registro.

## Cómo abrirlo
Descomprimí la carpeta y abrí `index.html`. Para publicarlo, subí toda la carpeta a cualquier
hosting estático (GitHub Pages, Netlify, Cloudflare Pages).

## Qué se edita
| Para cambiar | Archivo |
|---|---|
| Nombre de marca, WhatsApp, dirección, redes, horarios | `config.js` |
| Productos y precios de la demo | `data.js` |
| Fotos | carpeta `img/` (proporción 4:5, idealmente 800×1000, WebP o JPG) |
| Colores y diseño | `styles.css` (variables al principio) |

El nombre también aparece en el `<title>` y la descripción de `index.html`.
Los textos de la portada y de "La marca" están en `app.js` (funciones `vistaInicio` y `vistaMarca`).

## Antes de publicar
- Probar el botón de WhatsApp: ya está cargado el +54 9 2302 44-4951 (`config.js`).
- Cargar las redes (y el email, si querés mostrarlo).
- Reemplazar las imágenes: son renders 3D de muestra, no fotos de productos reales.
- Reemplazar los precios y productos ficticios, y revisar horarios y textos de "La marca".

## Pasar a Google Sheets
1. Crear una hoja llamada `Productos` e importar `integracion/plantilla-productos.csv`.
2. Seguir las instrucciones de `integracion/apps-script.gs`.
3. Pegar la URL en `config.js` → `apiUrl`, y el enlace del documento en `sheetUrl`.

Formato: precios solo con números; `destacado`, `novedad`, `promocion` y `disponible` con SI/NO
(si `disponible` queda vacío se toma como SI); varias imágenes separadas por `|`.
Las imágenes pueden ser rutas locales o URL públicas.

La interfaz no cambia: `app.js` normaliza las filas, vengan de `data.js` o de la hoja.

## Pendiente (fuera del alcance de la demo)
- Inicio de sesión con Google OAuth 2.0. Hoy la pantalla de administración es informativa; el
  documento queda protegido por los permisos de Google.
- Con 100 a 200 productos conviene cargar fotos livianas (menos de 100 KB cada una).
