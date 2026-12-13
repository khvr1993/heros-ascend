// Procedural Web Audio API sound effects engine with Hero-specific dice roll audio
import { HeroId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private voiceEnabled = true;
  private volume = 0.9;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesBound = false;
  private speechQueue: Array<{ text: string; heroId?: HeroId }> = [];
  private isSpeaking = false;
  private captionListeners = new Set<(caption: string) => void>();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.bindVoicesChanged();
    }
  }

  private bindVoicesChanged() {
    if (this.voicesBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voicesBound = true;
    const refresh = () => {
      this.cachedVoice = this.pickVoice();
    };
    refresh();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    } catch {
      // ignore on older WebKit
    }
  }

  public unlockAudio() {
    this.bindVoicesChanged();
    const ctx = this.getContext();
    if (ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
  }

  public onCaption(listener: (caption: string) => void): () => void {
    this.captionListeners.add(listener);
    return () => {
      this.captionListeners.delete(listener);
    };
  }

  private emitCaption(text: string) {
    this.captionListeners.forEach((fn) => fn(text));
  }

  public setMuted(value: boolean) {
    this.muted = value;
    if (value) {
      this.stopVoiceover();
    }
  }

  public isMuted() {
    return this.muted;
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopVoiceover();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public stopVoiceover() {
    this.speechQueue = [];
    this.isSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return null;
      return (
        voices.find(
          (v) =>
            /^en[-_](US|GB)/i.test(v.lang) &&
            /Google|Samantha|Daniel|Alex|Natural/i.test(v.name)
        ) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        voices[0]
      );
    } catch {
      return null;
    }
  }

  private drainSpeechQueue() {
    if (
      this.muted ||
      !this.voiceEnabled ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      this.speechQueue = [];
      this.isSpeaking = false;
      return;
    }

    const next = this.speechQueue.shift();
    if (!next) {
      this.isSpeaking = false;
      return;
    }

    this.isSpeaking = true;
    this.emitCaption(next.text);

    try {
      const utterance = new SpeechSynthesisUtterance(next.text);
      const voice = this.cachedVoice ?? this.pickVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = 'en-US';
      utterance.volume = Math.max(0.1, Math.min(1, this.volume));

      switch (next.heroId) {
        case 'batman':
          utterance.pitch = 0.82;
          utterance.rate = 0.98;
          break;
        case 'thor':
          utterance.pitch = 0.9;
          utterance.rate = 1.02;
          break;
        case 'captain':
          utterance.pitch = 0.98;
          utterance.rate = 1.03;
          break;
        case 'spider':
          utterance.pitch = 1.14;
          utterance.rate = 1.06;
          break;
        case 'goku':
          utterance.pitch = 1.12;
          utterance.rate = 1.08;
          break;
        default:
          utterance.pitch = 1.06;
          utterance.rate = 1.0;
      }

      utterance.onend = () => {
        this.drainSpeechQueue();
      };
      utterance.onerror = () => {
        this.drainSpeechQueue();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.isSpeaking = false;
    }
  }

  public speakVoiceover(text: string, heroId?: HeroId, queue = false) {
    // Always update live visual caption even when muted/iOS silent switch is on!
    this.emitCaption(text);
    if (
      this.muted ||
      !this.voiceEnabled ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }

    if (queue) {
      // Keep queue short so narration stays fresh
      if (this.speechQueue.length >= 3) {
        this.speechQueue.shift();
      }
      this.speechQueue.push({ text, heroId });
      if (!this.isSpeaking) {
        this.drainSpeechQueue();
      }
      return;
    }

    try {
      this.speechQueue = [{ text, heroId }];
      window.speechSynthesis.cancel();
      this.isSpeaking = false;
      this.drainSpeechQueue();
    } catch {
      // ignore speech synthesis runtime issues
    }
  }

  public announceAttack(params: {
    attackerName: string;
    attackerHeroId: HeroId;
    attackName: string;
    outcome: 'hit' | 'blocked' | 'mitigated' | 'reflected' | 'dodged' | 'collapse' | 'frozen';
    defenseName?: string | null;
  }) {
    const { attackerHeroId, attackName } = params;
    this.speakVoiceover(`${attackName}!`, attackerHeroId, false);
  }

  public announceSignature(_heroName: string, heroId: HeroId, signatureName: string) {
    this.speakVoiceover(`${signatureName}!`, heroId, false);
  }

  public announceClash(attackerName: string, attackerHeroId: HeroId, defenderName: string) {
    this.speakVoiceover(`${attackerName} clashes into ${defenderName}!`, attackerHeroId, false);
  }

  private getContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state !== 'running') {
      // 'suspended' (no gesture yet) and 'interrupted' (iOS/Safari) both freeze currentTime,
      // so scheduling now would queue the sound at a stale timestamp and play it late.
      this.ctx.resume().catch(() => {});
      return null;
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

    const scaledVol = Math.max(0.002, volume * this.volume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.012);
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

    const scaledVol = Math.max(0.002, volume * this.volume);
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
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /**
   * Classic crisp tabletop dice shake & tumble clatter (decelerating clicks on a wooden board).
   */
  public playHeroDiceRoll(_heroId?: HeroId) {
    const ctx = this.getContext();
    if (!ctx) return;

    const taps = [
      { delay: 0.0, clickFreq: 2150, bodyFreq: 330, vol: 0.11 },
      { delay: 0.12, clickFreq: 2550, bodyFreq: 390, vol: 0.12 },
      { delay: 0.25, clickFreq: 1950, bodyFreq: 300, vol: 0.1 },
      { delay: 0.4, clickFreq: 2400, bodyFreq: 360, vol: 0.11 },
      { delay: 0.58, clickFreq: 1850, bodyFreq: 280, vol: 0.09 },
      { delay: 0.8, clickFreq: 2250, bodyFreq: 340, vol: 0.08 },
    ];

    for (const tap of taps) {
      this.playNoiseBurst(0.024, 'bandpass', tap.clickFreq, tap.clickFreq * 0.72, 3.2, tap.vol, tap.delay);
      this.playTone(tap.bodyFreq, tap.bodyFreq * 0.52, 0.034, 'triangle', tap.vol * 0.72, tap.delay);
    }
  }

  /**
   * Classic crisp dice landing clack and double-bounce settle on the game board.
   */
  public playDiceBounce(_heroId?: HeroId) {
    // Primary landing clack
    this.playNoiseBurst(0.028, 'bandpass', 1850, 1200, 2.8, 0.13, 0);
    this.playTone(280, 130, 0.065, 'triangle', 0.12, 0);

    // Quick softer settle bounce
    this.playNoiseBurst(0.02, 'bandpass', 2200, 1500, 3.0, 0.08, 0.075);
    this.playTone(340, 185, 0.045, 'triangle', 0.075, 0.075);

    // Final tiny rest tick
    this.playNoiseBurst(0.016, 'bandpass', 2450, 1750, 3.2, 0.045, 0.13);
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

  /**
   * Distinct per-attack superhero sound effect for every hero move and board attack card!
   */
  public playAttackSound(attackId: string) {
    switch (attackId) {
      // --- THOR ---
      case 'thor_mjolnir_toss':
        // Whirling hammer throw + heavy iron Uru clang
        this.playNoiseBurst(0.18, 'bandpass', 480, 1280, 2.4, 0.18, 0);
        this.playTone(320, 140, 0.18, 'triangle', 0.18, 0.08);
        this.playTone(820, 760, 0.28, 'sine', 0.15, 0.16);
        this.playTone(1640, 1480, 0.2, 'triangle', 0.09, 0.16);
        return;

      case 'thor_thunder_shock':
        // High-voltage triple lightning zaps + electric stun crackle
        [0, 0.09, 0.18].forEach((d, idx) => {
          this.playTone(1900 - idx * 240, 320, 0.09, 'sawtooth', 0.15, d);
          this.playNoiseBurst(0.08, 'highpass', 3200, 6400, 1.5, 0.18, d);
        });
        this.playTone(140, 58, 0.34, 'sine', 0.18, 0.18);
        return;

      case 'thor_stormbreaker_cleave':
      case 'stormbreaker':
        // Massive axe cleave whoosh + blinding thunderbolt smash + sub-bass boom
        this.playNoiseBurst(0.16, 'bandpass', 1400, 320, 1.8, 0.2, 0);
        this.playNoiseBurst(0.22, 'highpass', 2600, 5800, 1.3, 0.22, 0.1);
        this.playTone(260, 44, 0.42, 'sawtooth', 0.2, 0.1);
        this.playNoiseBurst(0.45, 'lowpass', 260, 50, 1.1, 0.26, 0.12);
        return;

      case 'thor_bifrost_overdrive':
        // Shimmering ascending rainbow Bifrost prism beam + colossal cosmic drop
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
          this.playTone(f, f * 1.18, 0.32, 'sine', 0.11, i * 0.045);
        });
        this.playNoiseBurst(0.36, 'bandpass', 1200, 4800, 2.0, 0.16, 0.08);
        this.playTone(120, 34, 0.48, 'sawtooth', 0.22, 0.24);
        return;

      // --- CAPTAIN AMERICA ---
      case 'cap_shield_ricochet':
        // Triple ascending Vibranium PING-PING-PING ricochet bounces!
        [0, 0.13, 0.26].forEach((d, i) => {
          const pitch = 1120 + i * 240;
          this.playTone(pitch, pitch * 1.02, 0.22, 'sine', 0.17, d);
          this.playTone(pitch * 2, pitch * 1.96, 0.16, 'triangle', 0.09, d);
        });
        return;

      case 'cap_concussion_bash':
        // Heavy shield slam + ringing stun daze resonance
        this.playTone(210, 62, 0.22, 'triangle', 0.22, 0);
        this.playNoiseBurst(0.12, 'lowpass', 600, 120, 1.4, 0.2, 0);
        this.playTone(960, 680, 0.42, 'sine', 0.14, 0.08);
        this.playTone(990, 710, 0.38, 'sine', 0.1, 0.1);
        return;

      case 'cap_vibranium_slam':
        // Diving shield whistle + resonant Vibranium gong shockwave
        this.playTone(1400, 380, 0.16, 'sine', 0.14, 0);
        this.playTone(180, 46, 0.36, 'sawtooth', 0.2, 0.14);
        this.playTone(740, 720, 0.45, 'sine', 0.18, 0.14);
        this.playTone(1480, 1430, 0.32, 'triangle', 0.11, 0.15);
        return;

      case 'cap_assemble_strike':
        // Heroic Avengers brass triad fanfare + shield impact crash!
        this.playTone(392, 392, 0.16, 'sawtooth', 0.12, 0);
        this.playTone(523.25, 523.25, 0.18, 'sawtooth', 0.13, 0.1);
        this.playTone(659.25, 659.25, 0.26, 'sawtooth', 0.15, 0.2);
        this.playTone(1318.5, 1300, 0.34, 'sine', 0.14, 0.24);
        this.playNoiseBurst(0.24, 'bandpass', 1800, 420, 1.5, 0.18, 0.22);
        return;

      // --- SPIDER-MAN ---
      case 'spider_web_yank':
        // Sharp THWIP + rubbery elastic reel-back yank!
        this.playNoiseBurst(0.09, 'highpass', 2200, 5200, 1.7, 0.22, 0);
        this.playTone(480, 1650, 0.1, 'sine', 0.15, 0.01);
        this.playTone(980, 260, 0.22, 'triangle', 0.16, 0.14);
        this.playTone(260, 620, 0.14, 'sine', 0.12, 0.3);
        return;

      case 'spider_web_cocoon':
      case 'web_snare':
        // Rapid triple web-silk wrap + elastic snare lock
        [0, 0.09, 0.18].forEach((d, i) => {
          this.playNoiseBurst(0.08, 'highpass', 2000 + i * 350, 4800, 1.8, 0.18, d);
          this.playTone(520 + i * 160, 1480 + i * 180, 0.08, 'sine', 0.13, d);
        });
        this.playTone(340, 190, 0.18, 'triangle', 0.15, 0.28);
        return;

      case 'spider_iron_barrage':
        // Mechanical Iron Spider rapid quad-pincer laser strikes!
        [0, 0.075, 0.15, 0.225].forEach((d, i) => {
          this.playTone(1250 + i * 160, 380, 0.07, 'square', 0.11, d);
          this.playTone(2100 + i * 120, 920, 0.06, 'triangle', 0.1, d + 0.01);
        });
        this.playTone(160, 52, 0.22, 'sawtooth', 0.16, 0.3);
        return;

      case 'spider_symbiote_slam':
        // Dark alien symbiote growl + heavy viscous slam
        this.playTone(135, 68, 0.34, 'sawtooth', 0.18, 0);
        this.playTone(148, 72, 0.34, 'square', 0.1, 0.02);
        this.playNoiseBurst(0.26, 'bandpass', 420, 1100, 3.2, 0.18, 0.05);
        this.playTone(95, 32, 0.36, 'sine', 0.24, 0.2);
        return;

      // --- BATMAN ---
      case 'bat_twin_batarangs':
        // Twin razor-sharp spinning metallic Batarang slices!
        [0, 0.16].forEach((d, i) => {
          this.playNoiseBurst(0.11, 'highpass', 2800, 5800, 2.2, 0.16, d);
          this.playTone(1180 + i * 220, 540, 0.13, 'triangle', 0.16, d);
          this.playTone(2360 + i * 220, 1120, 0.1, 'sine', 0.1, d + 0.02);
        });
        return;

      case 'bat_cryo_emp':
        // Crystalline freeze chime + descending electronic EMP power-down!
        this.playTone(2200, 2600, 0.16, 'sine', 0.14, 0);
        this.playTone(1760, 2093, 0.18, 'triangle', 0.12, 0.05);
        this.playTone(920, 88, 0.38, 'sawtooth', 0.16, 0.14);
        this.playNoiseBurst(0.24, 'bandpass', 2400, 320, 2.0, 0.16, 0.14);
        return;

      case 'bat_missile_strike':
        // Tactical target lock beep + rocket thruster whoosh + explosion boom!
        this.playTone(1680, 1680, 0.06, 'square', 0.11, 0);
        this.playTone(2040, 2040, 0.06, 'square', 0.11, 0.08);
        this.playNoiseBurst(0.22, 'bandpass', 600, 2200, 1.4, 0.18, 0.14);
        this.playNoiseBurst(0.42, 'lowpass', 340, 48, 1.0, 0.28, 0.28);
        this.playTone(130, 34, 0.42, 'sawtooth', 0.22, 0.28);
        return;

      case 'bat_knight_protocol':
        // Dark dramatic Bat-sonar pulse + triple tactical impact combo
        this.playTone(880, 860, 0.26, 'sine', 0.14, 0);
        this.playTone(110, 55, 0.34, 'sawtooth', 0.16, 0.02);
        [0.14, 0.24, 0.34].forEach((d) => {
          this.playNoiseBurst(0.09, 'bandpass', 1400, 360, 1.8, 0.18, d);
          this.playTone(240, 60, 0.14, 'square', 0.12, d);
        });
        return;

      // --- GOKU ---
      case 'goku_ki_volley':
        // Rapid 5-shot arcade golden Ki blast PEW-PEW-PEW-PEW-PEW!
        [0, 0.07, 0.14, 0.21, 0.28].forEach((d, i) => {
          const start = 1320 + (i % 2) * 220;
          this.playTone(start, 290, 0.08, 'sawtooth', 0.13, d);
          this.playTone(start * 1.4, 520, 0.06, 'sine', 0.09, d);
        });
        return;

      case 'goku_solar_flare':
        // Blinding high-frequency radiant flash + shimmering harmonic ring!
        this.playTone(1480, 2960, 0.28, 'sine', 0.17, 0);
        this.playTone(2220, 3520, 0.34, 'triangle', 0.13, 0.04);
        this.playNoiseBurst(0.28, 'highpass', 3600, 7200, 1.2, 0.16, 0.02);
        return;

      case 'goku_kamehameha_wave':
      case 'kamehameha':
        // Iconic rising plasma charge whine -> roaring wide Kamehameha energy beam!
        this.playTone(320, 1180, 0.22, 'sine', 0.16, 0);
        this.playTone(480, 1480, 0.22, 'triangle', 0.12, 0.02);
        this.playNoiseBurst(0.46, 'bandpass', 900, 2800, 1.2, 0.24, 0.18);
        this.playTone(220, 95, 0.46, 'sawtooth', 0.2, 0.18);
        this.playTone(660, 330, 0.42, 'sine', 0.14, 0.2);
        return;

      case 'goku_spirit_bomb':
        // Deep cosmic swelling hum -> colossal celestial detonation boom!
        this.playTone(196, 392, 0.32, 'sine', 0.15, 0);
        this.playTone(293.66, 587.33, 0.32, 'triangle', 0.13, 0.04);
        this.playTone(392, 783.99, 0.3, 'sine', 0.12, 0.08);
        this.playNoiseBurst(0.5, 'lowpass', 420, 42, 1.0, 0.3, 0.28);
        this.playTone(110, 28, 0.52, 'sawtooth', 0.24, 0.28);
        return;

      // --- BONUS BOARD ATTACK CARDS ---
      case 'repulsor':
        // Iron Man palm repulsor rising capacitor whine -> sharp laser blast!
        this.playTone(420, 1980, 0.2, 'sine', 0.15, 0);
        this.playTone(1860, 260, 0.18, 'sawtooth', 0.18, 0.18);
        this.playNoiseBurst(0.14, 'highpass', 2400, 5200, 1.5, 0.18, 0.18);
        return;

      case 'time_freeze':
        // Mystical clockwork ticks slowing down -> crystalline temporal freeze chime
        this.playTone(1400, 1400, 0.04, 'square', 0.1, 0);
        this.playTone(1100, 1100, 0.05, 'square', 0.1, 0.1);
        this.playTone(820, 820, 0.07, 'square', 0.1, 0.23);
        this.playTone(1568, 2093, 0.36, 'sine', 0.16, 0.32);
        this.playTone(2349, 2637, 0.34, 'triangle', 0.11, 0.35);
        return;

      case 'batarang_emp':
        // Spinning Batarang whirr + crackling electrical EMP discharge
        this.playTone(1160, 560, 0.12, 'triangle', 0.15, 0);
        this.playNoiseBurst(0.12, 'highpass', 2800, 5200, 2.0, 0.16, 0.08);
        this.playTone(820, 110, 0.3, 'sawtooth', 0.16, 0.12);
        return;

      default:
        this.playAttackHit();
    }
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

  public playStarChime() {
    this.playTone(784, 1046.5, 0.14, 'sine', 0.14, 0);
    this.playTone(1046.5, 1568, 0.22, 'triangle', 0.14, 0.08);
    this.playTone(1568, 2093, 0.26, 'sine', 0.1, 0.16);
  }

  public playGiftPop() {
    this.playTone(360, 720, 0.12, 'triangle', 0.15, 0);
    this.playTone(587.33, 880, 0.16, 'sine', 0.14, 0.08);
    this.playTone(880, 1318.5, 0.24, 'triangle', 0.14, 0.16);
  }

  public playBoingBump() {
    this.playTone(420, 210, 0.14, 'sine', 0.14, 0);
    this.playTone(210, 340, 0.18, 'triangle', 0.13, 0.12);
  }

  public playSuperJump() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playTone(n, n * 1.15, 0.16, 'triangle', 0.14, i * 0.05);
    });
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.28, 'triangle', 0.13, i * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
