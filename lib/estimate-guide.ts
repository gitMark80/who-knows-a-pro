export const guidePath = '/estimate-follow-up';
export const guideEvents = ['estimate_guide_viewed', 'estimate_template_copied', 'estimate_vendor_clicked'] as const;
export type GuideEvent = typeof guideEvents[number];

export const vendors = {
  housecallpro: {
    name: 'Housecall Pro',
    standard: 'https://www.housecallpro.com/features/pipeline/',
    hosts: ['housecallpro.com', 'www.housecallpro.com', 'pro.housecallpro.com', 'go.housecallpro.com', 'housecallpro.grsm.io'],
  },
  getresponse: {
    name: 'GetResponse',
    standard: 'https://www.getresponse.com/features/marketing-automation',
    hosts: ['getresponse.com', 'www.getresponse.com', 'getresponse.grsm.io'],
  },
};

export type Vendor = keyof typeof vendors;

// Only use public referral links from the operator. No redirect endpoint or URL supplied by the visitor.
export function guideLink(vendor: Vendor, referral: string | undefined) {
  const { standard, hosts } = vendors[vendor];
  const url = referral && URL.canParse(referral) ? new URL(referral) : null;
  if (url && url.protocol === 'https:' && hosts.includes(url.hostname) && !url.port &&
      !url.username && !url.password && url.href !== standard) {
    return { vendor, href: url.href, sponsored: true };
  }
  return { vendor, href: standard, sponsored: false };
}

export function guideLinks() {
  return {
    housecallpro: guideLink('housecallpro', process.env.HOUSECALLPRO_AFFILIATE_URL),
    getresponse: guideLink('getresponse', process.env.GETRESPONSE_AFFILIATE_URL),
  };
}
