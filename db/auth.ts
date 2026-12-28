import { cookies } from 'next/headers';
import { withFounding, config, databaseConfigured, getBusiness, sha256, sqlOne, type Business } from '@/db/runtime';

export async function currentBusiness(): Promise<Business | null> {
  if (!databaseConfigured()) return null;
  const token = (await cookies()).get('pro_session')?.value;
  if (!token) return null;
  const session = await sqlOne<{ business_id: string; email: string }>(
    'SELECT business_id,email FROM sessions WHERE token_hash = ? AND expires_at > ?',
    [await sha256(token), Date.now()],
  );
  if (!session) return null;
  const business = await getBusiness(session.business_id);
  if (!business?.owner_email || business.owner_email.toLowerCase() !== session.email.toLowerCase()) return null;
  return (await withFounding([business]))[0];
}

export async function currentAdminEmail(): Promise<string | null> {
  if (!databaseConfigured()) return null;
  const token = (await cookies()).get('admin_session')?.value;
  if (!token) return null;
  const session = await sqlOne<{ email: string }>(
    'SELECT email FROM admin_sessions WHERE token_hash = ? AND expires_at > ?',
    [await sha256(token), Date.now()],
  );
  if (!session) return null;
  const adminEmail = config('ADMIN_EMAIL').toLowerCase();
  return adminEmail && session.email.toLowerCase() === adminEmail ? session.email : null;
}

