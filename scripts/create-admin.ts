import 'dotenv/config';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { closeDb, getDb, isDbConfigured } from '../src/db/index';
import { adminUsers as adminUsersTable } from '../src/db/schema';
import { hashPassword } from '../server/security/passwords';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function main() {
  if (!isDbConfigured()) {
    console.error('DATABASE_URL is not configured.');
    process.exit(1);
  }

  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '';
  const totpSecret = (process.env.ADMIN_TOTP_SECRET || '').replace(/\s+/g, '').trim();
  const name = (process.env.ADMIN_NAME || 'Administrator').trim().slice(0, 120);

  if (!EMAIL_REGEX.test(email) || email.length > 190) {
    console.error('Set ADMIN_EMAIL to a valid admin email address.');
    process.exit(1);
  }
  if (password.length < 12 || password.length > 128) {
    console.error('Set ADMIN_PASSWORD (or ADMIN_PASSCODE) to 12-128 characters.');
    process.exit(1);
  }
  if (totpSecret.length < 16) {
    console.error('Set ADMIN_TOTP_SECRET to a valid base32 TOTP secret.');
    process.exit(1);
  }

  const db = getDb();
  const passwordHash = hashPassword(password);
  const [existing] = await db
    .select({ id: adminUsersTable.id })
    .from(adminUsersTable)
    .where(eq(adminUsersTable.email, email))
    .limit(1);

  if (existing) {
    await db
      .update(adminUsersTable)
      .set({
        passwordHash,
        totpSecret,
        name,
        isPublished: true,
        deletedAt: null,
      })
      .where(eq(adminUsersTable.id, existing.id));
    console.log(`Admin account updated: ${email}`);
  } else {
    await db.insert(adminUsersTable).values({
      id: crypto.randomUUID(),
      email,
      passwordHash,
      totpSecret,
      name,
    });
    console.log(`Admin account created: ${email}`);
  }
}

main()
  .catch((error) => {
    console.error(
      'Unable to create admin account:',
      error instanceof Error ? error.message : 'unknown error'
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
