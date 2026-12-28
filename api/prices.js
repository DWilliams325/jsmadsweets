// GET /api/prices - returns the Square item library as JSON for the shop page.
// Needs a production SQUARE_ACCESS_TOKEN set in the Vercel project settings.
const CATALOG_URL = 'https://connect.squareup.com/v2/catalog/list';
const SQUARE_VERSION = '2026-12-16';

async function listCatalog(token) {
  const objects = [];
  let cursor;

  do {
    const url = new URL(CATALOG_URL);
    url.searchParams.set('types', 'ITEM,IMAGE');
    if (cursor) url.searchParams.set('cursor', cursor);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Square-Version': SQUARE_VERSION,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      throw new Error(`Square responded ${response.status}: ${await response.text()}`);
    }

    const page = await response.json();
    objects.push(...(page.objects || []));
    cursor = page.cursor;
  } while (cursor);

  return objects;
}

function toVariation(variation) {
  const data = variation.item_variation_data || {};
  const money = data.price_money;
  const hasPrice = money && money.amount != null;
  return {
    name: data.name || '',
    // Square amounts are in cents. Variable-priced variations have no price.
    price: hasPrice ? Number(money.amount) / 100 : null,
    currency: hasPrice ? money.currency : null
  };
}

function toItems(objects) {
  const live = objects.filter((object) => !object.is_deleted);

  // Images can arrive on a later page than the items that use them.
  const imageUrls = new Map();
  for (const object of live) {
    if (object.type === 'IMAGE' && object.image_data) {
      imageUrls.set(object.id, object.image_data.url);
    }
  }

  return live
    .filter((object) => object.type === 'ITEM' && object.item_data && !object.item_data.is_archived)
    .map(({ item_data: item }) => {
      const imageId = (item.image_ids || []).find((id) => imageUrls.get(id));
      return {
        name: item.name || '',
        description: item.description_plaintext || item.description || '',
        image: imageUrls.get(imageId) || null,
        variations: (item.variations || [])
          .filter((variation) => !variation.is_deleted)
          .sort((a, b) => (a.item_variation_data?.ordinal ?? 0) - (b.item_variation_data?.ordinal ?? 0))
          .map(toVariation)
      };
    });
}

module.exports = async function handler(req, res) {
  try {
    const token = process.env.SQUARE_ACCESS_TOKEN;
    if (!token) throw new Error('SQUARE_ACCESS_TOKEN is not set');

    const items = toItems(await listCatalog(token));
    // Vercel's CDN keeps this for 5 minutes; browsers always check with the CDN.
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
    res.status(200).json({ items });
  } catch (error) {
    console.error('Could not load Square catalog:', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Prices are unavailable right now.' });
  }
};
