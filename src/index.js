// Client for https://whereisanything.com. No dependency: it only needs fetch.

const ADDRESS = 'https://whereisanything.com';

/** Any answer that is not a 200, and any call that got no answer (status 0). */
export class WhereIsError extends Error {
  constructor(message, status = 0, retryAfter = null, cause = undefined) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'WhereIsError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

const seconds = (value) => (value !== null && /^\d+$/.test(value) ? Number(value) : null);

export function createClient({ apiKey, baseUrl = ADDRESS, timeout = 60000, fetch: call } = {}) {
  return {
    async whereIs(question, { country, geometry = true, signal } = {}) {
      if (typeof question !== 'string' || !question.trim()) throw new TypeError('Give the question as text.');
      const url = new URL('/v1/where', baseUrl);
      url.searchParams.set('q', question);
      if (country) url.searchParams.set('country', country);
      if (!geometry) url.searchParams.set('geometry', '0');

      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), timeout);
      const cancel = () => stop.abort();
      if (signal?.aborted) cancel();
      signal?.addEventListener('abort', cancel, { once: true });
      try {
        const response = await (call ?? globalThis.fetch)(url, {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
          signal: stop.signal,
        });
        const text = await response.text();
        let body = null;
        try { body = JSON.parse(text); } catch { /* handled below */ }
        if (!response.ok) {
          throw new WhereIsError(body?.error ?? `The service answered with status ${response.status}.`,
            response.status, seconds(response.headers.get('Retry-After')));
        }
        if (!body) throw new WhereIsError('The service sent an answer that is not JSON.', response.status);
        return body;
      } catch (error) {
        if (error instanceof WhereIsError) throw error;
        if (signal?.aborted) throw signal.reason ?? error;
        if (stop.signal.aborted) throw new WhereIsError(`No answer after ${timeout / 1000} seconds.`, 0, null, error);
        throw new WhereIsError('The service could not be reached.', 0, null, error);
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
      }
    },
  };
}

/** One question, without a key. */
export const whereIs = (question, options) => createClient().whereIs(question, options);

/** The results as a GeoJSON FeatureCollection. A result without a shape becomes a point. */
export function toGeoJSON(answer) {
  return {
    type: 'FeatureCollection',
    features: answer.results.map(({ geometry, ...properties }) => ({
      type: 'Feature',
      geometry: geometry ?? { type: 'Point', coordinates: [properties.lon, properties.lat] },
      properties,
    })),
  };
}
