import {ContextProvider, createContext} from '@lit/context';

import {interpolateLinear} from '../global/linear-function';

export const phaseContext = createContext(Symbol.for('ring-island-phase'));

export const scrollHandlerContext = createContext(Symbol.for('ring-island-scroll-handler'));

/**
 * adaptiveIslandHOC as a controller: provides the island's header resize phase to its header (`phaseContext`) and
 * the scroll handler that computes it to its content (`scrollHandlerContext`).
 */
export default class AdaptiveIslandController {
  phase = 0;

  constructor(host) {
    this.phaseProvider = new ContextProvider(host, {context: phaseContext, initialValue: 0});
    this.scrollHandlerProvider = new ContextProvider(host, {context: scrollHandlerContext, initialValue: this});
  }

  onContentScroll({scrollTop, scrollHeight, clientHeight}) {
    if (scrollHeight - clientHeight >= interpolateLinear(36, 20, this.phase)) {
      this.phase = Math.min(1, Math.max(0, scrollTop) / 20);
      this.phaseProvider.setValue(this.phase);
    }
  }
}
