# Tasks: Web Synthesizer

**Input**: Design documents from `.specify/` and current React + Vite project structure.

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 [P] [Setup] Review current `src/` app structure and identify integration points for the synth feature.
- [ ] T002 [P] [Setup] Add Tailwind CSS support to the Vite React project and create base styles in `src/styles/tailwind.css`.
- [ ] T003 [P] [Setup] Create feature scaffolding in `src/audio/`, `src/components/`, and `src/hooks/`.
- [ ] T004 [P] [Setup] Define TypeScript types for synth configuration, presets, and audio engine state in `src/audio/types.ts`.
- [ ] T005 [P] [Setup] Document the planned QWERTY keyboard mapping and desktop-only warning behavior in the codebase.

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T006 [Foundation] Implement desktop detection and mobile warning UI in `src/components/DesktopWarning.tsx`.
- [ ] T007 [Foundation] Build the Web Audio engine core in `src/audio/engine.ts`, including `AudioContext` creation, master limiter, and voice allocation.
- [ ] T008 [Foundation] Create keyboard input handling hook in `src/hooks/useKeyboard.ts` with QWERTY note mapping and polyphony support.
- [ ] T009 [Foundation] Implement synth configuration state management in React, including current waveform, ADSR, filter, delay, preset, and volume controls.
- [ ] T010 [Foundation] Add JSON import/export helpers in `src/audio/utils.ts` and support configuration serialization/deserialization.
- [ ] T011 [Foundation] Implement cleanup behavior for audio nodes, animation frames, and `AudioContext` closure in `src/hooks/useAudioEngine.ts`.

---

## Phase 3: User Story 1 - Desktop Keyboard Playable Synth (Priority: P1)

**Goal**: Deliver playable desktop synth core with keyboard input, 8-voice polyphony, and distortion-safe master limiting.

- [ ] T012 [US1] Create `SynthVoice` implementation in `src/audio/engine.ts` that builds oscillator, ADSR gain node, filter, delay send, and voice output.
- [ ] T013 [US1] Add voice allocation logic to allow up to 8 simultaneous active notes and gracefully handle additional key presses.
- [ ] T014 [US1] Integrate master limiter/clip prevention in the audio graph to avoid distortion at full voice load.
- [ ] T015 [US1] Hook keyboard events to the audio engine via `useKeyboard.ts` and map physical keys to musical notes.
- [ ] T016 [US1] Add UI feedback for active voices and limiter status in `src/components/VoiceStatus.tsx`.

---

## Phase 4: User Story 2 - Synth Engine with Waveforms, ADSR, Filter and Delay (Priority: P1)

**Goal**: Implement sound shaping controls and immediate audio response for oscillator waveforms, ADSR envelope, low-pass filter, and delay.

- [ ] T017 [US2] Create synth controls UI in `src/components/SynthControls.tsx` for waveform, ADSR, filter cutoff/resonance, delay time/feedback, and master level.
- [ ] T018 [US2] Wire synth control state into the audio engine so changes update active and future voices.
- [ ] T019 [US2] Ensure `sine`, `square`, `sawtooth`, and `triangle` oscillator types are selectable and audible.
- [ ] T020 [US2] Implement ADSR envelope scheduling and release handling for note on/off events.
- [ ] T021 [US2] Implement low-pass filter control with adjustable cutoff and resonance, and route voice output through it.
- [ ] T022 [US2] Implement delay effect with configurable delay time and feedback and integrate it into the voice/audio graph.

---

## Phase 5: User Story 3 - Real-Time Canvas Visualizer (Priority: P2)

**Goal**: Provide a real-time Canvas-based oscilloscope and FFT spectrum analyzer that updates at 60 FPS.

- [ ] T023 [US3] Build `Visualizer.tsx` component with two Canvas elements for waveform and spectrum displays.
- [ ] T024 [US3] Implement audio analysis using `AnalyserNode` with time-domain and FFT data.
- [ ] T025 [US3] Use `requestAnimationFrame` to render Canvas visuals and avoid unnecessary redraws when audio is idle.
- [ ] T026 [US3] Integrate visualizer lifecycle with synth start/stop and cleanup with `cancelAnimationFrame`.

---

## Phase 6: User Story 4 - Factory Presets and JSON Import/Export (Priority: P2)

**Goal**: Provide built-in sound presets and portable synth configuration through JSON export/import.

- [ ] T027 [US4] Define factory presets `Lead 80s`, `Bass Sub`, and `Pad Suave` in `src/audio/engine.ts` or `src/audio/utils.ts`.
- [ ] T028 [US4] Add preset selection UI to `SynthControls.tsx` and apply preset values to synth state.
- [ ] T029 [US4] Implement JSON export to download current synth configuration.
- [ ] T030 [US4] Implement JSON import with validation and error handling.
- [ ] T031 [US4] Add UI messaging for invalid JSON imports and preserve existing settings when import fails.

---

## Phase 7: User Story 5 - Resource Cleanup and Desktop-Only Warning (Priority: P3)

**Goal**: Ensure stable lifecycle behavior and desktop-only warning compliance.

- [ ] T032 [US5] Verify all audio nodes disconnect when voices stop or synthesizer shuts down.
- [ ] T033 [US5] Verify `AudioContext` closes on page unload and `cancelAnimationFrame` is called for visualizer loops.
- [ ] T034 [US5] Ensure mobile browsers display a clear informational warning and keyboard play is disabled.
- [ ] T035 [US5] Add tests or manual validation notes for cleanup and mobile-warning behavior.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T036 [P] [Polish] Review and refine Tailwind-based UI styling and layout for desktop use.
- [ ] T037 [P] [Polish] Audit the audio engine for any retained references to disconnected nodes and ensure strict cleanup.
- [ ] T038 [P] [Polish] Validate Canvas render loop performance and adjust redraw logic for idle avoidance.
- [ ] T039 [P] [Polish] Update documentation and README to reference the new synth feature and governing constitution.
- [ ] T040 [P] [Polish] Add any required type or runtime checks for imported JSON payload compatibility.

---

## Dependencies & Execution Order

- Phase 1 tasks can begin immediately and run in parallel.
- Phase 2 tasks block user story implementation until essential audio and UI foundations are ready.
- Phases 3 and 4 can proceed after Phase 2 completion; they are both P1 and should be prioritized.
- Phase 5 and Phase 6 depend on the synth core and can proceed after the engine and controls are functional.
- Phase 7 verifies cleanup and desktop-only behavior before final delivery.
- Phase 8 addresses cross-cutting polish, performance, and documentation.
