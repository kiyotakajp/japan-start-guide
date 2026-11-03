import * as TravelView from '../travel-view';
import { registerTravelView } from './register-view';
import type { TravelRuntimeHost } from './register-view';

registerTravelView(window as Window & TravelRuntimeHost, TravelView);
