import {
  ACCOUNT_OFFERS,
  FREE_RESOURCES,
  type AccountCategory,
  type AccountOffer,
  type FreeResource,
  type ResourceFormat,
  type ResourceKind,
} from '@/data/catalog';

export type AccountFilter = 'all' | AccountCategory;
export type ResourceFilter = 'all' | ResourceKind;
export type ResourceFormatFilter = 'all' | ResourceFormat;

function normalizeText(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export async function getAccountOffers(category: AccountFilter = 'all'): Promise<AccountOffer[]> {
  if (category === 'all') return [...ACCOUNT_OFFERS];
  return ACCOUNT_OFFERS.filter((item) => item.category === category);
}

export async function getFreeResources(
  kind: ResourceFilter = 'all',
  query = '',
  format: ResourceFormatFilter = 'all'
): Promise<FreeResource[]> {
  let items = kind === 'all' ? [...FREE_RESOURCES] : FREE_RESOURCES.filter((r) => r.kind === kind);

  if (format !== 'all') {
    items = items.filter((r) => r.format === format);
  }

  const q = normalizeText(query);
  if (!q) return items;

  items = items.filter((r) => {
    const haystack = normalizeText(
      [r.title, r.summary, r.tag, r.format, ...r.highlights].join(' ')
    );
    return haystack.includes(q);
  });

  return items;
}
