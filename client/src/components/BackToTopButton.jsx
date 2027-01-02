import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

export default function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`back-to-top-btn fixed right-4 bottom-20 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white/95 text-neutral-900 shadow-lg backdrop-blur-xs hover:border-neutral-900 hover:shadow-xl sm:right-5 sm:bottom-6 sm:h-11 sm:w-11 ${
        visible ? 'is-visible' : 'pointer-events-none'
      }`}
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
