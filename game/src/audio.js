// Every sound is synthesised with WebAudio — no audio files, nothing over the network.
// A kick is a filtered thump, the whistle is two detuned square waves, the crowd is
// filtered noise that swells on a goal, and the goal horn is a little major chord.

export function createAudio() {
  let context = null;
  let master = null;
  let crowdGain = null;
  let crowdSource = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      // Looping crowd bed: white noise through a low-pass filter, kept quiet.
      const length = context.sampleRate * 2;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      crowdSource = context.createBufferSource();
      crowdSource.buffer = buffer;
      crowdSource.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      crowdGain = context.createGain();
      crowdGain.gain.value = 0.015;
      crowdSource.connect(filter);
      filter.connect(crowdGain);
      crowdGain.connect(master);
      crowdSource.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(frequency, seconds, type, volume, when = 0) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function thump() {
    if (!context || !master) return;
    const start = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, start);
    osc.frequency.exponentialRampToValueAtTime(55, start + 0.12);
    gain.gain.setValueAtTime(0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + 0.16);
  }

  return {
    /** Call from any user gesture: browsers need one before audio may start. */
    unlock() {
      if (ensure() && context.state === 'suspended') void context.resume();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    kick() {
      if (!ensure()) return;
      thump();
    },
    pass() {
      if (!ensure()) return;
      tone(340, 0.07, 'triangle', 0.18);
    },
    whistle(long) {
      if (!ensure()) return;
      tone(2350, long ? 0.7 : 0.25, 'square', 0.1);
      tone(2480, long ? 0.7 : 0.25, 'square', 0.08);
      if (long) {
        tone(2350, 0.5, 'square', 0.1, 0.75);
        tone(2480, 0.5, 'square', 0.08, 0.75);
      }
    },
    goal() {
      if (!ensure()) return;
      // Horn: a rising major chord, then the crowd swells under it.
      tone(392, 0.5, 'sawtooth', 0.12);
      tone(494, 0.5, 'sawtooth', 0.12);
      tone(587, 0.7, 'sawtooth', 0.12);
      tone(784, 0.9, 'sawtooth', 0.1, 0.15);
      if (crowdGain) {
        const now = context.currentTime;
        crowdGain.gain.cancelScheduledValues(now);
        crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
        crowdGain.gain.linearRampToValueAtTime(0.16, now + 0.25);
        crowdGain.gain.linearRampToValueAtTime(0.03, now + 3.4);
      }
    },
  };
}
