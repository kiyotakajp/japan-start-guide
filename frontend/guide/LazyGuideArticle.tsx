import { usePreferences } from '../lib/i18n';
import { DeferredGuideDetail } from './DeferredGuideDetail';
import type { GuideArticleProps } from './article-types';

const loadArticle = () => import('./GuideArticle');

export function LazyGuideArticle(props: GuideArticleProps) {
  const { language } = usePreferences();
  return <DeferredGuideDetail id={props.guide.id} title={props.guide.title[language]} headingId="guide-heading" load={loadArticle}>
    {({ GuideArticle }) => <GuideArticle {...props} />}
  </DeferredGuideDetail>;
}
