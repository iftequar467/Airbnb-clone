export function runViewTransition(update) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (typeof document === 'undefined' || !document.startViewTransition || prefersReduced) {
    update();
    return;
  }

  try {
    document.startViewTransition(() => {
      update();
    });
  } catch {
    update();
  }
}
