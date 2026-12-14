import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keyDir = resolve(root, 'certificates');
const privatePath = resolve(keyDir, 'private-signing-key.pem');
const publicPath = resolve(root, 'certificate-public-key.json');
const keyId = 'rpn-ed25519-1';

if (existsSync(privatePath) || existsSync(publicPath)) {
  throw new Error('A certificate key file already exists. Back it up before rotating keys.');
}

mkdirSync(keyDir, { recursive: true });
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
writeFileSync(privatePath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { flag: 'wx', mode: 0o600 });
writeFileSync(publicPath, `${JSON.stringify({ kid: keyId, key: publicKey.export({ format: 'jwk' }) }, null, 2)}\n`, { flag: 'wx' });
console.log(`Created the local signing key at ${privatePath}`);
console.log(`Created the public verification key at ${publicPath}`);
console.log('The private key is git-ignored. Keep a secure offline backup; do not upload or share it.');
