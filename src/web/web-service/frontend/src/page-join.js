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
import LoaderInline from './components/loader-inline/loader-inline';
import SimpleTable from './components/table/simple-table';
import JoinDialog from './join-dialog.js';
import {tell} from './message-dialog.js';
import {pageStyles} from './styles.js';

export default class PageJoin extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'join-dialog': JoinDialog,
    'ring-loader-inline': LoaderInline,
    'ring-simple-table': SimpleTable,
  };

  static properties = {
    _networks: {type: Array, state: true},
    _isLoading: {type: Boolean, state: true},
  };

  static styles = [pageStyles, css`
    .table {
      overflow-x: auto;
    }
  `];

  #columns = [
    {id: 'index', title: 'No.'},
    {id: 'nn', title: 'Network Name'},
    {id: 'xp', title: 'Extended PAN ID'},
    {id: 'pi', title: 'PAN ID'},
    {id: 'ch', title: 'Channel'},
    {id: 'ha', title: 'Hardware Address'},
    {
      id: 'action',
      title: 'Action',
      getValue: ({index}) => {
        // The table renders in its own scope, which has the buttons of its rows
        return html`<ring-button @click=${() => this.renderRoot.querySelector('join-dialog').open(index)}>Join</ring-button>`;
      },
    },
  ];

  constructor() {
    super();
    this._networks = [];
    this._isLoading = false;
  }

  /** Scans for networks each time the page is opened. */
  async open() {
    this._isLoading = true;
    const {error, result} = await call('available_network');
    this._isLoading = false;
    if (error === 0) {
      this._networks = result.map((network, index) => ({...network, index}));
    } else {
      tell('There is no available Thread network currently, please wait a moment and retry it.');
    }
  }

  /** A dialog that stays open on a hidden page blocks every other page. */
  close() {
    this.renderRoot.querySelector('join-dialog').close();
  }

  render() {
    return html`
      <h1>Available Thread Networks</h1>
      ${this._isLoading ? html`<ring-loader-inline role="status">Scanning...</ring-loader-inline>` : nothing}
      <div class="table" ?hidden=${this._isLoading}>
        <ring-simple-table is-stacked .columns=${this.#columns} .data=${this._networks} .getItemKey=${({index}) => index}></ring-simple-table>
      </div>
      <join-dialog></join-dialog>
    `;
  }
}
