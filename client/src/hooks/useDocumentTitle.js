import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | StayNest` : 'StayNest — Discover Unique Stays';
  }, [title]);
}
