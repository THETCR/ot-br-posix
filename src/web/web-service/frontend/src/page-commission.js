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
import Input from './components/input/input';
import {field} from './fields.js';
import {tell} from './message-dialog.js';
import {pageStyles} from './styles.js';
import {validate} from './validate.js';

export default class PageCommission extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-input': Input,
  };

  static properties = {
    values: {type: Object, attribute: false},
    _isBusy: {type: Boolean, state: true},
  };

  static styles = pageStyles;

  constructor() {
    super();
    this.values = {joinerPskd: ''};
    this._isBusy = false;
  }

  async #start(event) {
    event.preventDefault();
    const {joinerPskd} = this.values;
    if (this._isBusy || validate('joinerPskd', joinerPskd)) {
      return;
    }
    this._isBusy = true;
    const {error} = await call('commission', {pskd: joinerPskd.trim()});
    this._isBusy = false;
    tell(`Commission operation is ${error === 0 ? 'success' : 'failed'}`);
  }

  render() {
    return html`
      <h1>Commission</h1>
      <form @submit=${this.#start}>
        ${field(this, 'joinerPskd')}
        <div><ring-button type="submit" is-primary ?is-loader-shown=${this._isBusy}>Start Commission</ring-button></div>
      </form>
    `;
  }
}
