/*
 *  Copyright (c) 2026, The OpenThread Authors.
 *  All rights reserved.
 *
 *  Redistribution and use in source and binary forms, with or without
 *  modification, are permitted provided that the following conditions are met:
 *  1. Redistributions of source code must retain the above copyright
 *     notice, this list of conditions and the following disclaimer.
 *  2. Redistributions in binary form must reproduce the above copyright
 *     notice, this list of conditions and the following disclaimer in the
 *     documentation and/or other materials provided with the distribution.
 *  3. Neither the name of the copyright holder nor the
 *     names of its contributors may be used to endorse or promote products
 *     derived from this software without specific prior written permission.
 *
 *  THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 *  AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 *  IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 *  ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 *  LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 *  CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 *  SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 *  INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 *  CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 *  ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 *  POSSIBILITY OF SUCH DAMAGE.
 */

import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {css, html, LitElement, nothing} from 'lit';

import {call} from './api.js';
import Button from './components/button/button';
import Input from './components/input/input';
import Toggle from './components/toggle/toggle';
import {field} from './fields.js';
import {tell} from './message-dialog.js';
import {pageStyles} from './styles.js';
import {validate} from './validate.js';

const POLL_INTERVAL_MS = 4000;

export default class PageEpskc extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-input': Input,
    'ring-toggle': Toggle,
  };

  static properties = {
    values: {type: Object, attribute: false},
    _isEnabled: {type: Boolean, state: true},
    _isActive: {type: Boolean, state: true},
    _isBusy: {type: Boolean, state: true},
    _state: {type: String, state: true},
    _tap: {type: String, state: true},
  };

  static styles = [pageStyles, css`
    .content {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }

    .tap {
      box-sizing: border-box;
      width: 100%;
      max-width: 400px;
      padding: 8px;

      color: var(--ring-text-color);
      border: 1px solid var(--ring-borders-color);
      background: var(--ring-content-background-color);

      font: 32px var(--ring-font-family-monospace);
      letter-spacing: 4px;
      text-align: center;
    }
  `];

  #poll = 0;

  constructor() {
    super();
    this.values = {lifetimeMinutes: ''};
    this._isEnabled = false;
    this._isActive = false;
    this._isBusy = false;
    this._state = 'unknown';
    this._tap = '';
  }

  /** While the page is open it follows a session that ends or is accepted on the device. */
  open() {
    this.#refresh();
    clearInterval(this.#poll);
    // Quiet: a failure that passes must not show a message every few seconds
    this.#poll = setInterval(() => this.#refresh(true), POLL_INTERVAL_MS);
  }

  close() {
    clearInterval(this.#poll);
  }

  async #refresh(isQuiet = false) {
    const {error, enabled, state, active} = await call('epskc_status');
    if (error === 0) {
      this._isEnabled = enabled;
      this._state = state;
      this._isActive = active;
      if (!active) {
        this._tap = '';
      }
    } else if (!isQuiet) {
      tell('ePSKc Status operation is failed');
    }
  }

  async #toggle(event) {
    const enabled = event.detail;
    this._isEnabled = enabled;
    const {error} = await call('epskc_enabled', {enabled});
    if (error !== 0) {
      this._isEnabled = !enabled;
      tell('ePSKc operation is failed');
    }
    this.#refresh(error !== 0);
  }

  async #activate(event) {
    event.preventDefault();
    const {lifetimeMinutes} = this.values;
    if (!this._isEnabled || this._isBusy || validate('lifetimeMinutes', lifetimeMinutes)) {
      return;
    }
    this._isBusy = true;
    const {error, tap} = await call('epskc_activate', lifetimeMinutes.trim() ? {lifetime: Number(lifetimeMinutes) * 60 * 1000} : {});
    this._isBusy = false;
    if (error === 0) {
      this._tap = tap;
    }
    tell(`Activate ePSKc operation is ${error === 0 ? 'success' : 'failed'}`);
    this.#refresh(error !== 0);
  }

  async #deactivate() {
    this._isBusy = true;
    const {error} = await call('epskc_deactivate', {});
    this._isBusy = false;
    if (error === 0) {
      this._tap = '';
    } else {
      tell('Deactivate ePSKc operation is failed');
    }
    this.#refresh(error !== 0);
  }

  render() {
    const isValid = !validate('lifetimeMinutes', this.values.lifetimeMinutes);
    return html`
      <h1>Ephemeral Key (ePSKc) Credential Sharing</h1>
      <div class="content">
        <ring-toggle left-label="Feature:" .isChecked=${this._isEnabled} @change=${this.#toggle}>${this._isEnabled ? 'Enabled' : 'Disabled'}</ring-toggle>
        <div>Session state: <strong>${this._state}</strong></div>
        ${this._isActive ? nothing : html`<form @submit=${this.#activate}>
          ${field(this, 'lifetimeMinutes')}
          <div><ring-button type="submit" is-primary ?disabled=${!this._isEnabled || this._isBusy || !isValid}>Activate</ring-button></div>
        </form>`}
        ${this._tap ? html`<label>
          <h2>TAP Code</h2>
          <input class="tap" readonly .value=${this._tap} @click=${event => event.target.select()}>
        </label>` : nothing}
        ${this._isActive ? html`<div><ring-button ?disabled=${this._isBusy} @click=${this.#deactivate}>Deactivate</ring-button></div>` : nothing}
      </div>
    `;
  }
}
