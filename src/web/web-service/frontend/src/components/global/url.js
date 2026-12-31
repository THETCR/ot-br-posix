/**
 * @description Provides a set of utilities for URL manipulation.
 */

const ABSOLUTE_URL_PATTERN = /^[a-z]+:\/\//iu;

/**
 * Get URI from the <base> tag
 * @return base URI
 */
export function getBaseURI() {
  return document.head.querySelector('base')?.href;
}

/**
 * Get absolute URI from the <base> tag
 * @return absolute base URI
 */
export function getAbsoluteBaseURL() {
  const baseUrl = getBaseURI();
  const host = `${window.location.protocol}//${window.location.host}`;

  if (typeof baseUrl !== 'string' || !baseUrl) {
    return host;
  }
  return ABSOLUTE_URL_PATTERN.test(baseUrl)
    ? baseUrl
    : host + baseUrl;
}

/**
 * Get absolute URI from current page
 * @return absolute URL of current page
 */
export function getAbsoluteURL() {
  return window.location.href.split('#')[0];
}

/**
 * Get origin from the URL
 * @param url URL to extract origin from
 * @returns origin, or an empty text for a URL without one
 */
export function getOrigin(url) {
  return (/^[a-z]+:\/\/[^/]+/iu).exec(url)?.[0] || '';
}

/**
 * Fixes the URL
 * If the URL is relative and the page contains a <base> TAG, the URL will be converted to absolute
 * <base href="/">: some/path => /some/path
 * @param url URL to fix
 * @param baseURIGetter a function that returns base URI
 * @return fixed URL
 */
export function fixUrl(url, baseURIGetter = getBaseURI) {
  if (!url.includes('http://') && !url.includes('https://') && !url.startsWith('/')) {
    const baseUrl = baseURIGetter();

    if (typeof baseUrl === 'string' && baseUrl) {
      return baseUrl + url;
    }
  }

  return url;
}

export function joinBaseURLAndPath(baseUrl, path) {
  if (typeof baseUrl !== 'string' || !baseUrl || path.includes('http://') || path.includes('https://')) {
    return path;
  }

  return baseUrl + path;
}

function decode(s) {
  return decodeURIComponent(s.replace(/\+/gu, ' '));
}

/**
 * Parses a queryString into an object.
 * ```
 * parseQueryString("access_token=2YotnFZFEjr1zCsicMWpAA&state=xyz&token_type=example&expires_in=3600");
 * // is {access_token: "2YotnFZFEjr1zCsicMWpAA", state: "xyz", token_type: "example", expires_in: "3600"}
 * ```
 * @param queryString query parameter string to parse
 * @return object with query parameters map
 */
export function parseQueryString(queryString) {
  const urlParams = {};
  if (typeof queryString !== 'string' || !queryString) {
    return urlParams;
  }

  for (const pair of queryString.matchAll(/([^&;=]+)=?([^&;]*)/gu)) {
    urlParams[decode(pair[1] || '')] = decode(pair[2] || '');
  }

  return urlParams;
}

function customEncodeURIComponent(str) {
  return encodeURIComponent(String(str)).replace(/%2C/gu, ',')
    .replace(/%24/gu, '$');
}

/**
 * Takes a URL as input and a params object.
 * Each property in the params is added to the URL as query string parameters
 * @param url URL to add parameters to
 * @param params parameters to add
 * @returns encoded URL
 */
export function encodeURL(url, params) {
  const query = Object.entries(params)
    .filter(entry => Boolean(entry[1]) || typeof entry[1] === 'number' || typeof entry[1] === 'string' || typeof entry[1] === 'boolean' || typeof entry[1] === 'bigint')
    .map(entry => `${customEncodeURIComponent(entry[0])}=${customEncodeURIComponent(entry[1])}`)
    .join('&');
  if (!query) {
    return url;
  }
  const separator = url.includes('?')
    ? '&'
    : '?';
  return url + separator + query;
}

export function isDataURI(uri) {
  return uri.startsWith('data:');
}
