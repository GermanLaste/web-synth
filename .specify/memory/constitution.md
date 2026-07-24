<!--
Sync Impact Report
Version change: none -> 1.0.0
Modified principles: added strict rendering, audio latency, memory hygiene, pure synthesis, and performance stability governance
Added sections: Performance Requirements
Removed sections: none
Templates requiring updates: none
Deferred follow-up items: none
-->

# Web Synth Constitution

## Core Principles

### I. Canvas Rendering at 60 FPS
- Use `requestAnimationFrame` as the only render loop. Do not rely on interval timers for the visual update path.
- Draw only what changes and keep Canvas operations minimal. Avoid full-scene redraws when incremental updates are sufficient.
- Keep the draw pipeline light and batched. Avoid expensive path, shadow, and compositing operations during normal interaction.
- Measure frame rate and adapt rendering fidelity if the visual pipeline cannot sustain 60 FPS.

### II. Audio Latency Under 20 ms
- Use Web Audio API natively with `AudioContext` configured for interactive latency (`latencyHint: "interactive"`) and a low base latency when available.
- Keep the audio graph short and direct: oscillators, filters, envelopes, and modulators should be chained without unnecessary processing nodes.
- Schedule audio events with Web Audio timestamps. Do not use JavaScript timers for precise audio timing.
- If custom sample-level processing is required, implement it with `AudioWorklet` to preserve audio-thread timing and low latency.

### III. Strict Memory Hygiene
- Disconnect every audio node when a voice stops or the synthesizer shuts down. Call `disconnect()` on nodes and release references immediately.
- Remove DOM event listeners, cancel `requestAnimationFrame` callbacks, and clear any retained data structures when components unmount or the app is disposed.
- Close the `AudioContext` explicitly when it is no longer in use using `audioContext.close()`.
- Treat each created resource as having an owner responsible for its destruction.

### IV. Pure Synth Engine Without External Samples
- Do not use external audio libraries for the synthesis engine. The audio engine must be implemented directly on top of the Web Audio API.
- Do not load or play mp3, wav, or other sample files for sound generation.
- All audio must be generated in real time through algorithmic synthesis and node-based signal generation.
- Keep the engine explicit, maintainable, and under direct project control.

### V. Performance and Stability Separation
- Separate the audio engine from the Canvas render path so visual updates do not add audio-thread pressure.
- Avoid heavy computations on animation frames and in the main thread during audio playback.
- Prioritize consistent audio latency and stable rendering, even under moderate interactive load.
- Maintain a predictable runtime by validating performance constraints in development and review.

## Performance Requirements

- The renderer must sustain 60 FPS under normal interaction.
- Audio latency must remain below 20 ms using the Web Audio API.
- The synthesizer must generate all sounds in real time without relying on prerecorded audio samples.

## Governance

- This constitution is the authoritative source for Web Synth performance and audio engine constraints.
- All design, implementation, and review work must comply with these principles.
- Amendments must be documented explicitly in this file and versioned with a clear rationale.
- Changes that affect audio latency, rendering behavior, or resource cleanup require review and verification against these requirements.

**Version**: 1.0.0 | **Ratified**: 2026-07-24 | **Last Amended**: 2026-07-24
