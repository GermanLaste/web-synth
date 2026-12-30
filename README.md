# Web Synth

Sintetizador polifónico de dos octavas para teclado, mouse y pantalla táctil. Cada nota se genera en el navegador con Web Audio, sin muestras pregrabadas.

![Web Synth con un acorde de do mayor, el osciloscopio y el espectro en vivo](./preview.png)

[Abrir Web Synth en el navegador](https://web-synth-sigma.vercel.app/)

## Probá un acorde

Mantené presionadas **Z + C + B** para tocar do mayor. Soltá las teclas, elegí **Pad Suave** y repetí el acorde para escuchar cómo cambia el ataque. En el celular podés tocar las teclas directamente en pantalla.

| Octava | Teclas de do a si |
| --- | --- |
| C4–B4 | Z S X D C V G B H N J M |
| C5–B5 | Q 2 W 3 E R 5 T 6 Y 7 U |

## Cómo funciona

- El [motor de audio](./src/audio/engine.ts) administra hasta ocho voces simultáneas. Al tocar una novena nota, libera la voz activa más antigua.
- Cada voz combina oscilador, filtro y envolvente ADSR. Probá mover el corte del filtro mientras sostenés una nota y mirá qué frecuencias desaparecen.
- El [visualizador](./src/components/Visualizer.tsx) dibuja la onda y el espectro en dos canvas. Al soltar la última nota, conserva el último cuadro.
- **Export JSON** guarda los parámetros del sonido. **Import JSON** permite recuperarlos en otra sesión.

## Desarrollo local

React, TypeScript, Tailwind CSS y Vite. Probado con Node.js 20.19.6 y npm.

```sh
npm ci
npm run dev
```

Corré `npm run lint` y `npm run build` para validar los cambios. El proyecto incluye [criterios de rendimiento y manejo de recursos](./.specify/memory/constitution.md).
