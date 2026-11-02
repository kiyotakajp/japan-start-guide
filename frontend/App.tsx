import { PageShell } from './PageShell';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { GuidePage } from './guide/GuidePage';
import { GuideArticle } from './guide/GuideArticle';
import { PlanningPage } from './guide/PlanningTools';
import { VideosPage } from './videos/VideosPage';
import type { Page } from './pages';

// The prerenderer can render synchronously; browser entries import only their own page.
export function App({ page }: { page: Page }) {
  return <PageShell page={page}>
    {page === 'home' ? <HomePage /> : page === 'guide' ? <GuidePage Planner={PlanningPage} Article={GuideArticle} /> : page === 'videos' ? <VideosPage /> : <ServicesPage />}
  </PageShell>;
}
