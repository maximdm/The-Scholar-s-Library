/**
 * A short paper-rustle burst, synthesised locally with Web Audio (no assets, no network).
 * Best-effort: browsers without Web Audio, or a blocked audio context, simply stay silent.
 */
export function playPaperRustle(): void {
  if (typeof window === "undefined") return;
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;
  try {
    const context = new AudioCtor();
    const duration = 0.18;
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) {
      const envelope = (1 - i / channel.length) ** 2;
      channel[i] = (Math.random() * 2 - 1) * envelope;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = 0.8;
    source.connect(filter);
    filter.connect(context.destination);
    source.onended = () => void context.close();
    source.start();
  } catch {
    // Sound is optional.
  }
}
