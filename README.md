# WebSynth

**[Tocar el piano](https://web-synth-sigma.vercel.app/)** · [Cómo funciona el motor](./src/audio/engine.ts) · [Pruebas y requisitos](./PROJECT.md)

Un piano y sintetizador de 24 voces que genera el sonido en el navegador. Tocá con el teclado de la compu, la pantalla táctil o un controlador MIDI. Cada tecla ilumina una barra que crece mientras sostenés la nota. Con MIDI, el ancho de la barra también refleja la fuerza con la que tocás.

[![WebSynth con un acorde de do mayor, la cascada de notas sobre el lago y el panel de sonido](./preview.png)](https://web-synth-sigma.vercel.app/)

## Probá el acorde de la captura

1. Abrí [WebSynth](https://web-synth-sigma.vercel.app/) y mantené **Z + C + B + Q**. Vas a escuchar do, mi, sol y el do de la octava siguiente.
2. Mantené **Espacio** y soltá las teclas. Escuchá cómo se apaga el acorde de a poco. Soltá **Espacio** para levantar el pedal.
3. Elegí **Piano de fieltro** y repetí el acorde. Subí el **Brillo** para escuchar cómo cambia el timbre. Con doble clic sobre la perilla recuperás el valor original.

En el celular podés tocar varias teclas a la vez o deslizar el dedo. El audio se activa al tocar. Solo se solicita permiso para acceder a dispositivos cuando elegís **Conectar MIDI**.

| Control | Qué hace |
| --- | --- |
| `Z S X D C V G B H N J M` | Primera octava, desde el do central (C4). |
| `Q 2 W 3 E R 5 T 6 Y 7 U` | Segunda octava, desde C5. |
| **−** y **+** | Cambian la octava del teclado de la compu y conservan las alturas MIDI. |
| **Sustain** | Mantiene el pedal activado hasta que lo volvés a pulsar. |
| **Esc** | Corta las voces, el pedal y los efectos en la vista del instrumento. |

## Diseñá y compartí un sonido

En **Biblioteca** podés escuchar seis pianos y tres sintetizadores sin perder tus ajustes. En **Sonido** cambiá el brillo, el cuerpo, el ataque y los efectos. **Avanzado** permite ajustar la envolvente, el filtro y la forma de onda de los sintetizadores. El **Analizador** muestra la onda y su espectro en tiempo real.

**Guardar preset** conserva tus ajustes en el navegador. Para llevarlos a otro dispositivo, exportá un archivo JSON desde la biblioteca. Podés importar archivos de hasta 16 KiB.

**Comunidad** toma los sonidos de los [issues públicos del repositorio](https://github.com/GermanLaste/web-synth/issues). **Compartir** abre un borrador en GitHub. Revisá el nombre y los parámetros antes de confirmar la publicación con tu cuenta. Si cerrás el issue, el preset deja de aparecer en la biblioteca y el historial sigue siendo público.

## Cómo funciona

- **Síntesis con Web Audio.** El [motor](./src/audio/engine.ts) combina osciladores ligeramente desafinados, parciales y un golpe de martillo generado con ruido. Las notas graves y agudas decaen a velocidades distintas. Todo el sonido se sintetiza en tiempo real.
- **Polifonía y pedal.** Si las 24 voces están ocupadas, el motor [atenúa la más antigua durante 15 ms](./src/audio/engine.ts#L160-L164). El [control de entradas](./src/hooks/useKeyboard.ts) distingue dispositivos y canales. Si el teclado y un controlador MIDI sostienen la misma nota, soltar uno conserva el sonido del otro.
- **Visualización.** React y TypeScript coordinan la interfaz. El [teclado](./src/layout.ts) y la [cascada en Canvas](./src/components/Cascade.tsx) comparten la posición de cada nota. La vista automática muestra 25 teclas en pantallas angostas, 49 en escritorio y 88 al conectar MIDI.

## Desarrollo y pruebas

Con Node.js 20.19.6 y npm, ejecutá estos comandos desde la raíz del repositorio.

```sh
npm ci
npm run dev
```

Para usar MIDI necesitás un navegador compatible y una página servida desde localhost o por HTTPS.

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Revisa el código con oxlint. |
| `npm run build` | Comprueba los tipos y genera la versión de producción en `dist/` con Vite. |
| `npm test` | Compila, abre una vista previa local y ejecuta las [siete pruebas de navegador](./tests/instrument.test.mjs) con Playwright. |

Las pruebas usan la instalación local de Edge. Para ejecutarlas con Chrome, configurá `BROWSER_CHANNEL=chrome`. Simulan un dispositivo MIDI y respuestas de GitHub. No requieren credenciales ni publican presets.
