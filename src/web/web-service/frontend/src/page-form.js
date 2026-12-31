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
import {html, LitElement} from 'lit';

import {call} from './api.js';
import Button from './components/button/button';
import Checkbox from './components/checkbox/checkbox';
import Input from './components/input/input';
import {field} from './fields.js';
import {ask, tell} from './message-dialog.js';
import {pageStyles} from './styles.js';
import {validate} from './validate.js';

export default class PageForm extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-checkbox': Checkbox,
    'ring-input': Input,
  };

  static properties = {
    values: {type: Object, attribute: false},
    _defaultRoute: {type: Boolean, state: true},
    _isForming: {type: Boolean, state: true},
  };

  static styles = pageStyles;

  constructor() {
    super();
    this.values = {
      networkName: 'OpenThreadDemo',
      extPanId: '1111111122222222',
      panId: '0x1234',
      passphrase: 'j01Nme',
      networkKey: '00112233445566778899aabbccddeeff',
      channel: '15',
      prefix: 'fd11:22::',
    };
    this._defaultRoute = true;
    this._isForming = false;
  }

  async #form(event) {
    event.preventDefault();
    const entries = Object.entries(this.values);
    if (this._isForming || entries.some(([name, value]) => validate(name, value)) ||
      !await ask('Are you sure you want to Form the Thread Network?')) {
      return;
    }
    this._isForming = true;
    const {result} = await call('form_network', {
      ...Object.fromEntries(entries.map(([name, value]) => [name, value.trim()])),
      channel: Number(this.values.channel),
      defaultRoute: this._defaultRoute,
    });
    this._isForming = false;
    tell(`FORM operation is ${result}`);
  }

  render() {
    return html`
      <h1>Form Thread Networks</h1>
      <form class="two-columns" @submit=${this.#form}>
        ${field(this, 'networkName')}
        ${field(this, 'extPanId')}
        ${field(this, 'panId')}
        ${field(this, 'passphrase')}
        ${field(this, 'networkKey')}
        ${field(this, 'channel')}
        <div class="wide">${field(this, 'prefix')}</div>
        <ring-checkbox class="wide" .isChecked=${this._defaultRoute} @change=${event => {
          this._defaultRoute = event.detail;
        }}>Default Route</ring-checkbox>
        <div class="wide"><ring-button type="submit" is-primary ?is-loader-shown=${this._isForming}>Form</ring-button></div>
      </form>
    `;
  }
}
