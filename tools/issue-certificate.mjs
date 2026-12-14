import { randomBytes, sign, createPrivateKey } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCertificateHtml } from './certificate-template.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keyPath = resolve(root, 'certificates', 'private-signing-key.pem');
const outDir = resolve(root, 'certificates', 'issued');
const [recipient, course, completedOn = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);

if (!recipient || !course) {
  console.error('Usage: node tools/issue-certificate.mjs "Student name" "Course name" [YYYY-MM-DD]');
  process.exit(2);
}
if (recipient.length > 120 || course.length > 180 || !/^\d{4}-\d{2}-\d{2}$/.test(completedOn)) {
  throw new Error('Name/course is too long, or the date must use YYYY-MM-DD.');
}

const privateKey = createPrivateKey(readFileSync(keyPath));
const payload = {
  issuer: 'RootPromptNext',
  credentialId: `RPN-${completedOn.slice(0, 4)}-${randomBytes(10).toString('hex').toUpperCase()}`,
  recipient,
  course,
  completedOn,
  credentialType: 'Course Completion'
};
const encode = value => Buffer.from(value).toString('base64url');
const protectedHeader = encode(JSON.stringify({ alg: 'EdDSA', kid: 'rpn-ed25519-1', typ: 'RPN-CERT' }));
const encodedPayload = encode(JSON.stringify(payload));
const signingInput = `${protectedHeader}.${encodedPayload}`;
const signature = sign(null, Buffer.from(signingInput), privateKey).toString('base64url');
const token = `${signingInput}.${signature}`;
const id = payload.credentialId;

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, `${id}.credential.json`), `${JSON.stringify({ format: 'rpn-signed-certificate-v1', token }, null, 2)}\n`, { flag: 'wx' });
writeFileSync(resolve(outDir, `${id}.html`), renderCertificateHtml(payload, token), { flag: 'wx' });
console.log(`Created ${id}.html and ${id}.credential.json in ${outDir}`);
console.log(`Student link: https://rootpromptnext.com/verify-certificate.html#${token}`);
