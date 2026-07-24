interface DesktopWarningProps {
  visible: boolean
}

export function DesktopWarning({ visible }: DesktopWarningProps) {
  if (!visible) {
    return null
  }

  return (
    <section className="bg-amber-100 border border-amber-300 text-amber-900 rounded-2xl p-4 mb-6 shadow-sm">
      <h2 className="text-lg font-semibold mb-2">Desktop-only experience</h2>
      <p className="text-sm leading-6">
        This synthesizer is designed for desktop browsers and physical QWERTY keyboard input.
        Mobile devices are not supported for keyboard play, so audio input is disabled on this device.
      </p>
    </section>
  )
}
