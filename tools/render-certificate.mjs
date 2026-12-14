import { createPublicKey, verify } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderCertificateHtml } from './certificate-template.mjs';

const file = process.argv[2];
if (!file || !file.toLowerCase().endsWith('.credential.json')) {
  console.error('Usage: node tools/render-certificate.mjs certificates/issued/<id>.credential.json');
  process.exit(2);
}

const credentialPath = resolve(process.cwd(), file);
const root = resolve(process.cwd());
const credential = JSON.parse(readFileSync(credentialPath, 'utf8'));
const token = credential.token;
if (credential.format !== 'rpn-signed-certificate-v1' || typeof token !== 'string') throw new Error('Unsupported credential file.');

const parts = token.split('.');
if (parts.length !== 3) throw new Error('Credential token is malformed.');
const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
const trustedKey = JSON.parse(readFileSync(resolve(root, 'certificate-public-key.json'), 'utf8'));
if (header.alg !== 'EdDSA' || header.typ !== 'RPN-CERT' || header.kid !== trustedKey.kid) throw new Error('Credential uses an unknown signing key.');
const publicKey = createPublicKey({ key: trustedKey.key, format: 'jwk' });
if (!verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url'))) {
  throw new Error('Credential signature is invalid; the printable certificate was not changed.');
}

const htmlPath = credentialPath.replace(/\.credential\.json$/i, '.html');
writeFileSync(htmlPath, renderCertificateHtml(payload, token));
console.log('Refreshed the printable certificate; the signed credential is unchanged.');
