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

import {drag} from 'd3-drag';
import {forceLink, forceManyBody, forceSimulation, forceX, forceY} from 'd3-force';
import {scaleLinear} from 'd3-scale';
import {select} from 'd3-selection';
import {zoom, zoomIdentity} from 'd3-zoom';
import {css, html, LitElement, nothing, svg} from 'lit';

import {frameErrorRate} from './topology.js';

const errorColor = scaleLinear([0, 0.5, 0.75, 1], ['green', 'yellow', 'orange', 'red']);

function linkDistance({type, linkInfo}) {
  if (type) {
    return 50;
  }
  return linkInfo.inQuality ? 100 / linkInfo.inQuality + 50 : 250;
}

/**
 * Draws the graph of a topology. The user can zoom, move the drawing and its nodes, and select a router.
 *
 * @fires select - When the user selects a router; `detail` is its node
 */
export default class TopologyGraph extends LitElement {
  static properties = {
    /** What `buildGraph` returns */
    graph: {type: Object, attribute: false},
    selected: {type: Object, attribute: false},
    /** Links with at least this frame error rate, from 0 to 1, get a color */
    threshold: {type: Number},
    _transform: {type: Object, state: true},
    _tooltip: {type: Object, state: true},
  };

  static styles = css`
    :host {
      display: block;
    }

    svg {
      display: block;

      width: 100%;
      max-height: 80vh;

      border: 1px solid var(--ring-line-color);

      touch-action: pan-y;
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;

      margin: 0 0 8px;
      padding: 0;

      list-style: none;
    }

    .legend li::before {
      display: inline-block;

      box-sizing: border-box;
      width: 12px;
      height: 12px;
      margin-right: 4px;

      content: '';

      border: 1px solid #484e46;
      border-radius: 50%;
      background: var(--fill);
    }

    .legend .selected::before {
      border: 2px solid #f39191;
    }

    .legend .child::before {
      border-style: dashed;
    }

    circle {
      cursor: move;

      stroke: #484e46;
    }

    .leader {
      --fill: #7e77f8;
    }

    .router {
      --fill: #03e2dd;
    }

    .child {
      --fill: #aad4b0;
    }

    g circle {
      fill: var(--fill);
      r: 8px;
    }

    .child circle {
      stroke-dasharray: 2 1;
      stroke-width: 0.5px;
      r: 6px;
    }

    [role='button'] {
      outline: none;
    }

    [role='button'] circle {
      cursor: pointer;
      transition: r 0.25s;
    }

    [role='button']:is(:hover, :focus-visible) circle:not(.target) {
      r: 9px;
    }

    g .selected circle {
      stroke: #f39191;
      stroke-width: 2px;
    }

    .node .target {
      display: none;

      stroke: none;
      fill: transparent;
      r: 22px;
    }

    @media (pointer: coarse) {
      .node .target {
        display: inline;
      }
    }

    .tooltip {
      position: fixed;
      z-index: 10;

      max-width: 320px;
      padding: 4px 8px;

      pointer-events: none;

      color: var(--ring-text-color);
      border: 1px solid var(--ring-line-color);
      background: var(--ring-popup-background-color);

      font-size: 12px;
      overflow-wrap: anywhere;
    }
  `;

  #simulation;

  constructor() {
    super();
    this.graph = {nodes: [], links: []};
    this.selected = undefined;
    this.threshold = 0;
    this._transform = zoomIdentity;
    this._tooltip = undefined;
  }

  get #size() {
    return 50 * Math.sqrt(this.graph.nodes.length) + 200;
  }

  willUpdate(changed) {
    if (!changed.has('graph')) {
      return;
    }
    this.#simulation?.stop();
    this._tooltip = undefined;
    const center = this.#size / 2;
    // Links to node objects in place of indexes, and places the nodes
    this.#simulation = forceSimulation(this.graph.nodes)
      .force('link', forceLink(this.graph.links).distance(linkDistance).strength(0.5))
      .force('charge', forceManyBody().strength(-50))
      .force('x', forceX(center).strength(0.1))
      .force('y', forceY(center).strength(0.1))
      .on('tick', () => this.requestUpdate());
    for (const node of this.graph.nodes) {
      node.x += center;
      node.y += center;
    }
  }

  firstUpdated() {
    const behavior = zoom().scaleExtent([0.5, 3]);
    const isAllowed = behavior.filter();
    // One finger scrolls the page, two fingers zoom and move the drawing
    behavior.filter(event => isAllowed(event) && event.touches?.length !== 1);
    select(this.renderRoot.querySelector('svg')).call(behavior.on('zoom', ({transform}) => {
      this._transform = transform;
    }));
  }

  updated(changed) {
    if (changed.has('graph')) {
      select(this.renderRoot).selectAll('.node').data(this.graph.nodes).call(drag()
        .on('start', ({active, subject}) => {
          if (!active) {
            this.#simulation.alphaTarget(0.3).restart();
          }
          subject.fx = subject.x;
          subject.fy = subject.y;
        })
        .on('drag', ({subject, x, y}) => {
          subject.fx = x;
          subject.fy = y;
        })
        .on('end', ({active, subject}) => {
          if (!active) {
            this.#simulation.alphaTarget(0);
          }
          subject.fx = undefined;
          subject.fy = undefined;
        }));
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#simulation?.stop();
  }

  #point({clientX, clientY}, text) {
    this._tooltip = {text, left: clientX + 10, top: clientY - 10};
  }

  #leave() {
    this._tooltip = undefined;
  }

  #select(node) {
    this.dispatchEvent(new CustomEvent('select', {detail: node}));
  }

  render() {
    const size = this.#size;
    const {nodes, links} = this.graph;
    return html`
      <ul class="legend"><li class="leader">Leader</li><li class="router">Router</li><li class="child">Child</li><li class="selected">Selected</li></ul>
      <svg viewBox="0 0 ${size} ${size}">
        <g transform=${String(this._transform)}>${links.map(link => this.#renderLink(link))}${nodes.map(node => this.#renderNode(node))}</g>
      </svg>
      ${this._tooltip
        ? html`<div class="tooltip" role="tooltip" style="left: ${this._tooltip.left}px; top: ${this._tooltip.top}px">${this._tooltip.text}</div>`
        : nothing}
    `;
  }

  #renderLink({source, target, type, linkInfo}) {
    const rate = frameErrorRate(source, target);
    return svg`<line
      x1=${source.x} y1=${source.y} x2=${target.x} y2=${target.y}
      stroke=${rate && rate >= this.threshold ? errorColor(rate) : '#908484'}
      stroke-dasharray=${type ? '4 4' : nothing}
      stroke-width=${type ? 1 : Math.sqrt(linkInfo.inQuality || 0)}
      @pointermove=${event => this.#point(event, JSON.stringify(linkInfo))}
      @pointerleave=${this.#leave}
    ></line>`;
  }

  #renderNode(node) {
    const isRouter = node.role !== 'Child';
    const className = `node ${node.role.toLowerCase()} ${node === this.selected ? 'selected' : ''}`;
    return svg`<g
      class=${className}
      transform="translate(${node.x},${node.y})"
      role=${isRouter ? 'button' : 'img'}
      tabindex=${isRouter ? 0 : nothing}
      aria-label="${node.role} ${node.rloc16}"
      @click=${() => isRouter && this.#select(node)}
      @keydown=${event => isRouter && event.key === 'Enter' && this.#select(node)}
      @pointermove=${event => this.#point(event, node.rloc16)}
      @pointerleave=${this.#leave}
    >${isRouter ? svg`<circle class="target"></circle>` : nothing}<circle></circle></g>`;
  }
}
