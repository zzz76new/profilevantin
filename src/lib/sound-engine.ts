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
  | 'intro';

const SOUND_FILES: Record<Exclude<SoundEffectName, 'intro'>, { path: string; volume: number; cooldownMs: number }> = {
  hover: { path: '/sounds/hover.wav', volume: 0.055, cooldownMs: 75 },
  click: { path: '/sounds/click.wav', volume: 0.14, cooldownMs: 40 },
  glass: { path: '/sounds/glass.wav', volume: 0.09, cooldownMs: 120 },
  crystal: { path: '/sounds/crystal.wav', volume: 0.12, cooldownMs: 160 },
  open: { path: '/sounds/open.wav', volume: 0.1, cooldownMs: 120 },
  close: { path: '/sounds/close.wav', volume: 0.09, cooldownMs: 120 },
  switch: { path: '/sounds/switch.wav', volume: 0.1, cooldownMs: 90 },
  success: { path: '/sounds/success.wav', volume: 0.13, cooldownMs: 250 },
  error: { path: '/sounds/error.wav', volume: 0.11, cooldownMs: 250 },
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
      this.ctx = new AudioCtx();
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
        gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  public play(name: SoundEffectName): void {
    if (!this.enabled || typeof window === 'undefined') return;

    const nowMs = performance.now();
    const cooldown = name === 'intro' ? 400 : SOUND_FILES[name].cooldownMs;
    const prev = this.lastPlayed.get(name) ?? 0;
    if (nowMs - prev < cooldown) return;
    this.lastPlayed.set(name, nowMs);

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (ctx.state === 'running') {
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

    const config = SOUND_FILES[name];
    const buffer = this.buffers.get(config.path);
    if (buffer) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = config.volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }

    this.playSynthFallback(name);
    void this.loadBuffer(config.path);
  }
}

export const soundEngine = new HybridSoundEngine();
