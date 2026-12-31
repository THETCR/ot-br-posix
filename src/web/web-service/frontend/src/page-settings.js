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

export default class PageSettings extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-checkbox': Checkbox,
    'ring-input': Input,
  };

  static properties = {
    values: {type: Object, attribute: false},
    _defaultRoute: {type: Boolean, state: true},
  };

  static styles = pageStyles;

  constructor() {
    super();
    this.values = {anyPrefix: 'fd11:22::'};
    this._defaultRoute = true;
  }

  async #change(operation, path, options) {
    const {anyPrefix} = this.values;
    if (validate('anyPrefix', anyPrefix) || !await ask(`Are you sure you want to ${operation} this On-Mesh Prefix?`)) {
      return;
    }
    const {result} = await call(path, {prefix: anyPrefix.trim(), ...options});
    tell(`${operation} operation is ${result}`);
  }

  #add(event) {
    event.preventDefault();
    this.#change('Add', 'add_prefix', {defaultRoute: this._defaultRoute});
  }

  #delete() {
    this.#change('Delete', 'delete_prefix');
  }

  render() {
    return html`
      <h1>Settings</h1>
      <form @submit=${this.#add}>
        ${field(this, 'anyPrefix')}
        <ring-checkbox .isChecked=${this._defaultRoute} @change=${event => {
          this._defaultRoute = event.detail;
        }}>Default Route</ring-checkbox>
        <div class="actions">
          <ring-button type="submit" is-primary>Add</ring-button>
          <ring-button @click=${this.#delete}>Delete</ring-button>
        </div>
      </form>
    `;
  }
}
