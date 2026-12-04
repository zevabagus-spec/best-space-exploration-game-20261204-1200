// EMBER DRIFT — all sound is synthesized with WebAudio: no audio files,
// no network. A tiny synth voice per effect, created lazily on the first
// user gesture (browsers block audio before one). Muting is the M key.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (ctx !== null) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    return ctx;
  }

  /** Short oscillator blip with an exponential fade. */
  function blip(freqStart, freqEnd, seconds, type, gainValue) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  /** Two-note chime, for a discovery landing. */
  function chime() {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const notes = [523.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const now = ac.currentTime + i * 0.09;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.55);
    });
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') void ac.resume();
    },
    toggleMuted() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    isMuted() {
      return muted;
    },
    scanPing() {
      blip(880, 1760, 0.45, 'sine', 0.1);
    },
    surveyTick() {
      blip(1200, 1200, 0.05, 'square', 0.03);
    },
    discovery() {
      chime();
    },
    hit() {
      blip(160, 60, 0.25, 'sawtooth', 0.16);
    },
    alarm() {
      blip(440, 330, 0.3, 'square', 0.08);
    },
    victory() {
      [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
        if (muted) return;
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime + i * 0.12;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.65);
      });
    },
    /** Looping filtered-noise rumble while thrusting. Started/stopped by main. */
    startThrust() {
      if (muted || thrustNodes !== null) return;
      const ac = ensure();
      if (!ac) return;
      const buffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ac.currentTime);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.07, ac.currentTime + 0.15);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
      thrustNodes = { src, gain };
    },
    stopThrust() {
      if (thrustNodes === null) return;
      const nodes = thrustNodes;
      thrustNodes = null;
      const ac = ctx;
      if (!ac) return;
      nodes.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
      window.setTimeout(() => {
        try {
          nodes.src.stop();
        } catch {
          // Already stopped; nothing to do.
        }
      }, 250);
    },
  };
}
