# LaunchMyThing Compare

A founder can explain a new product in one sentence, but a prospective user usually has a second question. *How is it different from the tool I already use?*

This is a standalone JavaScript adaptation of the product comparison logic from LaunchMyThing. It helps directory builders present two products side by side, search for alternatives and share the same comparison by URL. The examples use fictional products. The live catalogue, site assets, ranking, account and billing systems are separate.

## Run locally

Use Node.js 20 or newer. Run `npm test` to check the module and `npm run demo` to print a comparison table. There are no runtime dependencies. Copy `compare.mjs` and `LICENSE` into a browser or Node project to use it.

```js
import { comparisonQuery, comparisonRows, selection } from './compare.mjs';

const catalogue = [
  { id: 1, type: 'apps', slug: 'copper', data: {
    name: 'Copper', category: 'Notes', pricing: 'Free', fields: { Export: 'Text' }
  } },
  { id: 2, type: 'apps', slug: 'lantern', data: {
    name: 'Lantern', category: 'Notes', pricing: 'Free', fields: { Export: 'Markdown' }
  } }
];

const query = comparisonQuery(...catalogue);
const { chosen, error } = selection(catalogue, query);
if (!error && chosen.every(Boolean)) {
  console.table(comparisonRows(...chosen, { differencesOnly: true }));
  // Only the Export row remains.
}
```

## How to use it on a page

1. Give each product a stable ID, a type and a slug unique within that type. Store the name, category, pricing, intended audience and feature list in `data` using `name`, `category`, `pricing`, `audience` and `features`. Add arbitrary display labels and scalar values in `data.fields`.
2. Pass `selection(catalogue, location.search)` a query such as `?type=apps&left=copper&right=lantern`. The type is required. A missing product leaves its slot open. A repeated ID clears the right slot. Show `error` near the picker.
3. Use `searchChoices(catalogue, type, searchText, chosen)` for the picker. It excludes selected IDs and matches every search term. For an empty page, `examplePairs(catalogue, type)` suggests up to five pairs, favouring shared categories.
4. Render the `label`, `left` and `right` strings from each row with `textContent`. Each row has a `same` flag. Case, repeated spaces and the order of features do not count as differences. Missing values display as “Not listed”.
5. Update the address using `comparisonQuery(left, right)`. The query includes only the type and two slugs. Use public slugs.

## Contributing

A useful bug report includes a fictional pair, the query string and the row or selection you expected. Add a test for the smallest case that reproduces the issue.

## License

[MIT](LICENSE) covers the code and examples here. The LaunchMyThing name, logo and website content remain separate.
