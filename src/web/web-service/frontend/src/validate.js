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

/** The text fields of the forms, and what they accept. */

const IPV6_PREFIX = /^(?!(::1?)(\/\d*)?$)(?!([fF][eE]80:|[fF]{2}[0-9a-fA-F][0-9a-fA-F]:))(\s*((([0-9A-Fa-f]{1,4}:){7}([0-9A-Fa-f]{1,4}|:))|(([0-9A-Fa-f]{1,4}:){6}(:[0-9A-Fa-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9A-Fa-f]{1,4}:){5}(((:[0-9A-Fa-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9A-Fa-f]{1,4}:){4}(((:[0-9A-Fa-f]{1,4}){1,3})|((:[0-9A-Fa-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){3}(((:[0-9A-Fa-f]{1,4}){1,4})|((:[0-9A-Fa-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){2}(((:[0-9A-Fa-f]{1,4}){1,5})|((:[0-9A-Fa-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){1}(((:[0-9A-Fa-f]{1,4}){1,6})|((:[0-9A-Fa-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9A-Fa-f]{1,4}){1,7})|((:[0-9A-Fa-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))(%.+)?\s*)(\/(1([01][0-9]|2[0-8]))|\/([0-9][0-9]?))?$/;

const REQUIRED = 'This is required.';
const PREFIX = {
  label: 'On-Mesh Prefix',
  pattern: IPV6_PREFIX,
  message: 'On-Mesh Prefix must match valid IPv6 prefix pattern.',
};

export const FIELDS = {
  networkName: {label: 'Network Name', pattern: /^.{1,16}$/, message: 'The Network Name must be no more than 16 characters long.'},
  extPanId: {label: 'Network Extended PAN ID', pattern: /^[0-9a-fA-F]{16}$/, message: 'The Extended PAN ID must be 16 hexadecimal digits long.'},
  panId: {label: 'PAN ID', pattern: /^0x[0-9a-fA-F]{4}$/, message: 'The PAN ID must be 0x and 4 hexadecimal digits.'},
  passphrase: {label: 'Passphrase/Commissioner Credential', pattern: /^.{6,255}$/, message: 'The Passphrase must be a string between 6 and 255 characters.'},
  networkKey: {label: 'Network Key', pattern: /^[0-9a-fA-F]{32}$/, message: 'Network Key must be 32 hexadecimal digits long.'},
  channel: {label: 'Channel', type: 'number', min: 11, max: 26, message: 'Channel must be in 11~26.'},
  prefix: PREFIX,
  // The Settings page leaves the check of the prefix to the border router
  anyPrefix: {label: PREFIX.label},
  joinerPskd: {label: 'Joiner PSKd'},
  pskd: {
    label: 'PSKd',
    pattern: /^((?![IOQZ])[0-9A-Z]){6,32}$/,
    message: 'PSKd must be 6 to 32 characters long and must contain uppercase alphanumeric characters only (excluding I, O, Q and Z).',
  },
  lifetimeMinutes: {
    label: 'Lifetime (minutes, 2 default, 10 max)',
    type: 'number',
    min: 1,
    max: 10,
    isOptional: true,
    placeholder: 'use router default',
    message: 'Lifetime must be between 1 and 10 minutes.',
  },
};

/** Why a field does not accept a value, or '' when it does. */
export function validate(name, value) {
  const {pattern, type, min, max, isOptional, message} = FIELDS[name];
  const text = value.trim();
  if (!text) {
    return isOptional ? '' : REQUIRED;
  }
  if (type === 'number') {
    return /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max ? '' : message;
  }
  return !pattern || pattern.test(text) ? '' : message;
}
