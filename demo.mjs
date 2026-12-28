import { comparisonQuery, comparisonRows, selection } from './compare.mjs';

const products = [
  { type: 'apps', id: 1, slug: 'copper-notes', data: {
    name: 'Copper Notes', category: 'Notes', pricing: 'Free', features: ['Tags', 'Offline'],
    fields: { Platforms: 'Android', 'Export formats': 'Text' }
  } },
  { type: 'apps', id: 2, slug: 'paper-lantern', data: {
    name: 'Paper Lantern', category: 'Notes', pricing: 'Subscription', features: ['Offline', 'Tags'],
    fields: { Platforms: 'iOS', 'Export formats': 'Markdown' }
  } }
];

const query = comparisonQuery(...products);
const { chosen } = selection(products, query);
console.log('Shareable path: /compare' + query);
console.log(chosen.map(p => p.data.name).join(' vs '));
console.table(comparisonRows(...chosen, { differencesOnly: true }));
