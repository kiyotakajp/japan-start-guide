import { usePreferences } from '../lib/i18n';
import { createElement } from 'react';
import { renderSiteFooter } from './SiteFooterView';

export function SiteFooter() {
  const { t } = usePreferences();
  return renderSiteFooter({createElement},t);
}
