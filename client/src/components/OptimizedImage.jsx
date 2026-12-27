import { useState } from 'react';
import { Home } from 'lucide-react';

function buildUnsplashUrl(src, width) {
  if (!src || !src.includes('images.unsplash.com')) return src;
  try {
    const url = new URL(src);
    url.searchParams.set('auto', 'format');
    url.searchParams.set('fit', 'crop');
    url.searchParams.set('w', String(width));
    url.searchParams.set('q', '78');
    return url.toString();
  } catch {
    return src;
  }
}

export default function OptimizedImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw',
  width,
  height,
}) {
  const [failed, setFailed] = useState(false);

  const isUnsplash = typeof src === 'string' && src.includes('images.unsplash.com');
  const resolvedSrc = isUnsplash ? buildUnsplashUrl(src, priority ? 1200 : 720) : src;
  const srcSet = isUnsplash
    ? `${buildUnsplashUrl(src, 480)} 480w, ${buildUnsplashUrl(src, 720)} 720w, ${buildUnsplashUrl(src, 1200)} 1200w`
    : undefined;

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-neutral-100 text-neutral-400 ${aspectClass} ${containerClassName}`}
        role="img"
        aria-label={alt || 'Listing photo unavailable'}
      >
        <Home className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-neutral-100 ${aspectClass} ${containerClassName}`}>
      <img
        src={resolvedSrc}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? undefined : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        onError={() => setFailed(true)}
        className={`block h-full w-full object-cover ${className}`}
      />
    </div>
  );
}
