import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { isPage } from './pages';
import './react.css';
import './guide/guide.css';
import './guide/practical-tools.css';
import './guide/planning-tools.css';
import './guide/planning-hub.css';
import './guide/scholarships.css';
import './guide/study-funding.css';
import './guide/rental-help.css';
import './guide/student-work.css';
import './guide/jlpt-calendar.css';
import './guide/family-life.css';
import './guide/arrival-apps.css';
import './guide/income-abroad.css';
import './guide/japanese-letters.css';
import './guide/document-fields.css';
import './guide/hsp-calculator.css';

const root = document.getElementById('react-root');
const page = root?.dataset.page;
if (root && isPage(page)) {
  hydrateRoot(root, <StrictMode><App page={page} /></StrictMode>);
} else {
  // Never destroy a usable prerendered page on a missing/invalid entrypoint.
  console.error('Missing React page root');
}
