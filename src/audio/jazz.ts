// Speakeasy Noir — 76 BPM 1920s Vegas Jazz Synthesizer & Casino SFX (Web Audio API)

const mtof = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const SPEAKEASY = {
  bpm: 76,
  // Cm9 -> Fm9 -> Dm7b5 -> G7b9
  chords: [
    [48, 51, 55, 58, 62],
    [53, 56, 60, 63, 67],
    [50, 53, 56, 60, 62],
    [43, 53, 56, 59, 63]
  ],
  bassBeats: [
    36, 39, 43, 42,
    41, 44, 48, 44,
    38, 41, 44, 42,
    43, 41, 39, 38
  ],
  horn: {
    2: [67, 1.4],
    8: [70, 0.8],
    11: [69, 0.5],
    12: [68, 2.2],
    21: [65, 0.9],
    24: [62, 1.6],
    30: [65, 0.9],
    33: [68, 1.2],
    36: [67, 2.4],
    44: [63, 0.9]
  } as Record<number, [number, number]>,
  pianoSteps: [0, 5, 9]
};

class JazzEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private vinylGain: GainNode | null = null;
  private isPlaying = false;
  private vinylOn = true;
  private step = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;

  private ensureAudio() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;

      const warmth = this.ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 220;
      warmth.gain.value = 3;

      const vintageRoll = this.ctx.createBiquadFilter();
      vintageRoll.type = 'lowpass';
      vintageRoll.frequency.value = 5800;

      // Generate smoky jazz club impulse response
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const impulse = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = impulse.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * 0.42;
        }
      }
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = impulse;
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.34;

      this.masterGain.connect(warmth);
      warmth.connect(vintageRoll);
      this.reverbNode.connect(revGain);
      revGain.connect(vintageRoll);
      vintageRoll.connect(this.ctx.destination);

      // Noise buffer
      this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const nd = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      // Subtle 1920s vinyl crackle bed
      const vBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 3, this.ctx.sampleRate);
      const vd = vBuf.getChannelData(0);
      for (let i = 0; i < vd.length; i++) {
        const dust = Math.random() < 0.0007 ? Math.random() * 0.7 - 0.35 : 0;
        vd[i] = (Math.random() * 2 - 1) * 0.012 + dust;
      }
      const vinyl = this.ctx.createBufferSource();
      vinyl.buffer = vBuf;
      vinyl.loop = true;
      const vFilt = this.ctx.createBiquadFilter();
      vFilt.type = 'bandpass';
      vFilt.frequency.value = 2800;
      vFilt.Q.value = 0.6;
      this.vinylGain = this.ctx.createGain();
      this.vinylGain.gain.value = 0;
      vinyl.connect(vFilt);
      vFilt.connect(this.vinylGain);
      this.vinylGain.connect(this.masterGain);
      vinyl.start();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public get playing(): boolean {
    return this.isPlaying;
  }

  public start() {
    this.ensureAudio();
    if (this.isPlaying || !this.ctx) return;
    this.isPlaying = true;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    if (this.vinylGain) {
      this.vinylGain.gain.setTargetAtTime(this.vinylOn ? 0.32 : 0, this.ctx.currentTime, 0.2);
    }
    this.scheduleLoop();
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.vinylGain && this.ctx) {
      this.vinylGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
  }

  private scheduleLoop = () => {
    if (!this.isPlaying || !this.ctx) return;
    const tripletDur = 60 / SPEAKEASY.bpm / 3;
    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      this.scheduleStep(this.step, this.nextNoteTime);
      this.nextNoteTime += tripletDur;
      this.step = (this.step + 1) % 48;
    }
    this.timerId = window.setTimeout(this.scheduleLoop, 25);
  };

  private scheduleStep(s: number, t: number) {
    const bar = Math.floor(s / 12);
    const inBar = s % 12;
    const beatDur = 60 / SPEAKEASY.bpm;

    if (inBar === 0 || inBar === 6) this.playRide(t, true);
    if (inBar === 3 || inBar === 9) {
      this.playRide(t, false);
      this.playBrushSnare(t);
    }
    if (inBar === 5 || inBar === 11) this.playRide(t, false);
    if (inBar === 0) this.playKick(t);

    if (inBar % 3 === 0) {
      const beatIdx = bar * 4 + inBar / 3;
      this.playUprightBass(SPEAKEASY.bassBeats[beatIdx], t, beatDur * 0.92);
    }
    if (SPEAKEASY.pianoSteps.includes(inBar)) {
      this.playFeltPiano(SPEAKEASY.chords[bar], t, beatDur * 1.45);
    }
    if (SPEAKEASY.horn[s]) {
      const [midi, beats] = SPEAKEASY.horn[s];
      this.playMutedHorn(midi, t, beats * beatDur);
    }
  }

  private playKick(t: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.14);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  private playRide(t: number, accent: boolean) {
    if (!this.ctx || !this.masterGain || !this.reverbNode || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 6800 : 7600;
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.11 : 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (accent ? 0.24 : 0.11));
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbNode);
    src.start(t);
    src.stop(t + 0.26);
  }

  private playBrushSnare(t: number) {
    if (!this.ctx || !this.masterGain || !this.reverbNode || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbNode);
    src.start(t);
    src.stop(t + 0.2);
  }

  private playUprightBass(midi: number, t: number, dur: number) {
    if (!this.ctx || !this.masterGain) return;
    const freq = mtof(midi);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(480, t);
    filt.frequency.exponentialRampToValueAtTime(160, t + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.4, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.15;

    osc1.connect(filt);
    osc2.connect(g2);
    g2.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  private playFeltPiano(notes: number[], t: number, dur: number) {
    if (!this.ctx || !this.masterGain || !this.reverbNode) return;
    notes.forEach((n, i) => {
      if (!this.ctx || !this.masterGain || !this.reverbNode) return;
      const start = t + i * 0.016;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(mtof(n), start);
      overtone.frequency.setValueAtTime(mtof(n) * 2, start);

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1350, start);
      filt.frequency.exponentialRampToValueAtTime(520, start + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.09, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const og = this.ctx.createGain();
      og.gain.value = 0.18;

      osc.connect(filt);
      overtone.connect(og);
      og.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      g.connect(this.reverbNode);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.03);
      overtone.stop(start + dur + 0.03);
    });
  }

  private playMutedHorn(midi: number, t: number, dur: number) {
    if (!this.ctx || !this.masterGain || !this.reverbNode) return;
    const freq = mtof(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.992, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.055);

    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 5.1;
    lfoG.gain.setValueAtTime(0, t);
    lfoG.gain.linearRampToValueAtTime(freq * 0.009, t + Math.min(0.28, dur * 0.5));
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const mute = this.ctx.createBiquadFilter();
    mute.type = 'bandpass';
    mute.frequency.value = 1150;
    mute.Q.value = 1.8;

    const warmLP = this.ctx.createBiquadFilter();
    warmLP.type = 'lowpass';
    warmLP.frequency.value = 1950;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.065);
    g.gain.setValueAtTime(0.19, t + Math.max(0.08, dur - 0.14));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(mute);
    mute.connect(warmLP);
    warmLP.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbNode);

    lfo.start(t);
    osc.start(t);
    lfo.stop(t + dur + 0.04);
    osc.stop(t + dur + 0.04);
  }

  public playSfx(sound: 'card' | 'chips' | 'tension' | 'win') {
    this.ensureAudio();
    if (!this.ctx || !this.masterGain || !this.reverbNode || !this.noiseBuf) return;
    const t = this.ctx.currentTime;

    if (sound === 'card') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1100, t);
      f.frequency.exponentialRampToValueAtTime(2800, t + 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.1);
    } else if (sound === 'chips') {
      [2650, 3420, 2980].forEach((freq, i) => {
        if (!this.ctx || !this.masterGain || !this.reverbNode) return;
        const dt = t + i * 0.028;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, dt);
        g.gain.setValueAtTime(0.18, dt);
        g.gain.exponentialRampToValueAtTime(0.001, dt + 0.045);
        osc.connect(g);
        g.connect(this.masterGain);
        g.connect(this.reverbNode);
        osc.start(dt);
        osc.stop(dt + 0.05);
      });
    } else if (sound === 'tension') {
      [48, 54, 59].forEach(n => this.playMutedHorn(n, t, 0.7));
    } else if (sound === 'win') {
      this.playFeltPiano([48, 52, 55, 59, 62, 67], t, 1.4);
    }
  }
}

export const jazzAudio = new JazzEngine();
