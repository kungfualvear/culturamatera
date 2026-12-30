/* =====================================================================
   Catálogo digital — JavaScript puro, sin dependencias.
   1. Utilidades   2. Fuente de datos   3. Estado y filtros
   4. Componentes  5. Vistas            6. Navegación y eventos
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- 1. Utilidades ---------- */
  const CFG = window.CONFIG;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
  const pesos = (n) => formato.format(n);
  const plural = (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`;
  const unicos = (lista) => [...new Set(lista.filter(Boolean))];
  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  const CATEGORIAS = ['Mates', 'Bombillas', 'Termos', 'Yerba', 'Accesorios', 'Combos'];
  const ORDENES = { relevancia: 'Relevancia', 'precio-asc': 'Precio: menor a mayor', 'precio-desc': 'Precio: mayor a menor', novedades: 'Novedades' };
  const NAV = [['inicio', 'Inicio'], ['catalogo', 'Catálogo'], ['combos', 'Combos y promos'], ['marca', 'La marca'], ['contacto', 'Contacto']];

  const ICONO_WA = '<svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.5z"/><path d="M9 8.5c-.3 2.800 3.4 6.600 6.300 6.300l.6-1.4-2-1-1 .9c-1.200-.5-2.200-1.500-2.700-2.700l.9-1-1-2z"/></svg>';

  const ICONO_PIN = '<svg class="pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.500a7 7 0 0 1 14 0C19 14.900 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>';

  const trazo = (d, clase = '') => `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONO_X = trazo('M6 6l12 12M18 6 6 18', 'icono-chico');
  const ICONO_ANT = trazo('M15 5l-7 7 7 7');
  const ICONO_SIG = trazo('M9 5l7 7-7 7');
  const ICONO_ENGRANAJE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.88 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.88.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.88V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>';

  /* ---------- 2. Fuente de datos ---------- */
  const aNumero = (v) => {
    if (typeof v === 'number') return v;
    const limpio = String(v ?? '').replace(/,\d{1,2}$/, '').replace(/\D/g, '');
    return limpio ? Number(limpio) : null;
  };
  const aBooleano = (v, porDefecto = false) => {
    if (typeof v === 'boolean') return v;
    if (v === undefined || v === null || v === '') return porDefecto;
    return ['si', 'true', '1', 'x', 'verdadero'].includes(norm(v));
  };
  const aLista = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[|,\n]+/)).map((s) => String(s).trim()).filter(Boolean);
  /* "Calabaza y cuero" → ["Calabaza", "Cuero"] para poder filtrar por material base */
  const materialesBase = (texto) => unicos(String(texto ?? '').split(/\s*(?:,|\+|\/|\sy\s)\s*/i).map((parte) => {
    const palabra = parte.trim().split(/\s+/)[0] || '';
    return palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
  }));

  /* Convierte cualquier fila (demo o Google Sheets) al formato que usa la interfaz. */
  function normalizar(fila, i) {
    const precio = aNumero(fila.precio);
    const anterior = aNumero(fila.precio_anterior);
    const p = {
      ...fila,
      id: String(fila.id || `P${i + 1}`).trim(),
      nombre: String(fila.nombre || '').trim(),
      categoria: String(fila.categoria || 'Accesorios').trim(),
      subcategoria: String(fila.subcategoria || '').trim(),
      precio: precio ?? 0,
      precio_anterior: anterior && anterior > precio ? anterior : null,
      descripcion: String(fila.descripcion || ''),
      imagenes: aLista(fila.imagenes),
      incluye: aLista(fila.incluye),
      destacado: aBooleano(fila.destacado),
      novedad: aBooleano(fila.novedad),
      promocion: aBooleano(fila.promocion),
      disponible: aBooleano(fila.disponible, true),
      orden: aNumero(fila.orden) ?? i + 1,
    };
    p.materiales = materialesBase(p.material);
    p.busqueda = norm(`${p.nombre} ${p.descripcion}`);
    return p;
  }

  async function obtenerProductos({ simular } = {}) {
    if (simular) await new Promise((r) => setTimeout(r, simular === 'carga' ? 3000 : 600));
    if (simular === 'error') throw new Error('Error simulado');
    let filas;
    if (CFG.apiUrl) {
      const resp = await fetch(CFG.apiUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      filas = Array.isArray(json) ? json : json.productos;
    } else {
      await new Promise((r) => setTimeout(r, 250));
      filas = window.DEMO_PRODUCTOS;
    }
    if (!Array.isArray(filas)) throw new Error('Formato de datos inesperado');
    return filas.map(normalizar).filter((p) => p.nombre);
  }

  /* ---------- 3. Estado y filtros ---------- */
  const filtrosVacios = () => ({ q: '', cat: '', sub: [], mat: [], min: null, max: null, disp: 'todos', promo: false, orden: 'relevancia' });
  const estado = { carga: 'cargando', productos: [], filtros: filtrosVacios() };
  const porId = (id) => estado.productos.find((p) => norm(p.id) === norm(id));

  function filtrar(f = estado.filtros) {
    const palabras = norm(f.q).split(/\s+/).filter(Boolean);
    const lista = estado.productos.filter((p) =>
      palabras.every((t) => p.busqueda.includes(t)) &&
      (!f.cat || p.categoria === f.cat) &&
      (!f.sub.length || f.sub.includes(p.subcategoria)) &&
      (!f.mat.length || f.mat.some((m) => p.materiales.includes(m))) &&
      (f.min === null || p.precio >= f.min) &&
      (f.max === null || p.precio <= f.max) &&
      (f.disp === 'todos' || p.disponible === (f.disp === 'si')) &&
      (!f.promo || p.promocion));
    const relevancia = (a, b) => {
      const enNombre = (p) => (palabras.length && palabras.every((t) => norm(p.nombre).includes(t)) ? 0 : 1);
      return enNombre(a) - enNombre(b) || b.disponible - a.disponible || a.orden - b.orden;
    };
    const comparadores = {
      relevancia,
      'precio-asc': (a, b) => a.precio - b.precio,
      'precio-desc': (a, b) => b.precio - a.precio,
      novedades: (a, b) => b.novedad - a.novedad || relevancia(a, b),
    };
    return lista.sort(comparadores[f.orden]);
  }

  /* ---------- 4. Componentes ---------- */
  const descuento = (p) => (p.precio_anterior ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0);

  function etiquetas(p) {
    const t = [];
    if (!p.disponible) t.push('<span class="tag tag--off">No disponible</span>');
    if (p.promocion) t.push(`<span class="tag tag--promo">${descuento(p) ? `−${descuento(p)}%` : 'Promo'}</span>`);
    if (p.novedad) t.push('<span class="tag">Nuevo</span>');
    return t.length ? `<span class="tags">${t.join('')}</span>` : '';
  }

  const precio = (p) => `<span class="precio">
    <strong>${pesos(p.precio)}</strong>
    ${p.precio_anterior ? `<s aria-label="Precio anterior ${esc(pesos(p.precio_anterior))}">${pesos(p.precio_anterior)}</s>` : ''}
  </span>`;

  const foto = (src, alt, extra = 'loading="lazy"') =>
    `<img src="${esc(src || '')}" alt="${esc(alt)}" width="800" height="1000" decoding="async" ${extra}>`;

  const tarjeta = (p) => `<article class="tarjeta${p.disponible ? '' : ' tarjeta--off'}">
    <a href="#producto-${esc(norm(p.id))}">
      <span class="tarjeta__foto">${foto(p.imagenes[0], p.nombre)}${etiquetas(p)}</span>
      <h3 class="tarjeta__nombre">${esc(p.nombre)}</h3>
      <span class="tarjeta__tipo">${esc(p.subcategoria || p.categoria)}</span>
      ${precio(p)}
    </a>
  </article>`;

  const grilla = (lista, clase = '') => `<div class="grilla ${clase}">${lista.map(tarjeta).join('')}</div>`;
  const carril = (lista) => `<div class="carril">${lista.map(tarjeta).join('')}</div>`;

  function enlaceWA(texto) {
    const numero = String(CFG.whatsapp || '').replace(/\D/g, '');
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }
  const mensajeGeneral = () => `Hola, quisiera hacer una consulta sobre el catálogo de ${CFG.marca}.`;
  const mensajeProducto = (p) =>
    `Hola, quisiera consultar por el producto ${p.nombre}, cuyo precio publicado es ${pesos(p.precio)}.` +
    (p.disponible ? '' : ' Figura como no disponible: ¿cuándo vuelve a haber?');
  const botonWA = (texto, etiqueta, clase = '') =>
    `<a class="btn btn--wa ${clase}" href="${esc(enlaceWA(texto))}" target="_blank" rel="noopener">${ICONO_WA}<span>${esc(etiqueta)}</span></a>`;

  const enlaceMapa = () => CFG.mapaUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${CFG.direccion}, Argentina`)}`;
  const botonMapa = (clase = 'btn--linea') => (CFG.direccion
    ? `<a class="btn ${clase}" href="${esc(enlaceMapa())}" target="_blank" rel="noopener">${ICONO_PIN}<span>Abrir en Google Maps</span></a>` : '');

  function redes() {
    const nombres = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' };
    return `<ul class="redes">${Object.entries(nombres).map(([k, n]) => CFG.redes?.[k]
      ? `<li><a href="${esc(CFG.redes[k])}" target="_blank" rel="noopener">${n}</a></li>`
      : `<li><button type="button" data-accion="red-pendiente" data-red="${n}">${n}</button></li>`).join('')}</ul>`;
  }

  /* Galería deslizable: la usan la ficha y el visor ampliado. */
  function galeria(p, { zoom = false } = {}) {
    const fotos = p.imagenes.length ? p.imagenes : [''];
    const varias = fotos.length > 1;
    return `<div class="galeria" data-galeria>
      <div class="galeria__marco">
        <div class="galeria__pista" role="region" tabindex="0" aria-label="Fotografías de ${esc(p.nombre)}">
          ${fotos.map((src, i) => {
            const img = foto(src, `${p.nombre}, foto ${i + 1} de ${fotos.length}`, i ? 'loading="lazy"' : '');
            return zoom ? `<button type="button" class="galeria__item" data-accion="ampliar" data-id="${esc(p.id)}" data-i="${i}" aria-label="Ampliar foto ${i + 1}">${img}</button>`
              : `<div class="galeria__item">${img}</div>`;
          }).join('')}
        </div>
        ${varias ? `<button type="button" class="galeria__flecha galeria__flecha--ant" data-paso="-1" aria-label="Foto anterior">${ICONO_ANT}</button>
        <button type="button" class="galeria__flecha galeria__flecha--sig" data-paso="1" aria-label="Foto siguiente">${ICONO_SIG}</button>
        <span class="galeria__contador" aria-live="polite">1 / ${fotos.length}</span>` : ''}
      </div>
      ${varias ? `<div class="galeria__minis">${fotos.map((src, i) =>
        `<button type="button" data-ir="${i}" aria-label="Ver foto ${i + 1}" aria-current="${i === 0}">${foto(src, '', 'loading="lazy"')}</button>`).join('')}</div>` : ''}
    </div>`;
  }

  function activarGaleria(raiz, inicio = 0) {
    const el = $('[data-galeria]', raiz);
    if (!el) return;
    const pista = $('.galeria__pista', el);
    const total = pista.children.length;
    let actual = inicio;
    const marcar = (i) => {
      actual = i;
      const contador = $('.galeria__contador', el);
      if (contador) contador.textContent = `${i + 1} / ${total}`;
      $$('[data-ir]', el).forEach((b, n) => b.setAttribute('aria-current', n === i));
    };
    const ir = (i, suave = true) => {
      const destino = (i + total) % total;
      pista.scrollTo({ left: destino * pista.clientWidth, behavior: suave && !reducirMovimiento.matches ? 'smooth' : 'auto' });
      marcar(destino);
    };
    el.addEventListener('click', (e) => {
      const paso = e.target.closest('[data-paso]');
      const mini = e.target.closest('[data-ir]');
      if (paso) ir(actual + Number(paso.dataset.paso));
      if (mini) ir(Number(mini.dataset.ir));
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual + 1, false); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual - 1, false); }
    });
    let espera;
    pista.addEventListener('scroll', () => {
      clearTimeout(espera);
      espera = setTimeout(() => marcar(Math.round(pista.scrollLeft / pista.clientWidth) || 0), 90);
    }, { passive: true });
    if (inicio) ir(inicio, false);
  }

  const titulo = (texto, enlace) => `<header class="titulo">
    <h2>${esc(texto)}</h2>
    ${enlace || ''}
  </header>`;

  const verTodo = (texto, filtro) => `<a class="enlace" href="#catalogo" data-filtro='${esc(JSON.stringify(filtro))}'>${esc(texto)}</a>`;

  /* ---------- 5. Vistas ---------- */
  const esqueleto = () => `<section class="contenedor seccion" aria-busy="true">
    <p class="cargando" role="status">Cargando productos…</p>
    <div class="grilla">${'<div class="esqueleto"><span></span><i></i><i></i></div>'.repeat(6)}</div>
  </section>`;

  const vacio = (tituloTxt, texto, acciones) => `<div class="vacio">
    <h2>${esc(tituloTxt)}</h2><p>${esc(texto)}</p><div class="acciones">${acciones}</div>
  </div>`;

  const vistaError = () => `<section class="contenedor seccion">${vacio('No pudimos cargar el catálogo',
    'Revisá tu conexión e intentá de nuevo. También podés consultarnos directamente.',
    `<button type="button" class="btn" data-accion="reintentar">Reintentar</button>${botonWA(mensajeGeneral(), 'WhatsApp', 'btn--linea')}`)}</section>`;

  function tarjetaCombo(p, detalle = false) {
    const partes = p.incluye.map(porId).filter(Boolean);
    return `<article class="combo">
      <a class="combo__foto" href="#producto-${esc(norm(p.id))}">${foto(p.imagenes[0], p.nombre)}${etiquetas(p)}</a>
      <div class="combo__texto">
        ${p.promocion && p.disponible ? '<p class="vigente">Promoción vigente</p>' : ''}
        <h3><a href="#producto-${esc(norm(p.id))}">${esc(p.nombre)}</a></h3>
        <p>${esc(p.descripcion)}</p>
        ${detalle && partes.length ? `<ul class="combo__partes">${partes.map((x) => `<li>${esc(x.nombre)}</li>`).join('')}</ul>` : ''}
        ${precio(p)}
        <a class="btn btn--linea" href="#producto-${esc(norm(p.id))}">Ver combo</a>
      </div>
    </article>`;
  }

  function vistaInicio() {
    const ps = estado.productos;
    const destacados = filtrar(filtrosVacios()).filter((p) => p.destacado && p.disponible && p.categoria !== 'Combos').slice(0, 6);
    const novedades = ps.filter((p) => p.novedad).sort((a, b) => a.orden - b.orden);
    const combos = ps.filter((p) => p.categoria === 'Combos' && p.disponible);
    const categorias = CATEGORIAS.map((c) => {
      const de = ps.filter((p) => p.categoria === c);
      const portada = de.find((p) => p.destacado) || de[0];
      return portada ? { c, n: de.length, img: portada.imagenes[0] } : null;
    }).filter(Boolean);

    return `
    <section class="portada">
      <picture>
        <source media="(min-width: 600px) and (min-aspect-ratio: 1/1)" srcset="img/portada-ancha.webp">
        <img src="img/portada.webp" alt="Mate imperial, termo forrado en cuero y bombilla sobre una mesa de madera" width="1000" height="1250" fetchpriority="high">
      </picture>
      <div class="portada__texto contenedor">
        <h1>La ronda empieza<br>con un buen mate.</h1>
        <p>Mates, yerba y accesorios elegidos para todos los días y para regalar.</p>
        <a class="btn btn--claro" href="#catalogo" data-filtro="{}">Explorar el catálogo</a>
      </div>
    </section>

    <section class="contenedor seccion">
      ${titulo('Categorías')}
      <div class="categorias">${categorias.map(({ c, n, img }) => `
        <a href="#catalogo" data-filtro='${esc(JSON.stringify({ cat: c }))}'>
          <span class="categorias__foto">${foto(img, '')}</span><span class="categorias__texto"><strong>${c}</strong><small>${plural(n)}</small></span>
        </a>`).join('')}
      </div>
    </section>

    ${destacados.length ? `<section class="contenedor seccion">
      ${titulo('Destacados', verTodo('Ver todo', {}))}
      ${grilla(destacados)}
    </section>` : ''}

    ${novedades.length ? `<section class="contenedor seccion">
      ${titulo('Novedades', verTodo('Ver todas', { orden: 'novedades' }))}
      ${carril(novedades)}
    </section>` : ''}

    ${combos.length ? `<section class="banda">
      <div class="contenedor seccion">
        ${titulo('Combos y promociones', '<a class="enlace" href="#combos">Ver todos</a>')}
        <div class="combos">${combos.slice(0, 2).map((p) => tarjetaCombo(p)).join('')}</div>
      </div>
    </section>` : ''}

    <section class="contenedor seccion relato">
      ${foto('img/mat-001-3.webp', 'Detalle de costuras en cuero y virola de un mate imperial')}
      <div>
        <h2>Tradición que se usa todos los días</h2>
        <p>${esc(CFG.marca)} reúne mates, yerba y accesorios con materiales nobles y una estética simple, para acompañar la costumbre más argentina de compartir.</p>
        <a class="enlace" href="#marca">Conocer más</a>
      </div>
    </section>

    <section class="contenedor seccion llamado">
      <h2>¿Buscás algo en particular?</h2>
      <p>Escribinos y te ayudamos a elegir el mate, el termo o el regalo.</p>
      ${botonWA(mensajeGeneral(), 'Consultar por WhatsApp')}
      ${CFG.direccion ? `<div class="local"><p><strong>Visitanos</strong><br>${esc(CFG.direccion)}</p>${botonMapa()}</div>` : ''}
    </section>`;
  }

  /* --- Catálogo --- */
  function panelFiltros(prefijo) {
    const f = estado.filtros;
    const base = f.cat ? estado.productos.filter((p) => p.categoria === f.cat) : estado.productos;
    const subs = unicos(base.map((p) => p.subcategoria)).sort();
    const mats = unicos(estado.productos.flatMap((p) => p.materiales)).sort();
    const precios = estado.productos.map((p) => p.precio);
    const opcion = (tipo, nombre, valor, texto, marcada) =>
      `<label class="opcion"><input type="${tipo}" name="${prefijo}-${nombre}" data-f="${nombre}" value="${esc(valor)}" ${marcada ? 'checked' : ''}><span>${esc(texto)}</span></label>`;
    const grupo = (leyenda, contenido) => `<fieldset><legend>${leyenda}</legend><div class="opciones">${contenido}</div></fieldset>`;
    return `<div class="panel">
      ${grupo('Categoría', ['', ...CATEGORIAS].map((c) => opcion('radio', 'cat', c, c || 'Todas', f.cat === c)).join(''))}
      ${grupo('Subcategoría', !f.cat ? '<p class="ayuda">Elegí una categoría para ver sus subcategorías.</p>'
        : subs.map((s) => opcion('checkbox', 'sub', s, s, f.sub.includes(s))).join(''))}
      ${grupo('Material', mats.map((m) => opcion('checkbox', 'mat', m, m, f.mat.includes(m))).join(''))}
      <fieldset><legend>Rango de precios (ARS)</legend>
        <div class="rango">
          <label>Desde<input type="number" inputmode="numeric" min="0" step="1000" data-f="min" value="${f.min ?? ''}" placeholder="${Math.min(...precios)}"></label>
          <label>Hasta<input type="number" inputmode="numeric" min="0" step="1000" data-f="max" value="${f.max ?? ''}" placeholder="${Math.max(...precios)}"></label>
        </div>
      </fieldset>
      ${grupo('Disponibilidad', [['todos', 'Todos'], ['si', 'Disponibles'], ['no', 'No disponibles']]
        .map(([v, t]) => opcion('radio', 'disp', v, t, f.disp === v)).join(''))}
      ${grupo('Promociones', opcion('checkbox', 'promo', '1', 'Solo en promoción', f.promo))}
    </div>`;
  }

  function chipsActivos() {
    const f = estado.filtros;
    const chips = [];
    const chip = (texto, clave, valor = '') => chips.push(
      `<button type="button" class="chip" data-accion="quitar" data-clave="${clave}" data-valor="${esc(valor)}" aria-label="Quitar filtro ${esc(texto)}">${esc(texto)} ${ICONO_X}</button>`);
    if (f.q) chip(`“${f.q}”`, 'q');
    if (f.cat) chip(f.cat, 'cat');
    f.sub.forEach((s) => chip(s, 'sub', s));
    f.mat.forEach((m) => chip(m, 'mat', m));
    if (f.min !== null) chip(`Desde ${pesos(f.min)}`, 'min');
    if (f.max !== null) chip(`Hasta ${pesos(f.max)}`, 'max');
    if (f.disp !== 'todos') chip(f.disp === 'si' ? 'Disponibles' : 'No disponibles', 'disp');
    if (f.promo) chip('En promoción', 'promo');
    return chips.length ? `${chips.join('')}<button type="button" class="enlace" data-accion="limpiar">Limpiar todo</button>` : '';
  }

  const cantidadFiltros = () => {
    const f = estado.filtros;
    return f.sub.length + f.mat.length + !!f.cat + (f.min !== null) + (f.max !== null) + (f.disp !== 'todos') + f.promo;
  };

  function vistaCatalogo() {
    const f = estado.filtros;
    return `<section class="contenedor seccion seccion--catalogo">
      <header class="titulo"><h1 id="cat-titulo">${esc(f.cat || 'Todos los productos')}</h1></header>
      <div class="pestanias" role="group" aria-label="Categorías">
        ${['', ...CATEGORIAS].map((c) => `<button type="button" data-accion="categoria" data-valor="${c}" aria-pressed="${f.cat === c}">${c || 'Todo'}</button>`).join('')}
      </div>
      <div class="catalogo">
        <aside class="lateral" aria-label="Filtros" id="lateral">${panelFiltros('l')}</aside>
        <div>
          <div class="barra">
            <button type="button" class="btn btn--linea solo-movil" data-accion="abrir-hoja">Filtros <b id="n-filtros"></b></button>
            <p id="conteo" role="status"></p>
            <label class="orden"><span class="oculto">Ordenar por</span>
              <select id="orden">${Object.entries(ORDENES).map(([v, t]) => `<option value="${v}" ${f.orden === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
            </label>
          </div>
          <div class="chips" id="chips"></div>
          <h2 class="oculto">Resultados</h2>
          <div id="resultados"></div>
        </div>
      </div>
    </section>`;
  }

  /* Actualiza solo resultados e indicadores, sin perder el foco de los campos. */
  function actualizarResultados() {
    if (!$('#resultados')) return;
    const lista = filtrar();
    const n = cantidadFiltros();
    $('#resultados').innerHTML = lista.length ? grilla(lista, 'grilla--catalogo') : vacio('Sin resultados',
      estado.filtros.min !== null && estado.filtros.max !== null && estado.filtros.min > estado.filtros.max
        ? 'El precio “Desde” es mayor que el precio “Hasta”. Revisá el rango.'
        : 'No hay productos que coincidan con esa búsqueda y esos filtros.',
      `<button type="button" class="btn" data-accion="limpiar">Limpiar filtros</button>${botonWA(mensajeGeneral(), 'Preguntar por WhatsApp', 'btn--linea')}`);
    $('#conteo').textContent = plural(lista.length);
    $('#chips').innerHTML = chipsActivos();
    $('#n-filtros').textContent = n ? `(${n})` : '';
    $('#cat-titulo').textContent = estado.filtros.cat || 'Todos los productos';
    $$('.pestanias button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.valor === estado.filtros.cat));
    $('#hoja-ver').textContent = `Ver ${plural(lista.length)}`;
  }

  /* Reconstruye los paneles de filtros (cambio de categoría o limpieza). */
  function refrescarPaneles() {
    const foco = document.activeElement?.matches('[data-f]') ? { n: document.activeElement.name, v: document.activeElement.value } : null;
    if ($('#lateral')) $('#lateral').innerHTML = panelFiltros('l');
    if ($('#hoja-filtros').open) $('#hoja-cuerpo').innerHTML = panelFiltros('h');
    if (foco) $(`[name="${CSS.escape(foco.n)}"][value="${CSS.escape(foco.v)}"]`)?.focus();
  }

  function sincronizarControles() {
    $('#q').value = estado.filtros.q;
    if ($('#orden')) $('#orden').value = estado.filtros.orden;
    refrescarPaneles();
    actualizarResultados();
  }

  /* --- Ficha --- */
  function vistaProducto(id) {
    const p = porId(id);
    if (!p) return `<section class="contenedor seccion">${vacio('No encontramos ese producto', 'Puede que ya no esté publicado.', '<a class="btn" href="#catalogo">Volver al catálogo</a>')}</section>`;
    const partes = p.incluye.map(porId).filter(Boolean);
    const relacionados = estado.productos.filter((x) => x.categoria === p.categoria && x.id !== p.id && x.disponible)
      .sort((a, b) => (b.subcategoria === p.subcategoria) - (a.subcategoria === p.subcategoria) || a.orden - b.orden).slice(0, 4);
    const datos = [['Material', p.material], ['Color', p.color], [p.categoria === 'Yerba' ? 'Contenido' : 'Dimensiones', p.dimensiones], ['Disponibilidad', p.disponible ? 'Disponible' : 'No disponible'], ['Código', p.id]];
    const etiquetaWA = p.disponible ? 'Consultar por WhatsApp' : 'Consultar reposición';
    return `<article class="contenedor ficha">
      <nav class="migas" aria-label="Ubicación">
        <a href="#catalogo">${ICONO_ANT}Catálogo</a>
        <a href="#catalogo" data-filtro='${esc(JSON.stringify({ cat: p.categoria }))}'>${esc(p.categoria)}</a>
      </nav>
      <div class="ficha__galeria">${galeria(p, { zoom: true })}</div>
      <div class="ficha__info">
        <h1>${esc(p.nombre)}</h1>
        <p class="ficha__tipo">${esc([p.categoria, p.subcategoria].filter(Boolean).join(' · '))}</p>
        ${etiquetas(p)}
        ${precio(p)}
        ${p.precio_anterior && p.promocion ? `<p class="ahorro">Promoción vigente · Ahorrás ${pesos(p.precio_anterior - p.precio)}</p>` : ''}
        <p class="estado ${p.disponible ? 'estado--si' : 'estado--no'}">${p.disponible ? 'Disponible' : 'No disponible por el momento'}</p>
        <p class="ficha__desc">${esc(p.descripcion)}</p>
        ${botonWA(mensajeProducto(p), etiquetaWA, 'btn--ancho')}
        <dl>${datos.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${partes.length ? `<h2 class="subtitulo">Incluye</h2><ul class="incluye">${partes.map((x) => `
          <li><a href="#producto-${esc(norm(x.id))}">${foto(x.imagenes[0], '')}<span>${esc(x.nombre)}<small>${pesos(x.precio)} por separado</small></span></a></li>`).join('')}</ul>` : ''}
      </div>
      <div class="barra-consulta">${precio(p)}${botonWA(mensajeProducto(p), p.disponible ? 'Consultar' : 'Reposición')}</div>
    </article>
    ${relacionados.length ? `<section class="contenedor seccion">${titulo('También te puede interesar')}${grilla(relacionados)}</section>` : ''}`;
  }

  function vistaCombos() {
    const combos = filtrar({ ...filtrosVacios(), cat: 'Combos' });
    const promos = filtrar({ ...filtrosVacios(), promo: true }).filter((p) => p.categoria !== 'Combos' && p.disponible);
    return `<section class="contenedor seccion">
      <header class="titulo"><h1>Combos y promociones</h1></header>
      ${combos.length ? `<div class="combos combos--pagina">${combos.map((p) => tarjetaCombo(p, true)).join('')}</div>` : '<p>No hay combos publicados en este momento.</p>'}
    </section>
    ${promos.length ? `<section class="contenedor seccion">${titulo('Otras promociones')}${grilla(promos)}</section>` : ''}`;
  }

  const vistaMarca = () => `<section class="contenedor seccion texto">
    <h1>Tradición que se usa todos los días</h1>
    <p>El mate no necesita presentación: se ceba, se pasa y vuelve. En ${esc(CFG.marca)} buscamos piezas que estén a la altura de esa costumbre, hechas para usarse mucho y envejecer bien.</p>
    <img class="texto__foto" src="img/portada-ancha.webp" alt="Mate, termo y bombilla sobre madera" width="1600" height="840" loading="lazy">
    <div class="valores">
      <div><h2>Materiales</h2><p>Cuero vacuno, calabaza, algarrobo, alpaca y acero inoxidable.</p></div>
      <div><h2>Elección</h2><p>Un catálogo acotado, con información clara y precios a la vista.</p></div>
      <div><h2>Atención</h2><p>Sin carritos ni formularios: hablás directamente con nosotros.</p></div>
    </div>
    <p class="nota">Texto de ejemplo: reemplazalo por la historia real de la marca.</p>
  </section>`;

  const datosContacto = () => `
    ${CFG.direccion ? `<a class="ubicacion" href="${esc(enlaceMapa())}" target="_blank" rel="noopener">${ICONO_PIN}<span>${esc(CFG.direccion)}</span></a>` : ''}
    <p>${esc(CFG.zona)}</p>
    <a class="ubicacion" href="${esc(enlaceWA(mensajeGeneral()))}" target="_blank" rel="noopener">${ICONO_WA}<span>${esc(CFG.telefono || 'WhatsApp')}</span></a>
    ${CFG.email ? `<p><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></p>` : ''}
    ${CFG.horarios?.length ? `<ul class="horarios">${CFG.horarios.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}`;

  const vistaContacto = () => `<section class="contenedor seccion texto">
    <h1>Hablemos de mates</h1>
    <p>Consultá stock, formas de entrega o pedí una recomendación.</p>
    <div class="acciones">${botonWA(mensajeGeneral(), 'Escribir por WhatsApp')}${botonMapa()}</div>
    ${CFG.whatsapp ? '' : '<p class="nota">Demo: todavía no hay un número configurado. WhatsApp abre el mensaje y podés elegir a quién enviarlo.</p>'}
    <div class="valores">
      <div><h2>Información</h2>${datosContacto()}</div>
      <div><h2>Redes</h2>${redes()}</div>
    </div>
  </section>`;

  const vistaAdmin = () => `<section class="contenedor seccion texto">
    <h1>Acceso del propietario</h1>
    <p>Los productos se van a editar en un documento privado de Google Sheets.</p>
    <div class="alerta"><strong>Autenticación todavía no implementada.</strong> Esta demo no pide usuario ni contraseña y no guarda credenciales. El inicio de sesión real con Google OAuth 2.0 y la autorización de la cuenta propietaria se implementarán más adelante.</div>
    <ol class="pasos">
      <li><b>Identificación.</b> El propietario entra con su cuenta de Google (OAuth 2.0).</li>
      <li><b>Autorización.</b> Solo la cuenta propietaria puede acceder al documento.</li>
      <li><b>Edición.</b> Carga precios, fotos y disponibilidad en la hoja.</li>
      <li><b>Publicación.</b> El catálogo lee la hoja mediante Google Apps Script.</li>
    </ol>
    <div class="acciones">
      <a class="btn" href="${esc(CFG.sheetUrl || 'https://docs.google.com/spreadsheets/')}" target="_blank" rel="noopener">Abrir Google Sheets</a>
      <button type="button" class="btn btn--linea" data-accion="copiar-datos">Copiar datos para la hoja</button>
    </div>
    <p class="nota">El documento lo protegen los permisos de Google. “Copiar datos” permite pegar los productos de ejemplo en una hoja vacía, ya ordenados en columnas.</p>
    <textarea id="copia" class="copia" readonly hidden aria-label="Datos para copiar"></textarea>
    <h2 class="subtitulo">Probar estados de la demo</h2>
    <div class="acciones">
      <button type="button" class="btn btn--linea" data-accion="simular" data-valor="carga">Ver carga</button>
      <button type="button" class="btn btn--linea" data-accion="simular" data-valor="error">Ver error</button>
    </div>
    <p class="nota">Fuente actual: ${CFG.apiUrl ? 'Google Sheets (Apps Script)' : 'datos de demostración (data.js)'} · ${plural(estado.productos.length)}</p>
  </section>`;

  /* ---------- 6. Navegación y eventos ---------- */
  const app = $('#app');
  const posiciones = {};
  let rutaActual = null;

  function leerRuta() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
    if (h.startsWith('producto-')) return { vista: 'producto', id: h.slice(9), hash: h };
    const vista = ['inicio', 'catalogo', 'combos', 'marca', 'contacto', 'admin'].includes(h) ? h : 'inicio';
    return { vista, hash: vista };
  }

  function render() {
    const ruta = leerRuta();
    const sinDatos = ['marca', 'contacto', 'admin'].includes(ruta.vista);
    if (!sinDatos && estado.carga === 'cargando') app.innerHTML = esqueleto();
    else if (!sinDatos && estado.carga === 'error') app.innerHTML = vistaError();
    else {
      const vistas = { inicio: vistaInicio, catalogo: vistaCatalogo, producto: () => vistaProducto(ruta.id), combos: vistaCombos, marca: vistaMarca, contacto: vistaContacto, admin: vistaAdmin };
      app.innerHTML = vistas[ruta.vista]();
      if (ruta.vista === 'catalogo') actualizarResultados();
      if (ruta.vista === 'producto') activarGaleria(app);
    }
    const p = ruta.vista === 'producto' && porId(ruta.id);
    document.title = `${p ? p.nombre : (NAV.find(([v]) => v === ruta.vista)?.[1] || 'Administración')} · ${CFG.marca}`;
    document.body.dataset.vista = ruta.vista;
    $$('[data-nav] a, .pie nav a').forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${ruta.vista}`));
    const flotante = $('#flotante');
    flotante.href = enlaceWA(mensajeGeneral());
    flotante.hidden = ['producto', 'admin', 'contacto'].includes(ruta.vista);
  }

  function navegar() {
    const nueva = leerRuta();
    if (rutaActual) posiciones[rutaActual.hash] = window.scrollY;
    const volviendo = rutaActual?.vista === 'producto' && nueva.vista !== 'producto';
    rutaActual = nueva;
    cerrarTodo();
    render();
    window.scrollTo({ top: volviendo ? posiciones[nueva.hash] || 0 : 0, behavior: 'instant' });
    /* no quitar el foco a quien está escribiendo en el buscador */
    if (document.activeElement !== $('#q')) app.focus({ preventScroll: true });
  }

  function cerrarTodo() {
    $$('dialog[open]').forEach((d) => d.close());
    abrirMenu(false);
    if (leerRuta().vista !== 'catalogo') abrirBuscador(false);
  }

  function abrirMenu(abrir) {
    document.body.classList.toggle('menu-abierto', abrir);
    $('[data-accion="menu"]').setAttribute('aria-expanded', abrir);
  }
  function abrirBuscador(abrir) {
    document.body.classList.toggle('buscando', abrir);
    $('[data-accion="buscar"]').setAttribute('aria-expanded', abrir);
  }

  let temporizador;
  function avisar(texto) {
    const el = $('#aviso');
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = setTimeout(() => el.classList.remove('visible'), 3500);
  }

  function aplicarBusqueda(texto) {
    estado.filtros.q = texto;
    if (leerRuta().vista === 'catalogo') actualizarResultados();
    else if (texto.trim()) {
      /* desde otra sección, la búsqueda abre el catálogo completo */
      estado.filtros = { ...filtrosVacios(), q: texto };
      location.hash = 'catalogo';
    }
  }

  async function cargar(opciones) {
    estado.carga = 'cargando';
    render();
    try {
      estado.productos = await obtenerProductos(opciones);
      estado.carga = 'listo';
    } catch (error) {
      console.warn('No se pudo cargar el catálogo:', error.message);
      estado.carga = 'error';
    }
    render();
  }

  async function copiarDatos() {
    const columnas = ['id', 'nombre', 'categoria', 'subcategoria', 'precio', 'precio_anterior', 'descripcion', 'material', 'color', 'dimensiones', 'imagenes', 'destacado', 'novedad', 'promocion', 'disponible', 'orden', 'incluye'];
    const celda = (v) => (Array.isArray(v) ? v.join(' | ') : typeof v === 'boolean' ? (v ? 'SI' : 'NO') : String(v ?? '').replace(/[\t\n]/g, ' '));
    const texto = [columnas.join('\t'), ...estado.productos.map((p) => columnas.map((c) => celda(p[c])).join('\t'))].join('\n');
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Datos copiados. Pegalos en la celda A1 de una hoja vacía.');
    } catch {
      const area = $('#copia');
      area.hidden = false;
      area.value = texto;
      area.select();
      avisar('Seleccionamos los datos: copialos manualmente.');
    }
  }

  const acciones = {
    saltar: () => { app.focus(); app.scrollIntoView(); },
    menu: () => abrirMenu(!document.body.classList.contains('menu-abierto')),
    buscar: () => {
      const abrir = !document.body.classList.contains('buscando');
      abrirMenu(false);
      abrirBuscador(abrir);
      if (abrir) $('#q').focus();
    },
    reintentar: () => cargar(),
    simular: (b) => { location.hash = 'catalogo'; setTimeout(() => cargar({ simular: b.dataset.valor })); },
    'copiar-datos': copiarDatos,
    'red-pendiente': (b) => avisar(`Todavía no publicamos nuestro ${b.dataset.red}. Escribinos por WhatsApp.`),
    categoria: (b) => { estado.filtros.cat = b.dataset.valor; estado.filtros.sub = []; refrescarPaneles(); actualizarResultados(); },
    'abrir-hoja': () => { $('#hoja-cuerpo').innerHTML = panelFiltros('h'); $('#hoja-filtros').showModal(); },
    'cerrar-hoja': () => $('#hoja-filtros').close(),
    limpiar: () => { estado.filtros = { ...filtrosVacios(), orden: estado.filtros.orden }; sincronizarControles(); },
    quitar: (b) => {
      const { clave, valor } = b.dataset;
      const f = estado.filtros;
      if (Array.isArray(f[clave])) f[clave] = f[clave].filter((v) => v !== valor);
      else f[clave] = filtrosVacios()[clave];
      if (clave === 'cat') f.sub = [];
      sincronizarControles();
    },
    ampliar: (b) => {
      const p = porId(b.dataset.id);
      $('#visor-cuerpo').innerHTML = galeria(p);
      $('#visor').showModal();
      activarGaleria($('#visor'), Number(b.dataset.i));
    },
    'cerrar-visor': () => $('#visor').close(),
  };

  document.addEventListener('click', (e) => {
    const filtro = e.target.closest('[data-filtro]');
    if (filtro) {
      estado.filtros = { ...filtrosVacios(), ...JSON.parse(filtro.dataset.filtro) };
      $('#q').value = '';
      if (location.hash === '#catalogo') navegar();
    }
    const boton = e.target.closest('[data-accion]');
    if (boton) acciones[boton.dataset.accion]?.(boton);
    if (e.target.closest('.menu a')) abrirMenu(false);
    if (e.target.matches('dialog')) e.target.close(); // toque fuera del panel
  });

  function cambioDeFiltro(campo) {
    const { f: clave } = campo.dataset;
    const f = estado.filtros;
    if (clave === 'sub' || clave === 'mat') f[clave] = campo.checked ? unicos([...f[clave], campo.value]) : f[clave].filter((v) => v !== campo.value);
    else if (clave === 'min' || clave === 'max') f[clave] = campo.value === '' ? null : Math.max(0, Number(campo.value));
    else if (clave === 'promo') f.promo = campo.checked;
    else f[clave] = campo.value;
    if (clave === 'cat') { f.sub = []; refrescarPaneles(); }
    actualizarResultados();
  }

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') aplicarBusqueda(e.target.value);
    else if (e.target.matches('[data-f="min"], [data-f="max"]')) cambioDeFiltro(e.target);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'orden') { estado.filtros.orden = e.target.value; actualizarResultados(); }
    else if (e.target.matches('[data-f]:not([type="number"])')) cambioDeFiltro(e.target);
  });
  $('#buscador').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return;
    if (document.body.classList.contains('menu-abierto')) $('[data-accion="menu"]').focus();
    abrirMenu(false);
    abrirBuscador(false); });
  /* Si una foto falla, se muestra un marcador en lugar del icono roto. */
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('sin-foto'); }, true);
  window.addEventListener('hashchange', navegar);

  /* ---------- Inicio ---------- */
  function iniciar() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const marca = `<span>${esc(CFG.marca)}</span><small>${esc(CFG.rubro)}</small>`;
    $('[data-marca]').innerHTML = marca;
    const enlaces = NAV.map(([h, t]) => `<a href="#${h}">${t}</a>`).join('');
    $('[data-nav]').innerHTML = enlaces;
    $('#pie').innerHTML = `<div class="contenedor pie__grid">
      <a class="marca" href="#inicio">${marca}</a>
      <nav aria-label="Pie de página">${enlaces}</nav>
      <div><h2>Contacto</h2>${datosContacto()}</div>
      <div><h2>Seguinos</h2>${redes()}</div>
      <p class="pie__legal">© ${new Date().getFullYear()} ${esc(CFG.marca)} · Catálogo de demostración con productos y precios ficticios.
        <a href="#admin" aria-label="Administración" class="pie__admin">${ICONO_ENGRANAJE}</a></p>
    </div>`;
    $('#flotante').innerHTML = ICONO_WA;
    rutaActual = leerRuta();
    cargar();
  }
  iniciar();
})();
