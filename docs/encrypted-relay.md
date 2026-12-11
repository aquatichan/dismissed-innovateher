# Encrypted sync and clinician links

```sh
npm ci
npm run build
npm start
```

Open `http://127.0.0.1:4174/` and choose **Secure sync**. The static Vite preview still supports the original local features. Use the Node server for relay functionality. Node 22.18+ is required, with the built-in SQLite module. Test on separate browser profiles to simulate two devices.

- Create a vault, download its recovery code, and restore on a second device. Saving is explicit. Conflicting revisions prompt the user to preview the newest copy and choose which draft to keep. Select **Lock vault** to remove the credentials from the current tab. Treat the downloaded code like a password. There is no recovery service.
- Choose sections and a date range in **Visit brief**, then inspect **Review the exact content to share** under **Secure sync**. Create a link for 1 hour, 24 hours or 3 days. The link grants read-only access to a frozen brief. The receiving browser decrypts it after the recipient chooses **Open brief**. Revoke the link or delete the vault to block future retrieval. Previously opened or printed copies remain outside the relay’s control.
- Questionnaire responses and clinician study review ratings have separate local-only export workflows.

## Implementation and trust model

Separate random secrets authorize server access and encrypt data in the browser. AES-256-GCM uses a fresh 96-bit nonce for each save and binds scope, record identifier and revision as associated data. The relay stores ciphertext and hashes of random bearer credentials. SQLite checks the current version on writes, separates owner from reader capabilities, enforces expiry, and cascades share deletion. Reads and link metadata use `Cache-Control: no-store` and the service worker bypasses the API.

Clinician credentials are capability links. The link includes a bearer token and a decryption key in the URL fragment, which is cleared on entry and is absent from HTTP requests. Treat the complete URL as sensitive and use an appropriate channel. The relay can observe metadata including request times, sizes, link retrieval counts and IP addresses. Browser/device compromise, a forwarded invite, previously opened data, and a malicious host serving modified app code are outside this encryption guarantee. A clinician link does not establish the real-world identity of its recipient.

Use fictional content for this deployment. For an authorized multi-device pilot host the built app and relay on the same HTTPS origin, set `DISMISSED_ORIGIN` to that exact origin, and configure a TLS reverse proxy with rate limits, storage quotas and request logs that omit authorization headers. `DISMISSED_HOST` defaults to loopback, `DISMISSED_PORT` defaults to 4174 and `DISMISSED_DB` defaults to `var/dismissed.sqlite`. For a clinical environment, independent security review and institutional approval would also need to settle identity, audit, backups, retention, and incident response.
