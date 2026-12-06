let audio: AudioContext | undefined;
let lastStart = -Infinity;

/** Play a quiet, two-note confirmation from a user-initiated action. */
export async function playSaveSound(): Promise<boolean> {
  try {
    if (!audio || audio.state === "closed") {
      audio = new AudioContext();
      lastStart = -Infinity;
    }
    const context = audio;
    if (context.state !== "running") await context.resume();
    if (context.state !== "running") return false;
    const time = context.currentTime;
    if (time - lastStart < 0.23) return true;
    lastStart = time;

    [587.33, 880].forEach((frequency, index) => {
      const tone = context.createOscillator();
      const volume = context.createGain();
      const start = time + index * 0.06;
      tone.type = "sine";
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(
        index ? 0.021 : 0.032,
        start + 0.018,
      );
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      tone.connect(volume).connect(context.destination);
      tone.onended = () => {
        tone.disconnect();
        volume.disconnect();
      };
      tone.start(start);
      tone.stop(start + 0.17);
    });
    return true;
  } catch {
    return false;
  }
}
