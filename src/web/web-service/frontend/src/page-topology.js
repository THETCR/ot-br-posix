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

import Banner from './components/banner/banner';
import Button from './components/button/button';
import Checkbox from './components/checkbox/checkbox';
import CollapsibleGroup from './components/collapsible-group/collapsible-group';
import LoaderInline from './components/loader-inline/loader-inline';
import Slider from './components/slider/slider';
import {pageStyles} from './styles.js';
import {Topology} from './topology.js';
import TopologyGraph from './topology-graph.js';

/** A diagnostic of any shape: lists and objects as nested lists. */
function renderValue(value) {
  if (Array.isArray(value)) {
    return html`<ul>${value.map(item => html`<li>${renderValue(item)}</li>`)}</ul>`;
  }
  if (value && typeof value === 'object') {
    return html`<ul>${Object.entries(value).map(([key, item]) => html`<li><b>${key}:</b> ${renderValue(item)}</li>`)}</ul>`;
  }
  return String(value ?? '');
}

export default class PageTopology extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-banner': Banner,
    'ring-button': Button,
    'ring-checkbox': Checkbox,
    'ring-collapsible-group': CollapsibleGroup,
    'ring-loader-inline': LoaderInline,
    'ring-slider': Slider,
    'topology-graph': TopologyGraph,
  };

  static properties = {
    _threshold: {type: Number, state: true},
  };

  static styles = [pageStyles, css`
    .facts,
    .choices {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 24px;
    }

    .controls {
      display: grid;
      gap: 16px;

      margin-bottom: 24px;
    }

    ring-slider {
      display: block;

      max-width: 400px;
      margin: 0 8px;
    }

    .result {
      display: grid;
      gap: 24px;
    }

    .details {
      display: grid;
      align-content: start;
      gap: 8px;

      min-width: 0;
    }

    ul {
      margin: 0;
      padding-left: 16px;
    }

    .value {
      overflow-wrap: anywhere;
    }

    @media (min-width: 960px) {
      .result {
        grid-template-columns: 3fr 1fr;
      }
    }
  `];

  #topology = new Topology(() => this.requestUpdate());

  constructor() {
    super();
    this._threshold = 20;
  }

  open() {
    this.#topology.refresh({isDiscovering: true});
  }

  close() {
    this.#topology.cancel();
  }

  #reload() {
    this.#topology.refresh();
  }

  #choose(name, isShown) {
    this.#topology.show(name, isShown);
    this.requestUpdate();
  }

  render() {
    const {basicInfo, graph, status, tlvs, choices, isLoading, hasGraph} = this.#topology;
    return html`
      <h1>Topology</h1>
      <div class="controls">
        <div class="facts">
          <span>Network Name: <strong>${basicInfo.networkName}</strong></span>
          <span>Leader: <strong>${basicInfo.leaderData?.leaderRouterId}</strong></span>
          <span># Router: <strong>${graph.routerCount}</strong></span>
        </div>
        <div>Threshold Frame Error Rate: ${this._threshold}%</div>
        <ring-slider .value=${[this._threshold]} @change=${event => {
          [this._threshold] = event.detail;
        }}></ring-slider>
        <div>TLV List:</div>
        <div class="choices">${choices.map(name => html`<ring-checkbox
          .isChecked=${tlvs[name].isShown}
          @change=${event => this.#choose(name, event.detail)}
        >${name}</ring-checkbox>`)}</div>
        <div><ring-button ?disabled=${isLoading} @click=${this.#reload}>Reload</ring-button></div>
        ${status.summary ? this.#renderStatus(status) : nothing}
      </div>
      ${isLoading ? html`<ring-loader-inline role="status">Loading topology...</ring-loader-inline>` : nothing}
      <div class="result" ?hidden=${isLoading || !hasGraph}>
        <topology-graph .graph=${graph} .selected=${this.#topology.selected} .threshold=${this._threshold / 100} @select=${event => {
          this.#topology.selected = event.detail;
          this.requestUpdate();
        }}></topology-graph>
        <div class="details">${this.#renderDetails()}</div>
      </div>
    `;
  }

  #renderStatus({summary, hasError, isStale, isPartial, warnings}) {
    let mode = 'info';
    if (hasError) {
      mode = 'error';
    } else if (isPartial || warnings.length) {
      mode = 'warning';
    }
    return html`<ring-banner role="status" is-inline has-icon mode=${mode}>
      ${isStale ? html`<strong>STALE</strong> ` : nothing}${summary}
      ${warnings.length ? renderValue(warnings) : nothing}
    </ring-banner>`;
  }

  #renderDetails() {
    const {selected, tlvs} = this.#topology;
    return selected
      ? Object.entries(tlvs).filter(([, {isShown}]) => isShown).map(([name, tlv]) => html`<ring-collapsible-group
        .isExpanded=${tlv.isExpanded}
        @change=${event => {
          tlv.isExpanded = event.detail;
        }}
      ><span slot="title">${name}</span><div class="value">${renderValue(selected[name])}</div></ring-collapsible-group>`)
      : nothing;
  }
}
