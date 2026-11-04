import type {createAccountNeighborhood} from './neighborhood-controller';
import type {accountReactApi} from './react-runtime';
/** One production renderer supplies every private account panel. Classic script
 * URLs borrow factories, never bundle another React/ReactDOM runtime. */
export type AccountReactRuntime=typeof accountReactApi & {readonly createNeighborhood:typeof createAccountNeighborhood};
