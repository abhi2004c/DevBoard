import crypto from 'node:crypto';
import { query } from './db.js';

// AES-256-GCM encryption for secrets stored in the database (GitHub access tokens).
// The key comes from TOKEN_ENC_KEY in the environment, never from the database.
const PREFIX = 'v1:';

function key() {
  const k = process.env.TOKEN_ENC_KEY;
  if (!k) throw new Error('TOKEN_ENC_KEY is not set');
  return crypto.createHash('sha256').update(k).digest();
}

export function encryptToken(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return PREFIX + [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}

// Returns null if the value is missing or cannot be decrypted (e.g. the key changed),
// so callers treat it as "GitHub not connected" and the user simply reconnects.
export function decryptToken(stored) {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored; // legacy plaintext, upgraded by encryptLegacyTokens()
  try {
    const [iv, tag, enc] = stored.slice(PREFIX.length).split('.').map((s) => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

// One-off upgrade: encrypt any token that was stored as plain text before this existed.
export async function encryptLegacyTokens() {
  const { rows } = await query("SELECT id, github_token FROM users WHERE github_token IS NOT NULL AND github_token NOT LIKE 'v1:%'");
  for (const r of rows) await query('UPDATE users SET github_token=$1 WHERE id=$2', [encryptToken(r.github_token), r.id]);
  return rows.length;
}
