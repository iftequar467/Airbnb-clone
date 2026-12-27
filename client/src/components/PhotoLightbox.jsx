import { useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function PhotoLightbox({
  open,
  images = [],
  index = 0,
  title = 'Property photos',
  onChangeIndex,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open || images.length <= 1) return undefined;
    const handleKey = (event) => {
      if (event.key === 'ArrowRight') {
        onChangeIndex((index + 1) % images.length);
      } else if (event.key === 'ArrowLeft') {
        onChangeIndex((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, index, images.length, onChangeIndex]);

  if (images.length === 0) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-label={`${title} gallery`}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <div className="relative flex w-[min(96dvw,64rem)] flex-col overflow-hidden rounded-3xl bg-neutral-950 p-4 text-white shadow-2xl sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="text-sm font-semibold text-neutral-300">
            {index + 1} / {images.length}
          </span>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close photo gallery"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-black">
          <img
            key={images[index]}
            src={images[index]}
            alt={`${title} photo ${index + 1}`}
            className="max-h-[70dvh] w-full object-contain animate-fade-in"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((index - 1 + images.length) % images.length)}
                aria-label="Previous photo"
                className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-lg transition hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((index + 1) % images.length)}
                aria-label="Next photo"
                className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-lg transition hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-2 overflow-x-auto pb-1">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChangeIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-current={idx === index ? 'true' : undefined}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  idx === index ? 'border-white opacity-100' : 'border-transparent opacity-55 hover:opacity-90'
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
