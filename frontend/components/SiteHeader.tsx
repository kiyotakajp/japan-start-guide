import { createElement, useEffect, useState, useSyncExternalStore } from 'react';
import { usePreferences } from '../lib/i18n';
import { createSiteHeaderController } from './site-header-controller';
import { renderSiteHeader } from './SiteHeaderView';
import type { HeaderOptions } from './SiteHeaderView';

export function SiteHeader(options:HeaderOptions) {
  const prefs=usePreferences(),[controller]=useState(createSiteHeaderController);
  const state=useSyncExternalStore(controller.subscribe,controller.snapshot,controller.serverSnapshot);
  useEffect(()=>controller.start(window),[controller]);
  return renderSiteHeader({createElement},options,prefs,state,controller);
}
