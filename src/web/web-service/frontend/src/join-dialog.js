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
import qrcode from 'qrcode-generator';

import {call} from './api.js';
import Button from './components/button/button';
import Checkbox from './components/checkbox/checkbox';
import Dialog from './components/dialog/dialog';
import Input from './components/input/input';
import Content from './components/island/content';
import Header from './components/island/header';
import Panel from './components/panel/panel';
import Radio from './components/radio/radio';
import RadioItem from './components/radio/radio-item';
import {field} from './fields.js';
import {tell} from './message-dialog.js';
import {pageStyles} from './styles.js';
import {validate} from './validate.js';

/** The credential field of each credential type */
const CREDENTIALS = {networkKeyType: 'networkKey', pskdType: 'pskd'};

function defaults() {
  return {networkKey: '00112233445566778899aabbccddeeff', pskd: '', prefix: 'fd11:22::', defaultRoute: true, credentialType: ''};
}

export default class JoinDialog extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-checkbox': Checkbox,
    'ring-dialog': Dialog,
    'ring-input': Input,
    'ring-island-content': Content,
    'ring-island-header': Header,
    'ring-panel': Panel,
    'ring-radio': Radio,
    'ring-radio-item': RadioItem,
  };

  static properties = {
    values: {type: Object, attribute: false},
    _isShown: {type: Boolean, state: true},
    _isJoining: {type: Boolean, state: true},
    _image: {type: String, state: true},
  };

  static styles = [pageStyles, css`
    ring-dialog::part(content) {
      width: 560px;
      max-width: 100%;
    }

    .code {
      display: block;

      margin: 16px auto;
    }
  `];

  #index = 0;

  constructor() {
    super();
    this.values = defaults();
    this._isShown = false;
    this._isJoining = false;
    this._image = '';
  }

  /** Asks how to join the network with this index in the last scan. */
  open(index) {
    this.#index = index;
    this.values = defaults();
    this._isShown = true;
  }

  get #isValid() {
    const {credentialType, prefix} = this.values;
    const credential = CREDENTIALS[credentialType];
    return !!credential && !validate(credential, this.values[credential]) && !validate('prefix', prefix);
  }

  async #join(event) {
    event.preventDefault();
    if (!this.#isValid || this._isJoining) {
      return;
    }
    const {credentialType, networkKey, pskd, prefix, defaultRoute} = this.values;
    this._isJoining = true;
    const {result, message} = await call('join_network', {
      credentialType,
      networkKey: networkKey.trim(),
      pskd: pskd.trim(),
      prefix: prefix.trim(),
      defaultRoute,
      index: this.#index,
    });
    this._isJoining = false;
    this._isShown = false;
    tell(`Join operation is ${result}. ${message}`);
  }

  async #showCode() {
    const {result, eui64} = await call('get_qrcode');
    if (result !== 'successful') {
      tell('sorry, server returned an error.');
      return;
    }
    const code = qrcode(0, 'L');
    code.addData(`v=1&&eui=${eui64}&&cc=${this.values.pskd.trim()}`);
    code.make();
    this._image = code.createDataURL(10, 2);
  }

  #close() {
    this._isShown = false;
  }

  #closeCode() {
    this._image = '';
  }

  render() {
    const {credentialType, pskd, defaultRoute} = this.values;
    const credential = CREDENTIALS[credentialType];
    return html`
      <ring-dialog label="Join Thread Network" ?is-shown=${this._isShown} is-focus-trapped is-overlay-clickable @close-attempt=${this.#close}>
        <form @submit=${this.#join}>
          <ring-island-header>Join Thread Network</ring-island-header>
          <ring-island-content>
            <div class="fields">
              <span>Are you sure you want to JOIN this Thread Network?</span>
              <ring-radio aria-label="Credential Type" .value=${credentialType} @change=${event => {
                this.values = {...this.values, credentialType: event.detail};
              }}>
                <ring-radio-item value="networkKeyType">Network Key</ring-radio-item>
                <ring-radio-item value="pskdType">PSKd</ring-radio-item>
              </ring-radio>
              ${credential ? field(this, credential) : nothing}
              ${credential === 'pskd' && !validate('pskd', pskd)
                ? html`<div><ring-button @click=${this.#showCode}>Get Connect QR Code</ring-button></div>`
                : nothing}
              ${field(this, 'prefix')}
              <ring-checkbox .isChecked=${defaultRoute} @change=${event => {
                this.values = {...this.values, defaultRoute: event.detail};
              }}>Default Route</ring-checkbox>
            </div>
          </ring-island-content>
          <ring-panel>
            <ring-button type="submit" is-primary ?disabled=${!this.#isValid} ?is-loader-shown=${this._isJoining}>Join</ring-button>
            <ring-button @click=${this.#close}>Cancel</ring-button>
          </ring-panel>
        </form>
      </ring-dialog>
      <ring-dialog label="Connect QR Code" ?is-shown=${!!this._image} is-focus-trapped is-overlay-clickable @close-attempt=${this.#closeCode}>
        <ring-island-header>Connect QR Code</ring-island-header>
        <ring-island-content>
          Open your OT Commissioner Android App to scan the Connect QR Code
          <img class="code" src=${this._image || nothing} alt="QR code" width="240">
        </ring-island-content>
        <ring-panel><ring-button is-primary @click=${this.#closeCode}>Close</ring-button></ring-panel>
      </ring-dialog>
    `;
  }
}
