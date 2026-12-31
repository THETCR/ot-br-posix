import {createContext} from '@lit/context';
import deprecate from 'util-deprecate';

import {configure, getConfiguration} from './configuration';

// This can be used if a context is not applicable, for example for alertService or Auth dialog
export const configureGlobalControlsHeight = deprecate(function configureGlobalControlsHeight(controlsHeight) {
  configure({controlsHeight});
}, 'Ring UI: configureGlobalControlsHeight() is deprecated, use configure() instead');

export function getGlobalControlsHeight() {
  return getConfiguration().controlsHeight;
}

// Consumers without a provider above them fall back to getGlobalControlsHeight().
export const controlsHeightContext = createContext(Symbol.for('ring-controls-height'));
