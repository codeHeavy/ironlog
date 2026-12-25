import React, { useState } from 'react';
import { Dumbbell } from 'lucide-react';

export default function ExerciseThumb({ images, name, size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = images?.[0] ? `/api/exercise-images/${images[0]}` : null;

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-12 h-12 rounded-xl'
      : 'w-9 h-9 rounded-xl';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} bg-slate-800/90 text-slate-400 flex items-center justify-center shrink-0 ${className}`}
      >
        <Dumbbell className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name || 'Exercise'}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${sizeClass} object-cover bg-slate-800 border border-slate-700/60 shrink-0 ${className}`}
    />
  );
}
