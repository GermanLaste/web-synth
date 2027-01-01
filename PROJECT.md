# WebSynth · Requisitos y continuidad

## Objetivo

Instrumento MIDI de navegador con una cascada ascendente, pianos expresivos que se puedan modificar desde el panel inferior y una biblioteca donde los usuarios puedan compartir sus propios sonidos. La interfaz está en español rioplatense.

Este documento reúne el alcance vigente. Las especificaciones antiguas de `.specify` describen el primer sintetizador de escritorio con ocho voces. El alcance actual incluye interacción táctil y MIDI, 24 voces y una biblioteca compartida. Se conserva la síntesis nativa y la gestión de recursos de [la guía técnica](./.specify/memory/constitution.md).

## Comportamiento esperado

### Interpretación y MIDI

- La pantalla inicial permite tocar sin registro y sin pedir permisos. Activar el audio con el primer gesto. Mostrar una ayuda breve y controles de volumen, silencio y pantalla completa.
- La cabecera enlaza al [perfil de Germán Laste en GitHub](https://github.com/GermanLaste) en una pestaña nueva. En pantallas angostas se conserva el ícono con su nombre accesible.
- El mapa de las dos octavas usa **Z S X D C V G B H N J M** y **Q 2 W 3 E R 5 T 6 Y 7 U**. Z arranca en C4 y Q en C5. La transposición de octava afecta al teclado de computadora y su vista. Respetar las alturas recibidas por MIDI.
- Soportar acordes, multitáctil, arrastre sobre las teclas y liberación por puntero. Evitar notas colgadas al abrir un diálogo, perder el foco, ocultar la pestaña o desconectar el controlador. Si dos entradas sostienen la misma nota, soltar una debe conservar la otra.
- Solicitar Web MIDI al pulsar **Conectar MIDI**, sin SysEx. Manejar espera sin dispositivo, cambio de puertos, permisos denegados y navegadores incompatibles. Recibir Note On con velocidad, Note Off y Note On de velocidad cero. Procesar CC64, CC120, CC121 y CC123 por dispositivo y canal.
- **Espacio** actúa como pedal momentáneo. **Sustain** lo enclava. **Esc** corta voces, pedal y efectos en la vista del instrumento. Preservar la edición de texto dentro de formularios.

### Cascada y diseño

- Mostrar el teclado debajo del visualizador. Las barras nacen alineadas con el centro de su tecla, crecen hacia arriba mientras la voz se sostiene y se separan al soltarla. El ancho refleja la velocidad y la duración determina el largo.
- Antes de tocar hay una ilustración silenciosa de la cascada. A partir de la primera pulsación dibujar solo las entradas reales. Evitar reproducir música automáticamente.
- Ofrecer escenas Lago, Aurora, Ocaso y Oscuro, velocidad, partículas, etiquetas y atajos. Vista automática de 49 teclas en escritorio, 25 en pantallas angostas y 88 con MIDI conectado. Permitir elegir el rango manualmente y avisar si una nota cae fuera de pantalla.
- Priorizar el teclado y el paisaje. Mantener el panel de sonido debajo, con contraste, navegación por teclado y controles táctiles. Separar Canvas del audio, usar requestAnimationFrame, detenerlo al quedar inactivo y reducir partículas si cae el rendimiento.

### Audio y edición

- Web Audio nativo con latencia interactiva, 24 voces activas y liberaciones acotadas, limitador y volumen maestro. Liberar nodos y cerrar el contexto al desmontar.
- Piano sintetizado por parciales inarmónicos, cuerdas ligeramente desafinadas, martillo, velocidad y decaimiento por registro. Los presets son modelos y ajustes de síntesis. No se usan grabaciones de pianos.
- Seis pianos de fábrica (cola, vertical, fieltro, cola brillante, nocturno y eléctrico) y tres sintetizadores (Lead 80s, Bass Sub y Pad Suave).
- **Sonido** permite cambiar preset y ajustar brillo, cuerpo, ataque, liberación, reverb y eco. **Avanzado** ofrece motor, forma de onda en sintetizadores, caída, sostén, corte, resonancia, tiempo y repetición del eco. **Analizador** conserva osciloscopio y espectro.
- Admitir arrastre, flechas, doble clic por perilla y restauración del preset. Mantener el volumen del oyente al preescuchar o cargar un sonido de cualquier origen.

### Biblioteca y publicación

- **De fábrica**, **Mis presets** y **Comunidad** permiten búsqueda, preescucha de un acorde y carga. Al terminar una preescucha conservar la edición original.
- Guardado local en `websynth.library.v1`, confirmación antes de reemplazar o borrar, exportación JSON 2.0, lectura de formatos anteriores compatibles y límite de 16 KiB por archivo. Validar valores y reconstruir el esquema permitido.
- GitHub Issues de [GermanLaste/web-synth](https://github.com/GermanLaste/web-synth/issues) es el catálogo compartido. Se puede consultar sin cuenta. El autor confirma desde su cuenta de GitHub la creación de un issue público prellenado por la aplicación. No subir audio, contraseñas ni tokens.
- El título debe ser `[WebSynth] Nombre`. El cuerpo contiene un único bloque Markdown de tipo json con el objeto exportado 2.0. El nombre debe coincidir con `config.presetName`. Mostrar el autor de GitHub y el enlace al issue. Excluir pull requests, entradas cerradas o inválidas. Para retirar un preset, cerrar el issue. El contenido permanece en el historial de GitHub.
- Consultar páginas de 50 issues. La búsqueda filtra las páginas ya cargadas. Permitir actualizar, reintentar y seguir tocando ante errores de red o límites de la API. No se requiere otro backend.

## Mapa del código

| Parte | Archivos |
| --- | --- |
| Estado, controles y composición | `src/App.tsx`, `src/components/SynthControls.tsx` |
| Motor y validación | `src/audio/engine.ts`, `src/audio/utils.ts`, `src/audio/types.ts`, `src/hooks/useAudioEngine.ts` |
| Entradas | `src/hooks/useKeyboard.ts`, `src/hooks/useMidi.ts`, `src/components/Keyboard.tsx` |
| Geometría y visualización | `src/layout.ts`, `src/components/Cascade.tsx`, `src/components/Visualizer.tsx` |
| Biblioteca | `src/library.ts`, `src/components/Library.tsx`, `src/library.css` |
| Diseño | `src/index.css`, `src/mobile.css`, `public/lake.jpg` y Space Grotesk con licencia OFL |
| Pruebas de navegador | `tests/instrument.test.mjs` con Node, Playwright y Vite |

## Verificación y continuación del trabajo

El 1 de enero de 2027 se integró `feat/websynth-piano-midi` en `main` desde la base `a9046a9`. La versión [`4ba56f0`](https://github.com/GermanLaste/web-synth/commit/4ba56f004cc92f2d3d6bf72e037d500add873cbe) se publicó en [WebSynth en Vercel](https://web-synth-sigma.vercel.app/). Los siguientes despliegues de producción se generan desde `main`.

**Comprobado localmente**

- Compilación con TypeScript y Vite y análisis con oxlint.
- Edge en escritorio y móvil emulado. Se inspeccionaron el diseño y la biblioteca y se corrigió el cambio rápido al rango de 25 teclas.
- Audio renderizado en contexto offline de Edge a 48 kHz. Señal de los nueve presets, límite de voces, corte de emergencia y validación JSON.
- Entradas simuladas de MIDI, pedal y desconexión. Prueba integrada de acorde, cambio de preset, conexión virtual, guardado, recuperación, enlace prellenado y lectura de una respuesta simulada de GitHub.
- Las ocho pruebas de `npm test` en Edge cubren el acceso al perfil de GitHub en escritorio y móvil, el límite MIDI 127 a +3 octavas, la cancelación del arrastre y del pedal con Esc, la vuelta del analizador al silencio, la interrupción de la preescucha, la desconexión MIDI y la validación de publicaciones.

**Comprobado en producción**

- Vercel confirmó el despliegue y el sitio público sirvió el mismo archivo JavaScript que la compilación local. Pasaron las siete pruebas de navegador contra la URL pública.
- Se verificó el diseño a 320, 390, 768 y 1440 píxeles de ancho. En la vista móvil emulada se tocaron tres notas simultáneas, se deslizó un dedo y se liberaron todas las notas.
- Comunidad obtuvo HTTP 200 y una lista vacía de GitHub tanto en local como en producción. El enlace de compartir conservó el título y el JSON hasta el inicio de sesión. No se creó ningún issue.

**Próximas comprobaciones**

1. Con una sesión abierta de GitHub, revisar el formulario de publicación sin enviarlo.
2. Probar en pantalla táctil y con un controlador MIDI físico cuando estén disponibles. Evaluar de oído los pianos, especialmente en registros extremos. Los objetivos de 60 FPS y menos de 20 ms de latencia requieren mediciones en hardware real.
3. Si cambia el código, repetir `npm run lint` y `npm test`. Este último incluye `npm run build`. Actualizar esta sección al cerrar cada comprobación.

Mantener los requisitos y criterios de prueba en este documento al modificar el producto.
