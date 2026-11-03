import type * as TravelView from '../travel-view';

export interface TravelRuntimeHost { JSGTravelView?: unknown }
/** A module reload must not replace live roots with another React runtime. */
export function registerTravelView(host: TravelRuntimeHost, view: typeof TravelView): typeof TravelView {
  const previous = host.JSGTravelView;
  if (previous !== undefined) {
    if (!previous || typeof previous !== 'object' || Object.entries(view).some(([key, value]) => Reflect.get(previous, key) !== value))
      throw Error('A different travel renderer is already installed');
    return previous as typeof TravelView;
  }
  const runtime = Object.freeze({ ...view });
  host.JSGTravelView = runtime;
  return runtime;
}
