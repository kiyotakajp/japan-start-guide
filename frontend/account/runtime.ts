import type {createAccountNeighborhood} from './neighborhood-controller';
/** One production renderer supplies every private account panel. Classic script
 * URLs borrow factories, never bundle another React/ReactDOM runtime. */
export interface AccountReactRuntime {createNeighborhood:typeof createAccountNeighborhood}
