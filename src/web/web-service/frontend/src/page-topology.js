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
import CollapsibleGroup from './components/collapsible-group/collapsible-group';
import Loader from './components/loader/loader';
import Select from './components/select/select';
import Slider from './components/slider/slider';
import {pageStyles} from './styles.js';
import {SECTIONS, Topology} from './topology.js';
import TopologyGraph from './topology-graph.js';

/** The options of the TLV list, under the title of their section */
const OPTIONS = Object.entries(SECTIONS).flatMap(([title, names]) => [
  {rgItemType: 5, key: title, label: title},
  ...names.map(name => ({key: name, label: name})),
]);

/** A diagnostic of any shape: lists and objects as nested lists. */
function renderValue(value) {
  if (value === undefined) {
    return 'Not reported';
  }
  if (value === '' || (Array.isArray(value) && !value.length)) {
    return 'None';
  }
  if (Array.isArray(value)) {
    return html`<ul>${value.map(item => html`<li>${renderValue(item)}</li>`)}</ul>`;
  }
  if (value && typeof value === 'object') {
    return html`<ul>${Object.entries(value).map(([key, item]) => html`<li><b>${key}:</b> ${renderValue(item)}</li>`)}</ul>`;
  }
  return String(value);
}

export default class PageTopology extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-banner': Banner,
    'ring-button': Button,
    'ring-collapsible-group': CollapsibleGroup,
    'ring-loader': Loader,
    'ring-select': Select,
    'ring-slider': Slider,
    'topology-graph': TopologyGraph,
  };

  static properties = {
    _threshold: {type: Number, state: true},
  };

  static styles = [pageStyles, css`
    .facts {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 24px;
    }

    .controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;

      margin-bottom: 24px;
    }

    ring-slider {
      display: block;

      max-width: 400px;
      margin: 0 8px;
    }

    ring-select {
      max-width: 400px;
    }

    ring-loader {
      display: block;

      margin: 24px 0;

      text-align: center;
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

    h2 {
      margin: 0;

      font-size: 16px;
      line-height: 24px;
    }

    dl,
    dd,
    ul {
      margin: 0;
    }

    dt {
      color: var(--ring-secondary-color);
    }

    dd {
      margin-bottom: 8px;
    }

    ul {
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

  #isDiscovered = false;
  #topology = new Topology(() => this.requestUpdate());

  constructor() {
    super();
    this._threshold = 20;
  }

  open() {
    // The first load looks for the devices of the network
    this.#isDiscovered = false;
    this.#topology.resume();
  }

  close() {
    this.#topology.cancel();
  }

  #choose({detail}) {
    this.#topology.choose(detail.selected.map(({key}) => key));
  }

  #load() {
    this.#topology.refresh({isDiscovering: !this.#isDiscovered});
    this.#isDiscovered = true;
  }

  render() {
    const {basicInfo, graph, status, chosen, isLoading, hasGraph} = this.#topology;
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
        <ring-select
          size="FULL"
          selected-label="TLV List"
          label="Select TLVs"
          max-height="400"
          .data=${OPTIONS}
          .selected=${OPTIONS.filter(({key}) => chosen.includes(key))}
          .isMultiple=${true}
          .multipleOptions=${{selectAll: true}}
          .isFilterEnabled=${true}
          .isScrollToActiveEnabled=${false}
          @change=${this.#choose}
        ></ring-select>
        <div><ring-button is-primary ?disabled=${isLoading} @click=${this.#load}>${hasGraph ? 'Reload' : 'Load'}</ring-button></div>
        ${status.summary ? this.#renderStatus(status) : nothing}
      </div>
      ${isLoading ? html`<ring-loader role="status" message="Loading topology..."></ring-loader>` : nothing}
      <div class="result" ?hidden=${isLoading || !hasGraph}>
        <topology-graph .graph=${graph} .selected=${this.#topology.selected} .threshold=${this._threshold / 100} @select=${event => this.#topology.select(event.detail)}></topology-graph>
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
    const {selected} = this.#topology;
    return selected
      ? html`<div>
          <h2>${selected.role} ${selected.rloc16}</h2>
          <div class="value">${selected.extAddress}</div>
        </div>
        ${Object.keys(SECTIONS).map(section => html`<ring-collapsible-group
          .isExpanded=${this.#topology.isOpen(section)}
          @change=${event => this.#topology.toggle(section, event.detail)}
        ><span slot="title">${section}</span>${this.#topology.isOpen(section) ? this.#renderSection(selected, section) : nothing}</ring-collapsible-group>`)}`
      : nothing;
  }

  #renderSection(router, section) {
    const {isLoading, error} = router.sections?.[section] ?? {isLoading: true};
    if (isLoading) {
      return html`<ring-loader role="status" message="Loading..."></ring-loader>`;
    }
    return html`
      ${error ? html`<ring-banner role="status" is-inline has-icon mode="error">Failed to load: ${error}.</ring-banner>` : nothing}
      <dl class="value">${SECTIONS[section].filter(name => !error || router[name] !== undefined).map(name => html`
        <dt>${name}</dt>
        <dd>${renderValue(router[name])}</dd>`)}
      </dl>`;
  }
}
