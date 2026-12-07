import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { issueLicense } from '../src/offline/license.js';

const [system, plan, term] = process.argv.slice(2);
try {
  const file = new URL('../.offline-private/signing.jwk', import.meta.url);
  const privateKey = JSON.parse(await readFile(file, 'utf8'));
  console.log(await issueLicense(privateKey, { id: randomUUID(), system, plan, term, issued: Date.now() }));
} catch {
  console.error('Usage: node tools/issue-offline-license.mjs <system> <standard|premium> <month|year|lifetime>');
  process.exitCode = 1;
}
