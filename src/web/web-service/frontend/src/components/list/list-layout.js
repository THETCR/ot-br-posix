import {FlowLayout} from '@lit-labs/virtualizer/layouts/flow.js';

/**
 * The flow layout of the virtualizer, estimating the size of rows it has not measured yet from `rowHeight`
 * (passed in the layout config) instead of a fixed 100px. The list is then rendered at its real height
 * before the first measurement, as react-virtualized does, so popups place it by its real size.
 */
export class ListLayout extends FlowLayout {
  _getAverageSize() {
    const {rowHeight, items: {length}} = this;
    if (this._metricsCache.averageChildSize > 0 || !rowHeight || !length) {
      return super._getAverageSize();
    }
    if (this.estimate?.count !== length) {
      let total = 0;
      for (let index = 0; index < length; index++) {
        total += rowHeight(index);
      }
      this.estimate = {count: length, size: total / length};
    }
    return this.estimate.size;
  }
}
