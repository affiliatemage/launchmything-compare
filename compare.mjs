// Standalone adaptation of LaunchMyThing's two-product comparison.
// A slug belongs to a type, so two different types can safely reuse a slug.
const sides = ['left', 'right'];
const clean = value => String(value ?? '').trim().replace(/\s+/g, ' ');
const normalize = value => clean(value).normalize('NFKC').toLowerCase();

function group(products, type) {
  if (!clean(type)) throw new TypeError('Choose a product type');
  const items = products.filter(p => p.type === type);
  const seen = new Set();
  for (const p of items) {
    if (typeof p.slug !== 'string' || !clean(p.slug) || seen.has(p.slug) || p.id == null) {
      throw new TypeError('Each product needs an id and a unique slug within its type');
    }
    seen.add(p.slug);
  }
  return items;
}

// Prefer same-category alternatives. Deduplicate reversed pairs and aliases.
export function examplePairs(products, type, limit = 5) {
  if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('Invalid pair limit');
  const items = group(products, type);
  const pairs = [];
  const seen = new Set();
  function add(a, b) {
    if (!a || !b || a.id === b.id || pairs.length >= limit) return;
    const key = JSON.stringify([String(a.id), String(b.id)].sort());
    if (!seen.has(key)) {
      pairs.push([a, b]);
      seen.add(key);
    }
  }
  for (const p of items) {
    if (pairs.length >= limit) break;
    const category = p.data?.category;
    if (category) add(p, items.find(q => p.id !== q.id && category === q.data?.category));
  }
  for (let i = 0; i < items.length - 1 && pairs.length < limit; i += 2) {
    add(items[i], items[i + 1]);
  }
  if (!pairs.length && items.length) add(items[0], items.find(p => p.id !== items[0].id));
  return pairs;
}

export function selection(products, query) {
  const params = new URLSearchParams(query);
  const type = params.get('type');
  const items = group(products, type);
  if (!sides.some(key => params.has(key))) {
    return { type, chosen: examplePairs(items, type, 1)[0] ?? [items[0] ?? null, null], error: '' };
  }
  const chosen = sides.map(key => items.find(p => p.slug === params.get(key)) ?? null);
  let error = sides.some((key, i) => params.get(key) && !chosen[i])
    ? 'One selection is unavailable for this type. Choose another listing.' : '';
  if (chosen[0] && chosen[0].id === chosen[1]?.id) {
    chosen[1] = null;
    error = 'Pick two different listings to compare.';
  }
  return { type, chosen, error };
}

function checkPair(left, right) {
  if (!left || !right || !left.type || left.type !== right.type || left.id == null ||
      right.id == null || left.id === right.id || left.slug === right.slug ||
      !clean(left.slug) || !clean(right.slug)) {
    throw new TypeError('Choose two distinct listings of the same type');
  }
}

export function comparisonQuery(left, right) {
  checkPair(left, right);
  return '?' + new URLSearchParams({ type: left.type, left: left.slug, right: right.slug });
}

export function searchChoices(products, type, query = '', chosen = []) {
  const selected = new Set(chosen.filter(Boolean).map(p => p.id));
  const terms = normalize(query).split(' ');
  return group(products, type).filter(p => {
    const text = normalize([p.data?.name, p.data?.category, p.slug].join(' '));
    return !selected.has(p.id) && terms.every(term => text.includes(term));
  });
}

// Return plain data. A view can render these strings with textContent.
export function comparisonRows(left, right, { differencesOnly = false } = {}) {
  checkPair(left, right);
  const fields = new Map([
    ['category', 'Category'], ['pricing', 'Pricing model'],
    ['audience', 'Who it helps'], ['features', 'Key features']
  ]);
  const custom = new Set([...Object.keys(left.data?.fields ?? {}), ...Object.keys(right.data?.fields ?? {})]);
  const rows = [];
  function add(label, a, b, unordered = false) {
    const display = v => Array.isArray(v) ? v.map(clean).filter(Boolean).join(', ') : clean(v);
    const canonical = v => unordered && Array.isArray(v)
      ? JSON.stringify([...new Set(v.map(normalize).filter(Boolean))].sort())
      : normalize(display(v));
    const first = display(a);
    const second = display(b);
    if (!first && !second) return;
    const same = canonical(a) === canonical(b);
    if (!differencesOnly || !same) {
      rows.push({ label, left: first || 'Not listed', right: second || 'Not listed', same });
    }
  }
  for (const [key, label] of fields) add(label, left.data?.[key], right.data?.[key], key === 'features');
  const field = (p, key) => Object.hasOwn(p.data?.fields ?? {}, key) ? p.data.fields[key] : null;
  for (const key of custom) add(key, field(left, key), field(right, key));
  return rows;
}
