import { randomBytes, sign, createPrivateKey } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keyPath = resolve(root, 'certificates', 'private-signing-key.pem');
const outDir = resolve(root, 'certificates', 'issued');
const site = 'https://rootpromptnext.com';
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
  issuer: 'RootPromptNext Learning',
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
const verifyUrl = `${site}/verify-certificate.html#${token}`;
const id = payload.credentialId;
const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, `${id}.credential.json`), `${JSON.stringify({ format: 'rpn-signed-certificate-v1', token }, null, 2)}\n`, { flag: 'wx' });
writeFileSync(resolve(outDir, `${id}.html`), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Certificate - ${escapeHtml(id)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef2f8;color:#142033;font:16px/1.6 Georgia,serif}.page{max-width:980px;margin:32px auto;padding:20px}.certificate{position:relative;background:#fff;border:10px double #235bd6;padding:60px 70px;text-align:center;min-height:640px;display:flex;flex-direction:column;justify-content:center}.brand{font:800 14px/1.4 system-ui,sans-serif;color:#235bd6;letter-spacing:.18em;text-transform:uppercase}.title{font-size:42px;margin:12px 0;color:#142033}.intro{font-size:18px;margin:18px 0 4px}.name{font-size:38px;color:#235bd6;border-bottom:1px solid #b8c7dd;display:inline-block;padding:0 22px 8px;margin:12px auto}.course{font-size:24px;font-weight:bold;margin:8px 0}.meta{font:14px/1.6 system-ui,sans-serif;color:#526176;margin-top:24px}.verify{margin-top:28px;font:700 14px system-ui,sans-serif;color:#235bd6}.verify a{color:inherit}.tools{margin:16px 0;text-align:center}.tools button{border:0;border-radius:8px;padding:11px 18px;background:#235bd6;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer}@media print{body{background:#fff}.page{margin:0;padding:0;max-width:none}.certificate{min-height:95vh;border-color:#235bd6}.tools{display:none}}
</style></head><body><main class="page"><section class="certificate"><div class="brand">RootPromptNext Learning</div><h1 class="title">Certificate of Completion</h1><p class="intro">This certificate is proudly presented to</p><div class="name">${escapeHtml(recipient)}</div><p class="intro">for successfully completing</p><p class="course">${escapeHtml(course)}</p><div class="meta">Completion date: ${escapeHtml(completedOn)}<br>Certificate ID: ${escapeHtml(id)}</div><p class="verify"><a href="${verifyUrl}">Verify this certificate online</a></p></section><div class="tools"><button onclick="window.print()" type="button">Print or save as PDF</button><p>Keep the accompanying credential JSON file. It can also be uploaded on the verification page.</p></div></main></body></html>`, { flag: 'wx' });
console.log(`Created ${id}.html and ${id}.credential.json in ${outDir}`);
