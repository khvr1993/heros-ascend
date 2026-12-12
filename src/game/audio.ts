// Procedural Web Audio API sound effects engine with Hero-specific dice roll audio
import { HeroId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(value: boolean) {
    this.muted = value;
  }

  public isMuted() {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    volume: number,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /**
   * Hero-specific Dice Roll Soundscape:
   * - Goku: Formant-filtered Super Saiyan "HAAARGH!" battle shout + ki power-up hum
   * - Thor: Stormbreaker metallic hammer strike + electric lightning crackle + thunder rumble
   * - Captain America: Resonant Vibranium shield metallic ping & spin whoosh
   * - Spider-Man: Crisp double web-shooter "thwip-thwip!" zip
   * - Batman: Dark cape swoop + spinning metallic Batarang shimmer
   */
  public playHeroDiceRoll(heroId?: HeroId) {
    const ctx = this.getContext();
    if (!ctx) return;

    // Subtle tactile dice clatter underneath
    [0, 0.09, 0.19].forEach((d, idx) => {
      this.playTone(210 + idx * 45, 140, 0.045, 'triangle', 0.055, d);
    });

    if (heroId === 'goku') {
      // Synthesized formant vocal power shout ("HAAARGH!") + golden Ki surge
      const now = ctx.currentTime;
      const dur = 0.48;
      const glottal = ctx.createOscillator();
      glottal.type = 'sawtooth';
      glottal.frequency.setValueAtTime(165, now);
      glottal.frequency.exponentialRampToValueAtTime(245, now + 0.14);
      glottal.frequency.exponentialRampToValueAtTime(215, now + dur);

      // Vibrato LFO for fierce shout grit
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(26, now);
      lfoGain.gain.setValueAtTime(9, now);
      lfo.connect(lfoGain);
      lfoGain.connect(glottal.frequency);

      // Dual vocal tract formants ("AH" -> "ARGH")
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(740, now);
      f1.frequency.linearRampToValueAtTime(880, now + dur);
      f1.Q.setValueAtTime(5.5, now);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(1180, now);
      f2.frequency.linearRampToValueAtTime(1450, now + dur);
      f2.Q.setValueAtTime(6.0, now);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(0.001, now);
      vGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      vGain.gain.setValueAtTime(0.22, now + 0.3);
      vGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      glottal.connect(f1);
      glottal.connect(f2);
      f1.connect(vGain);
      f2.connect(vGain);
      vGain.connect(ctx.destination);

      glottal.start(now);
      lfo.start(now);
      glottal.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);

      // Ki aura energy shimmer
      this.playNoiseBurst(0.42, 'bandpass', 1800, 3200, 2.2, 0.09, 0.03);
      this.playTone(520, 980, 0.34, 'sine', 0.06, 0.05);
      return;
    }

    if (heroId === 'thor') {
      // Stormbreaker Uru hammer strike + crackling lightning + deep thunder boom
      this.playTone(340, 110, 0.22, 'sawtooth', 0.14, 0);
      this.playTone(980, 520, 0.16, 'triangle', 0.12, 0.01);
      // Electric lightning crackles
      this.playNoiseBurst(0.14, 'highpass', 2600, 5200, 1.5, 0.14, 0.02);
      this.playNoiseBurst(0.11, 'bandpass', 3400, 1600, 3.0, 0.12, 0.15);
      // Rolling sub-bass thunder rumble
      this.playNoiseBurst(0.42, 'lowpass', 240, 65, 1.2, 0.22, 0.05);
      this.playTone(95, 38, 0.42, 'sine', 0.16, 0.04);
      return;
    }

    if (heroId === 'captain') {
      // Vibranium Shield iconic metallic ricochet ring
      this.playTone(1140, 1160, 0.36, 'sine', 0.13, 0);
      this.playTone(2285, 2240, 0.28, 'triangle', 0.08, 0.01);
      this.playTone(1710, 1680, 0.22, 'sine', 0.06, 0.03);
      this.playNoiseBurst(0.16, 'bandpass', 1400, 600, 2.0, 0.08, 0.02);
      return;
    }

    if (heroId === 'spider') {
      // Twin web-shooter "Thwip-Thwip!"
      this.playNoiseBurst(0.08, 'highpass', 1900, 4200, 1.8, 0.13, 0);
      this.playTone(420, 1380, 0.09, 'sine', 0.1, 0.01);
      this.playNoiseBurst(0.09, 'highpass', 2200, 4600, 1.8, 0.12, 0.13);
      this.playTone(480, 1540, 0.1, 'sine', 0.09, 0.14);
      return;
    }

    if (heroId === 'batman') {
      // Dark cape whoosh + spinning metallic Batarang whirr
      this.playNoiseBurst(0.28, 'bandpass', 580, 210, 1.6, 0.16, 0);
      this.playTone(880, 620, 0.1, 'triangle', 0.08, 0.06);
      this.playTone(940, 680, 0.1, 'triangle', 0.08, 0.16);
      this.playTone(1020, 740, 0.11, 'triangle', 0.07, 0.25);
      return;
    }

    // Fallback generic dice clatter
    [0, 0.07, 0.14, 0.22, 0.31].forEach((delay, idx) => {
      const pitch = 240 + idx * 55 + (Math.random() * 35 - 15);
      this.playTone(pitch, pitch * 0.7, 0.055, 'triangle', 0.09, delay);
    });
  }

  public playDiceBounce() {
    // Primary heavy tabletop die slam + secondary settle clack
    this.playNoiseBurst(0.06, 'bandpass', 620, 260, 1.8, 0.15, 0);
    this.playTone(190, 95, 0.08, 'triangle', 0.14, 0);
    this.playNoiseBurst(0.04, 'bandpass', 780, 380, 2.0, 0.09, 0.22);
    this.playTone(255, 165, 0.055, 'triangle', 0.09, 0.22);
  }

  public playStepHop(stepIndex = 0) {
    const base = 320 + Math.min(stepIndex, 10) * 28;
    this.playTone(base, base * 1.35, 0.075, 'sine', 0.08, 0);
  }

  public playPowerUp() {
    this.playTone(440, 660, 0.14, 'triangle', 0.12, 0);
    this.playTone(587, 880, 0.18, 'sine', 0.12, 0.09);
    this.playTone(880, 1174, 0.24, 'sine', 0.1, 0.18);
  }

  public playAttackHit() {
    this.playTone(180, 42, 0.24, 'sawtooth', 0.14, 0);
    this.playTone(620, 140, 0.16, 'square', 0.07, 0.02);
  }

  public playShieldBlock() {
    this.playTone(920, 1380, 0.12, 'triangle', 0.12, 0);
    this.playTone(1380, 1040, 0.28, 'sine', 0.1, 0.06);
  }

  public playHazard() {
    this.playTone(260, 120, 0.22, 'sawtooth', 0.11, 0);
    this.playTone(190, 90, 0.24, 'triangle', 0.1, 0.11);
  }

  public playCollapse() {
    this.playTone(420, 80, 0.42, 'sawtooth', 0.14, 0);
    this.playTone(280, 55, 0.46, 'square', 0.09, 0.14);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.28, 'triangle', 0.13, i * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
