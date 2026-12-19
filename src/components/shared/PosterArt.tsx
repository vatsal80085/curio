import { useState } from 'react';
import type { ArchiveEntry } from '@/types/archive';
import { CATEGORY_MAP } from '@/utils/categories';
import { cn } from '@/utils/cn';

const PALETTES = [
  { bg: 'from-[#2F3A32] to-[#1E2520]', ink: '#EDE8DC', accent: '#A8B996', border: 'rgba(237,232,220,0.14)' },
  { bg: 'from-[#36424C] to-[#212A32]', ink: '#ECF0F2', accent: '#A1BACB', border: 'rgba(236,240,242,0.14)' },
  { bg: 'from-[#47382E] to-[#2B211B]', ink: '#F2E9DF', accent: '#D0A482', border: 'rgba(242,233,223,0.14)' },
  { bg: 'from-[#3F3A2B] to-[#262319]', ink: '#F2ECE0', accent: '#CBB170', border: 'rgba(242,236,224,0.14)' },
  { bg: 'from-[#34302C] to-[#1F1C19]', ink: '#EDE7DC', accent: '#B8ADA0', border: 'rgba(237,231,220,0.14)' },
  { bg: 'from-[#3C3338] to-[#241E21]', ink: '#EFE8EC', accent: '#C4A8B5', border: 'rgba(239,232,236,0.14)' },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

interface PosterArtProps {
  entry: ArchiveEntry;
  className?: string;
  compact?: boolean;
}

export function PosterArt({ entry, className, compact = false }: PosterArtProps) {
  const [imgError, setImgError] = useState(false);
  const palette = PALETTES[hashString(entry.title) % PALETTES.length];
  const meta = CATEGORY_MAP[entry.category];
  const Icon = meta.icon;

  if (entry.imageUrl && !imgError) {
    return (
      <div className={cn('relative overflow-hidden bg-surface-muted', className)}>
        <img
          src={entry.imageUrl}
          alt={entry.title}
          onError={() => setImgError(true)}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex flex-col justify-between overflow-hidden bg-gradient-to-br poster-texture select-none',
        palette.bg,
        compact ? 'p-3' : 'p-4',
        className
      )}
      style={{ color: palette.ink }}
    >
      {/* Subtle archival inner frame */}
      <div
        className="pointer-events-none absolute inset-2.5 rounded-sm border"
        style={{ borderColor: palette.border }}
      />

      <div className="relative flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] opacity-80">
        <span className="truncate font-mono">{meta.shortLabel}</span>
        {entry.releaseYear && <span className="font-mono shrink-0">{entry.releaseYear}</span>}
      </div>

      <div className="relative my-auto py-3">
        <p
          className={cn(
            'font-serif font-medium leading-[1.12] tracking-tight break-words',
            compact ? 'text-base line-clamp-3' : 'text-[22px] line-clamp-4'
          )}
        >
          {entry.title}
        </p>
        {!compact && entry.genre && (
          <p
            className="mt-2 text-[11px] font-medium tracking-wide opacity-80 line-clamp-1"
            style={{ color: palette.accent }}
          >
            {entry.genre}
          </p>
        )}
      </div>

      <div className="relative flex items-center justify-between pt-2">
        <span
          className="h-px w-8 opacity-55"
          style={{ backgroundColor: palette.accent }}
        />
        <Icon className="h-3.5 w-3.5 opacity-65" strokeWidth={1.6} />
      </div>
    </div>
  );
}
