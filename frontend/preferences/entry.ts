import {bindLegacyPreferences} from './legacy';
import type {LegacyPreferenceWindow} from './legacy';
bindLegacyPreferences(document,window as LegacyPreferenceWindow);
