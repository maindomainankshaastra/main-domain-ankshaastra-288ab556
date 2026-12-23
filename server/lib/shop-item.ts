export function displayWebsite(site: unknown): string {
  return String(site || '').replace('shop.ankshaastra.com', 'ankshaastra.in');
}

export type ShopItemParts = { painting: string; type?: string; size?: string };

const SIZE_RE = /\d+(?:\.\d+)?\s*(?:"|in|inch|inches|cm)?\s*[x×*]\s*\d+|^(?:A[0-5]|XS|S|M|L|XL|XXL|small|medium|large)$/i;

export function splitShopItem(line: { name?: unknown; title?: unknown; variantTitle?: unknown }): ShopItemParts {
  const name = String(line.name || '').trim();
  let painting = String(line.title || '').trim();
  let variant = String(line.variantTitle || '').trim();

  if (!painting) {
    painting = name;
    const at = name.lastIndexOf(' - ');
    const tail = at > 0 ? name.slice(at + 3).trim() : '';
    if (tail && (tail.includes(' / ') || SIZE_RE.test(tail))) {
      painting = name.slice(0, at).trim();
      variant = tail;
    }
  }

  if (/^default title$/i.test(variant)) variant = '';
  const parts = variant.split(' / ').map((p) => p.trim()).filter(Boolean);
  const size = parts.find((p) => SIZE_RE.test(p));
  const type = parts.filter((p) => p !== size).join(' / ');
  return { painting: painting || name, type: type || undefined, size: size?.replace(/×/g, 'x') };
}
