import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logo = `data:image/png;base64,${readFileSync(resolve(root, 'assets', 'rpn-transparent2-384x97.png')).toString('base64')}`;
const site = 'https://rootpromptnext.com';
const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function renderCertificateHtml(payload, token) {
  const verifyUrl = `${site}/verify-certificate.html#${token}`;
  const shareText = `I completed ${payload.course} with RootPromptNext. Verify my certificate:`;
  const linkedIn = new URL('https://www.linkedin.com/sharing/share-offsite/');
  linkedIn.searchParams.set('url', verifyUrl);
  const facebook = new URL('https://www.facebook.com/sharer/sharer.php');
  facebook.searchParams.set('u', verifyUrl);
  const whatsapp = new URL('https://wa.me/');
  whatsapp.searchParams.set('text', `${shareText} ${verifyUrl}`);
  const shareData = JSON.stringify({ title: 'Course certificate', text: shareText, url: verifyUrl }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Certificate - ${escapeHtml(payload.credentialId)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef2f8;color:#142033;font:16px/1.6 Georgia,serif}.page{max-width:980px;margin:32px auto;padding:20px}.certificate{position:relative;background:#fff;border:10px double #235bd6;padding:60px 70px;text-align:center;min-height:640px;display:flex;flex-direction:column;justify-content:center}.brand-logo{display:block;width:min(360px,80%);height:auto;max-height:96px;object-fit:contain;margin:0 auto 18px}.title{font-size:42px;margin:12px 0;color:#142033}.intro{font-size:18px;margin:18px 0 4px}.name{font-size:38px;color:#235bd6;border-bottom:1px solid #b8c7dd;display:inline-block;padding:0 22px 8px;margin:12px auto}.course{font-size:24px;font-weight:bold;margin:8px 0}.meta{font:14px/1.6 system-ui,sans-serif;color:#526176;margin-top:24px}.verify{margin-top:28px;font:700 14px system-ui,sans-serif;color:#235bd6}.verify a{color:inherit}.authority{position:absolute;left:12px;right:12px;bottom:20px;font:700 12px/1.4 system-ui,sans-serif;color:#526176;text-align:center}.authority a{display:block;margin-top:2px;color:#235bd6;font-size:10px;font-weight:600;text-decoration:none}.tools{margin:18px 0;text-align:center;font:14px/1.5 system-ui,sans-serif}.tools button,.share-links a{display:inline-flex;border:0;border-radius:8px;padding:10px 14px;background:#235bd6;color:#fff;text-decoration:none;font:700 14px system-ui,sans-serif;cursor:pointer;margin:4px}.share-links{margin:12px 0}.share-message{color:#36545b;min-height:1.5em}@media print{body{background:#fff}.page{margin:0;padding:0;max-width:none}@page{size:A4 landscape;margin:10mm}.certificate{min-height:180mm;border-color:#235bd6}.tools{display:none}}
</style></head><body><main class="page"><section class="certificate"><img class="brand-logo" src="${logo}" alt="RootPromptNext"><h1 class="title">Certificate of Completion</h1><p class="intro">This certificate is proudly presented to</p><div class="name">${escapeHtml(payload.recipient)}</div><p class="intro">for successfully completing</p><p class="course">${escapeHtml(payload.course)}</p><div class="meta">Completion date: ${escapeHtml(payload.completedOn)}<br>Certificate ID: ${escapeHtml(payload.credentialId)}</div><p class="verify"><a href="${verifyUrl}">Verify this certificate online</a></p><footer class="authority"><div>Issue By RootPromptNext (OPC) Pvt Ltd</div><a href="https://rootpromptnext.com">www.rootpromptnext.com</a></footer></section><section class="tools"><button onclick="window.print()" type="button">Print or save as PDF</button><p>Share this certificate</p><div class="share-links"><a href="${linkedIn.href}" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="${facebook.href}" target="_blank" rel="noopener noreferrer">Facebook</a><a href="${whatsapp.href}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button id="share-instagram" type="button">Instagram</button></div><p id="share-message" class="share-message" aria-live="polite"></p><p>Keep the accompanying credential JSON file. It can also be uploaded on the verification page.</p></section></main><script>
const shareData=${shareData};
document.querySelector('#share-instagram').addEventListener('click',async()=>{const message=document.querySelector('#share-message');try{if(navigator.share){await navigator.share(shareData);return}if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareData.url);message.textContent='Verification link copied. Paste it into Instagram.';return}window.prompt('Copy this verification link into Instagram',shareData.url)}catch(error){if(error.name!=='AbortError')message.textContent='Unable to open sharing. Copy the verification link from the certificate.'}});
</script></body></html>`;
}
