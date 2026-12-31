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

import assert from 'node:assert';
import fs from 'node:fs';

import {buildGraph, dedupe, frameErrorRate, SECTIONS, toHex, Topology} from '../../src/web/web-service/frontend/src/topology.js';
import {validate} from '../../src/web/web-service/frontend/src/validate.js';

const REPO_ROOT = new URL('../../', import.meta.url);
const NAMES_HPP = new URL('src/rest/names.hpp', REPO_ROOT);
const DIAG_TYPES_HPP = new URL('src/rest/diagnostic_types.hpp', REPO_ROOT);

function createLocalStorageMock(initialEntries) {
    const store = new Map(Object.entries(initialEntries || {}));
    return {
        getItem(key) {
            return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
            store.set(key, String(value));
        },
    };
}

/**
 * A Topology on top of a mock REST API. A handler returns `{data}`, or rejects with `{status, data}`: a status that
 * is not positive is a network error.
 */
function createHarness(options) {
    const opts = options || {};
    const handlers = opts.http || {};
    const httpCalls = [];
    let changeCount = 0;

    Object.defineProperty(globalThis, 'localStorage', {
        value: opts.localStorage || createLocalStorageMock(),
        configurable: true,
    });
    globalThis.location = opts.location || {protocol: 'http:', hostname: 'localhost', host: 'localhost:8080'};
    globalThis.fetch = async (url, init) => {
        const method = (init.method || 'GET').toLowerCase();
        const body = init.body && JSON.parse(init.body);
        httpCalls.push({ method, url, body, config: init });
        const respond = (status, data) => ({ ok: status < 400, status, json: async () => structuredClone(data) });
        if (url === 'get_rest_api_info') {
            return respond(200, opts.restApiInfo || { error: 0, host: '127.0.0.1', port: '8081' });
        }
        try {
            return respond(200, (await handlers[method](url, body, init)).data);
        } catch (error) {
            if (error.status > 0) {
                return respond(error.status, error.data);
            }
            throw error;
        }
    };

    const topology = new Topology(() => {
        changeCount += 1;
    });
    topology.sleep = async () => {};
    return { topology, httpCalls, getChangeCount: () => changeCount };
}

function makeDiagEntry(extAddress, rloc16, routerId, opts) {
    const extra = opts || {};
    const entry = {
        extAddress,
        rloc16,
        routerId,
    };
    if (extra.isLeader !== undefined) {
        entry.isLeader = extra.isLeader;
    }
    if (extra.leaderData !== undefined) {
        entry.leaderData = extra.leaderData;
    }
    if (extra.routeData !== undefined) {
        entry.route = { idSequence: 1, routeData: extra.routeData };
    }
    if (extra.childTable !== undefined) {
        entry.childTable = extra.childTable;
    }
    if (extra.routerNeighbors !== undefined) {
        entry.routerNeighbors = extra.routerNeighbors;
    }
    if (extra.vendorName !== undefined) {
        entry.vendorName = extra.vendorName;
    }
    if (extra.created !== undefined) {
        entry.created = extra.created;
    }
    return entry;
}

async function testPartialDiagnosticsStoppedAndFailedThenReload() {
    const devices = [
        { extAddress: '1111111111111111', role: 'leader' },
        { extAddress: '2222222222222222', role: 'router' },
        { extAddress: '3333333333333333', role: 'router' },
        { extAddress: '4444444444444444', role: 'router' },
        { extAddress: '5555555555555555', role: 'child' },
    ];

    let reloadRound = 1;
    let nextActionNum = 1;
    let activeActions = 0;
    let maxConcurrentActions = 0;
    const actionsById = new Map();
    const diagsById = new Map();

    const harness = createHarness({
        http: {
            delete(url) {
                throw new Error('Unexpected DELETE call: ' + url);
            },
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'MeshNet', rloc16: '0x0000', leaderData: { leaderRouterId: 0 } } };
                }
                if (url.endsWith('/api/devices')) {
                    return { data: devices };
                }
                if (url.includes('/api/actions/')) {
                    const actionId = url.split('/api/actions/')[1];
                    const action = actionsById.get(actionId);
                    assert(action, 'Unknown action id: ' + actionId);
                    action.polls += 1;
                    if (action.polls === 1) {
                        return { data: { data: { id: actionId, attributes: { status: 'active' } } } };
                    }
                    activeActions -= 1;
                    if (action.terminalStatus === 'completed') {
                        return {
                            data: {
                                data: {
                                    id: actionId,
                                    attributes: { status: 'completed' },
                                    relationships: {
                                        result: { data: { type: 'diagnostics', id: action.diagId } },
                                    },
                                },
                            },
                        };
                    }
                    return { data: { data: { id: actionId, attributes: { status: action.terminalStatus } } } };
                }
                if (url.includes('/api/diagnostics/')) {
                    const diagId = url.split('/api/diagnostics/')[1];
                    const entry = diagsById.get(diagId);
                    assert(entry, 'Unknown diagnostic id: ' + diagId);
                    return { data: entry };
                }
                throw new Error('Unexpected GET url: ' + url);
            },
            post(url, body) {
                assert(url.endsWith('/api/actions'));
                const dest = body.data[0].attributes.destination;
                assert.notStrictEqual(dest, '5555555555555555', 'Child devices should not be queried');

                activeActions += 1;
                if (activeActions > maxConcurrentActions) {
                    maxConcurrentActions = activeActions;
                }

                const actionId = 'act-' + nextActionNum++;
                const diagId = 'diag-' + actionId;
                let terminalStatus = 'completed';

                if (reloadRound === 1) {
                    if (dest === '3333333333333333') {
                        terminalStatus = 'stopped';
                    } else if (dest === '4444444444444444') {
                        terminalStatus = 'failed';
                    }
                }

                if (terminalStatus === 'completed') {
                    const routerIndex = devices.findIndex((d) => d.extAddress === dest);
                    const rloc16 = '0x' + ((routerIndex << 10) >>> 0).toString(16).padStart(4, '0');
                    diagsById.set(
                        diagId,
                        makeDiagEntry(dest, rloc16, routerIndex, {
                            isLeader: routerIndex === 0,
                            routeData: [
                                { routeId: 0, linkQualityIn: 3, linkQualityOut: 3 },
                                { routeId: 1, linkQualityIn: 3, linkQualityOut: 3 },
                                { routeId: 2, linkQualityIn: 3, linkQualityOut: 3 },
                                { routeId: 3, linkQualityIn: 3, linkQualityOut: 3 },
                            ],
                            childTable: routerIndex === 0 ? [{ childId: 1, timeout: 240, mode: {} }] : [],
                            routerNeighbors: routerIndex === 0 ? [{ rloc16: '0x0400', frameErrorRate: 0.5 }] : undefined,
                        })
                    );
                }

                actionsById.set(actionId, { dest, diagId, terminalStatus, polls: 0 });
                return { data: { data: [{ id: actionId, attributes: { status: 'pending' } }] } };
            },
        },
    });

    await harness.topology.refresh();

    // Every topology HTTP request must pass a bounded per-request timeout.
    const apiCalls = harness.httpCalls.filter((c) => c.url.includes('/api/'));
    assert(apiCalls.length > 0);
    for (const call of apiCalls) {
        assert(call.config.signal instanceof AbortSignal,
            'Expected bounded timeout on ' + call.method + ' ' + call.url);
    }

    assert.strictEqual(maxConcurrentActions, 1, 'Diagnostic requests must be serialized');
    assert.strictEqual(harness.topology.isLoading, false, 'Reload must be re-enabled');
    assert.strictEqual(harness.topology.hasGraph, true);
    assert.strictEqual(harness.topology.graph.routerCount, 2);
    assert.strictEqual(harness.topology.graph.nodes.length, 3, '2 routers + 1 child');
    assert.strictEqual(harness.topology.status.isStale, false);
    assert.strictEqual(harness.topology.status.isPartial, true);
    assert.strictEqual(harness.topology.status.hasError, false);
    assert(harness.topology.status.summary.includes('Loaded 2 of 4 routers'));
    assert.strictEqual(harness.topology.status.warnings.length, 2);
    assert(harness.topology.status.warnings.some((w) => w.includes('3333333333333333') && w.includes('stopped')));
    assert(harness.topology.status.warnings.some((w) => w.includes('4444444444444444') && w.includes('failed')));
    assert(harness.getChangeCount() > 1, 'The page must hear of the start and the end of a refresh');
    const [leader, router] = harness.topology.graph.nodes;
    assert.strictEqual(frameErrorRate(leader, router), 0.5);

    // Second Reload succeeds for all 4 routers and keeps one request at a time.
    reloadRound = 2;
    await harness.topology.refresh();

    assert.strictEqual(maxConcurrentActions, 1, 'Second reload must also serialize requests');
    assert.strictEqual(harness.topology.isLoading, false);
    assert.strictEqual(harness.topology.graph.routerCount, 4);
    assert.strictEqual(harness.topology.status.summary, 'Loaded 4 of 4 routers.');
    assert.strictEqual(harness.topology.status.warnings.length, 0);
    assert.strictEqual(harness.topology.status.isStale, false);
    assert.strictEqual(harness.topology.status.isPartial, false);

}

async function testUnboundedPollProtectionPendingAndActive() {
    const devices = [
        { extAddress: 'aaaaaaaaaaaaaaaa', role: 'router' },
        { extAddress: 'bbbbbbbbbbbbbbbb', role: 'router' },
        { extAddress: 'cccccccccccccccc', role: 'leader' },
    ];
    const pollCounts = new Map();
    const actionMap = new Map();
    let seq = 1;

    const harness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'MeshNet', rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    return { data: devices };
                }
                if (url.includes('/api/actions/')) {
                    const id = url.split('/api/actions/')[1];
                    const info = actionMap.get(id);
                    pollCounts.set(id, (pollCounts.get(id) || 0) + 1);
                    if (info.type === 'updateDeviceCollectionTask') {
                        return { data: { data: { id, attributes: { status: 'active' } } } };
                    }
                    if (info.dest === 'aaaaaaaaaaaaaaaa') {
                        return { data: { data: { id, attributes: { status: 'pending' } } } };
                    }
                    if (info.dest === 'bbbbbbbbbbbbbbbb') {
                        return { data: { data: { id, attributes: { status: 'active' } } } };
                    }
                    return {
                        data: {
                            data: {
                                id,
                                attributes: { status: 'completed' },
                                relationships: { result: { data: { type: 'diagnostics', id: 'diag-c' } } },
                            },
                        },
                    };
                }
                if (url.endsWith('/api/diagnostics/diag-c')) {
                    return { data: makeDiagEntry('cccccccccccccccc', '0x0400', 1, { isLeader: true }) };
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post(url, body) {
                const id = 'poll-' + seq++;
                const task = body.data[0];
                actionMap.set(id, { type: task.type, dest: task.attributes.destination });
                return { data: { data: [{ id, attributes: { status: 'pending' } }] } };
            },
        },
    });

    await harness.topology.refresh();

    assert.strictEqual(harness.topology.isLoading, false);
    assert.strictEqual(harness.topology.graph.routerCount, 1);
    assert.strictEqual(harness.topology.status.warnings.length, 2);
    assert(harness.topology.status.warnings.some((w) => w.includes('aaaaaaaaaaaaaaaa') && w.includes('pending')));
    assert(harness.topology.status.warnings.some((w) => w.includes('bbbbbbbbbbbbbbbb') && w.includes('active')));
    assert(pollCounts.get('poll-1') > 1 && pollCounts.get('poll-1') <= 35, 'Pending poll count must be finite');
    assert(pollCounts.get('poll-2') > 1 && pollCounts.get('poll-2') <= 35, 'Active poll count must be finite');

    await assert.rejects(harness.topology.discover(), /timed out while active/);
    assert(pollCounts.get('poll-4') > 1 && pollCounts.get('poll-4') <= 45, 'Discovery poll count must be finite');
}

async function testHttpAndNetworkFailuresPreserveStaleGraph() {
    let mode = 'ok';
    const devices = [
        { extAddress: '1010101010101010', role: 'leader' },
        { extAddress: '2020202020202020', role: 'router' },
    ];
    let actionSeq = 1;
    const actionDest = new Map();

    const harness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    if (mode === 'devices-503') {
                        return Promise.reject({ status: 503 });
                    }
                    return { data: { networkName: 'MeshNet', rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    if (mode === 'devices-503') {
                        return Promise.reject({ status: 503, data: { title: 'Service Unavailable' } });
                    }
                    return { data: devices };
                }
                if (url.includes('/api/actions/')) {
                    if (mode === 'action-neterr') {
                        return Promise.reject({ status: -1 });
                    }
                    const id = url.split('/api/actions/')[1];
                    return {
                        data: {
                            data: {
                                id,
                                attributes: { status: 'completed' },
                                relationships: { result: { data: { type: 'diagnostics', id: 'd-' + id } } },
                            },
                        },
                    };
                }
                if (url.includes('/api/diagnostics/')) {
                    if (mode === 'diag-404') {
                        return Promise.reject({ status: 404, data: { title: 'Not Found' } });
                    }
                    const id = url.split('/api/diagnostics/d-')[1];
                    const dest = actionDest.get(id);
                    const isFirst = dest === '1010101010101010';
                    return {
                        data: makeDiagEntry(dest, isFirst ? '0x0400' : '0x0800', isFirst ? 1 : 2, {
                            isLeader: isFirst,
                            routeData: [
                                { routeId: 1, linkQualityIn: 3, linkQualityOut: 3 },
                                { routeId: 2, linkQualityIn: 3, linkQualityOut: 3 },
                            ],
                        }),
                    };
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post(url, body) {
                if (mode === 'post-500') {
                    return Promise.reject({ status: 500, data: { detail: 'backend busy' } });
                }
                const id = 'a-' + actionSeq++;
                actionDest.set(id, body.data[0].attributes.destination);
                return { data: { data: [{ id, attributes: { status: 'pending' } }] } };
            },
        },
    });

    await harness.topology.refresh();
    assert.strictEqual(harness.topology.graph.routerCount, 2);
    assert.strictEqual(harness.topology.hasGraph, true);
    const savedNodes = harness.topology.graph.nodes.slice();

    for (const failureMode of ['devices-503', 'post-500', 'action-neterr', 'diag-404']) {
        mode = failureMode;
        await harness.topology.refresh();

        assert.strictEqual(harness.topology.isLoading, false, failureMode + ': loading must be false');
        assert.strictEqual(harness.topology.hasGraph, true, failureMode + ': previous graph must stay visible');
        assert.strictEqual(harness.topology.graph.routerCount, 2, failureMode + ': previous router count must be preserved');
        assert.strictEqual(harness.topology.graph.nodes.length, savedNodes.length, failureMode + ': nodes preserved');
        assert.strictEqual(harness.topology.status.isStale, true, failureMode + ': must be marked stale');
        assert.strictEqual(harness.topology.status.hasError, true, failureMode + ': must set hasError');
        if (failureMode !== 'devices-503') {
            assert.strictEqual(harness.topology.status.warnings.length, 2, failureMode + ': warnings per device');
        }
    }

    const emptyHarness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node') || url.endsWith('/api/devices')) {
                    return Promise.reject({ status: -1 });
                }
                throw new Error('Unexpected GET: ' + url);
            },
        },
    });
    await emptyHarness.topology.refresh();
    assert.strictEqual(emptyHarness.topology.hasGraph, false);
    assert.strictEqual(emptyHarness.topology.status.isStale, false);
    assert.strictEqual(emptyHarness.topology.status.hasError, true);
    assert.strictEqual(emptyHarness.topology.graph.routerCount, 0);
}

async function testMissingResultRelationshipFallbackUsesJsonApiTimestamps() {
    let fallbackAcceptHeader = null;
    const harness = createHarness({
        http: {
            delete(url) {
                throw new Error('DELETE must not be called: ' + url);
            },
            get(url, body, config) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'MeshNet', rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    return { data: [{ extAddress: 'aa00bb00cc00dd00', role: 'leader' }] };
                }
                if (url.endsWith('/api/actions/act-fallback')) {
                    return { data: { data: { id: 'act-fallback', attributes: { status: 'completed' } } } };
                }
                if (url.endsWith('/api/diagnostics')) {
                    fallbackAcceptHeader = config.headers.Accept;
                    return {
                        data: {
                            data: [
                                {
                                    id: 'diag-new',
                                    type: 'networkDiagnostic',
                                    attributes: makeDiagEntry('aa00bb00cc00dd00', '0x0400', 1, {
                                        isLeader: true,
                                        vendorName: 'NewVendor',
                                        created: '2026-12-21T04:00:10Z',
                                    }),
                                },
                                {
                                    id: 'diag-old',
                                    type: 'networkDiagnostic',
                                    attributes: makeDiagEntry('aa00bb00cc00dd00', '0x0400', 1, {
                                        isLeader: true,
                                        vendorName: 'OldVendor',
                                        created: '2026-12-21T04:00:01Z',
                                    }),
                                },
                            ],
                        },
                    };
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post() {
                return { data: { data: [{ id: 'act-fallback', attributes: { status: 'pending' } }] } };
            },
        },
    });

    await harness.topology.refresh();

    assert.strictEqual(fallbackAcceptHeader, 'application/vnd.api+json', 'Fallback must request JSON:API for timestamps');
    assert.strictEqual(harness.topology.graph.routerCount, 1);
    assert.strictEqual(harness.topology.graph.nodes[0].vendorName, 'NewVendor', 'Newest created entry must win');
    assert.strictEqual(harness.topology.status.summary, 'Loaded 1 of 1 router.');
    assert.strictEqual(harness.topology.status.warnings.length, 0);
}

async function testPartialAndCustomTlvGraphLeaderTransitionAndBasicInfo() {
    let nodeResolved = false;
    const harness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return new Promise((resolve) => {
                        setTimeout(() => {
                            nodeResolved = true;
                            resolve({ data: { networkName: 'DetachedNet' } });
                        }, 10);
                    });
                }
                throw new Error('Unexpected GET: ' + url);
            },
        },
    });

    await harness.topology.loadBasicInfo();
    assert.strictEqual(nodeResolved, true, 'await loadBasicInfo() must actually wait for /api/node');
    assert.strictEqual(harness.topology.basicInfo.networkName, 'DetachedNet');

    // toHex safety checks.
    assert.strictEqual(toHex(undefined, 4), '');
    assert.strictEqual(toHex(null, 2), '');
    assert.strictEqual(toHex(NaN, 2), '');
    assert.strictEqual(toHex(0, 4), '0000');
    assert.strictEqual(toHex(0x2800, 4), '2800');
    assert.strictEqual(toHex('0x0A', 2), '0a');
    assert.strictEqual(toHex('0x400', 4), '0400');
    assert.strictEqual(toHex('0X00400', 4), '0400');

    // Non-router entry first (including malformed routerId) + routers with route and childTable omitted.
    let entries = [
        { extAddress: '9999999999999999', rloc16: '0x0401', routerId: 'not-hex' },
        { extAddress: '1111111111111111', rloc16: '0x0400', routerId: '' },
        { extAddress: '2222222222222222', rloc16: '0x0800', routerId: 2 },
    ];
    let graph = buildGraph(entries);
    assert.strictEqual(graph.routerCount, 2);
    assert.strictEqual(graph.nodes.length, 2);
    assert.strictEqual(graph.links.length, 0);
    assert.strictEqual(graph.nodes[0].routerId, '0x01');
    assert.strictEqual(graph.nodes[1].routerId, '0x02');

    // Stale leaderRouterId ('0x01') must not override fresh leaderData/isLeader pointing to '0x02'.
    entries = [
        makeDiagEntry('1111111111111111', '0x0400', 1, {
            isLeader: false,
            leaderData: { leaderRouterId: 2 },
        }),
        makeDiagEntry('2222222222222222', '0x0800', 2, {
            isLeader: true,
            leaderData: { leaderRouterId: 2 },
        }),
    ];
    graph = buildGraph(entries, { leaderRouterId: '0x01' });
    assert.strictEqual(graph.nodes[0].role, 'Router', 'Old leader must not remain Leader');
    assert.strictEqual(graph.nodes[1].role, 'Leader', 'New leader must be Leader');

    // Non-router entry first + invalid childIds (NaN, 0, -1, 0x200) must not corrupt router links.
    entries = [
        { extAddress: '9999999999999999', rloc16: '0x0401' },
        makeDiagEntry('1111111111111111', '0x0400', 1, {
            isLeader: true,
            routeData: [
                { routeId: 1, linkQualityIn: 0, linkQualityOut: 0 },
                { routeId: 2, linkQualityIn: 3, linkQualityOut: 3 },
            ],
            childTable: [
                { childId: 0, timeout: 120, mode: {} },
                { childId: NaN, timeout: 120, mode: {} },
                { childId: -1, timeout: 120, mode: {} },
                { childId: 0x200, timeout: 120, mode: {} },
            ],
            routerNeighbors: [
                null,
                { rloc16: 'not-hex', frameErrorRate: 0.9 },
                { rloc16: 0x0800, frameErrorRate: 0.6 },
            ],
        }),
        makeDiagEntry('2222222222222222', '0x0800', 2, {
            routeData: [
                { routeId: 1, linkQualityIn: 3, linkQualityOut: 3 },
                { routeId: 2, linkQualityIn: 0, linkQualityOut: 0 },
            ],
            childTable: [{ childId: 3, timeout: 120, mode: {} }],
            routerNeighbors: 'not-an-array',
        }),
    ];
    graph = buildGraph(entries);
    assert.strictEqual(frameErrorRate(graph.nodes[0], graph.nodes[1]), 0.6,
        'Numeric neighbor.rloc16 must match normalized target rloc16 while skipping null/invalid neighbors');
    assert.strictEqual(graph.routerCount, 2);
    assert.strictEqual(graph.nodes.length, 3, '2 routers + 1 valid child');
    const routerLinks = graph.links.filter((l) => l.type === 0);
    const childLinks = graph.links.filter((l) => l.type === 1);
    assert.strictEqual(routerLinks.length, 1);
    assert.strictEqual(graph.nodes[routerLinks[0].source].rloc16, '0x0400', 'Router link source must point to router 0');
    assert.strictEqual(graph.nodes[routerLinks[0].target].rloc16, '0x0800');
    assert.strictEqual(childLinks.length, 1);
    assert.strictEqual(graph.nodes[childLinks[0].source].rloc16, '0x0800');
    assert.strictEqual(graph.nodes[childLinks[0].target].rloc16, '0x0803');

    // Also verify uppercase and unprefixed string neighbor.rloc16 match normalized target rloc16.
    for (const neighborRloc of ['0X0800', '0800']) {
        entries[1].routerNeighbors = [{ rloc16: neighborRloc, frameErrorRate: 0.75 }];
        graph = buildGraph(entries);
        assert.strictEqual(frameErrorRate(graph.nodes[0], graph.nodes[1]), 0.75,
            `neighbor.rloc16=${neighborRloc} must match normalized target rloc16`);
    }

    // dedupe normalizes rloc16 representations, skips non-hex rloc16,
    // namespaces extAddress vs rloc16, and keeps timestamped entries over untimestamped ones.
    const deduped = dedupe([
        { rloc16: 0, vendorName: 'RouterZeroOld', created: '2026-12-21T04:00:00Z' },
        { rloc16: '0x0000', vendorName: 'RouterZeroNew', created: '2026-12-21T04:01:00Z' },
        { rloc16: 1024, vendorName: 'R1Num', created: '2026-12-21T04:00:00Z' },
        { rloc16: '0400', vendorName: 'R1BareHex', created: '2026-12-21T04:00:30Z' },
        { rloc16: '0X0400', vendorName: 'R1UpperHex', created: '2026-12-21T04:02:00Z' },
        { rloc16: '0x0400', vendorName: 'R1OlderHex', created: '2026-12-21T04:01:00Z' },
        { rloc16: 'not-hex', vendorName: 'InvalidRloc' },
        { extAddress: '0400', vendorName: 'ExtNotCollidingWithRloc' },
        { extAddress: '1111111111111111', vendorName: 'Stamped', created: '2026-12-21T04:00:00Z' },
        { extAddress: '1111111111111111', vendorName: 'Unstamped' },
    ]);
    assert.strictEqual(deduped.length, 4);
    assert(deduped.some((e) => e.vendorName === 'RouterZeroNew'));
    assert(deduped.some((e) => e.vendorName === 'R1UpperHex'));
    assert(deduped.some((e) => e.vendorName === 'ExtNotCollidingWithRloc'));
    assert(deduped.some((e) => e.extAddress === '1111111111111111' && e.vendorName === 'Stamped'));
}

async function testReEntrantRefreshesCancelAndDiscoveryFailure() {
    let releaseFirstRefresh;
    const firstRefreshGate = new Promise((resolve) => {
        releaseFirstRefresh = resolve;
    });
    let markFirstDevicesReached;
    const firstDevicesReached = new Promise((resolve) => {
        markFirstDevicesReached = resolve;
    });
    let callNum = 0;

    const harness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'MeshNet', rloc16: '0x0800', leaderData: { leaderRouterId: 2 } } };
                }
                if (url.endsWith('/api/devices')) {
                    callNum += 1;
                    if (callNum === 1) {
                        markFirstDevicesReached();
                        return firstRefreshGate.then(() => ({
                            data: [{ extAddress: '1111111111111111', role: 'router' }],
                        }));
                    }
                    return { data: [{ extAddress: '2222222222222222', role: 'leader' }] };
                }
                if (url.includes('/api/actions/')) {
                    const id = url.split('/api/actions/')[1];
                    return {
                        data: {
                            data: {
                                id,
                                attributes: { status: 'completed' },
                                relationships: { result: { data: { type: 'diagnostics', id: 'd-' + id } } },
                            },
                        },
                    };
                }
                if (url.endsWith('/api/diagnostics/d-act-2')) {
                    return { data: makeDiagEntry('2222222222222222', '0x0800', 2, { isLeader: true }) };
                }
                if (url.endsWith('/api/diagnostics/d-act-1')) {
                    return { data: makeDiagEntry('1111111111111111', '0x0400', 1) };
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post(url, body) {
                const dest = body.data[0].attributes.destination;
                const id = dest === '2222222222222222' ? 'act-2' : 'act-1';
                return { data: { data: [{ id, attributes: { status: 'pending' } }] } };
            },
        },
    });

    const p1 = harness.topology.refresh();
    await firstDevicesReached;
    const p2 = harness.topology.refresh();
    await p2;
    releaseFirstRefresh();
    await p1;

    assert.strictEqual(harness.topology.graph.routerCount, 1);
    assert.strictEqual(harness.topology.graph.nodes[0].extAddress, '2222222222222222', 'Newer refresh must win');

    // Leaving Topology tab cancels an in-flight refresh and stops background diagnostic POSTs.
    let releaseNavGate;
    const navGate = new Promise((resolve) => {
        releaseNavGate = resolve;
    });
    let markNavDevicesReached;
    const navDevicesReached = new Promise((resolve) => {
        markNavDevicesReached = resolve;
    });
    let navPostCount = 0;
    const navHarness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'MeshNet', rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    markNavDevicesReached();
                    return navGate.then(() => ({
                        data: [{ extAddress: '1111111111111111', role: 'leader' }],
                    }));
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post() {
                navPostCount += 1;
                return { data: { data: [{ id: 'should-not-run', attributes: { status: 'pending' } }] } };
            },
        },
    });

    const navPromise = navHarness.topology.refresh();
    await navDevicesReached;
    assert.strictEqual(navHarness.topology.isLoading, true);
    navHarness.topology.cancel();
    assert.strictEqual(navHarness.topology.isLoading, false, 'Switching panels must reset loading flag');
    releaseNavGate();
    await navPromise;
    assert.strictEqual(navPostCount, 0, 'Cancelled refresh must not issue further diagnostic POSTs');


    // A refresh whose discovery fails + partial non-router filtering sets isPartial.
    const panelHarness = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { networkName: 'TestNet', rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    return {
                        data: [
                            { extAddress: '1111111111111111', role: 'leader' },
                            { extAddress: '2222222222222222', role: '' },
                        ],
                    };
                }
                if (url.includes('/api/actions/')) {
                    const id = url.split('/api/actions/')[1];
                    return {
                        data: {
                            data: {
                                id,
                                attributes: { status: 'completed' },
                                relationships: { result: { data: { type: 'diagnostics', id: 'd-' + id } } },
                            },
                        },
                    };
                }
                if (url.endsWith('/api/diagnostics/d-diag-1')) {
                    return { data: makeDiagEntry('1111111111111111', '0x0400', 1, { isLeader: true }) };
                }
                if (url.endsWith('/api/diagnostics/d-diag-2')) {
                    // Demoted to child -> filtered out by isRouterDiagEntry with 0 per-device failure warnings.
                    return { data: { extAddress: '2222222222222222', rloc16: '0x0401' } };
                }
                throw new Error('Unexpected GET: ' + url);
            },
            post(url, body) {
                if (body.data[0].type === 'updateDeviceCollectionTask') {
                    return Promise.reject({ status: 500, data: { title: 'Internal Server Error' } });
                }
                const id = body.data[0].attributes.destination === '1111111111111111' ? 'diag-1' : 'diag-2';
                return { data: { data: [{ id, attributes: { status: 'pending' } }] } };
            },
        },
    });

    await panelHarness.topology.refresh({ isDiscovering: true });
    assert.strictEqual(panelHarness.topology.graph.routerCount, 1);
    assert.strictEqual(panelHarness.topology.status.isPartial, true);
    assert.strictEqual(panelHarness.topology.basicInfo.rloc16, '0x0400');
    assert.strictEqual(panelHarness.topology.basicInfo.leaderData.leaderRouterId, '0x01');
    assert(panelHarness.topology.status.warnings.some((w) => w.includes('discovery')));
}

async function testSectionsLoadWhenOpened() {
    const requests = [];
    let active = 0;
    let isFailing = false;
    const { topology } = createHarness({
        http: {
            get(url) {
                if (url.endsWith('/api/node')) {
                    return { data: { rloc16: '0x0400', leaderData: { leaderRouterId: 1 } } };
                }
                if (url.endsWith('/api/devices')) {
                    return { data: [{ extAddress: 'a1', role: 'leader' }, { extAddress: 'a2', role: 'router' }] };
                }
                const id = url.split('/').at(-1);
                if (url.includes('/api/actions/')) {
                    active -= 1;
                    const attributes = { status: isFailing ? 'failed' : 'completed' };
                    return { data: { data: { attributes, relationships: { result: { data: { id } } } } } };
                }
                const { destination, types } = requests[id];
                const index = destination === 'a1' ? 1 : 2;
                const entry = makeDiagEntry(destination, `0x0${index * 4}00`, index);
                return { data: { ...entry, ...(types.includes('macCounters') && { macCounters: { n: index } }) } };
            },
            post(url, body) {
                active += 1;
                assert.strictEqual(active, 1, 'Sections must be requested one at a time');
                requests.push(body.data[0].attributes);
                return { data: { data: [{ id: String(requests.length - 1) }] } };
            },
        },
    });

    await topology.refresh();
    const graphTypes = ['extAddress', 'rloc16', 'routerNeighbors', 'route', 'childTable'];
    assert.deepStrictEqual(requests.map(({ types }) => types), [graphTypes, graphTypes]);

    const [first, second] = topology.graph.nodes;
    const done = topology.toggle('Counters', true);
    topology.toggle('Children', true);
    await done;
    assert.deepStrictEqual(requests.slice(2).map(({ types }) => types), [
        ['extAddress', 'macCounters', 'mleCounters'],
        ['extAddress', 'children', 'childIpv6Addresses', 'maxChildTimeout'],
    ]);
    assert.deepStrictEqual(first.macCounters, { n: 1 });

    await topology.toggle('Children', false);
    await topology.select(second);
    assert.deepStrictEqual(second.macCounters, { n: 2 }, 'An open section must load for a newly selected router');
    assert.strictEqual(requests.length, 5);
    await topology.select(first);
    assert.strictEqual(requests.length, 5, 'A loaded section must not be requested again');

    isFailing = true;
    await topology.toggle('Device', true);
    assert.strictEqual(first.sections.Device.error, 'action failed');
    isFailing = false;
    await topology.toggle('Device', false);
    await topology.toggle('Device', true);
    assert.deepStrictEqual(first.sections.Device, {}, 'Opening a failed section again must retry');

    const count = requests.length;
    topology.cancel();
    await topology.toggle('Routing', true);
    assert.strictEqual(requests.length, count, 'Nothing must be requested after the page was left');

    await topology.resume();
    assert.strictEqual(requests.length, count + 1, 'An open section must load when the page is opened again');

    topology.choose(['vendorName', 'macCounters', 'mleCounters']);
    assert.strictEqual(requests.length, count + 1, 'A choice alone must not request anything');
    topology.toggle('Routing', false);
    await topology.refresh();
    const chosen = ['extAddress', 'rloc16', 'vendorName', 'macCounters', 'mleCounters'];
    assert.deepStrictEqual(requests.slice(count + 1, count + 3).map(({ types }) => types), [chosen, chosen]);
    const loaded = requests.length;
    await topology.toggle('Counters', true);
    assert.strictEqual(requests.length, loaded, 'A section must not request what was chosen');
    assert.deepStrictEqual(topology.selected.sections.Counters, {});
}

function testTlvSelectionPersistence() {
    const key = 'otbr.web.topology.tlvSelection';
    const chosen = (localStorage) => createHarness({ localStorage }).topology.chosen;
    const defaults = ['routerNeighbors', 'route', 'childTable'];
    assert.deepStrictEqual(chosen(createLocalStorageMock()), defaults);

    const storage = createLocalStorageMock({
        [key]: JSON.stringify({ vendorName: true, route: false, mode: 'not-a-boolean', eui64: true, extAddress: false }),
    });
    const { topology } = createHarness({ localStorage: storage });
    assert.deepStrictEqual(topology.chosen, ['vendorName', 'routerNeighbors', 'childTable']);
    topology.choose(['connectivity']);
    assert.deepStrictEqual(chosen(storage), ['connectivity'], 'The selection must persist across a reload');

    assert.deepStrictEqual(chosen(createLocalStorageMock({ [key]: '{invalid json' })), defaults);
    const fail = () => {
        throw new Error('SecurityError');
    };
    const blocked = createHarness({ localStorage: { getItem: fail, setItem: fail } }).topology;
    blocked.choose(['eui']);
    assert.deepStrictEqual(blocked.chosen, ['eui']);
}

function testTlvsMatchRestBackend() {
    const namesHpp = fs.readFileSync(NAMES_HPP, 'utf8');
    const diagTypesHpp = fs.readFileSync(DIAG_TYPES_HPP, 'utf8');

    const macroValues = new Map();
    const defineRe = /^#define\s+(KEY_[A-Z0-9_]+)\s+"([^"]+)"/gm;
    let match;
    while ((match = defineRe.exec(namesHpp)) !== null) {
        macroValues.set(match[1], match[2]);
    }

    const backendDiagKeys = new Set();
    const tableMatch = diagTypesHpp.match(/kTypeInfos\[kTypeListSize\]\s*=\s*\{([\s\S]*?)\};/);
    assert(tableMatch, 'Failed to locate DiagnosticTypes::kTypeInfos');
    const keyRefRe = /\{(KEY_[A-Z0-9_]+),/g;
    while ((match = keyRefRe.exec(tableMatch[1])) !== null) {
        const keyName = macroValues.get(match[1]);
        assert(keyName, 'Missing macro definition in names.hpp for ' + match[1]);
        backendDiagKeys.add(keyName);
    }

    for (const key of Object.values(SECTIONS).flat()) {
        assert(backendDiagKeys.has(key), `TLV '${key}' not accepted by backend DiagnosticTypes`);
    }
}

async function testRestApiAddress() {
    const http = { hostname: 'router.local', host: 'router.local', protocol: 'http:' };
    const https = { ...http, protocol: 'https:', host: 'router.local:8443' };
    const cases = [
        [http, { error: 0, host: '127.0.0.1', port: '8081' }, 'http://router.local:8081'],
        [http, { error: 0, host: '::', port: '9090' }, 'http://router.local:9090'],
        [http, { error: 0, host: 'fd00::1', port: '8081' }, 'http://[fd00::1]:8081'],
        [http, { error: 1 }, 'http://router.local:8081'],
        [{ ...http, hostname: '[fd00::2]' }, { error: 0, host: '::', port: '8081' }, 'http://[fd00::2]:8081'],
        [https, { error: 0, host: '::', port: '8081' }, 'https://router.local:8443'],
        [https, { error: 0, host: '192.0.2.1', port: '8081' }, 'https://192.0.2.1:8081'],
    ];
    for (const [location, restApiInfo, base] of cases) {
        const { topology, httpCalls } = createHarness({ location, restApiInfo, http: { get: () => ({ data: {} }) } });
        await topology.loadBasicInfo();
        assert.strictEqual(httpCalls.at(-1).url, base + '/api/node');
    }
}

function testValidation() {
    const valid = {
        networkName: ['a', ' OpenThreadDemo '],
        extPanId: ['1111111122222222'],
        panId: ['0x1234'],
        passphrase: ['j01Nme'],
        networkKey: ['00112233445566778899aabbccddeeff'],
        channel: ['11', '26'],
        prefix: ['fd11:22::', 'fd11:22::/64', '2001:db8:1:2::/128'],
        anyPrefix: ['anything'],
        pskd: ['J01NME'],
        lifetimeMinutes: ['', '1', '10'],
    };
    const invalid = {
        networkName: ['', ' ', 'more than 16 chars'],
        extPanId: ['', '111111112222222', 'g111111122222222'],
        panId: ['1234', '0x12345'],
        passphrase: ['short'],
        networkKey: ['00'],
        channel: ['', '10', '27', '15.5'],
        prefix: ['', '::1', '::/0', 'fe80::', 'ff02::1', 'fd11:22::/129', 'fd11'],
        anyPrefix: [''],
        pskd: ['J01NM', 'j01nme', 'J0INME'],
        lifetimeMinutes: ['0', '11'],
    };
    for (const [name, values] of Object.entries(valid)) {
        values.forEach((value) => assert.strictEqual(validate(name, value), '', `${name} must accept '${value}'`));
    }
    for (const [name, values] of Object.entries(invalid)) {
        values.forEach((value) => assert.notStrictEqual(validate(name, value), '', `${name} must reject '${value}'`));
    }
}

let allTestsCompleted = false;

process.on('beforeExit', () => {
    if (!allTestsCompleted) {
        console.error('FAIL: test runner exited before all tests completed (unresolved promise)');
        process.exit(1);
    }
});

async function main() {
    const tests = [
        ['partial diagnostics (stopped + failed) then reload', testPartialDiagnosticsStoppedAndFailedThenReload],
        ['unbounded poll protection (pending + active)', testUnboundedPollProtectionPendingAndActive],
        ['HTTP/network failures preserve stale graph', testHttpAndNetworkFailuresPreserveStaleGraph],
        ['missing result relationship fallback uses JSON:API timestamps', testMissingResultRelationshipFallbackUsesJsonApiTimestamps],
        ['partial/custom TLV graph, leader transition & basic info', testPartialAndCustomTlvGraphLeaderTransitionAndBasicInfo],
        ['re-entrant refreshes, cancel & discovery failure', testReEntrantRefreshesCancelAndDiscoveryFailure],
        ['sections load when opened', testSectionsLoadWhenOpened],
        ['localStorage TLV persistence & whitelist', testTlvSelectionPersistence],
        ['TLVs match REST DiagnosticTypes', testTlvsMatchRestBackend],
        ['REST API address', testRestApiAddress],
        ['validation of the forms', testValidation],
    ];

    for (const [name, fn] of tests) {
        await fn();
        console.log('PASS:', name);
    }
    allTestsCompleted = true;
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
