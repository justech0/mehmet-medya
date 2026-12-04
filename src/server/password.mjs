import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';

export function hashPassword(password) {
  return argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
}
let dummyHash;
export async function verifyPassword(hash, password) {
  // Keep missing-user verification on the same expensive path as an existing user.
  dummyHash ??= hashPassword(randomBytes(32).toString('hex'));
  const fallback = await dummyHash;
  try { return await argon2.verify(hash || fallback, password) && Boolean(hash); }
  catch { return false; }
}
