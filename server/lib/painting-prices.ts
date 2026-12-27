/** Schedule A: vendor price in INR per piece, including GST and PAN India shipping. Edit here when rates change. */
type Kind = 'rolled' | 'gallery' | 'floating';

//                size      rolled  gallery  floating frame (black, white, golden, brown)
const PRICES: Array<[string, number, number, number]> = [
  ['12*8', 475, 875, 1665],
  ['12*17', 750, 1250, 2300],
  ['17*23', 1300, 1950, 3300],
  ['23*33', 2100, 2800, 4100],
  ['33*47', 3800, 5200, 7850],
  ['40*57', 4800, 7100, 9950],
  ['15*15', 750, 1300, 2350],
  ['23*23', 1500, 2300, 3850],
  ['35*35', 3200, 4800, 6750],
  ['11*23', 830, 1390, 2550],
  ['17*35', 1700, 2750, 4500],
  ['23*47', 3100, 4250, 6400],
];

/** "8 x 12 inches" and "12*8" give the same key. */
const sizeKey = (a: string, b: string) => [Number(a), Number(b)].sort((x, y) => x - y).join('*');
const SIZE = /(\d+(?:\.\d+)?)\s*(?:["”]|in(?:ch(?:es)?)?)?\s*[x×*]\s*(\d+(?:\.\d+)?)/i;

type Item = { name: string; quantity: number; options?: Array<{ name: string; value: string }> };

/** Vendor cost of one order line, or null when the size or type is not recognised. */
export function itemCost(item: Item): number | null {
  const text = [...(item.options || []).map((o) => o.value), item.name].join(' | ');
  const size = text.match(SIZE);
  const kinds: Kind[] = [];
  if (/roll/i.test(text)) kinds.push('rolled');
  if (/gallery/i.test(text)) kinds.push('gallery');
  if (/float|(black|white|gold(en)?|brown)\s+(floating\s+)?frame/i.test(text)) kinds.push('floating');
  if (!size || kinds.length !== 1) return null; // never guess a price
  const row = PRICES.find(([s]) => {
    const [a, b] = s.split('*');
    return sizeKey(a, b) === sizeKey(size[1], size[2]);
  });
  if (!row) return null;
  const price = { rolled: row[1], gallery: row[2], floating: row[3] }[kinds[0]];
  return price * (item.quantity || 1);
}

/** Total for an order; null if any line has no price, so a partial total is never shown as the full one. */
export function orderCost(items: Item[]): number | null {
  const costs = (items || []).map(itemCost);
  return costs.length && costs.every((c) => c !== null) ? costs.reduce<number>((s, c) => s + (c as number), 0) : null;
}
