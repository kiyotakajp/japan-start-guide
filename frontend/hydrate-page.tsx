import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { PageShell } from './PageShell';
import type { Page } from './pages';
import './react.css';

export function hydratePage(page: Page, content: ReactNode) {
  const root = document.getElementById('react-root');
  if (root?.dataset.page === page) {
    hydrateRoot(root, <StrictMode><PageShell page={page}>{content}</PageShell></StrictMode>);
  } else {
    // Keep the usable prerendered page if a stale or incorrect entry is loaded.
    console.error('Missing React page root');
  }
}
