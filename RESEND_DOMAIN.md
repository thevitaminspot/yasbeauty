# Resend domain & custom webmail setup — Yas Beauty Allure

Your Resend API key handles both transactional emails and custom-domain webmail (`/mail`). Add and verify your domain in the Resend dashboard once.

## 1. Add domain

1. Open [resend.com/domains](https://resend.com/domains)
2. **Add domain** → `yasbeautyallure.com`
3. Copy the DNS records Resend shows (DKIM, SPF/MX on `send`, etc.)

## 2. Add DNS at your registrar

Where you manage `yasbeautyallure.com` (GoDaddy, Namecheap, Cloudflare, etc.), add **every record** Resend lists. Typical set:

| Type | Name / Host | Value |
|------|-------------|--------|
| TXT | `send` | SPF value from Resend |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` (priority 10) |
| CNAME | `*. _domainkey` rows | DKIM targets from Resend |

Use the **exact** names Resend provides — they differ per account.

## 3. Verify

In Resend → Domains → **Verify**. Status should become **Verified** (usually 5–30 minutes after DNS propagates).

## 4. Environment variables

Set in `.env` locally and in **Vercel → Settings → Environment Variables** (Production):

```env
RESEND_API_KEY="re_..."
RESEND_FROM="Yas Beauty Allure <hello@yasbeautyallure.com>"
RESEND_ADMIN_TO="yasbeautyallure6@gmail.com,thevitaminspotltd@gmail.com"
RESEND_WEBHOOK_SECRET="whsec_..."
MAIL_DOMAIN="yasbeautyallure.com"
```

## 5. Custom-Domain Webmail (`/mail` & `/mail/manage`)

You can send, receive, and reply to mail on `@yasbeautyallure.com` (default boxes: `hello@`, `orders@`, `bookings@`, `info@`, `admin@`) directly inside the app at `/mail` with zero per-seat workspace cost:

1. **Enable Receiving in Resend**: In Resend → **Domains → `yasbeautyallure.com`**, enable **Receiving** and add the inbound MX record Resend provides at your DNS registrar.
2. **Add Webhook**: In Resend → **Webhooks → Add Webhook**:
   - Endpoint URL: `https://www.yasbeautyallure.com/api/webhooks/resend`
   - Events: select **`email.received`** (and optionally `email.sent` — keep `opened`/`clicked`/`delivered` unchecked to avoid unnecessary serverless invocations).
   - Copy the signing secret (`whsec_...`) and set **`RESEND_WEBHOOK_SECRET`** in Vercel Production environment variables (and `.env` locally).
3. **Push DB Schema**: Run `npm run db:push` (`drizzle-kit push`) to create the `mailboxes`, `mailbox_assignments`, and `mail_messages` tables in Neon.
4. **Access**:
   - Admins sign in via Clerk and open **`/mail`** (or click **Webmail** in the Admin sidebar) and manage team mailboxes at **`/mail/manage`**.
   - Team members assigned an inbox at `/mail/manage` sign in via Clerk and only see their assigned `@yasbeautyallure.com` mailbox(es).
