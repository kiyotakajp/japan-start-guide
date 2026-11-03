import { createPortal } from 'react-dom';
import type { MapFeedbackPresentation } from './map-feedback';

export function MapFeedback({ view, targets, retry }: MapFeedbackPresentation) {
  return <>
    {createPortal(view.loading || view.failed ? <><span>{view.loading ? view.copy.loading : view.copy.error}</span>
      {!view.loading && <button type="button" onClick={event => retry(event.currentTarget)}>{view.copy.retry}</button>}</> : null, targets.status)}
    {(['fit', 'note', 'sources', 'licence'] as const).map(key => createPortal(view.copy[key], targets[key], key))}
  </>;
}
