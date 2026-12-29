'use client';

export type SoundEffectName =
  | 'hover'
  | 'click'
  | 'glass'
  | 'crystal'
  | 'open'
  | 'close'
  | 'switch'
  | 'success'
  | 'error'
  | 'activate'
  | 'navigate'
  | 'filter'
  | 'intro';

type Cue = 'activate' | 'navigate' | 'filter';
type Sample = Exclude<SoundEffectName, 'intro' | Cue>;

const SOUND_FILES: Record<Sample, { path: string; volume: number; cooldownMs: number }> = {
  hover: { path: '/sounds/hover.wav', volume: 0.035, cooldownMs: 155 },
  click: { path: '/sounds/click.wav', volume: 0.14, cooldownMs: 40 },
  glass: { path: '/sounds/glass.wav', volume: 0.09, cooldownMs: 120 },
  crystal: { path: '/sounds/crystal.wav', volume: 0.12, cooldownMs: 160 },
  open: { path: '/sounds/open.wav', volume: 0.1, cooldownMs: 120 },
  close: { path: '/sounds/close.wav', volume: 0.09, cooldownMs: 120 },
  switch: { path: '/sounds/switch.wav', volume: 0.1, cooldownMs: 90 },
  success: { path: '/sounds/success.wav', volume: 0.13, cooldownMs: 250 },
  error: { path: '/sounds/error.wav', volume: 0.11, cooldownMs: 250 },
};

// [existing sample, gain, playback speed, delay in seconds]
const CUES: Record<Cue, { cooldownMs: number; layers: [Sample, number, number, number][] }> = {
  activate: { cooldownMs: 330, layers: [
    ['click', 0.09, 0.85, 0], ['open', 0.08, 0.82, 0.015], ['crystal', 0.12, 1.16, 0.085],
  ] },
  navigate: { cooldownMs: 165, layers: [
    ['click', 0.085, 1.08, 0], ['glass', 0.056, 1.34, 0.012],
  ] },
  filter: { cooldownMs: 110, layers: [
    ['click', 0.09, 1.35, 0], ['hover', 0.06, 0.8, 0.024],
  ] },
};

const STORAGE_KEY = 'vt-sound-enabled';

/**
 * Hybrid Audio Engine: kết hợp gói âm thanh WAV CC0 (Kenney Interface Sounds)
 * và tổng hợp hợp âm kính quang học bằng Web Audio API cho màn mở đầu.
 */
class HybridSoundEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private lastPlayed = new Map<SoundEffectName, number>();
  private enabled = true;
  private output: GainNode | null = null;
  private preloaded = false;
  private visibilityBound = false;

  public readSavedPreference(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === null) return true;
      return saved === '1';
    } catch {
      return true;
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (this.output && this.ctx) {
      this.output.gain.setTargetAtTime(next ? 1 : 0, this.ctx.currentTime, 0.006);
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Bỏ qua nếu trình duyệt chặn localStorage
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.output = this.ctx.createGain();
        this.output.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }

    if (!this.visibilityBound) {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => undefined);
        }
      });
    }

    return this.ctx;
  }

  public async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }
    if (!this.preloaded && this.enabled) {
      this.preloaded = true;
      void this.preloadAll();
    }
  }

  private async preloadAll(): Promise<void> {
    const entries = Object.values(SOUND_FILES);
    await Promise.allSettled(entries.map((entry) => this.loadBuffer(entry.path)));
  }

  private async loadBuffer(path: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(path);
    if (cached) return cached;

    const pending = this.loading.get(path);
    if (pending) return pending;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = fetch(path)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        if (decoded) this.buffers.set(path, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.loading.delete(path);
      });

    this.loading.set(path, promise);
    return promise;
  }

  private playSynthFallback(name: SoundEffectName): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (name === 'intro') {
      // Hợp âm kính quang học kiểu Apple/Linear: C5 · G5 · B5 · D6
      const notes = [523.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.003, start + 0.36);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.045 - idx * 0.006, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

        osc.connect(gain);
        gain.connect(this.output ?? ctx.destination);
        osc.start(start);
        osc.stop(start + 0.68);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = name === 'hover' ? 'sine' : 'triangle';

    const startFreq = name === 'hover' ? 620 : name === 'error' ? 220 : 420;
    const endFreq = name === 'hover' ? 760 : name === 'error' ? 140 : 120;
    const dur = name === 'hover' ? 0.028 : 0.045;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(name === 'hover' ? 0.025 : 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.output ?? ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  public play(name: SoundEffectName): void {
    if (!this.enabled || typeof window === 'undefined' || document.hidden) return;
    if (name === 'hover' && this.ctx?.state !== 'running') return;

    const nowMs = performance.now();
    const cooldown = name === 'intro' ? 400 :
      name in CUES ? CUES[name as Cue].cooldownMs : SOUND_FILES[name as Sample].cooldownMs;
    const prev = this.lastPlayed.get(name) ?? -Infinity;
    if (nowMs - prev < cooldown) return;
    this.lastPlayed.set(name, nowMs);

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (this.enabled && !document.hidden && ctx.state === 'running' && performance.now() - nowMs < 250) {
          this.dispatch(name, ctx);
        }
      }).catch(() => undefined);
      return;
    }

    this.dispatch(name, ctx);
  }

  private dispatch(name: SoundEffectName, ctx: AudioContext): void {
    if (name === 'intro') {
      this.playSynthFallback('intro');
      return;
    }

    if (name === 'activate' || name === 'filter' || name === 'navigate') {
      const start = ctx.currentTime;
      let played = false;
      for (const [key, level, rate, delay] of CUES[name].layers) {
        const path = SOUND_FILES[key].path;
        const buffer = this.buffers.get(path);
        if (buffer) {
          this.sample(ctx, buffer, level, rate, start + delay);
          played = true;
        } else {
          void this.loadBuffer(path);
        }
      }
      if (!played) this.playSynthFallback('click');
      return;
    }
    const config = SOUND_FILES[name];
    const buffer = this.buffers.get(config.path);
    if (buffer) {
      this.sample(ctx, buffer, config.volume, 1, ctx.currentTime);
      return;
    }
    this.playSynthFallback(name);
    void this.loadBuffer(config.path);
  }

  private sample(ctx: AudioContext, buffer: AudioBuffer, level: number, rate: number, when: number) {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    source.connect(gain);
    gain.connect(this.output ?? ctx.destination);
    source.start(when);
  }
}

export const soundEngine = new HybridSoundEngine();
