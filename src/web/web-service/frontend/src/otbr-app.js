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

// First: the components define their elements in scoped registries
import '@webcomponents/scoped-custom-element-registry';

import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {css, html, LitElement} from 'lit';

import Button from './components/button/button';
import {ThemeProvider} from './components/global/theme';
import Header from './components/header/header';
import MessageDialog from './message-dialog.js';
import PageCommission from './page-commission.js';
import PageEpskc from './page-epskc.js';
import PageForm from './page-form.js';
import PageHome from './page-home.js';
import PageJoin from './page-join.js';
import PageSettings from './page-settings.js';
import PageStatus from './page-status.js';
import PageTopology from './page-topology.js';

const PAGES = ['Home', 'Join', 'Form', 'Status', 'Settings', 'Commission', 'Topology', 'ePSKc'];

// The paths are also in web_server.cpp, which answers each of them with this app
const pathOf = page => page === 'Home' ? '/' : `/${page.toLowerCase()}`;
const currentPage = () => PAGES.find(page => pathOf(page) === location.pathname) ?? 'Home';

/**
 * The frame of every page. All pages stay in the document, so that what was typed or loaded is there when the user
 * returns. A page with an `open` or `close` method hears when it is shown, also again, and when it is left.
 */
class OtbrApp extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'message-dialog': MessageDialog,
    'page-commission': PageCommission,
    'page-epskc': PageEpskc,
    'page-form': PageForm,
    'page-home': PageHome,
    'page-join': PageJoin,
    'page-settings': PageSettings,
    'page-status': PageStatus,
    'page-topology': PageTopology,
    'ring-button': Button,
    'ring-header': Header,
    'ring-theme-provider': ThemeProvider,
  };

  static properties = {
    _page: {type: String, state: true},
  };

  static styles = css`
    .page {
      min-height: 100vh;

      color: var(--ring-text-color);
      background: var(--ring-content-background-color);

      font: 14px/1.5 var(--ring-font-family);
    }

    .title {
      white-space: nowrap;

      font-size: 16px;
      font-weight: 600;
    }

    /* The menu button stands at the end */
    @media (max-width: 959px) {
      .title {
        margin-right: auto;
      }
    }

    main {
      box-sizing: border-box;
      max-width: 1440px;
      margin: 0 auto;
      padding: 24px 16px;
    }

    @media (min-width: 640px) {
      main {
        padding: 32px;
      }
    }
  `;

  constructor() {
    super();
    this._page = currentPage();
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('popstate', this.#show);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('popstate', this.#show);
  }

  firstUpdated() {
    this.#show();
  }

  #show = () => this.#open(currentPage());

  #go(page) {
    if (page !== this._page) {
      history.pushState(null, '', pathOf(page));
    }
    this.#open(page);
  }

  #open(page) {
    const elementOf = name => this.renderRoot.querySelector(`page-${name.toLowerCase()}`);
    if (page !== this._page) {
      elementOf(this._page).close?.();
    }
    this._page = page;
    elementOf(page).open?.();
  }

  render() {
    const isHidden = page => page !== this._page;
    return html`<ring-theme-provider is-passed-to-popups>
      <div class="page">
        <ring-header>
          <span class="title">OT Border Router</span>
          ${PAGES.map(page => html`<ring-button
            slot="nav"
            is-inline
            ?is-active=${page === this._page}
            aria-current=${page === this._page ? 'page' : 'false'}
            @click=${() => this.#go(page)}
          >${page}</ring-button>`)}
        </ring-header>
        <main>
          <page-home ?hidden=${isHidden('Home')}></page-home>
          <page-join ?hidden=${isHidden('Join')}></page-join>
          <page-form ?hidden=${isHidden('Form')}></page-form>
          <page-status ?hidden=${isHidden('Status')}></page-status>
          <page-settings ?hidden=${isHidden('Settings')}></page-settings>
          <page-commission ?hidden=${isHidden('Commission')}></page-commission>
          <page-topology ?hidden=${isHidden('Topology')}></page-topology>
          <page-epskc ?hidden=${isHidden('ePSKc')}></page-epskc>
        </main>
        <message-dialog></message-dialog>
      </div>
    </ring-theme-provider>`;
  }
}

customElements.define('otbr-app', OtbrApp);
