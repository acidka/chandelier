# Chandelier: Funciones

[← README](../../../README.es.md) · [Versión en inglés](../../features.md)

- **Rápido.** Un proceso puente de larga duración y un runtime auxiliar cargado una vez en Illustrator; cada llamada
  solo envía un comando y sus argumentos. `batch` ejecuta hasta 1 000 pasos en un solo viaje.
- **Ciclo corto.** Crear el documento, un lote de muestras y estilos, uno de contenido, una revisión
  (`preview {reference, preflight: true}`) y un cierre (`documents save {export: [...]}`): unas ocho llamadas a
  Illustrator por página.
- **Toda la potencia cuando las herramientas no bastan.** `run_script` ejecuta ExtendScript con una biblioteca de
  ayudas (`AIA.text`, `AIA.swatch`, `AIA.at(artboard, …)` …), constructores `.jsx` reutilizables con argumentos y
  recetas listas (mes de calendario, hoja de etiquetas, tarjeta de visita, guía de estilo, muestras de color, códigos EAN-13 / QR escaneables).
- **Revisa su propio trabajo.** `preview` devuelve una imagen de una mesa de trabajo, de objetos o de una zona. Con una
  imagen de referencia, indica cuánto se ha desplazado o escalado el contenido y lista cada diferencia (movido y cuánto,
  ausente, sobrante o cambiado) con sus objetos. También examina imágenes y PDF por sí mismo (tamaño, zoom con
  cuadrícula de coordenadas, muestras de color), así que los agentes no tienen que instalar librerías de imagen de Python. En los clientes con MCP Apps, la
  vista previa aparece también junto al chat, con botones de preflight y exportación.
- **De imagen a vectores.** `scene` lee una imagen (o parte de ella), encuentra sus tintas y regiones, ajusta cada borde
  compartido una sola vez y construye formas editables apiladas con muestras globales en un solo paso de deshacer;
  ediciones (unir, recolorear, eliminar, texto, degradados) y una pasada `refine` que compara el resultado con la imagen.
  En el [benchmark público de PerfectVector](../../research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 imágenes, 2026-12-31): 7 399 anclas y 99,17 % de coincidencia en 0.12, desde 98,81 % en 0.8 y 19 118 y 96,82 % en 0.6
  (PerfectVector: 7 751, 99,13 %). Pensado para ilustración orgánica; maquetas y textos se siguen construyendo midiendo.
- **Listo para imprenta.** Documentos CMYK con sangrado real, muestras globales de cuatricromía y tintas planas, estilos
  de párrafo y carácter, exportación PDF/X-4 con cajas de corte y sangrado exactas e intents de salida (FOGRA39,
  GRACoL…), reventados automáticos (Trap de Illustrator) y negro en sobreimpresión, conversión de color. `preflight` comprueba lo importante (RGB en CMYK, fuentes ausentes, texto
  desbordado, líneas finas, imágenes de baja resolución, blanco en sobreimpresión, negro calado sobre color, bordes sin reventar, carga total de tinta, troqueles y planchas de acabado, texto calado pequeño, zona segura y pliegues, tramas que no se imprimen…) y puede verificar reglas de marca.
- **Productos de imprenta bien preparados.** Requisitos de 34 productos — tarjetas de visita, postales, flyers, papel
  membretado, folletos, trípticos y dípticos, pósteres, roll-ups, lonas, calendarios, pegatinas, hojas de pegatinas,
  etiquetas en rollo, colgadores de puerta, displays de mesa, cubiertas para encuadernación rústica: formato, sangrado, zona segura, ppi, pliegues, número de páginas — y una llamada que lo prepara:
  mesas de trabajo con nombre, guías no imprimibles (zona segura, pliegues, lomo, zona wire-o, ojales, base oculta) y
  una línea de troquel `CutContour`, también siguiendo el contorno del arte.
- **Producción en serie.** `data_merge` rellena una plantilla desde CSV o JSON (`{{name}}` en cualquier texto, fotos y
  colores intercambiados, partes opcionales): una mesa de trabajo por fila, pliegos con varias copias o un PDF/PNG por
  fila. `batch {files}` aplica los mismos pasos a una carpeta. `swatches {recolor}` ajusta cada color a la paleta de
  marca, también desde una biblioteca `.ase`. Sin agente: `npx chandelier-mcp run job.json` ejecuta un trabajo
  guardado desde un script o CI, con códigos de salida.
- **Efectos y más.** Efectos vivos y editables (sombra, resplandor, esquinas redondeadas, desenfoque, deformación…),
  fundidos con máscara de opacidad, símbolos, calco de imagen. El texto árabe, hebreo e índico se compone bien por sí solo.
- **Maquetación y entrega.** Tabulaciones con relleno, texto que continúa en varios marcos, volver a vincular imágenes y
  `documents {action: "package"}`: una carpeta para la imprenta con el archivo, sus vínculos y un informe. Varios agentes
  pueden trabajar a la vez, cada uno en su documento (`doc` en cada llamada).
- **Seguro por diseño.** Nunca abre Illustrator si no se le pide, nunca toca documentos que no creó o que no se le
  pidió cambiar, elimina lo que creó una llamada fallida, reintenta los errores transitorios de Illustrator y explica
  los cierres y tiempos de espera con palabras sencillas.
- **A tu lado** *(desde la 0.5; ya no experimental desde la 0.9)*. El [panel de Chandelier](panel.md) pone un chat dentro de
  Illustrator: selecciona algo, escribe «ponlo en rojo» y el agente cambia exactamente eso.
- **Pensado para agentes.** Respuestas compactas, convenciones enviadas una vez en las instrucciones del servidor,
  errores que dicen qué hacer después y diez prompts listos (comandos de barra en los clientes que los muestran): recrear un diseño, productos
  de imprenta, calendarios, etiquetas, códigos de barras, combinación de datos, preflight, reventados, exportación. Los errores traen un `code` estable, si algo llegó a
  ejecutarse (si repetir es seguro) y la siguiente llamada; las herramientas de solo lectura están marcadas para que el
  cliente las apruebe sin preguntar. Para pipelines: un id por cada script y lote (`status {call}` tras un timeout),
  `key` para ejecutar una llamada una sola vez, `batch {expect_doc}` para comprobar antes el documento.

<a id="what-you-can-ask"></a>
## Qué puedes pedir

> Recrea el póster de `poster.png` como un documento CMYK A3 editable con 3 mm de sangrado, con muestras globales y
> estilos de párrafo, y exporta un PDF/X-4.

> Prepara un folleto A5 de 16 páginas y una pegatina redonda troquelada con nuestro logo, listos para la imprenta.

> Haz un calendario de pared 2027: 12 páginas A4 apaisadas, la semana empieza el lunes, números de semana ISO, fines de
> semana en rojo.

> Revisa el documento abierto para imprenta, corrige todos los errores y dime qué cambiaste.

> Cambia el color de marca en todas partes a `cmyk(100, 60, 0, 10)` y exporta vistas previas PNG de cada mesa de trabajo.

> Haz un certificado por cada fila de `attendees.csv` y exporta un PDF por persona con su nombre.

> Abre cada `.ai` de `~/jobs/spring`, ajusta todos los colores a las muestras de `brand.ase` y guarda copias en `~/jobs/out`.

<a id="tools"></a>
## Herramientas

36 herramientas (37 con el panel: `events`); cada herramienta que cambia un documento puede ser también un paso de `batch`.

| Grupo | Herramientas |
|-------|-------|
| Sesión y documentos | `status` · `configure` · `documents` · `document_info` · `history` |
| Inspeccionar | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| Crear | `create_text` · `create_shape` · `create_path` · `place` · `scene` (imagen → formas vectoriales) |
| Editar | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| Estructura, color y efectos | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| Construir | `batch` (también sobre muchos archivos) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| Ver, comprobar, exportar | `preview` · `preflight` · `export` |
| Solo en modo panel | `events` — lo que seleccionas y escribes en el [panel](panel.md); respuestas en el panel |

Coordenadas en todas las herramientas: `[x, y, w, h]` desde la esquina superior izquierda de la mesa de trabajo, y
hacia abajo, en las unidades de la sesión (pt, mm, in o px). Catálogo completo: [plan § 6](../../plan.md#6-tool-catalogue); parámetros, respuestas y ejemplos de petición/respuesta de cada herramienta: [API reference](../../api/README.md);
cómo deben usarlas los agentes: [agent guide](../../agent-guide.md).

<a id="why"></a>
## Por qué

Manejar Illustrator desde un agente obligaba a elegir: escribir archivos ExtendScript (rápido, pero a ciegas y
laborioso) o llamar a un servidor MCP herramienta por herramienta (cómodo, pero cientos de llamadas lentas).
Chandelier es ambas cosas: herramientas tipadas, lotes y scripts completos sobre una conexión rápida, más las funciones
de imprenta que necesitan los trabajos reales.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="../../assets/readme/speed-light.svg" width="100%">
</picture>

Medido con agentes Claude nuevos en los mismos trabajos (2026-11-22, Illustrator 29.1, Apple M1):

| Trabajo | Archivos ExtendScript | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **Recrear un diseño a partir de una imagen** — tiempo | 2,5 min | 5,0 min | **1,2 min** |
| llamadas · tokens de entrada | 16 · 0,81 M | 103 · 3,21 M | **11 · 0,42 M** |
| **Calendario de 12 páginas desde una captura** — tiempo | 2,7 min | 21,4 min | **2,0 min** |
| llamadas · tokens de entrada | 17 · 0,94 M | 365 · 13,3 M | **17 · 0,78 M** |
| **Coste por llamada** | ~150 ms | ~330 ms | **~5 ms** |

Todos los archivos de Chandelier obtuvieron 9–10 de 10 en las listas de calidad, con muestras globales, estilos de
párrafo y un sangrado real. Métodos, todas las ejecuciones y salvedades: [benchmarks](../../research/benchmarks.md).
