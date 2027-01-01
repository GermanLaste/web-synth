# WebSynth

Piano MIDI y sintetizador polifónico para el navegador. Tocá con el teclado de la compu, la pantalla, el mouse o un controlador MIDI. Cada nota deja una estela que sube desde su tecla.

[Abrir la versión publicada](https://web-synth-sigma.vercel.app/) · [Requisitos y pruebas](./PROJECT.md)

[![WebSynth con la escena Lago, el piano de 49 teclas y los controles de sonido](./preview.png)](https://web-synth-sigma.vercel.app/)

## Para empezar

1. Mantené **Z + C + B** para tocar un do mayor. Usá **Espacio** como pedal y **Esc** para silenciar las voces.
2. Elegí un sonido en **Preset** o escuchá los nueve sonidos en **Biblioteca**. Arrastrá las perillas y usá doble clic para restablecer un valor.
3. Entrá en **Cascada** para ajustar la velocidad, las partículas, la escena o el rango de teclas.
4. **Guardar preset** conserva tu sonido en este navegador. Usá **Biblioteca** para importar o exportar JSON y para acceder a la comunidad.

## Compartir

**Compartir** prepara una publicación pública en GitHub. Revisá y confirmá el issue con tu cuenta sin modificar el título ni el bloque JSON. Al volver, buscá el preset en **Biblioteca → Comunidad**. Podés retirarlo cerrando el issue. El historial sigue siendo público.

## Desarrollo

React, TypeScript, Vite y Web Audio. Node 20.19.6 y npm.

```sh
npm ci
npm run dev
npm run lint
npm run build
npm test
```

Para ejecutar las pruebas, instalá Edge o usá Chrome con la variable de entorno `BROWSER_CHANNEL=chrome`. `npm test` compila el proyecto y abre una vista previa local temporal. Las pruebas usan MIDI simulado y una copia de ejemplo del catálogo de GitHub. No necesitan credenciales ni publican presets.

Para probar MIDI usá localhost o HTTPS y un navegador con Web MIDI. Para tocar sin controlador no hace falta habilitar ese permiso.
