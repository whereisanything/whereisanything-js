# whereisanything

Ask where anything is, in plain words, and get the place as GeoJSON: a place, an address, a trail, a list of shops, a brand in a country. For browsers, Node 18+, Deno and Bun. No dependencies.

```
npm install whereisanything
```

```js
import { whereIs, toGeoJSON } from 'whereisanything';

const answer = await whereIs("Lac d'Annecy");
if (answer.found) {
  const { name, lat, lon, geometry } = answer.results[0]; // geometry is the outline of the lake
}

const list = await whereIs('pharmacies in Carouge', { geometry: false });
list.results.map((p) => `${p.name}, ${p.address}`);
```

`toGeoJSON(answer)` gives a FeatureCollection, ready for Leaflet or MapLibre. A full page is in [examples/map.html](examples/map.html).

## With a key

It works without a key: 60 questions per hour and 200 per day per address. A [free key](https://whereisanything.com/account) gives 600 per hour and 3000 per day.

```js
import { createClient } from 'whereisanything';
const client = createClient({ apiKey: process.env.WHEREISANYTHING_KEY });
await client.whereIs('Palace of Versailles', { country: 'fr' });
```

Keep the key on your server. In a web page, anyone can read it.

## Errors

A place that does not exist is not an error: `found` is `false`. Everything else throws a `WhereIsError` with `status` (0 when there was no answer) and `retryAfter` in seconds when a limit is reached.

## Good to know

- Read `confidence` (`high`, `medium`, `none`). This is an early version and can return a wrong place.
- Most names answer in under a second. Questions that need the web can take 15 seconds or more; the default timeout is 60 seconds.
- Show the credit "© OpenStreetMap contributors" with the results.

[Guide](https://whereisanything.com/integrations/javascript) · [API reference](https://whereisanything.com/docs) · [Terms](https://whereisanything.com/terms) · MIT licence
