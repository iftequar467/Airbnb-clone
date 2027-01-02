import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Progressive, universal scroll-reveal observer across every route.
 * Animates elements marked with `data-reveal` as they enter the viewport,
 * including dynamically rendered cards/charts after API calls complete.
 */
export function useScrollReveal() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const revealAll = () => {
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.classList.add('is-revealed');
      });
    };

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      revealAll();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -28px 0px',
      }
    );

    const observed = new WeakSet();
    const scan = () => {
      document.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach((el) => {
        if (observed.has(el)) return;
        observed.add(el);
        // Immediately reveal items already inside the initial viewport
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.02 && rect.bottom > -20) {
          requestAnimationFrame(() => el.classList.add('is-revealed'));
        } else {
          observer.observe(el);
        }
      });
    };

    scan();

    let rafId = null;
    const mutationObserver = new MutationObserver(() => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        scan();
      });
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      mutationObserver.disconnect();
      observer.disconnect();
    };
  }, [pathname, search]);
}
