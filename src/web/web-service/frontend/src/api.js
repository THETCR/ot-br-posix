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

/** Requests JSON. Throws an Error whose message can be shown to the user. */
export async function request(url, {body, accept = 'application/json', type = 'application/json', signal} = {}) {
  signal?.throwIfAborted();
  const response = await fetch(url, {
    headers: body ? {'Accept': accept, 'Content-Type': type} : {Accept: accept},
    ...body && {method: 'POST', body: JSON.stringify(body)},
    signal,
  }).catch(() => {
    throw new Error('network error');
  });
  const data = await response.json().catch(() => undefined);
  if (!response.ok) {
    const detail = data?.detail || data?.title;
    throw new Error(`HTTP ${response.status}${detail ? ` (${detail})` : ''}`);
  }
  return data;
}

/** Calls the otbr-web service: GET, or POST with a body. A request without an answer fails like the service does. */
export async function call(path, body) {
  const data = await request(path, {body}).catch(error => console.warn(`${path}: ${error.message}`));
  return data ?? {error: -1, result: 'failed', message: ''};
}
