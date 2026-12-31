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

import Button from './components/button/button';
import Dialog from './components/dialog/dialog';
import Content from './components/island/content';
import Header from './components/island/header';
import Panel from './components/panel/panel';

let instance;

/** Shows a message. */
export function tell(text) {
  return instance.open({title: 'Information', text, isQuestion: false});
}

/** Asks for a confirmation: resolves to whether the user gave it. */
export function ask(title) {
  return instance.open({title, text: '', isQuestion: true});
}

/** The one dialog behind `tell` and `ask`. The app shell holds it. A new message takes the place of the last one. */
export default class MessageDialog extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-dialog': Dialog,
    'ring-island-content': Content,
    'ring-island-header': Header,
    'ring-panel': Panel,
  };

  static properties = {
    _message: {type: Object, state: true},
    _isShown: {type: Boolean, state: true},
  };

  static styles = css`
    ring-dialog::part(content) {
      max-width: 480px;
    }
  `;

  #answer = () => {};

  constructor() {
    super();
    this._message = {title: '', text: '', isQuestion: false};
    this._isShown = false;
  }

  connectedCallback() {
    super.connectedCallback();
    instance = this;
  }

  open(message) {
    this.#answer(false);
    this._message = message;
    this._isShown = true;
    return new Promise(resolve => {
      this.#answer = resolve;
    });
  }

  #close(answer) {
    this._isShown = false;
    this.#answer(answer);
  }

  render() {
    const {title, text, isQuestion} = this._message;
    return html`<ring-dialog
      label=${title}
      ?is-shown=${this._isShown}
      is-focus-trapped
      is-overlay-clickable
      @close-attempt=${() => this.#close(false)}
    >
      <ring-island-header>${title}</ring-island-header>
      ${text ? html`<ring-island-content>${text}</ring-island-content>` : nothing}
      <ring-panel>
        <ring-button is-primary @click=${() => this.#close(true)}>Okay</ring-button>
        ${isQuestion ? html`<ring-button @click=${() => this.#close(false)}>Cancel</ring-button>` : nothing}
      </ring-panel>
    </ring-dialog>`;
  }
}
