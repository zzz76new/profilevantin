'use client';

import { safeLink } from '@/lib/urls';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface SmartImageProps {
  src: string | null | undefined;
  alt: string;
  fallback: React.ReactNode;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * SmartImage: ưu tiên hiển thị ảnh thật trong `public/` qua `next/image` với hiệu ứng blur-up.
 * Nếu file chưa tồn tại (`null`) hoặc tải lỗi, tự động render `fallback` kính lỏng,
 * đảm bảo không bao giờ hiện khung ảnh vỡ hay lỗi 404 console.
 */
export function SmartImage({
  src,
  alt,
  fallback,
  className,
  imgClassName,
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || !src.startsWith('/') || !safeLink(src) || failed) {
    return <div className={cn('relative h-full w-full overflow-hidden', className)}>{fallback}</div>;
  }

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-surface-1', className)}>
      {!loaded && <div className="absolute inset-0 bg-surface-2/80" aria-hidden="true" />}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          'object-cover transition-[transform,opacity] duration-300 ease-optical',
          loaded ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0',
          imgClassName
        )}
      />
    </div>
  );
}
