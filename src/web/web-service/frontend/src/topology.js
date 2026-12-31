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

/** The topology of the Thread network, from the REST API of otbr-agent. Knows nothing about the page. */

import {request} from './api.js';

const POLL_INTERVAL_MS = 500;
const POLL_GRACE_MS = 5000;
const DISCOVERY_DELAY_MS = 200;
const DIAGNOSTIC_DELAY_MS = 100;
const HTTP_TIMEOUT_MS = 10000;
const JSON_API = 'application/vnd.api+json';
const STORAGE_KEY = 'otbr.web.topology.tlvSelection';
// Requested from every router, whatever the user chose
const FIXED_TLVS = ['extAddress', 'rloc16'];

/**
 * The diagnostics of a router by section. The user chooses which ones #load requests from every router; a section
 * requests the rest when it is opened.
 */
export const SECTIONS = {
  'Device': [
    'vendorName', 'vendorModel', 'vendorSwVersion', 'threadStackVersion', 'threadVersion', 'eui', 'mode', 'channelPages',
    'batteryLevel', 'supplyVoltage', 'lDevIdSubject', 'iDevIdCert',
  ],
  'Addresses': ['ipv6Addresses'],
  'Routing': ['routerNeighbors', 'route', 'connectivity', 'leaderData', 'networkData'],
  'Children': ['childTable', 'children', 'childIpv6Addresses', 'maxChildTimeout'],
  'Counters': ['macCounters', 'mleCounters'],
};

/** Hexadecimal digits of a number or a hexadecimal string, or '' when it is neither. */
export function toHex(value, length) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.trunc(value).toString(16).padStart(length, '0') : '';
  }
  const digits = typeof value === 'string' && /^(?:0x)?0*([0-9a-f]+)$/i.exec(value.trim())?.[1];
  return digits ? digits.toLowerCase().padStart(length, '0') : '';
}

const rlocOfRouter = routerId => `0x${toHex(routerId << 10, 4)}`;
const createdAt = entry => Date.parse(entry.created) || 0;

/** The newest diagnostic of every node. */
export function dedupe(entries) {
  const newest = new Map();
  for (const entry of entries) {
    const rloc = toHex(entry?.rloc16, 4);
    const key = entry?.extAddress ? `ext:${String(entry.extAddress).toLowerCase()}` : rloc && `rloc:${rloc}`;
    if (key && !(newest.has(key) && createdAt(newest.get(key)) > createdAt(entry))) {
      newest.set(key, entry);
    }
  }
  return [...newest.values()];
}

/** A copy of a diagnostic with all ids written alike, such as 0x0400. Only a router keeps a `routerId`. */
function normalize(entry, leaderRouterId) {
  const node = structuredClone(entry);
  let rloc = toHex(node.rloc16, 4);
  let routerId = toHex(node.routerId, 2);
  if (!routerId && rloc && !(parseInt(rloc, 16) & 0x1ff)) {
    routerId = toHex(parseInt(rloc, 16) >> 10, 2);
  }
  if (!rloc && routerId) {
    rloc = rlocOfRouter(parseInt(routerId, 16)).slice(2);
  }
  node.rloc16 = rloc ? `0x${rloc}` : '';

  // What the node reports wins over what the border router knew before
  const leader = toHex(node.leaderData?.leaderRouterId, 2);
  if (leader) {
    node.leaderData.leaderRouterId = `0x${leader}`;
  }
  if (routerId) {
    node.routerId = `0x${routerId}`;
    if (leader) {
      node.isLeader = leader === routerId;
    } else if (typeof node.isLeader !== 'boolean' && node.routerId === leaderRouterId) {
      node.isLeader = true;
    }
  } else {
    delete node.routerId;
  }

  if (Array.isArray(node.route?.routeData)) {
    for (const route of node.route.routeData) {
      const id = toHex(route?.routeId, 2);
      if (id) {
        route.routeId = `0x${id}`;
      }
    }
  }
  return node;
}

/**
 * The graph of a list of diagnostics: routers, their children, and the links between them. `source` and `target` of
 * a link are indexes in `nodes`.
 */
export function buildGraph(entries, {leaderRouterId} = {}) {
  const nodes = [];
  const links = [];
  const indexes = new Map();
  for (const entry of entries) {
    const node = entry && typeof entry === 'object' && normalize(entry, leaderRouterId);
    if (node?.routerId && !indexes.has(node.rloc16)) {
      node.role = node.isLeader ? 'Leader' : 'Router';
      indexes.set(node.rloc16, nodes.length);
      nodes.push(node);
    }
  }
  const routers = [...nodes];

  const linked = new Set();
  routers.forEach((router, source) => {
    const routes = Array.isArray(router.route?.routeData) ? router.route.routeData : [];
    for (const route of routes) {
      const target = indexes.get(rlocOfRouter(parseInt(route?.routeId, 16)));
      const key = [source, target].sort((a, b) => a - b).join(':');
      if (target === undefined || target === source || linked.has(key)) {
        continue;
      }
      linked.add(key);
      links.push({source, target, type: 0, linkInfo: {inQuality: route.linkQualityIn, outQuality: route.linkQualityOut}});
    }
  });

  routers.forEach((router, source) => {
    for (const child of Array.isArray(router.childTable) ? router.childTable : []) {
      if (!Number.isInteger(child?.childId) || child.childId <= 0 || child.childId > 0x1ff) {
        continue;
      }
      const rloc16 = `0x${toHex(parseInt(router.rloc16, 16) + child.childId, 4)}`;
      if (indexes.has(rloc16)) {
        continue;
      }
      indexes.set(rloc16, nodes.length);
      links.push({source, target: nodes.length, type: 1, linkInfo: {timeout: child.timeout, mode: child.mode}});
      nodes.push({rloc16, routerId: router.routerId, role: 'Child'});
    }
  });
  return {nodes, links, routerCount: routers.length};
}

/** The frame error rate that the router `source` measured to `target`, or 0 when it reported none. */
export function frameErrorRate(source, target) {
  const rloc = toHex(target.rloc16, 4);
  const neighbors = Array.isArray(source.routerNeighbors) ? source.routerNeighbors : [];
  return neighbors.find(neighbor => rloc && toHex(neighbor?.rloc16, 4) === rloc)?.frameErrorRate || 0;
}

/** The base URL of the REST API, which has its own address and port. */
async function findRestApi() {
  const bare = host => host.replace(/^\[(.*)\]$/, '$1');
  const page = bare(location.hostname);
  const info = await request('get_rest_api_info').catch(() => undefined);
  const isKnown = info?.error === 0;
  // An address that only the border router itself can use: the page came from the right host
  const isLocal = !isKnown || !info.host || ['127.0.0.1', 'localhost', '0.0.0.0', '::1', '::'].includes(info.host);
  const host = isLocal ? page : bare(info.host);
  // A proxy that adds HTTPS to the web page is expected to serve the REST API at the same address
  if (location.protocol === 'https:' && host === page) {
    return `https://${location.host}`;
  }
  return `${location.protocol}//${host.includes(':') ? `[${host}]` : host}:${isKnown ? info.port : '8081'}`;
}

export class Topology {
  basicInfo = {networkName: 'Unknown', leaderData: {leaderRouterId: 'Unknown'}};
  graph = {nodes: [], links: [], routerCount: 'Unknown'};
  selected = undefined;
  isLoading = false;
  status = {summary: '', isStale: false, isPartial: false, hasError: false, warnings: []};

  #onChange;
  #refresh = new AbortController();
  #base;
  #chosen = new Set(['routerNeighbors', 'route', 'childTable']);
  #loadedTlvs = [];
  #openSections = new Set();
  #isLoadingSections = false;

  constructor(onChange = () => {}) {
    this.#onChange = onChange;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      this.#chosen = new Set(Object.values(SECTIONS).flat()
        .filter(name => typeof saved[name] === 'boolean' ? saved[name] : this.#chosen.has(name)));
    } catch (error) {
      console.warn(`Failed to load TLV selection from localStorage: ${error.message}`);
    }
  }

  /** The TLVs that the next refresh requests from every router. */
  get chosen() {
    return Object.values(SECTIONS).flat().filter(name => this.#chosen.has(name));
  }

  choose(names) {
    this.#chosen = new Set(names);
    try {
      const selection = Object.values(SECTIONS).flat().map(name => [name, this.#chosen.has(name)]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(selection)));
    } catch (error) {
      console.warn(`Failed to save TLV selection to localStorage: ${error.message}`);
    }
    this.#onChange();
  }

  get hasGraph() {
    return this.graph.nodes.length > 0;
  }

  isOpen(section) {
    return this.#openSections.has(section);
  }

  /** Opens or closes a section, for every router. */
  toggle(section, isOpen) {
    if (isOpen) {
      this.#openSections.add(section);
      // A section that failed gets another try
      if (this.selected?.sections?.[section]?.error) {
        delete this.selected.sections[section];
      }
    } else {
      this.#openSections.delete(section);
    }
    this.#onChange();
    return this.#loadSections();
  }

  select(node) {
    this.selected = node;
    this.#onChange();
    return this.#loadSections();
  }

  /** Requests the open sections of the selected router, one at a time like the routers in #load. */
  async #loadSections() {
    // The loop that runs finds what was opened or selected since
    if (this.#isLoadingSections) {
      return;
    }
    this.#isLoadingSections = true;
    for (;;) {
      const {signal} = this.#refresh;
      const node = this.selected;
      const section = [...this.#openSections].find(name => !node?.sections?.[name]);
      if (!section || !node?.extAddress || this.isLoading || signal.aborted) {
        break;
      }
      node.sections = {...node.sections, [section]: {isLoading: true}};
      this.#onChange();
      const types = SECTIONS[section].filter(name => !this.#loadedTlvs.includes(name));
      if (!types.length) {
        node.sections[section] = {};
        this.#onChange();
        continue;
      }
      try {
        const [entry] = await this.#diagnose(node.extAddress, ['extAddress', ...types], signal);
        for (const type of types) {
          node[type] = entry[type];
        }
        node.sections[section] = {};
      } catch (error) {
        if (signal.aborted) {
          delete node.sections[section];
        } else {
          node.sections[section] = {error: error.message};
        }
      }
      this.#onChange();
    }
    this.#isLoadingSections = false;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async #api(path, {signal, ...options} = {}) {
    this.#base ||= findRestApi();
    const base = await this.#base;
    const timeout = AbortSignal.timeout(HTTP_TIMEOUT_MS);
    const data = await request(base + path, {...options, signal: signal ? AbortSignal.any([signal, timeout]) : timeout})
      .catch(error => {
        signal?.throwIfAborted();
        throw error;
      });
    signal?.throwIfAborted();
    return data;
  }

  /** Runs a task of the REST API, and returns the ids of its results. */
  async #run(type, attributes, delay, signal) {
    const started = await this.#api('/api/actions', {body: {data: [{type, attributes}]}, type: JSON_API, accept: JSON_API, signal});
    const id = started?.data?.[0]?.id;
    if (!id) {
      throw new Error('missing action id');
    }
    await this.sleep(delay);

    const duration = attributes.timeout * 1000 + POLL_GRACE_MS;
    const deadline = Date.now() + duration;
    for (let polls = Math.ceil(duration / POLL_INTERVAL_MS); ; polls--) {
      const action = (await this.#api(`/api/actions/${encodeURIComponent(id)}`, {accept: JSON_API, signal}))?.data;
      const status = action?.attributes?.status;
      if (status === 'completed') {
        return [action.relationships?.result?.data].flat().map(result => result?.id).filter(Boolean);
      }
      if (status === 'stopped' || status === 'failed') {
        throw new Error(`action ${status}`);
      }
      if (status !== 'pending' && status !== 'active') {
        throw new Error(`unexpected status: ${status}`);
      }
      if (polls <= 0 || Date.now() >= deadline) {
        throw new Error(`timed out while ${status}`);
      }
      await this.sleep(POLL_INTERVAL_MS);
    }
  }

  /** Lets the border router look for the devices of the network. A stopped discovery gets a second try. */
  async discover(signal) {
    const attributes = {maxAge: 30, maxRetries: 5, deviceCount: 16, timeout: 15};
    const run = () => this.#run('updateDeviceCollectionTask', attributes, DISCOVERY_DELAY_MS, signal);
    await run().catch(error => {
      if (error.message !== 'action stopped') {
        throw error;
      }
      return run();
    });
  }

  /** The diagnostics of one router. */
  async #diagnose(destination, types, signal) {
    const attributes = {destination, types, timeout: 10};
    const ids = await this.#run('getNetworkDiagnosticTask', attributes, DIAGNOSTIC_DELAY_MS, signal);
    if (ids.length) {
      const entries = [];
      let failure = new Error('empty result');
      for (const id of ids) {
        await this.#api(`/api/diagnostics/${encodeURIComponent(id)}`, {signal}).then(entry => {
          if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
            entries.push(entry);
          }
        }, error => {
          signal.throwIfAborted();
          failure = error;
        });
      }
      if (!entries.length) {
        throw failure;
      }
      return entries;
    }

    // A completed action without a result: look for it in the collection. Only JSON:API tells when an entry was made
    const answer = await this.#api('/api/diagnostics', {accept: JSON_API, signal});
    const all = Array.isArray(answer?.data) ? answer.data.map(item => item?.attributes) : answer;
    if (!Array.isArray(all)) {
      throw new Error('invalid /api/diagnostics response');
    }
    const entry = dedupe(all).find(({extAddress}) => String(extAddress).toLowerCase() === destination.toLowerCase());
    if (!entry) {
      throw new Error('no diagnostic entry returned');
    }
    return [entry];
  }

  async loadBasicInfo(signal) {
    try {
      const info = await this.#api('/api/node', {signal});
      if (!info || typeof info !== 'object') {
        return;
      }
      const rloc = toHex(info.rloc16, 4);
      const leader = toHex(info.leaderData?.leaderRouterId, 2);
      if (rloc) {
        info.rloc16 = `0x${rloc}`;
      }
      if (leader) {
        info.leaderData.leaderRouterId = `0x${leader}`;
      }
      this.basicInfo = info;
    } catch (error) {
      signal?.throwIfAborted();
      console.warn(`Failed getting api/node: ${error.message}.`);
    }
  }

  /** Loads the topology again, in place of a refresh that still runs. A failure keeps the last graph, as stale. */
  async refresh({isDiscovering = false} = {}) {
    this.#refresh.abort();
    this.#refresh = new AbortController();
    const {signal} = this.#refresh;
    const warnings = [];
    this.isLoading = true;
    this.#onChange();
    try {
      await this.#load(isDiscovering, warnings, signal);
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.status = {
        summary: `${this.hasGraph ? 'Showing stale topology' : 'Failed to load topology'}: ${error.message}.`,
        isStale: this.hasGraph,
        isPartial: false,
        hasError: true,
        warnings,
      };
      if (!this.hasGraph) {
        this.graph = {nodes: [], links: [], routerCount: 0};
      }
    }
    this.isLoading = false;
    this.#onChange();
    this.#loadSections();
  }

  /** Lets sections load again after `cancel`. */
  resume() {
    this.#refresh = new AbortController();
    return this.#loadSections();
  }

  /** Stops a refresh that still runs. */
  cancel() {
    this.#refresh.abort();
    this.isLoading = false;
    this.#onChange();
  }

  async #load(isDiscovering, warnings, signal) {
    if (isDiscovering) {
      await this.discover(signal).catch(error => {
        signal.throwIfAborted();
        warnings.push(`Network discovery incomplete (${error.message}).`);
      });
    }
    await this.loadBasicInfo(signal);

    const devices = await this.#api('/api/devices', {signal}).catch(error => {
      signal.throwIfAborted();
      throw new Error(`could not fetch devices (${error.message})`);
    });
    if (!Array.isArray(devices)) {
      throw new Error('could not fetch devices (invalid /api/devices response)');
    }
    const addresses = new Map(devices.filter(device => device?.extAddress && device.role !== 'child')
      .map(({extAddress}) => [String(extAddress).toLowerCase(), String(extAddress)]));

    // One at a time: the border router runs one diagnostic task, and the time of a queued one runs from its request
    const entries = [];
    const types = [...FIXED_TLVS, ...this.chosen];
    for (const address of addresses.values()) {
      await this.#diagnose(address, types, signal).then(found => entries.push(...found), error => {
        signal.throwIfAborted();
        warnings.push(`Router ${address}: ${error.message}`);
      });
    }

    const total = `${addresses.size} ${addresses.size === 1 ? 'router' : 'routers'}`;
    const graph = buildGraph(dedupe(entries), {leaderRouterId: this.basicInfo.leaderData?.leaderRouterId});
    if (!graph.routerCount) {
      throw new Error(addresses.size ? `loaded 0 of ${total}` : 'no routers found in device list');
    }
    this.graph = graph;
    this.#loadedTlvs = types;
    this.selected = graph.nodes.find(node => node.extAddress && node.extAddress === this.selected?.extAddress) ||
      graph.nodes.find(node => node.rloc16 === this.selected?.rloc16) ||
      graph.nodes.find(node => node.rloc16 === this.basicInfo.rloc16) ||
      graph.nodes[0];
    const isPartial = graph.routerCount < addresses.size;
    this.status = {
      summary: `Loaded ${graph.routerCount} of ${total}${isPartial ? ' (partial results)' : ''}.`,
      isStale: false,
      isPartial,
      hasError: false,
      warnings,
    };
  }
}
