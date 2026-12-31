import getUID from '../global/get-uid';
import shortcuts from './core';

/**
 * The Shortcuts component and shortcutsHOC as a reactive controller: binds `map` in its own scope while the
 * host is connected and the shortcuts are not disabled. Call `setProps` when the props change.
 */
export default class ShortcutsController {
  constructor(host, props) {
    this.props = props;
    this.scope = typeof props.scope === 'string'
      ? props.scope
      : getUID('rg-shortcuts-');
    host.addController(this);
  }

  hostConnected() {
    if (!this.props.disabled) {
      this.turnShortcutsOn();
    }
  }

  hostDisconnected() {
    if (!this.props.disabled) {
      this.turnShortcutsOff();
    }
  }

  /** componentDidUpdate: turns the shortcuts on or off and rebinds a changed map. */
  setProps(props) {
    const prevProps = this.props;
    this.props = props;
    const {disabled, map} = props;
    if (!prevProps.disabled && disabled) {
      this.turnShortcutsOff();
    }
    if (prevProps.disabled && !disabled) {
      this.turnShortcutsOn();
    }
    if (prevProps.map !== map) {
      shortcuts.bindMap(map, {scope: this.scope});
    }
  }

  turnShortcutsOn() {
    const {map, options} = this.props;
    shortcuts.bindMap(map, {scope: this.scope});
    shortcuts.pushScope(this.scope, options);
  }

  turnShortcutsOff() {
    shortcuts.unbindScope(this.scope);
    shortcuts.spliceScope(this.scope);
  }
}
