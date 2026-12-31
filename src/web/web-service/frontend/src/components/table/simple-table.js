import Selection from './selection';
import Table from './table';

/**
 * Simple stateless table without hover effect: a Table with its own selection, not selectable by default.
 */
export default class SimpleTable extends Table {
  constructor() {
    super();
    this.alwaysDisabledHover = true;
    // Not in Ring UI: nothing happens on a row of a table without selection, so Tab passes the table by
    this.rowsFocusable = false;
    this.isSelectable = false;
  }

  changeSelection() {
    // The selection of a simple table does not change
  }

  willUpdate(changed) {
    if (!this.hasUpdated) {
      this.selection = new Selection({data: this.data});
    }
    super.willUpdate(changed);
  }
}
