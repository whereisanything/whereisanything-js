export interface Geometry {
  type: 'Point' | 'MultiPoint' | 'LineString' | 'MultiLineString' | 'Polygon' | 'MultiPolygon';
  coordinates: any[];
}

export interface Place {
  name: string;
  lat: number;
  lon: number;
  /** The OpenStreetMap tag, such as `water=lake`. */
  kind?: string | null;
  /** Two-letter country code. */
  country?: string | null;
  /** The OpenStreetMap id, such as `relation/2390533`. */
  osm?: string | null;
  geometry?: Geometry;
  address?: unknown;
  opening_hours?: string;
  phone?: string;
  website?: string;
  email?: string;
  note?: string;
  [field: string]: unknown;
}

export interface Answer {
  query: string;
  /** false when nothing fits; then `results` is empty. */
  found: boolean;
  confidence: 'high' | 'medium' | 'none';
  /** What the question was read as, such as `place` or `list`. */
  type?: string | null;
  count?: number;
  results: Place[];
  other_matches?: Place[];
  /** Plain words on the limits of this answer. */
  note?: string;
  ms?: number;
  /** The credit to show with the result. */
  attribution?: string;
  [field: string]: unknown;
}

export interface Options {
  /** Two-letter code of the country the caller is in or means. */
  country?: string;
  /** false leaves the shapes out: much smaller answers. Default true. */
  geometry?: boolean;
  signal?: AbortSignal;
}

export interface ClientOptions {
  /** Free key from https://whereisanything.com/account, for higher limits. */
  apiKey?: string;
  baseUrl?: string;
  /** Milliseconds. Default 60000. */
  timeout?: number;
  fetch?: typeof globalThis.fetch;
}

export interface Client {
  whereIs(question: string, options?: Options): Promise<Answer>;
}

export class WhereIsError extends Error {
  /** HTTP status, or 0 when there was no answer. */
  status: number;
  /** Seconds to wait, when the service says so. */
  retryAfter: number | null;
}

export function createClient(options?: ClientOptions): Client;
export function whereIs(question: string, options?: Options): Promise<Answer>;
export function toGeoJSON(answer: Answer): {
  type: 'FeatureCollection';
  features: { type: 'Feature'; geometry: Geometry; properties: Omit<Place, 'geometry'> }[];
};
