# RootPromptNext Learning

A responsive, static website for RootPromptNext Learning. It includes Home, About, Courses, Services, Contact/Registration, three policy pages, and the three course detail pages with their supplied syllabi.

## Preview locally

The site uses plain HTML, CSS, and JavaScript and has no build step or external runtime dependencies. From this folder, start any static file server. For example, with Python installed:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly also works, though a local server better represents deployment.

## Deploy

Upload the contents of this folder to the web root of a static host (for example, GitHub Pages, Netlify, Cloudflare Pages, or an Apache/Nginx document root). Keep all files in the same directory. Configure the domain `rootpromptnext.com` and HTTPS with the host's domain settings. The course cards link to the exact requested URLs, and their filenames match those paths:

- `https://rootpromptnext.com/devops-bootcamp.html`
- `https://rootpromptnext.com/devops-infra-foundation.html`
- `https://rootpromptnext.com/devops-app-deploy.html`

Update canonical URLs in the HTML if the site will use a different domain or base path.

## Registration form

Contact and Register links open the Contact page and its form. The form validates required name, email, phone, and course fields in the browser, then opens WhatsApp for +91 842 121 8824 with the enquiry text prefilled. There is no server-side registration backend; the visitor must review and send the message.

## Project files

- `index.html`, `about.html`, `courses.html`, `services.html`, `contact.html`
- `devops-bootcamp.html`, `devops-infra-foundation.html`, `devops-app-deploy.html`
- `privacy-policy.html`, `terms-and-conditions.html`, `refund-policy.html`
- `styles.css`, `site.js`, `course.js`

The content follows the supplied requirements and source copy. No testimonials or placement guarantees are included.





The course schedule is available at schedule.html and covers October 2026 through January 2028. Enrollment enquiries open WhatsApp for +91 842 121 8824.

## Course certificates without a database

Certificates use an Ed25519 signature. The public verification key is published as `certificate-public-key.json`; the unencrypted private signing key stays in the local, git-ignored `certificates/private-signing-key.pem` file. Generate a key pair once:

```sh
node tools/generate-certificate-key.mjs
```

Anyone with the private key can issue certificates, so protect the local computer and keep a secure offline backup. Never commit, upload, or share the key. To issue a certificate:

```sh
node tools/issue-certificate.mjs "Student name" "Course name" YYYY-MM-DD
```

The tool creates a printable HTML certificate and a companion signed credential JSON under the ignored `certificates/issued/` folder. Email the student the verification link printed on the certificate. It opens a verified certificate page where they can save or print the certificate as a PDF. The student can also receive the PDF as an attachment. The signed link is self-contained; it uses no database. Signature checks happen in the browser; there is no certificate database. The current design does not track revocations, so a certificate remains verifiable unless its signing key is replaced or a static revocation mechanism is added.

The printable certificate uses the RootPromptNext logo. The certificate page and online verifier include LinkedIn, Facebook, and WhatsApp sharing links. Instagram uses the device share menu when available and otherwise copies the verification link for pasting into Instagram. To refresh a certificate's appearance after changing this template, use its existing credential JSON; this preserves its signed certificate ID and signature:

```sh
node tools/render-certificate.mjs certificates/issued/<id>.credential.json
```

To correct the course title on an existing certificate, update and re-sign its credential with the local private key:

```sh
node tools/update-certificate-course.mjs certificates/issued/<id>.credential.json "Correct course title"
```
