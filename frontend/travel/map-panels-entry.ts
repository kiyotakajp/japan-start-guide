import { bindMapPanels } from './map-panels';
import type { MapPanelsPorts, MapPanelsTargets } from './map-panels';
import type { composeMapPanels } from './custom-places-binding';

interface PanelsHost { JSGTravelView: { composeMapPanels: typeof composeMapPanels }; JSGTravelPanels?: { mountMapPanels: typeof mountMapPanels } }
export function mountMapPanels(root: HTMLElement, targets: MapPanelsTargets, raw: unknown, ports: MapPanelsPorts) {
  const host = window as unknown as PanelsHost;
  return bindMapPanels(root, targets, raw, ports, host.JSGTravelView.composeMapPanels);
}
const host = window as unknown as PanelsHost;
if (host.JSGTravelPanels && host.JSGTravelPanels.mountMapPanels !== mountMapPanels) throw Error('A different map panel view is already installed');
host.JSGTravelPanels ??= Object.freeze({ mountMapPanels });
