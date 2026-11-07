import {installRouteMatcher} from './matcher-model';
import type {MatcherHost} from './matcher-model';
installRouteMatcher(globalThis as unknown as MatcherHost);
