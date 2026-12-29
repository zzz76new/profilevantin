'use client';

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';

export function ModalLayer(props: ComponentPropsWithoutRef<'dialog'>) {
  const ref = useRef<HTMLDialogElement>(null);
  const { lockScroll, unlockScroll } = useSmoothScroll();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    lockScroll();
    return () => {
      dialog.close();
      unlockScroll();
    };
  }, [lockScroll, unlockScroll]);

  return <dialog ref={ref} {...props} />;
}
