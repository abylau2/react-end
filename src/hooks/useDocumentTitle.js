import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Zenith` : 'Zenith — Messier observing planner';
  }, [title]);
}
