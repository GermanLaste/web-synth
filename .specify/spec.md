# Feature Specification: Web Synthesizer

**Feature Branch**: `synth-web`

**Created**: 2026-07-24

**Status**: Draft

**Input**: User description: "Construye un sintetizador web polifónico (máximo 8 notas simultáneas con limitador máster para evitar distorsión) ejecutable exclusivamente en escritorio y tocable con el teclado físico QWERTY. Si se detecta un dispositivo móvil, mostrar un aviso informativo. Debe incluir 4 tipos de onda (sine, square, sawtooth, triangle), envolvente de volumen ADSR, filtro Low-pass con cutoff y resonancia, efecto delay con time y feedback, y un visualizador gráfico en tiempo real en un Canvas (osciloscopio y analizador de espectro FFT). Incluir 3 presets de fábrica ("Lead 80s", "Bass Sub", "Pad Suave") y permitir exportar/importar configuraciones en formato JSON. Guarda la especificación detallada en el archivo .specify/spec.md."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Desktop Keyboard Playable Synth (Priority: P1)

A desktop user opens the app on a laptop or desktop browser and plays notes with a physical QWERTY keyboard.

**Why this priority**: The core value is a playable desktop synthesizer that responds to physical keyboard input and enforces desktop-only compatibility.

**Independent Test**: Open the app on a desktop browser, press assigned QWERTY keys, and confirm audio plays for up to eight simultaneous notes.

**Acceptance Scenarios**:

1. **Given** a desktop browser session, **when** the user presses assigned QWERTY keys, **then** corresponding notes sound and can be held polyphonically.
2. **Given** eight notes are active, **when** a ninth note is played, **then** the master limiter prevents clipping and distortion while still allowing new notes to start.
3. **Given** the app is opened on a mobile device, **when** the page loads, **then** an informational warning appears stating mobile devices are not supported for keyboard play.

---

### User Story 2 - Synth Engine with Waveforms, ADSR, Filter and Delay (Priority: P1)

A desktop user configures the oscillator waveform, ADSR volume envelope, low-pass filter, and delay effect, and hears the changes immediately.

**Why this priority**: Sound generation and expressive control are the primary functional differentiators of the synth.

**Independent Test**: Use the UI controls to change waveform, ADSR, cutoff, resonance, delay time, and feedback and verify the audio responds as expected.

**Acceptance Scenarios**:

1. **Given** the synth is running, **when** the user selects `sine`, `square`, `sawtooth`, or `triangle`, **then** the oscillator output changes to the selected waveform.
2. **Given** the user adjusts ADSR controls, **when** a note is triggered, **then** the note volume follows the configured attack, decay, sustain, and release curve.
3. **Given** the filter cutoff and resonance are adjusted, **when** a note is played, **then** the tonal brightness and resonance behavior reflect the settings.
4. **Given** delay time and feedback are adjusted, **when** a note is played, **then** audible delay echoes occur with the configured timing and decay.

---

### User Story 3 - Real-Time Canvas Visualizer (Priority: P2)

A desktop user views a real-time oscilloscope and FFT spectrum analyzer rendered in Canvas while the synth plays.

**Why this priority**: Visual feedback confirms audio output and supports the performance-focused constitution requirement for Canvas rendering.

**Independent Test**: Play notes and verify the Canvas panel shows a live waveform trace and a spectrum analyzer with dynamic frequency bars.

**Acceptance Scenarios**:

1. **Given** audio is playing, **when** the synth produces sound, **then** the oscilloscope view updates in real time using `requestAnimationFrame`.
2. **Given** audio is active, **when** frequency content changes, **then** the FFT spectrum display updates and reflects the dominant harmonics.
3. **Given** audio is playing, **when** the analyser node becomes available, **then** the visualizer begins rendering without leaving a static black block.
4. **Given** the app is idle, **when** no sound is produced, **then** the visualizer remains visible and avoids unnecessary redraws.

---

### User Story 4 - Factory Presets and JSON Import/Export (Priority: P2)

A desktop user loads built-in presets, modifies settings, and exports or imports their configuration as JSON.

**Why this priority**: Presets and configuration portability improve usability and preserve sound design work.

**Independent Test**: Load each factory preset, confirm the synth settings match the preset description, export configuration to JSON, reset settings, and import the JSON back.

**Acceptance Scenarios**:

1. **Given** the synth UI is loaded, **when** the user selects `Lead 80s`, `Bass Sub`, or `Pad Suave`, **then** the synth updates to the corresponding preset settings.
2. **Given** the user exports the current configuration, **when** the export action completes, **then** a valid JSON file representing all synth settings is made available.
3. **Given** the user imports a valid JSON configuration, **when** the import completes, **then** the synth restores the imported settings and sound behavior.
4. **Given** the user imports invalid JSON, **when** the import fails, **then** an error message explains the problem and no invalid state is applied.

---

### User Story 5 - Resource Cleanup and Desktop-Only Warning (Priority: P3)

The synth cleans up audio and rendering resources and informs mobile users that the experience is desktop-only.

**Why this priority**: Stability and user expectations are essential for a performance-sensitive audio application.

**Independent Test**: Close or navigate away from the app and verify audio nodes are disconnected, the audio context is closed, and any active animation frames are canceled. On mobile, confirm the warning displays.

**Acceptance Scenarios**:

1. **Given** the synth is active, **when** the user closes or reloads the page, **then** all audio nodes are disconnected and the `AudioContext` is closed.
2. **Given** the browser runs on a mobile device, **when** the app loads, **then** a prominent informational warning is displayed and keyboard play is disabled.

## Edge Cases

- What happens when the user presses more than eight keys simultaneously? The synth must apply voice allocation and a master limiter to prevent distortion while still allowing note transitions.
- How does the synth behave if the browser suspends the `AudioContext`? The UI must resume audio when the user interacts again and preserve current settings.
- How does the system handle invalid imported JSON? It must reject the payload safely, show a validation error, and preserve existing synth settings.
- What if the user opens the app on a mobile device? The app must show a desktop-only warning and disable keyboard-driven note input.
- How are audio and visual resources released when the page unloads? All `AudioNode` objects must be disconnected, the `AudioContext` closed, and Canvas animation canceled.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST run only on desktop browsers and present an informational warning on detected mobile devices.
- **FR-002**: The system MUST allow note trigger input from a physical QWERTY keyboard with defined key-to-note mapping.
- **FR-003**: The synthesizer MUST support up to 8 simultaneous voices and implement a master limiter to prevent audio clipping and distortion.
- **FR-004**: The synthesizer MUST provide four oscillator waveforms: `sine`, `square`, `sawtooth`, and `triangle`.
- **FR-005**: The synthesizer MUST include a volume ADSR envelope with independent Attack, Decay, Sustain, and Release controls.
- **FR-006**: The system MUST include a low-pass filter with adjustable cutoff frequency and resonance (Q) control.
- **FR-007**: The system MUST include a delay effect with adjustable delay time and feedback controls.
- **FR-008**: The visualizer MUST render an oscilloscope view and an FFT spectrum analyzer in real time using Canvas, with time-domain data for waveform tracing and FFT frequency bins for spectrum bars.
- **FR-009**: The system MUST provide three built-in presets: `Lead 80s`, `Bass Sub`, and `Pad Suave`.
- **FR-010**: The system MUST allow users to export the current synth configuration as a JSON file.
- **FR-011**: The system MUST allow users to import a valid JSON configuration and apply it to the synth settings.
- **FR-012**: The system MUST reject invalid imported JSON with a clear error message and preserve the current configuration.
- **FR-013**: The synth engine MUST be implemented using Web Audio API nodes without external audio libraries or sample files.
- **FR-014**: The visualizer MUST use `requestAnimationFrame` for Canvas updates and avoid unnecessary redraws when idle.
- **FR-015**: On unload or disposal, the system MUST disconnect all audio nodes, cancel animation frames, and close the `AudioContext`.
- **FR-016**: The system MUST keep audio graph latency low and avoid using JavaScript timers for audio event scheduling.
- **FR-017**: The system MUST update the visualizer state when the audio engine is initialized and when active voices change.
- **FR-018**: The system MUST map physical QWERTY keys to musical notes and document the mapping in the UI.

### Key Entities

- **SynthVoice**: Represents an active note, including oscillator, ADSR envelope, filter, delay send, and output node.
- **SynthPreset**: A named collection of waveform, ADSR, filter, delay, and volume settings for factory sounds.
- **AudioEngine**: Manages `AudioContext`, voice allocation, master limiter, filter and delay routing, and real-time audio scheduling.
- **Visualizer**: Manages Canvas rendering for oscilloscope and FFT spectrum analysis and updates only when audio is active.
- **ConfigurationPayload**: JSON schema representing waveform, ADSR, filter, delay, preset, and UI state needed for import/export.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Desktop users can trigger notes with a physical QWERTY keyboard and hear sound for up to 8 simultaneous notes.
- **SC-002**: The synth provides four waveform options and responsive ADSR, filter, and delay controls with immediate audible feedback.
- **SC-003**: The app displays a live oscilloscope and FFT spectrum analyzer that update in real time while audio plays.
- **SC-004**: The app includes three working factory presets and allows successful JSON export/import of synth settings.
- **SC-005**: Invalid JSON imports are rejected safely with a user-visible error.
- **SC-006**: Mobile users see an informational warning and keyboard play is disabled.
- **SC-007**: Audio resources are cleaned up on page unload, and the `AudioContext` is closed.
- **SC-008**: The master limiter prevents clipping or distortion when voice density reaches the 8-note polyphony limit.

## Assumptions

- The feature is targeted for desktop browsers only; mobile devices are not intended for keyboard play.
- The browser environment supports the Web Audio API and Canvas 2D rendering.
- The QWERTY keyboard mapping will be defined by the implementation and documented in the UI.
- The app may use React and Vite as the existing project stack, but the feature must remain engine-agnostic in requirements.
- Preset JSON configuration is portable across sessions as long as the app supports the documented schema.
