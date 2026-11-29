'use client';

import { useState } from 'react';
import { Logo } from '@/components/Logo';

type PhotoPlaceholderProps = {
  src?: string | null;
  alt?: string;
  tone?: string | null;
  height?: number;
};

export function PhotoPlaceholder({
  src,
  alt = 'Imagem da atividade',
  tone = '#E6E9F8',
  height = 170,
}: PhotoPlaceholderProps) {
  const [imgError, setImgError] = useState(false);
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const showPhoto = Boolean(cleanSrc) && !imgError;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        background: tone || '#E6E9F8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {showPhoto ? (
        <img
          src={cleanSrc}
          alt={alt}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            opacity: 0.9,
          }}
        >
          <Logo size={36} label={alt} />
          <span
            aria-hidden="true"
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: '#0F6B43',
              lineHeight: 1,
            }}
          >
            +
          </span>
        </div>
      )}
    </div>
  );
}