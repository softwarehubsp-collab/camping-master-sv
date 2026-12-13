# Camping Master SV

Guía visual e interactiva de camping de playa y montaña en una sola página, publicada con GitHub Pages.

## Contenido de esta edición

- 1,000 artículos de equipo, alimentos, utensilios, ropa, energía, prevención y actividades.
- 200 tareas de planificación, organización, revisión del auto y cierre del viaje.
- 1,000 ideas prácticas, con materiales y pasos visibles.
- 1,000 situaciones y soluciones, con prevención y límites para pedir asistencia.
- 42 contactos y servicios de emergencia, grúas y cerrajería en El Salvador.
- Ilustración artística original de una Tacoma blanca equipada para camping.
- Fotografías de referencia de objetos y contextos, con créditos y fuentes en la página.

Al tocar una tarjeta del inventario o planificación, la imagen se vuelve gris y el título se tacha. Las fotos de ideas y problemas permiten marcarlos como guardados o revisados. No se ocultan ni se reordenan tarjetas.

## Funciones

Una sola página continua, sin pestañas, menús, desplegables ni paginación. Artículos secundarios a la izquierda y principales a la derecha. Diseños adaptados a teléfono, tableta y escritorio. Progreso y datos de viaje guardados en `localStorage`; exportación e importación en JSON y migración conservadora de marcas de la edición anterior. La calculadora eléctrica usa supuestos editables y no garantiza reserva de arranque. El botón de preparación sin conexión descarga el contenido y las imágenes de esta edición mediante un service worker; las fuentes externas necesitan internet.

## Datos y fotografías

Los catálogos están en `data/*.json`. Las fotografías se distribuyen en atlas WebP para reducir el número de solicitudes. `data/photos.json` enlaza cada familia visual con su imagen y atribución. Variantes de un objeto y fichas relacionadas pueden compartir una fotografía de referencia. Las imágenes de producto no son recomendaciones de una marca ni garantizan compatibilidad o disponibilidad local.

Las ideas distinguen elaboración propia, comunidad y guías. Se consultaron fuentes de organismos y fabricantes, Reddit y Expedition Portal. De YouTube solo se consultaron descripciones públicas. TikTok no permitió una consulta verificable. Las ideas propias no se atribuyen a plataformas ni se presentan como probadas por terceros.

Los contactos privados indican horario anunciado o por confirmar, y zona publicada. No se realizaron llamadas. Verificar por teléfono la disponibilidad, el precio, el equipo y el acceso al punto exacto.

## Desarrollo y publicación

Sitio estático: `index.html`, `styles.css`, `app.js`, `sw.js`, `assets/` y `data/`. GitHub Pages publica la raíz de `main`. `.nojekyll` evita procesamiento Jekyll. No necesita credenciales, backend, dependencias de compilación ni una API de pago para funcionar.

Al publicar una nueva edición, actualizar las versiones de `app.js`, `sw.js` y las referencias de estilos/scripts si cambia su contenido; regenerar `data/offline-manifest.json` con los recursos de la edición. La precarga sin conexión tiene estado de avance y solo anuncia éxito cuando todos los archivos se han guardado.

Revisión de contenido y contactos: 12 de diciembre de 2026.
