import 'dotenv/config';
import http from 'node:http';
import { createApp } from './app.js';
import { initRealtime } from './realtime.js';
import { migrate } from './migrate.js';
import { encryptLegacyTokens } from './crypto.js';
import { startIssuePoller } from './github.js';

// Comma-separated allowed origins: website(s) plus the desktop app (app://devboard).
const origin = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,app://devboard').split(',').map((s) => s.trim());
const server = http.createServer(createApp(origin));
initRealtime(server, origin);

await migrate();
if (!process.env.TOKEN_ENC_KEY) {
  console.error('TOKEN_ENC_KEY is not set: GitHub tokens cannot be stored. Add a long random value to server/.env.');
  process.exit(1);
}
const upgraded = await encryptLegacyTokens();
if (upgraded) console.log(`Encrypted ${upgraded} previously plain-text GitHub token(s)`);
const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`DevBoard API on :${port}`));
startIssuePoller();
