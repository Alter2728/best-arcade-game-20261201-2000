// Synthesized sound effects: every noise is an oscillator or a burst of filtered noise
// made in code, so the game needs no audio files. The context starts on the first user
// gesture (unlock) and stays silent until then; M toggles mute.

export function createAudio() {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;
  let lastShootAt = 0;

  function unlock() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      context = null;
      return;
    }
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
    noiseBuffer = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  function tone(type, from, to, seconds, volume, delay = 0) {
    if (context === null || muted) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume, cutoff) {
    if (context === null || muted) return;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    source.stop(context.currentTime + seconds + 0.02);
  }

  return {
    unlock,
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      if (context === null) return;
      const now = context.currentTime;
      if (now - lastShootAt < 0.05) return;
      lastShootAt = now;
      tone('square', 880, 320, 0.07, 0.10);
    },
    explosion(big = false) {
      noise(big ? 0.55 : 0.22, big ? 0.5 : 0.25, big ? 900 : 1600);
      tone('sawtooth', big ? 160 : 220, 40, big ? 0.5 : 0.2, 0.18);
    },
    hit() {
      tone('sawtooth', 300, 60, 0.3, 0.3);
      noise(0.3, 0.3, 700);
    },
    shieldDown() {
      tone('sine', 1200, 500, 0.18, 0.2);
    },
    powerup() {
      tone('sine', 660, 660, 0.08, 0.18);
      tone('sine', 880, 880, 0.08, 0.18, 0.07);
      tone('sine', 1320, 1320, 0.12, 0.18, 0.14);
    },
    bomb() {
      noise(0.7, 0.55, 600);
      tone('sine', 120, 30, 0.6, 0.4);
    },
    waveClear() {
      tone('triangle', 523, 523, 0.1, 0.2);
      tone('triangle', 659, 659, 0.1, 0.2, 0.09);
      tone('triangle', 784, 784, 0.16, 0.2, 0.18);
    },
    bossAlarm() {
      tone('square', 220, 220, 0.16, 0.2);
      tone('square', 220, 220, 0.16, 0.2, 0.22);
      tone('square', 330, 330, 0.24, 0.2, 0.44);
    },
    gameOver() {
      tone('triangle', 392, 392, 0.18, 0.22);
      tone('triangle', 330, 330, 0.18, 0.22, 0.18);
      tone('triangle', 262, 196, 0.4, 0.22, 0.36);
    },
  };
}
