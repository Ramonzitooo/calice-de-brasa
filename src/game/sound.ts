import type { ChapterId } from './types';

export type MusicMode = 'off' | 'menu' | 'battle' | 'boss' | 'cup';

const MAX_SFX_VOICES = 24;
const MIN_RAMP_DURATION = 0.005;

function safeExpValue(value: number): number {
  return Math.max(0.0001, Number.isFinite(value) ? value : 0.0001);
}

function safeDuration(duration: number): number {
  return Math.max(MIN_RAMP_DURATION, Number.isFinite(duration) ? duration : MIN_RAMP_DURATION);
}

function getNowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function disconnectNodes(...nodes: Array<AudioNode | null | undefined>): void {
  for (const node of nodes) {
    if (!node) continue;
    try {
      node.disconnect();
    } catch {
      // Node may already be disconnected during shutdown or test stubs.
    }
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicVolume = 0.7;
  private sfxVolume = 0.85;
  private chapterId: ChapterId = 1;
  private pendingTimers = new Set<number>();
  private activeSfxVoices = 0;
  private lastPegSoundAt = 0;
  private lastGateMultiplyAt = 0;
  private lastBumperAt = 0;
  private lastGoldPegAt = 0;
  private lastCritAt = 0;
  private lastGuardianOrbAt = 0;
  private musicMode: MusicMode = 'off';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicNextTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      let masterNode: AudioNode = this.ctx.destination;
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -8;
        comp.knee.value = 12;
        comp.ratio.value = 10;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;
        comp.connect(this.ctx.destination);
        this.masterCompressor = comp;
        masterNode = comp;
      }

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolume;
      this.musicGain.connect(masterNode);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
      this.sfxGain.connect(masterNode);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private acquireSfxVoice(): (() => void) | null {
    if (this.activeSfxVoices >= MAX_SFX_VOICES) return null;
    this.activeSfxVoices += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
  }

  private applyGainValue(gainNode: GainNode | null, value: number): void {
    if (!gainNode) return;
    const param = gainNode.gain;
    if (this.ctx && typeof param.cancelScheduledValues === 'function' && typeof param.setValueAtTime === 'function') {
      try {
        const now = this.ctx.currentTime;
        param.cancelScheduledValues(now);
        param.setValueAtTime(value, now);
      } catch {
        // Fallback to direct assignment below.
      }
    }
    param.value = value;
  }

  private scheduleSfx(fn: () => void, ms: number): void {
    if (this.muted || typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      if (!this.muted) fn();
    }, ms);
    this.pendingTimers.add(id);
  }

  private clearPendingSfx(): void {
    if (typeof window === 'undefined') return;
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers.clear();
  }

  public setMusicVolume(volume: number): void {
    const v = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.7));
    this.musicVolume = v;
    if (this.musicGain && !this.muted) {
      this.applyGainValue(this.musicGain, v);
    }
  }

  public setSfxVolume(volume: number): void {
    const v = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    this.sfxVolume = v;
    if (this.sfxGain && !this.muted) {
      this.applyGainValue(this.sfxGain, v);
    }
  }

  public setChapterBiome(chapterId: ChapterId): void {
    this.chapterId = chapterId;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    if (value) {
      this.stopMusicScheduler();
      this.clearPendingSfx();
      this.applyGainValue(this.musicGain, 0);
      this.applyGainValue(this.sfxGain, 0);
    } else {
      this.applyGainValue(this.musicGain, this.musicVolume);
      this.applyGainValue(this.sfxGain, this.sfxVolume);
      if (this.musicMode !== 'off') {
        this.startMusicScheduler();
      }
    }
  }

  // ----- Música Ambiente Procedural Adaptativa (pentatônica menor, timbres da mata) -----

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (mode === 'off' || this.muted) {
      this.stopMusicScheduler();
      return;
    }
    this.startMusicScheduler();
  }

  public getMusicMode(): MusicMode {
    return this.musicMode;
  }

  private stopMusicScheduler(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicScheduler(): void {
    this.stopMusicScheduler();
    const ctx = this.ensureContext();
    if (!ctx || typeof window === 'undefined') return;
    this.musicStep = 0;
    this.musicNextTime = ctx.currentTime + 0.08;
    this.musicTimer = window.setInterval(() => this.scheduleMusicAhead(), 46);
  }

  private scheduleMusicAhead(): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.musicMode === 'off') return;

    // Recupera de suspensão/aba em segundo plano sem disparar rajada de notas atrasadas
    if (this.musicNextTime < ctx.currentTime - 0.2) {
      this.musicNextTime = ctx.currentTime + 0.05;
    }

    const bpm =
      this.musicMode === 'boss'
        ? 126
        : this.musicMode === 'battle'
          ? 104
          : this.musicMode === 'cup'
            ? 96
            : 72;
    const stepDur = 60 / bpm / 2; // colcheias

    while (this.musicNextTime < ctx.currentTime + 0.14) {
      this.playMusicStep(this.musicStep, this.musicNextTime, stepDur);
      this.musicNextTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 16;
    }
  }

  private musicNote(
    freq: number,
    when: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const safeDur = safeDuration(dur);
    const safeVol = safeExpValue(vol);
    const safeFreq = Math.max(20, Number.isFinite(freq) ? freq : 220);
    const attackEnd = when + Math.min(0.012, safeDur * 0.5);
    let osc: OscillatorNode | null = null;
    let gain: GainNode | null = null;
    try {
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(safeFreq, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(safeVol, attackEnd);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + safeDur);
      osc.connect(gain);
      gain.connect(this.musicGain ?? this.masterCompressor ?? ctx.destination);
      const localOsc = osc;
      const localGain = gain;
      localOsc.onended = () => {
        localOsc.onended = null;
        disconnectNodes(localOsc, localGain);
      };
      osc.start(when);
      osc.stop(when + safeDur + 0.02);
    } catch {
      if (osc) osc.onended = null;
      disconnectNodes(osc, gain);
    }
  }

  private musicNoise(when: number, dur: number, centerFreq: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const safeDur = safeDuration(dur);
    const safeVol = safeExpValue(vol);
    const safeFreq = Math.max(40, Number.isFinite(centerFreq) ? centerFreq : 1000);
    let src: AudioBufferSourceNode | null = null;
    let filter: BiquadFilterNode | null = null;
    let gain: GainNode | null = null;
    try {
      src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(safeFreq, when);
      filter.Q.setValueAtTime(2.2, when);
      gain = ctx.createGain();
      gain.gain.setValueAtTime(safeVol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + safeDur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain ?? this.masterCompressor ?? ctx.destination);
      const localSrc = src;
      const localFilter = filter;
      const localGain = gain;
      localSrc.onended = () => {
        localSrc.onended = null;
        disconnectNodes(localSrc, localFilter, localGain);
      };
      src.start(when);
      src.stop(when + safeDur + 0.02);
    } catch {
      if (src) src.onended = null;
      disconnectNodes(src, filter, gain);
    }
  }

  private musicDrum(when: number, baseFreq: number, vol = 0.11): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const safeVol = safeExpValue(vol);
    const safeBase = Math.max(20, Number.isFinite(baseFreq) ? baseFreq : 68);
    let osc: OscillatorNode | null = null;
    let gain: GainNode | null = null;
    try {
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(safeExpValue(safeBase * 1.9), when);
      osc.frequency.exponentialRampToValueAtTime(safeExpValue(Math.max(30, safeBase * 0.55)), when + 0.16);
      gain.gain.setValueAtTime(safeVol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.2);
      osc.connect(gain);
      gain.connect(this.musicGain ?? this.masterCompressor ?? ctx.destination);
      const localOsc = osc;
      const localGain = gain;
      localOsc.onended = () => {
        localOsc.onended = null;
        disconnectNodes(localOsc, localGain);
      };
      osc.start(when);
      osc.stop(when + 0.22);
    } catch {
      if (osc) osc.onended = null;
      disconnectNodes(osc, gain);
    }
  }

  private playMusicStep(step: number, when: number, stepDur: number): void {
    const mode = this.musicMode;
    const s16 = step % 16;

    // Variação sutil de escala & timbre por bioma/capítulo
    const pitchScale =
      this.chapterId === 2
        ? 1.122
        : this.chapterId === 3
          ? 0.944
          : this.chapterId === 4
            ? 0.891
            : this.chapterId === 5
              ? 0.841
              : 1.0;
    const melWave: OscillatorType =
      mode === 'cup'
        ? 'sine'
        : this.chapterId === 2
          ? 'triangle'
          : this.chapterId === 4
            ? 'sawtooth'
            : this.chapterId === 5
              ? 'sine'
              : 'triangle';

    // Baixo berimbau (A menor pentatônica modulada pelo capítulo)
    const bassPattern = [110, 0, 110, 0, 98, 0, 110, 0, 82.41, 0, 98, 0, 110, 0, 123.47, 0];
    const bassFreq = bassPattern[s16] * pitchScale;
    if (bassFreq > 0 && (mode === 'battle' || mode === 'boss' || mode === 'menu')) {
      this.musicNote(bassFreq, when, stepDur * 1.9, 'triangle', mode === 'boss' ? 0.075 : 0.058);
      this.musicNote(
        bassFreq / 2,
        when,
        stepDur * 1.9,
        'sine',
        this.chapterId === 3 ? 0.062 : 0.045
      );
    }

    // Melodia em pizzicato de taquara (mais densa no Cálice, esparsa no menu)
    const melody =
      mode === 'cup'
        ? [261.63, 0, 329.63, 0, 392, 0, 329.63, 0, 293.66, 0, 261.63, 0, 220, 0, 196, 0]
        : [220, 0, 0, 261.63, 0, 0, 329.63, 0, 0, 293.66, 0, 261.63, 0, 220, 0, 0];
    const melFreq = melody[s16] * pitchScale;
    if (melFreq > 0 && mode !== 'off') {
      const vol =
        mode === 'menu'
          ? 0.026
          : mode === 'cup'
            ? 0.036
            : this.chapterId === 4
              ? 0.02
              : 0.033;
      this.musicNote(melFreq, when, stepDur * 1.6, melWave, vol);
    }

    // Chocalho de maracá nos contratempos (batalha/chefe)
    if ((mode === 'battle' || mode === 'boss') && s16 % 2 === 1) {
      this.musicNoise(when, 0.03, this.chapterId === 2 ? 6200 : 5200, 0.011);
    }

    // Tambores rituais do confronto ancestral (mais denso na Garganta do Boitatá)
    if (mode === 'boss' && (s16 === 0 || s16 === 7 || s16 === 8 || s16 === 15)) {
      this.musicDrum(
        when,
        (s16 === 0 || s16 === 8 ? 82 : 68) * pitchScale,
        this.chapterId === 4 ? 0.14 : 0.11
      );
    } else if (mode === 'battle' && (this.chapterId === 4 || this.chapterId === 5) && (s16 === 0 || s16 === 8)) {
      this.musicDrum(when, this.chapterId === 5 ? 60 : 68, this.chapterId === 5 ? 0.075 : 0.085);
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const releaseVoice = this.acquireSfxVoice();
    if (!releaseVoice) return;

    const safeDur = safeDuration(duration);
    const safeVol = safeExpValue(volume);
    const safeFreq = safeExpValue(freq);
    const safeEndFreq = safeExpValue(Math.max(32, endFreq));
    let osc: OscillatorNode | null = null;
    let gain: GainNode | null = null;

    try {
      const now = ctx.currentTime;
      osc = ctx.createOscillator();
      gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(safeFreq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(safeEndFreq, now + safeDur);
      }

      gain.gain.setValueAtTime(safeVol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      osc.connect(gain);
      gain.connect(this.sfxGain ?? this.masterCompressor ?? ctx.destination);
      const localOsc = osc;
      const localGain = gain;
      localOsc.onended = () => {
        localOsc.onended = null;
        disconnectNodes(localOsc, localGain);
        releaseVoice();
      };
      osc.start(now);
      osc.stop(now + safeDur);
    } catch {
      if (osc) osc.onended = null;
      disconnectNodes(osc, gain);
      releaseVoice();
    }
  }

  private playFilteredNoise(
    centerFreq: number,
    q: number,
    duration: number,
    volume: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const releaseVoice = this.acquireSfxVoice();
    if (!releaseVoice) return;

    const safeDur = safeDuration(duration);
    const safeVol = safeExpValue(volume);
    const safeFreq = safeExpValue(centerFreq);
    let src: AudioBufferSourceNode | null = null;
    let filter: BiquadFilterNode | null = null;
    let gain: GainNode | null = null;

    try {
      const now = ctx.currentTime;
      src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(safeFreq, now);
      filter.Q.setValueAtTime(q, now);

      gain = ctx.createGain();
      gain.gain.setValueAtTime(safeVol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain ?? this.masterCompressor ?? ctx.destination);
      const localSrc = src;
      const localFilter = filter;
      const localGain = gain;
      localSrc.onended = () => {
        localSrc.onended = null;
        disconnectNodes(localSrc, localFilter, localGain);
        releaseVoice();
      };
      src.start(now);
      src.stop(now + safeDur);
    } catch {
      if (src) src.onended = null;
      disconnectNodes(src, filter, gain);
      releaseVoice();
    }
  }

  // Timbre de madeira seca + sementes de maracá com pitch progressivo
  public playPegHit(pitchScale = 1): void {
    const now = getNowMs();
    if (now - this.lastPegSoundAt < 26) return;
    this.lastPegSoundAt = now;

    const clamped = Math.max(0.7, Math.min(1.95, pitchScale));
    const woodBase = 440 * clamped;
    this.playTone(woodBase, woodBase * 0.68, 0.044, 'triangle', 0.05);
    this.playFilteredNoise(3800 * clamped, 3.2, 0.026, 0.024);
  }

  // Percussão grave de tambor ritual nos bumpers rubi
  public playBumper(): void {
    const now = getNowMs();
    if (now - this.lastBumperAt < 45) return;
    this.lastBumperAt = now;

    this.playTone(155, 46, 0.16, 'sine', 0.12);
    this.playTone(320, 140, 0.055, 'triangle', 0.06);
    this.playFilteredNoise(900, 1.8, 0.045, 0.03);
  }

  // Ressonância ritual de portal multiplicador
  public playGateMultiply(): void {
    const now = getNowMs();
    if (now - this.lastGateMultiplyAt < 50) return;
    this.lastGateMultiplyAt = now;

    this.playTone(440, 660, 0.11, 'triangle', 0.075);
    this.scheduleSfx(() => this.playTone(660, 990, 0.13, 'sine', 0.065), 42);
    this.playFilteredNoise(4600, 4.0, 0.04, 0.022);
  }

  public playAttack(): void {
    this.playTone(290, 145, 0.075, 'triangle', 0.055);
    this.playFilteredNoise(1800, 2.0, 0.03, 0.018);
  }

  public playCrit(): void {
    const now = getNowMs();
    if (now - this.lastCritAt < 35) return;
    this.lastCritAt = now;

    this.playTone(580, 960, 0.1, 'sawtooth', 0.055);
    this.playTone(190, 72, 0.09, 'sine', 0.07);
  }

  // Assovio místico da mata seguido de impacto ancestral grave no Supremo [Q]
  public playUltimate(): void {
    const ctx = this.ensureContext();
    if (ctx) {
      const releaseVoice = this.acquireSfxVoice();
      if (releaseVoice) {
        let whistle: OscillatorNode | null = null;
        let wGain: GainNode | null = null;
        try {
          const now = ctx.currentTime;
          whistle = ctx.createOscillator();
          wGain = ctx.createGain();
          whistle.type = 'sine';
          whistle.frequency.setValueAtTime(safeExpValue(880), now);
          whistle.frequency.exponentialRampToValueAtTime(safeExpValue(1640), now + 0.12);
          whistle.frequency.exponentialRampToValueAtTime(safeExpValue(1180), now + 0.24);
          wGain.gain.setValueAtTime(safeExpValue(0.065), now);
          wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
          whistle.connect(wGain);
          wGain.connect(this.sfxGain ?? this.masterCompressor ?? ctx.destination);
          const localWhistle = whistle;
          const localGain = wGain;
          localWhistle.onended = () => {
            localWhistle.onended = null;
            disconnectNodes(localWhistle, localGain);
            releaseVoice();
          };
          whistle.start(now);
          whistle.stop(now + 0.25);
        } catch {
          if (whistle) whistle.onended = null;
          disconnectNodes(whistle, wGain);
          releaseVoice();
        }
      }
    }

    this.scheduleSfx(() => {
      this.playTone(165, 42, 0.28, 'sawtooth', 0.095);
      this.playFilteredNoise(520, 1.2, 0.16, 0.05);
    }, 95);
  }

  public playEnemyHit(): void {
    this.playTone(145, 82, 0.08, 'square', 0.038);
  }

  public playBuyCard(): void {
    this.playTone(440, 587.33, 0.09, 'triangle', 0.08);
    this.scheduleSfx(() => this.playTone(587.33, 880, 0.13, 'sine', 0.075), 65);
  }

  // Cadência pentatônica de vitória na mata
  public playWaveClear(): void {
    const notes = [440, 523.25, 659.25, 880];
    notes.forEach((n, idx) => {
      this.scheduleSfx(() => {
        this.playTone(n, n, 0.16, 'triangle', 0.075);
        if (idx === notes.length - 1) {
          this.playFilteredNoise(4200, 3.0, 0.06, 0.025);
        }
      }, idx * 75);
    });
  }

  public playDefeat(): void {
    this.playTone(260, 88, 0.42, 'sawtooth', 0.075);
  }

  // Clique sutil de madeira/pedra pixelada para botões e abas da UI
  public playUiClick(): void {
    this.playTone(620, 340, 0.032, 'triangle', 0.042);
    this.playFilteredNoise(2900, 3.5, 0.018, 0.016);
  }

  // Sopro rápido de vento + maracá na esquiva
  public playDash(): void {
    const ctx = this.ensureContext();
    if (ctx) {
      const releaseVoice = this.acquireSfxVoice();
      if (releaseVoice) {
        let src: AudioBufferSourceNode | null = null;
        let filter: BiquadFilterNode | null = null;
        let gain: GainNode | null = null;
        try {
          const now = ctx.currentTime;
          src = ctx.createBufferSource();
          src.buffer = this.getNoiseBuffer(ctx);

          filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(safeExpValue(650), now);
          filter.frequency.exponentialRampToValueAtTime(safeExpValue(2400), now + 0.11);
          filter.Q.setValueAtTime(1.6, now);

          gain = ctx.createGain();
          gain.gain.setValueAtTime(safeExpValue(0.065), now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.sfxGain ?? this.masterCompressor ?? ctx.destination);
          const localSrc = src;
          const localFilter = filter;
          const localGain = gain;
          localSrc.onended = () => {
            localSrc.onended = null;
            disconnectNodes(localSrc, localFilter, localGain);
            releaseVoice();
          };
          src.start(now);
          src.stop(now + 0.14);
        } catch {
          if (src) src.onended = null;
          disconnectNodes(src, filter, gain);
          releaseVoice();
        }
      }
    }

    this.playTone(360, 180, 0.06, 'triangle', 0.045);
    this.playFilteredNoise(4800, 3.2, 0.055, 0.032);
  }

  // Estilhaço cristalino + impacto grave ao quebrar escudo inimigo
  public playShieldBreak(): void {
    this.playTone(135, 48, 0.17, 'sine', 0.1);
    this.playTone(1240, 620, 0.09, 'triangle', 0.055);
    this.playFilteredNoise(3400, 2.2, 0.09, 0.045);
    this.scheduleSfx(() => {
      this.playTone(1760, 980, 0.11, 'sine', 0.04);
    }, 35);
  }

  // Carrilhão esmeralda ascendente quando o Pajé Corrompido cura um aliado
  public playHealBeam(): void {
    this.playTone(523.25, 659.25, 0.12, 'sine', 0.045);
    this.scheduleSfx(() => {
      this.playTone(659.25, 783.99, 0.14, 'triangle', 0.04);
    }, 55);
  }

  // Rumble crescente enquanto o chefe carrega o Golpe Ancestral
  public playBossTelegraph(): void {
    this.playTone(72, 148, 0.62, 'sawtooth', 0.06);
    this.playFilteredNoise(240, 1.1, 0.5, 0.035);
  }

  // Aviso curto de carga: inimigo comum prepara um golpe pesado telegrafado
  public playHeavyTelegraph(): void {
    this.playTone(130, 270, 0.24, 'sawtooth', 0.042);
    this.playFilteredNoise(420, 1.6, 0.18, 0.024);
  }

  // Tilintar metálico do Bloqueio Perfeito seguido da riposte
  public playPerfectBlock(): void {
    this.playTone(1046, 1568, 0.11, 'triangle', 0.065);
    this.playTone(523, 261, 0.14, 'sine', 0.07);
    this.playFilteredNoise(3600, 2.6, 0.08, 0.038);
    this.scheduleSfx(() => {
      this.playTone(392, 196, 0.09, 'square', 0.034);
    }, 75);
  }

  // Impacto sísmico grave do Golpe Ancestral
  public playBossSlam(): void {
    this.playTone(96, 34, 0.34, 'sawtooth', 0.12);
    this.playTone(52, 28, 0.3, 'sine', 0.1);
    this.playFilteredNoise(300, 1.0, 0.22, 0.06);
  }

  // Tambor duplo + berrante sombrio na entrada da Fase II do chefe
  public playBossEnrage(): void {
    this.playTone(90, 36, 0.22, 'sine', 0.13);
    this.playTone(140, 290, 0.34, 'sawtooth', 0.065);
    this.playFilteredNoise(260, 1.1, 0.3, 0.045);
    this.scheduleSfx(() => {
      this.playTone(115, 42, 0.24, 'sine', 0.13);
    }, 110);
  }

  // Tilintar metálico curto ao atingir Pino de Ouro no Cálice
  public playGoldPeg(): void {
    const now = getNowMs();
    if (now - this.lastGoldPegAt < 45) return;
    this.lastGoldPegAt = now;

    this.playTone(880, 1320, 0.07, 'triangle', 0.06);
    this.playTone(1760, 1320, 0.06, 'sine', 0.032);
  }

  // Ressonância harmônica ascendente do Pulso do Cálice
  public playChalicePulse(): void {
    this.playTone(220, 660, 0.22, 'triangle', 0.095);
    this.playTone(110, 220, 0.24, 'sine', 0.085);
    this.playFilteredNoise(4200, 2.4, 0.14, 0.04);
  }

  // Stinger exclusivo ao evoluir carta, fechar sinergia 3/3 ou despertar Arma Suprema
  public playEvolutionStinger(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      this.scheduleSfx(() => {
        this.playTone(freq, freq * 1.01, idx === chord.length - 1 ? 0.34 : 0.18, 'triangle', 0.085);
        this.playTone(freq * 1.5, freq * 1.5, 0.12, 'sine', 0.032);
        if (idx === chord.length - 1) {
          this.playFilteredNoise(5400, 3.6, 0.09, 0.025);
        }
      }, idx * 55);
    });
  }

  // Arpejo percussivo dourado ao ativar Febre de Brasa no Cálice
  public playFeverStart(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      this.scheduleSfx(() => {
        this.playTone(freq, freq * 1.04, idx === notes.length - 1 ? 0.42 : 0.14, 'triangle', 0.095);
        if (idx % 2 === 0) {
          this.playTone(110 + idx * 18, 62, 0.16, 'sine', 0.09);
        }
      }, idx * 48);
    });
    this.playFilteredNoise(3200, 2.2, 0.2, 0.045);
  }

  // Timbre cristalino ao ativar o poder físico da Esfera do Guardião
  public playSplitPeg(): void {
    this.playTone(660, 1320, 0.09, 'triangle', 0.07);
    this.scheduleSfx(() => this.playTone(990, 1980, 0.12, 'sine', 0.055), 50);
    this.playFilteredNoise(5200, 3.6, 0.05, 0.026);
  }

  public playAchievement(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.scheduleSfx(
        () => this.playTone(f, f, i === chord.length - 1 ? 0.3 : 0.14, 'triangle', 0.08),
        i * 70
      );
    });
    this.playFilteredNoise(5600, 3.4, 0.1, 0.028);
  }

  public playGuardianOrb(): void {
    const now = getNowMs();
    if (now - this.lastGuardianOrbAt < 60) return;
    this.lastGuardianOrbAt = now;

    this.playTone(659.25, 1318.5, 0.16, 'triangle', 0.075);
    this.playTone(987.77, 1480, 0.18, 'sine', 0.045);
    this.playFilteredNoise(4600, 3.0, 0.09, 0.028);
  }
}

export const sound = new SoundEngine();
