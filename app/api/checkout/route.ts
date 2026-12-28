import { NextResponse } from 'next/server';
import { activeRegions, visibleTrades as trades } from '@/data/catalog';
import { currentBusiness } from '@/db/auth';
import { getBusinessProfile } from '@/db/runtime';
import {
  attachCheckoutToFeaturedSlot,
  firstFeaturedOnPage,
  getBlockingSubscriptionForBusiness,
  releaseFeaturedReservation,
  reserveFeaturedSlot,
} from '@/db/revenue';
import { readAttribution, recordEvent } from '@/lib/analytics';
import { HOUR, overLimit, requestCountry, sameOrigin } from '@/lib/security';
import { requestOrigin } from '@/lib/site-url';
import { priceForPlan, stripe, stripeTaxEnabled } from '@/lib/stripe';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  const business = await currentBusiness();
  if (!business?.owner_email) return NextResponse.json({ error: 'Claim your business before checkout.' }, { status: 401 });
  if (await overLimit({ bucket: 'checkout-business-hour', id: business.id, limit: 10, windowMs: HOUR })) {
    return NextResponse.json({ error: 'Too many checkout attempts. Please wait a few minutes and try again.' }, { status: 429 });
  }

  let input: { plan?: string; tier?: string; region?: string; trade?: string };
  try { input = await request.json() as typeof input; } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const rawPlan = input.plan || input.tier;
  const plan = rawPlan === 'sponsored' ? 'featured' : rawPlan;
  if (plan !== 'enhanced' && plan !== 'featured') {
    return NextResponse.json({ error: 'Choose a valid plan.' }, { status: 400 });
  }

  if (business.is_test && plan === 'featured') {
    return NextResponse.json({ error: 'This private fixture supports Enhanced billing only; it cannot reserve public Featured spots or receive real leads.' }, { status: 400 });
  }

  const businessSlug = business.main_slug || business.slug;
  const existingSubscription = await getBlockingSubscriptionForBusiness(businessSlug);
  if (existingSubscription) {
    const pastDue = !['active', 'trialing'].includes(existingSubscription.status);
    return NextResponse.json({
      error: pastDue
        ? 'This business has a subscription with a payment issue. Use Manage billing to update your payment method instead of starting a new plan.'
        : 'This business already has an active subscription. Use Manage billing to change or cancel it.',
      manageBilling: true,
    }, { status: 409 });
  }
  const attribution = await readAttribution();
  const attributionMetadata = {
    utm_source: attribution.source || '',
    utm_medium: attribution.medium || '',
    utm_campaign: attribution.campaign || '',
    referrer_host: attribution.referrerHost || '',
  };

  let reservationId: string | null = null;
  let featuredRegion: string | null = null;
  let featuredTrade: string | null = null;
  if (plan === 'featured') {
    featuredRegion = (input.region || '').trim();
    featuredTrade = (input.trade || '').trim();
    if (!activeRegions.some((item) => item.slug === featuredRegion) || !trades.some((item) => item.slug === featuredTrade)) {
      return NextResponse.json({ error: 'Choose a valid city and category for the Featured spot.' }, { status: 400 });
    }
    const profile = await getBusinessProfile(businessSlug);
    const qualifies = profile?.profile.placements.some((placement) => placement.region === featuredRegion && placement.trade === featuredTrade);
    if (!qualifies) {
      return NextResponse.json({ error: 'Featured placement is available only on a page where this business is listed.' }, { status: 400 });
    }
    const reservation = await reserveFeaturedSlot({
      region: featuredRegion,
      trade: featuredTrade,
      businessId: business.id,
      businessSlug,
    });
    if (!reservation) {
      return NextResponse.json({
        error: 'That Featured spot is already taken or reserved. Enhanced is still available.',
        alternativePlan: 'enhanced',
      }, { status: 409 });
    }
    reservationId = reservation.id;
  }

  let checkoutSessionId: string | null = null;
  let checkoutCreationStarted = false;
  try {
    const origin = requestOrigin(request);
    const client = stripe();
    const price = priceForPlan(plan);
    const founding = Boolean(reservationId && featuredRegion && featuredTrade
      && await firstFeaturedOnPage(featuredRegion, featuredTrade));
    checkoutCreationStarted = true;
    const session = await client.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      expires_at: Math.floor(Date.now() / 1_000) + 31 * 60,
      success_url: `${origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard?checkout=cancelled`,
      client_reference_id: business.id,
      customer: business.stripe_customer_id || undefined,
      customer_email: business.stripe_customer_id ? undefined : business.owner_email,
      ...(founding ? {
        payment_method_collection: 'always' as const,
        payment_method_types: ['card' as const],
      } : { allow_promotion_codes: true }),
      automatic_tax: { enabled: stripeTaxEnabled() },
      metadata: {
        business_id: business.id,
        business_slug: businessSlug,
        plan,
        featured_region: featuredRegion || '',
        featured_trade: featuredTrade || '',
        ...attributionMetadata,
      },
      subscription_data: {
        ...(founding ? { trial_period_days: 60 } : {}),
        metadata: {
          business_id: business.id,
          business_slug: businessSlug,
          plan,
          featured_region: featuredRegion || '',
          featured_trade: featuredTrade || '',
          ...attributionMetadata,
        },
      },
    }, reservationId ? { idempotencyKey: `featured-${reservationId}` } : undefined);
    checkoutSessionId = session.id;
    if (!session.url) throw new Error('Stripe did not return a Checkout URL');
    if (reservationId) await attachCheckoutToFeaturedSlot(reservationId, session.id);
    await recordEvent('checkout_initiated', {
      businessSlug,
      plan,
      region: featuredRegion || business.region,
      trade: featuredTrade || business.trade,
      country: requestCountry(request),
      attribution,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    if (reservationId) {
      // Never free a spot while an existing (or ambiguously created) checkout
      // might still accept payment. Expire it first, or leave the lock intact.
      let safeToRelease = !checkoutCreationStarted;
      if (checkoutSessionId) {
        try {
          const expired = await stripe().checkout.sessions.expire(checkoutSessionId);
          safeToRelease = expired.status === 'expired';
        } catch { /* Keep the reservation when Stripe cannot confirm expiration. */ }
      }
      if (safeToRelease) await releaseFeaturedReservation(reservationId);
    }
    console.error('Stripe Checkout creation failed', error);
    return NextResponse.json({ error: 'Checkout is temporarily unavailable. Please try again later.' }, { status: 503 });
  }
}
