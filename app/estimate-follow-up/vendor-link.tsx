'use client';

import { ArrowUpRight } from 'lucide-react';
import { sendClientEvent } from '@/components/site/analytics-client';
import type { guideLink } from '@/lib/estimate-guide';

export function VendorLink({ link, label }: { link: ReturnType<typeof guideLink>; label: string }) {
  const count = () => sendClientEvent('estimate_vendor_clicked', { detail: link.vendor });
  return <div className="mt-4">
    {link.sponsored && <p className="mb-2 text-sm font-semibold text-slate-700">We may earn a commission if you sign up through this link.</p>}
    <a href={link.href} rel={link.sponsored ? 'sponsored nofollow noopener' : 'noopener'}
      onClick={count} onAuxClick={event => { if (event.button === 1) count(); }}
      className="inline-flex min-h-11 items-center gap-1 font-bold underline decoration-[#d96c20] decoration-2 underline-offset-4 hover:text-[#963f04]">
      {label}<ArrowUpRight size={18} aria-hidden/>
    </a>
  </div>;
}
