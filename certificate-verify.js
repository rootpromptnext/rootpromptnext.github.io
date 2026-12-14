const form = document.querySelector('#verify-form');
const tokenField = document.querySelector('#credential');
const fileField = document.querySelector('#credential-file');
const statusBox = document.querySelector('#verify-status');
const details = document.querySelector('#certificate-details');

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

function showStatus(message, verified = false) {
  statusBox.hidden = false;
  statusBox.className = `status-box ${verified ? 'verified' : 'not-verified'}`;
  statusBox.textContent = message;
}

function showClaims(claims) {
  details.replaceChildren();
  const fields = [
    ['Certificate ID', claims.credentialId],
    ['Student', claims.recipient],
    ['Course', claims.course],
    ['Completed', claims.completedOn],
    ['Issued by', claims.issuer]
  ];
  for (const [label, value] of fields) {
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    details.append(term, description);
  }
  details.hidden = false;
}

async function verify(token) {
  details.hidden = true;
  statusBox.hidden = true;
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts.some(part => !part)) throw new Error('This credential is incomplete or unreadable.');

  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== 'EdDSA' || header.typ !== 'RPN-CERT') throw new Error('This credential uses an unsupported format.');
  if (!claims || claims.issuer !== 'RootPromptNext Learning' || claims.credentialType !== 'Course Completion' ||
      !claims.credentialId || !claims.recipient || !claims.course || !/^\d{4}-\d{2}-\d{2}$/.test(claims.completedOn || '')) {
    throw new Error('This credential is missing required certificate details.');
  }

  const response = await fetch('certificate-public-key.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Certificate verification is temporarily unavailable. Please try again later.');
  const keyData = await response.json();
  if (header.kid !== keyData.kid || keyData.key?.crv !== 'Ed25519') throw new Error('This certificate was signed with an unknown key.');

  const publicKey = await crypto.subtle.importKey('jwk', keyData.key, { name: 'Ed25519' }, false, ['verify']);
  const valid = await crypto.subtle.verify(
    { name: 'Ed25519' },
    publicKey,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!valid) throw new Error('The signature is invalid. The certificate may have been altered or was not issued by RootPromptNext Learning.');
  showStatus('Verified: the signature is valid and the signed details are unchanged.', true);
  showClaims(claims);
}

async function readCredentialFile(file) {
  const content = await file.text();
  try {
    const parsed = JSON.parse(content);
    return typeof parsed === 'string' ? parsed : parsed.token;
  } catch {
    return content.trim();
  }
}

fileField.addEventListener('change', async () => {
  const file = fileField.files?.[0];
  if (!file) return;
  try {
    tokenField.value = await readCredentialFile(file) || '';
  } catch {
    showStatus('Unable to read that credential file.');
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await verify(tokenField.value);
  } catch (error) {
    showStatus(error instanceof Error ? error.message : 'Unable to verify this certificate.');
  }
});

const linkToken = decodeURIComponent(location.hash.slice(1));
if (linkToken) {
  tokenField.value = linkToken;
  verify(linkToken).catch(error => showStatus(error instanceof Error ? error.message : 'Unable to verify this certificate.'));
}
