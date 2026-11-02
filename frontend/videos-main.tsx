import { hydratePage } from './hydrate-page';
import { VideosPage } from './videos/VideosPage';
import { parseVideoUrl, parseVideoChapters, VideoValidationError } from './videos/model';
import { videoText } from './videos/copy';
import { isLanguage } from './lib/i18n';
import { readStorage } from './lib/storage';

// Retain the two documented pure-helper entry points for existing callers.
Object.assign(window, { JSGVideos: Object.freeze({ parseVideoUrl, parseChapters(value: string) {
  try { return parseVideoChapters(value); }
  catch (error) { const language=readStorage('siteLanguage'); throw new Error(videoText(isLanguage(language)?language:'ru',error instanceof VideoValidationError?error.key:'invalidChapters')); }
} }) });
hydratePage('videos', <VideosPage />);
