import type { SettingsState } from '../types';

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private whineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private whineGain: GainNode | null = null;
  private running = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playHorn(type: SettingsState['horn'], enabled = true): void {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (freq: number, start: number, dur: number, wave: OscillatorType = 'sawtooth', vol = 0.09) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    switch (type) {
      case 'dixie': {
        const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 523.25];
        notes.forEach((f, i) => playTone(f, i * 0.11, 0.1, 'triangle', 0.1));
        break;
      }
      case 'old_car':
        playTone(290, 0, 0.28, 'sawtooth', 0.1);
        playTone(280, 0.32, 0.28, 'sawtooth', 0.1);
        break;
      case 'broken':
        playTone(415, 0, 0.12, 'square', 0.07);
        playTone(349, 0.13, 0.22, 'sawtooth', 0.06);
        break;
      case 'the_car_1977':
        playTone(233.08, 0, 0.55, 'sawtooth', 0.11);
        playTone(246.94, 0, 0.55, 'sawtooth', 0.11);
        break;
      case 'sputtering':
        playTone(392, 0, 0.07, 'square', 0.08);
        playTone(385, 0.11, 0.06, 'square', 0.07);
        playTone(370, 0.22, 0.14, 'square', 0.07);
        break;
      case 'stock':
      default:
        playTone(440, 0, 0.35, 'sawtooth', 0.08);
        playTone(554.37, 0, 0.35, 'sawtooth', 0.07);
        break;
    }
  }

  startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.running) return;

    this.engineOsc = ctx.createOscillator();
    this.whineOsc = ctx.createOscillator();
    this.engineGain = ctx.createGain();
    this.whineGain = ctx.createGain();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 62;
    this.engineGain.gain.value = 0.035;

    this.whineOsc.type = 'sine';
    this.whineOsc.frequency.value = 220;
    this.whineGain.gain.value = 0;

    this.engineOsc.connect(filter).connect(this.engineGain).connect(ctx.destination);
    this.whineOsc.connect(this.whineGain).connect(ctx.destination);

    this.engineOsc.start();
    this.whineOsc.start();
    this.running = true;
  }

  updateEngine(speedRatio: number, gear: number, whineEnabled: boolean, soundEnabled: boolean): void {
    if (!this.running || !this.ctx || !this.engineOsc || !this.whineOsc || !this.engineGain || !this.whineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!soundEnabled) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.whineGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const rpmBase = 58 + speedRatio * 135 + ((speedRatio * gear * 35) % 42);
    this.engineOsc.frequency.setTargetAtTime(rpmBase, now, 0.04);
    this.engineGain.gain.setTargetAtTime(0.032 + speedRatio * 0.04, now, 0.05);

    if (whineEnabled && speedRatio > 0.05) {
      const whineFreq = 320 + speedRatio * 1450;
      this.whineOsc.frequency.setTargetAtTime(whineFreq, now, 0.04);
      this.whineGain.gain.setTargetAtTime(0.012 + speedRatio * 0.025, now, 0.05);
    } else {
      this.whineGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  stopEngine(): void {
    if (!this.running) return;
    try {
      this.engineOsc?.stop();
      this.whineOsc?.stop();
      this.engineOsc?.disconnect();
      this.whineOsc?.disconnect();
    } catch {
      // ignore stop errors
    }
    this.engineOsc = null;
    this.whineOsc = null;
    this.engineGain = null;
    this.whineGain = null;
    this.running = false;
  }
}

export const synthAudio = new SynthAudioEngine();
