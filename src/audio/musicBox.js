/**
 * Pure Web Audio polyphonic Music Box & Celesta Synthesizer
 * with generated algorithmic stereo hall reverb.
 */

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5,
};

const MELODIES = [
  {
    name: '祝你圣诞快乐',
    tempoMs: 360,
    notes: [
      ['G4', 'C4'], ['C5', 'E4'], ['C5', null], ['D5', null], ['C5', null], ['B4', null],
      ['A4', 'F4'], ['A4', null], ['A4', null],
      ['D5', 'G4'], ['D5', null], ['E5', null], ['D5', null], ['C5', null],
      ['B4', 'G4'], ['G4', null], ['G4', null],
      ['E5', 'C5'], ['E5', null], ['F5', null], ['E5', null], ['D5', null],
      ['C5', 'A4'], ['A4', null], ['G4', null], ['G4', null],
      ['A4', 'F4'], ['D5', 'G4'], ['B4', null], ['C5', 'C4'], [null, null], [null, null],
    ],
  },
  {
    name: '铃儿响叮当',
    tempoMs: 280,
    notes: [
      ['E5', 'C4'], ['E5', null], ['E5', 'G4'], [null, null],
      ['E5', 'C4'], ['E5', null], ['E5', 'G4'], [null, null],
      ['E5', 'C4'], ['G5', null], ['C5', 'E4'], ['D5', null], ['E5', 'C4'], [null, null], [null, null], [null, null],
      ['F5', 'F4'], ['F5', null], ['F5', 'A4'], ['F5', null],
      ['F5', 'C4'], ['E5', null], ['E5', 'G4'], ['E5', null],
      ['E5', 'G4'], ['D5', null], ['D5', 'B4'], ['E5', null], ['D5', 'G4'], [null, null], ['G5', null], [null, null],
    ],
  },
  {
    name: '平安夜',
    tempoMs: 460,
    notes: [
      ['G4', 'C4'], ['A4', null], ['G4', null], ['E4', 'G3'], [null, null], [null, null],
      ['G4', 'C4'], ['A4', null], ['G4', null], ['E4', 'G3'], [null, null], [null, null],
      ['D5', 'G4'], ['D5', null], ['B4', 'G4'], [null, null],
      ['C5', 'C4'], ['C5', null], ['G4', 'E4'], [null, null],
      ['A4', 'F4'], ['A4', null], ['C5', 'A4'], ['B4', null], ['A4', null],
      ['G4', 'C4'], ['A4', null], ['G4', null], ['E4', 'G3'], [null, null], [null, null],
    ],
  },
];

export function createMusicBox() {
  let ctx = null;
  let masterGain = null;
  let reverbNode = null;
  let analyser = null;
  let streamDest = null;
  let freqData = null;
  let beatEnvelope = 0;
  let isPlaying = false;
  let melodyIdx = 0;
  let stepIdx = 0;
  let timerId = null;

  function buildImpulseResponse(audioCtx, duration = 2.4, decay = 2.6) {
    const rate = audioCtx.sampleRate;
    const length = rate * duration;
    const impulse = audioCtx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.42;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    freqData = new Uint8Array(analyser.frequencyBinCount);

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.68;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.48;

    reverbNode = ctx.createConvolver();
    reverbNode.buffer = buildImpulseResponse(ctx);

    masterGain.connect(analyser);
    analyser.connect(dryGain);
    analyser.connect(reverbNode);
    reverbNode.connect(wetGain);
    dryGain.connect(ctx.destination);
    wetGain.connect(ctx.destination);

    if (ctx.createMediaStreamDestination) {
      streamDest = ctx.createMediaStreamDestination();
      dryGain.connect(streamDest);
      wetGain.connect(streamDest);
    }
  }

  function pluckTine(freq, gainLevel = 0.24) {
    if (!ctx || !freq) return;
    const now = ctx.currentTime;

    // Fundamental music-box tine
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Metallic overtone shimmer
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gainLevel, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(gainLevel * 0.28, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.9);
    osc2.stop(now + 1.9);
  }

  function tick() {
    if (!isPlaying) return;
    const melody = MELODIES[melodyIdx];
    const [lead, bass] = melody.notes[stepIdx % melody.notes.length];
    if (lead && NOTE_FREQ[lead]) pluckTine(NOTE_FREQ[lead], 0.24);
    if (bass && NOTE_FREQ[bass]) pluckTine(NOTE_FREQ[bass], 0.11);
    stepIdx = (stepIdx + 1) % melody.notes.length;
    timerId = setTimeout(tick, melody.tempoMs);
  }

  return {
    isPlaying() {
      return isPlaying;
    },
    getMelodyName() {
      return MELODIES[melodyIdx].name;
    },
    start() {
      ensureContext();
      if (ctx.state === 'suspended') ctx.resume();
      if (isPlaying) return;
      isPlaying = true;
      tick();
    },
    stop() {
      isPlaying = false;
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    },
    toggle() {
      if (isPlaying) {
        this.stop();
      } else {
        this.start();
      }
      return isPlaying;
    },
    nextMelody() {
      melodyIdx = (melodyIdx + 1) % MELODIES.length;
      stepIdx = 0;
      if (isPlaying) {
        clearTimeout(timerId);
        tick();
      }
      return MELODIES[melodyIdx].name;
    },
    setMelody(index) {
      const idx = Number(index);
      if (!Number.isNaN(idx) && idx >= 0 && idx < MELODIES.length) {
        melodyIdx = idx;
        stepIdx = 0;
        if (isPlaying) {
          clearTimeout(timerId);
          tick();
        }
      }
      return MELODIES[melodyIdx].name;
    },
    playShakeChime() {
      ensureContext();
      if (ctx.state === 'suspended') ctx.resume();
      const chimeNotes = ['C5', 'E5', 'G5', 'B5', 'C6'];
      chimeNotes.forEach((n, idx) => {
        setTimeout(() => pluckTine(NOTE_FREQ[n], 0.11), idx * 55);
      });
    },
    getBeatEnergy() {
      if (!isPlaying || !analyser || !freqData) {
        beatEnvelope *= 0.88;
        return beatEnvelope;
      }
      analyser.getByteFrequencyData(freqData);
      // Focus on celesta fundamental & lower overtones (bins 2..36)
      let sum = 0;
      const startBin = 2;
      const endBin = 36;
      for (let i = startBin; i < endBin; i++) {
        sum += freqData[i];
      }
      const normalized = Math.min(1, (sum / ((endBin - startBin) * 255)) * 2.6);
      // Fast attack, smooth soft release so lights breathe gently on the beat
      if (normalized > beatEnvelope) {
        beatEnvelope = beatEnvelope * 0.55 + normalized * 0.45;
      } else {
        beatEnvelope = beatEnvelope * 0.90 + normalized * 0.10;
      }
      return beatEnvelope;
    },
    getAudioStream() {
      ensureContext();
      return streamDest ? streamDest.stream : null;
    },
  };
}
