import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { systemSettings, users } from './schema.ts';

export const ADMIN_PASSCODE_SETTING_KEY = 'admin_passcode_hash';

const INITIAL_ADMIN_EMAILS = new Set(
  [
    'cairui1022@gmail.com',
    ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : []),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isInitialAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return INITIAL_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function getOrCreateUser(
  uid: string,
  email: string | null,
  displayName?: string | null
) {
  try {
    const defaultRole = isInitialAdminEmail(email) ? 'admin' : 'user';
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing[0]) {
      const nextRole =
        existing[0].role === 'admin' || defaultRole === 'admin' ? 'admin' : 'user';
      const [updated] = await db
        .update(users)
        .set({
          email: email ?? existing[0].email,
          displayName: displayName ?? existing[0].displayName,
          role: nextRole,
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated;
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email: email ?? null,
        displayName: displayName ?? null,
        authProvider: 'firebase',
        role: defaultRole,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

export async function findUserByPhone(phone: string) {
  const rows = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  return rows[0] ?? null;
}

export async function findUserByUid(uid: string) {
  const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  return rows[0] ?? null;
}

export async function createPhoneUser(params: {
  phone: string;
  passwordHash: string;
  displayName: string;
}) {
  const uid = `phone_${crypto.randomUUID()}`;
  const [created] = await db
    .insert(users)
    .values({
      uid,
      phone: params.phone,
      email: null,
      passwordHash: params.passwordHash,
      authProvider: 'phone',
      role: 'user',
      displayName: params.displayName,
    })
    .returning();
  return created;
}

export async function getSystemSetting(key: string): Promise<string | null> {
  const rows = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, key))
    .limit(1);
  return rows[0]?.value ?? null;
}

/**
 * Atomic one-time claim for the initial admin passcode hash.
 * Returns true if claimed by this call, false if already claimed.
 */
export async function claimAdminPasscodeHashOnce(passwordHash: string): Promise<boolean> {
  const inserted = await db
    .insert(systemSettings)
    .values({
      key: ADMIN_PASSCODE_SETTING_KEY,
      value: passwordHash,
      updatedAt: new Date(),
    })
    .onConflictDoNothing({ target: systemSettings.key })
    .returning({ key: systemSettings.key });

  return inserted.length > 0;
}
