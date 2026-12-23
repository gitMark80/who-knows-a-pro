import type { MetadataRoute } from 'next';

// Share the same exclusions across all crawlers: a specific user-agent group
// does not reliably inherit rules from the wildcard group.
// Query-string variants of /claim and /pricing are per-listing calls to action.
const disallow = ['/admin', '/dashboard', '/api/', '/preview/', '/reel', '/claim?', '/claim/verify', '/pricing?'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ['OAI-SearchBot', 'Claude-SearchBot', 'Claude-User', 'Googlebot', 'bingbot', 'PerplexityBot'],
        allow: '/',
        disallow,
      },
      {
        userAgent: '*',
        allow: '/',
        disallow,
      },
    ],
    sitemap: 'https://whoknowsapro.com/sitemap.xml',
  };
}
