import { useState } from 'react';
import { ImagePlus } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
  placeholderHint?: string;
  hoverZoom?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
  placeholderHint,
  hoverZoom = true,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[var(--theme-sage)]/40 flex flex-col items-center justify-center p-5 text-center border border-[var(--theme-border)] card-radius ${aspectClass} ${className}`}
      >
        <div className="islamic-lattice-light absolute inset-0 pointer-events-none" />
        <div className="relative z-10 flex flex-col items-center gap-2 max-w-[260px]">
          <div className="w-10 h-10 rounded-full border border-[var(--theme-accent)]/60 bg-[var(--theme-surface)] flex items-center justify-center text-[var(--theme-primary)] shadow-xs">
            <ImagePlus className="w-4 h-4" strokeWidth={1.6} />
          </div>
          <span className="text-xs font-medium text-[var(--theme-text)] leading-snug line-clamp-2">
            {alt}
          </span>
          {placeholderHint && (
            <span className="text-[11px] text-[var(--theme-muted)] leading-tight">
              {placeholderHint}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[var(--theme-surface)] card-radius ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
          hoverZoom ? 'group-hover:scale-[1.03]' : ''
        }`}
      />
    </div>
  );
}
