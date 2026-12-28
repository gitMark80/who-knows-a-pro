import type { Business, BusinessProfile } from '@/db/runtime';

export const SITE_URL = 'https://whoknowsapro.com';

export type ProfileContext = Pick<Business, 'region' | 'trade'>;
export type ProfileSearchParams = { region?: string | string[]; trade?: string | string[] };

export function businessProfileHref(business: Pick<Business, 'main_slug' | 'slug'>, context?: ProfileContext | null) {
  const path = `/business/${business.main_slug || business.slug}`;
  return context ? `${path}?${new URLSearchParams({ region: context.region, trade: context.trade })}` : path;
}

// A business's separate city/category lists do not prove every possible pairing.
// Use an actual placement, and never turn arbitrary query parameters into coverage.
export function businessProfileContext(profile: BusinessProfile, search: ProfileSearchParams, legacySlug?: string) {
  const requested = profile.placements.find((placement) => placement.region === search.region && placement.trade === search.trade);
  if (requested) return requested;
  return legacySlug ? profile.placements.find((placement) => placement.slug === legacySlug) ?? null : null;
}

export function specialtyList(value: string | null) {
  if (!value) return [];
  return value.split(/\n|,/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
}

export function structuredOpeningHours(value: string | null) {
  if (!value) return undefined;
  const values = value.split(/\n|;/).map((item) => item.trim()).filter(Boolean);
  const pattern = /^(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))?\s+\d{2}:\d{2}-\d{2}:\d{2}$/;
  const structured = values.filter((item) => pattern.test(item));
  return structured.length ? structured : undefined;
}

export function openingHoursSpecifications(value: string | null) {
  const values = structuredOpeningHours(value);
  if (!values) return undefined;
  const dayOrder = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
  const dayNames: Record<(typeof dayOrder)[number], string> = {
    Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday',
    Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday',
  };
  return values.map((schedule) => {
    const match = schedule.match(/^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/);
    if (!match) return null;
    const start = dayOrder.indexOf(match[1] as (typeof dayOrder)[number]);
    const end = dayOrder.indexOf((match[2] || match[1]) as (typeof dayOrder)[number]);
    const dayOfWeek: string[] = [];
    for (let offset = 0; offset < dayOrder.length; offset += 1) {
      const index = (start + offset) % dayOrder.length;
      dayOfWeek.push(dayNames[dayOrder[index]]);
      if (index === end) break;
    }
    return {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek,
      opens: match[3],
      closes: match[4],
    };
  }).filter((item) => item !== null);
}

export function businessMetaDescription(business: Business, category: string, city: string) {
  const description = business.summary.trim();
  if (description) return description.slice(0, 158);
  const details = [
    business.service_area?.trim() ? `Service area: ${business.service_area}.` : '',
    business.phone ? `Phone: ${business.phone}.` : '',
  ].filter(Boolean).join(' ');
  return `${business.name} is listed for ${category.toLowerCase()} in ${city}. ${details || 'View available contact information and the official website.'}`.slice(0, 160);
}

export function isBusinessProfileIndexable(business: Business) {
  const description = business.summary.trim().toLowerCase();
  const descriptiveWords = new Set(description.match(/[a-z]{2,}/g));
  return Boolean(
    !business.is_test && business.approved === 1 &&
    (business.phone?.replace(/\D/g, '').length ?? 0) >= 10 &&
    (business.address?.trim() || business.service_area?.trim()) &&
    descriptiveWords.size >= 5 && description !== business.name.trim().toLowerCase() &&
    !/^(?:coming soon|description coming soon|this business is listed|lorem ipsum|https?:\/\/)/.test(description) &&
    !description.startsWith(business.name.toLowerCase() + ' is listed for ')
  );
}

export function businessStructuredJsonLd(business: Business) {
  const openingHours = structuredOpeningHours(business.hours);
  const openingHoursSpecification = openingHoursSpecifications(business.hours);
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    description: business.summary.trim(),
    name: business.name,
    url: `${SITE_URL}/business/${business.main_slug || business.slug}`,
    ...(business.website ? { sameAs: business.website } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.address?.trim() ? { address: { '@type': 'PostalAddress', streetAddress: business.address } } : {}),
    ...(business.service_area?.trim() ? { areaServed: business.service_area } : {}),
    ...(openingHours ? { openingHours, openingHoursSpecification } : {}),
  };
}
