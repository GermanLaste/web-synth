# Implementation Plan: Web Synthesizer

**Branch**: `synth-web` | **Date**: 2026-07-24 | **Spec**: .specify/spec.md

**Input**: Feature specification from `.specify/spec.md`

## Summary

Build a desktop-only polyphonic synthesizer in the existing React + TypeScript + Vite app. The audio engine will be implemented fully with native Web Audio API nodes and no external audio libraries or sample files. The UI will be styled with Tailwind CSS and drive synth controls, presets, import/export, and real-time Canvas visualizations.

## Technical Context

**Language/Version**: TypeScript 6.x, React 19.x

**Primary Dependencies**: React, React DOM, Vite, Tailwind CSS (to be added), Web Audio API, HTML5 Canvas

**Storage**: Client-side in-memory state; JSON export/import for configuration portability.

**Testing**: Browser-based manual testing; unit tests can be added using existing tooling later if desired.

**Target Platform**: Desktop browsers only; mobile devices show an informational warning.

**Project Type**: Web application with client-side audio synthesis.

**Performance Goals**: 60 FPS Canvas rendering, audio scheduling without JS timer jitter, low audio latency, stable polyphonic playback up to 8 voices.

**Constraints**: No mp3/wav or other audio sample files; no external audio synthesis libraries; resource cleanup on unload; keyboard-only play via physical QWERTY.

**Scale/Scope**: Single-page synth UI within the current Vite React app.

## Constitution Check

- Must use Web Audio API natively and avoid external audio libraries or sample files. Satisfied by audio engine design.
- Must sustain 60 FPS Canvas rendering. Satisfied by real-time visualizer design driven by `requestAnimationFrame` and by avoiding unnecessary redraws when idle.
- Must implement strict cleanup of audio nodes, animation frames, and the AudioContext on unload. Planned cleanup behavior is included in the implementation.
- Must target desktop-only experience and display a mobile warning. The plan marks mobile support as informational only.

## Project Structure

### Documentation (this feature)

```text
.specify/
├── plan.md          # This file (/speckit.plan command output)
└── spec.md          # Feature specification created by /speckit.specify
```

### Source Code (repository root)

```text
src/
├── App.tsx
├── main.tsx
├── audio/
│   ├── engine.ts           # Web Audio engine, voice management, limiter, presets
│   ├── types.ts            # Synth types, voice config, preset schema
│   └── utils.ts            # Audio utility helpers, note mapping, JSON schema helpers
├── components/
│   ├── SynthControls.tsx   # Waveform, ADSR, filter, delay, preset and export/import UI
│   ├── Visualizer.tsx      # Canvas-based oscilloscope + FFT spectrum analyzer
│   ├── DesktopWarning.tsx  # Mobile detection warning and keyboard guidance
│   └── VoiceStatus.tsx     # Active voice/limiter status display
├── hooks/
│   ├── useAudioEngine.ts   # Synth engine lifecycle and cleanup integration
│   └── useKeyboard.ts      # QWERTY keyboard mapping and note allocation
├── styles/
│   └── tailwind.css        # Tailwind imports and base styles
└── assets/
```

**Structure Decision**: A single React web application with a dedicated audio engine layer and reusable UI components aligns with the existing Vite app and avoids adding backend or mobile projects.

## Complexity Tracking

No constitution violations are introduced. The architecture remains a single frontend application, with complexity isolated to the audio engine and visualizer subsystems.
