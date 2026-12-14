import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderCertificateHtml } from './certificate-template.mjs';

const [file, ...courseParts] = process.argv.slice(2);
const course = courseParts.join(' ').trim();
if (!file || !course || course.length > 180 || !file.toLowerCase().endsWith('.credential.json')) {
  console.error('Usage: node tools/update-certificate-course.mjs certificates/issued/<id>.credential.json "Correct course title"');
  process.exit(2);
}

const root = resolve(process.cwd());
const credentialPath = resolve(process.cwd(), file);
const htmlPath = credentialPath.replace(/\.credential\.json$/i, '.html');
const credential = JSON.parse(readFileSync(credentialPath, 'utf8'));
if (credential.format !== 'rpn-signed-certificate-v1' || typeof credential.token !== 'string') throw new Error('Unsupported credential file.');

const parts = credential.token.split('.');
if (parts.length !== 3) throw new Error('Credential token is malformed.');
const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
const trustedKey = JSON.parse(readFileSync(resolve(root, 'certificate-public-key.json'), 'utf8'));
if (header.alg !== 'EdDSA' || header.typ !== 'RPN-CERT' || header.kid !== trustedKey.kid) throw new Error('Credential uses an unknown signing key.');
const publicKey = createPublicKey({ key: trustedKey.key, format: 'jwk' });
if (!verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url'))) {
  throw new Error('Credential signature is invalid; no files were changed.');
}

payload.course = course;
const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
const signingInput = `${parts[0]}.${encodedPayload}`;
const privateKey = createPrivateKey(readFileSync(resolve(root, 'certificates', 'private-signing-key.pem')));
credential.token = `${signingInput}.${sign(null, Buffer.from(signingInput), privateKey).toString('base64url')}`;
const newParts = credential.token.split('.');
if (!verify(null, Buffer.from(`${newParts[0]}.${newParts[1]}`), publicKey, Buffer.from(newParts[2], 'base64url'))) {
  throw new Error('Updated credential signature could not be verified; no files were changed.');
}

writeFileSync(credentialPath, `${JSON.stringify(credential, null, 2)}\n`);
writeFileSync(htmlPath, renderCertificateHtml(payload, credential.token));
console.log(`Updated and re-signed certificate ${payload.credentialId}.`);
