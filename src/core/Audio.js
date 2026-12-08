/**
 * Procedural ambient soundscape. No audio files, no network requests.
 * Deep drone bed, airy noise, slow harmonic shimmer, motor whine and a
 * resonant discovery chime — all synthesized with the Web Audio API.
 */
export class Ambience {
  constructor() {
    this.started = false;
    this.muted = false;
    this.ctx = null;
    this.master = null;
    this.motorGain = null;
    this.motorOsc = null;
    this.whooshGain = null;
    this.whooshFilter = null;
    this._lastSpeed = 0;
  }

  async start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.started = true;
    const ctx = new AC();
    this.ctx = ctx;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) { /* ignore */ }
    }

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.3;
    master.connect(ctx.destination);
    this.master = master;

    // reverb impulse
    const reverb = ctx.createConvolver();
    reverb.buffer = this._makeImpulse(3.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    reverb.connect(wet);
    wet.connect(master);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    this.reverbSend.connect(reverb);

    // deep drone bed
    const pad = ctx.createGain();
    pad.gain.value = 0.075;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 260;
    padFilter.Q.value = 0.6;
    pad.connect(padFilter);
    padFilter.connect(master);
    padFilter.connect(this.reverbSend);

    const freqs = [43.65, 55, 65.4, 87.3];
    for (let i = 0; i < freqs.length; i++) {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = freqs[i];
      o.detune.value = (Math.random() - 0.5) * 7;
      const g = ctx.createGain();
      g.gain.value = i === 3 ? 0.055 : i === 0 ? 0.22 : 0.13;
      // slow breathing
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.035 + Math.random() * 0.04;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      o.connect(g);
      g.connect(pad);
      o.start();
      lfo.start();
    }

    // airy noise layer
    const noiseBuffer = this._makeNoise(4, 0.65);
    const air = ctx.createBufferSource();
    air.buffer = noiseBuffer;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 520;
    airFilter.Q.value = 0.7;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.045;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(master);
    airGain.connect(this.reverbSend);
    air.start();

    // slow filter LFO on the air
    const airLfo = ctx.createOscillator();
    airLfo.frequency.value = 0.05;
    const airLfoGain = ctx.createGain();
    airLfoGain.gain.value = 240;
    airLfo.connect(airLfoGain);
    airLfoGain.connect(airFilter.frequency);
    airLfo.start();

    // distant metal resonance — a very quiet high shimmer
    const shimmer = ctx.createGain();
    shimmer.gain.value = 0.008;
    shimmer.connect(this.reverbSend);
    for (const f of [659.25, 987.77, 1318.5]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = (Math.random() - 0.5) * 8;
      const g = ctx.createGain();
      g.gain.value = f > 1000 ? 0.25 : 0.5;
      const trem = ctx.createOscillator();
      trem.frequency.value = 0.09 + Math.random() * 0.05;
      const tg = ctx.createGain();
      tg.gain.value = 0.3;
      trem.connect(tg);
      tg.connect(g.gain);
      o.connect(g);
      g.connect(shimmer);
      o.start();
      trem.start();
    }

    // motor — low triangle following flight speed
    const motor = ctx.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.value = 96;
    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 300;
    motorFilter.Q.value = 3;
    const motorGain = ctx.createGain();
    motorGain.gain.value = 0;
    motor.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(master);
    motor.start();
    this.motorOsc = motor;
    this.motorGain = motorGain;

    // motion noise / whoosh
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this._makeNoise(3, 1);
    whoosh.loop = true;
    const whooshFilter = ctx.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.frequency.value = 500;
    whooshFilter.Q.value = 0.8;
    const whooshGain = ctx.createGain();
    whooshGain.gain.value = 0;
    whoosh.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(master);
    whoosh.start();
    this.whooshGain = whooshGain;
    this.whooshFilter = whooshFilter;
  }

  _makeNoise(seconds = 3, amount = 1) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06;
      data[i] = (white * 0.45 + last * 1.8) * amount;
    }
    return buffer;
  }

  _makeImpulse(seconds = 3) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (1 - t * 0.4);
      }
    }
    return buffer;
  }

  setSpeed(speed) {
    if (!this.started || !this.ctx) return;
    if (Math.abs(speed - this._lastSpeed) < 0.05) return;
    this._lastSpeed = speed;
    const now = this.ctx.currentTime;
    const ratio = Math.min(1.6, speed / 22);
    this.motorGain.gain.setTargetAtTime(0.012 + ratio * 0.03, now, 0.25);
    this.whooshGain.gain.setTargetAtTime(ratio * 0.075, now, 0.22);
    if (this.motorOsc) this.motorOsc.frequency.setTargetAtTime(88 + ratio * 70, now, 0.3);
    if (this.whooshFilter) this.whooshFilter.frequency.setTargetAtTime(340 + ratio * 900, now, 0.3);
  }

  chime() {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const partials = [
      [261.63, 0.055, 5.5],
      [392.0, 0.045, 4.8],
      [523.25, 0.032, 4.2],
      [783.99, 0.024, 3.4],
    ];
    for (const [freq, amp, dur] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(this.master);
      g.connect(this.reverbSend);
      o.start(now);
      o.stop(now + dur + 0.1);
    }
    // low bloom
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 65.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.0);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 4.2);
  }

  swell() {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(52, now);
    o.frequency.exponentialRampToValueAtTime(27, now + 3.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
    o.connect(g);
    g.connect(this.master);
    g.connect(this.reverbSend);
    o.start(now);
    o.stop(now + 5.4);

    const src = ctx.createBufferSource();
    src.buffer = this._makeNoise(4, 0.7);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(180, now);
    f.frequency.exponentialRampToValueAtTime(1600, now + 2.4);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.05, now + 1.5);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
    src.connect(f);
    f.connect(ng);
    ng.connect(this.master);
    ng.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 4.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.3, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }
}
