'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { soundEngine, type SoundEffectName } from '@/lib/sound-engine';

interface SoundContextValue {
  enabled: boolean;
  toggleSound: () => void;
  unlockAndEnable: () => Promise<void>;
  play: (name: SoundEffectName) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const saved = soundEngine.readSavedPreference();
    setEnabled(saved);
    soundEngine.setEnabled(saved);

    const handleFirstGesture = () => {
      if (soundEngine.isEnabled()) {
        void soundEngine.unlock();
      }
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  const toggleSound = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        void soundEngine.unlock().then(() => {
          soundEngine.play('switch');
        });
      }
      return next;
    });
  }, []);

  const unlockAndEnable = useCallback(async () => {
    setEnabled(true);
    soundEngine.setEnabled(true);
    await soundEngine.unlock();
    soundEngine.play('intro');
  }, []);

  const play = useCallback((name: SoundEffectName) => {
    soundEngine.play(name);
  }, []);

  const value = useMemo(
    () => ({ enabled, toggleSound, unlockAndEnable, play }),
    [enabled, toggleSound, unlockAndEnable, play]
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSound phải được dùng bên trong SoundProvider.');
  }
  return ctx;
}
