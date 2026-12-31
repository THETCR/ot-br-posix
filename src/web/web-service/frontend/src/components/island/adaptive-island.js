import AdaptiveIslandController from './adaptive-island-hoc';
import Island from './island';

/**
 * An island whose header shrinks as its content is scrolled.
 *
 * @slot - Island content: a `<ring-island-header>` and a `<ring-island-content>`
 */
export default class AdaptiveIsland extends Island {
  static properties = {
    // Set without a render, so without an accessor
    adaptive: {type: Object, attribute: false, noAccessor: true},
  };

  constructor() {
    super();
    this.adaptive = new AdaptiveIslandController(this);
  }
}
