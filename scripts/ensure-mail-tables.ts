/**
 * Idempotent: ensure webmail tables and indexes exist in Postgres/Neon.
 * Usage: npx dotenv run -f .env -- tsx scripts/ensure-mail-tables.ts
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const url =
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is missing");

  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS mailboxes (
      id text PRIMARY KEY,
      local_part text NOT NULL UNIQUE,
      label text,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS mailbox_assignments (
      id text PRIMARY KEY,
      local_part text NOT NULL REFERENCES mailboxes(local_part) ON DELETE CASCADE ON UPDATE CASCADE,
      user_email text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS mailbox_assignments_local_part_user_email_idx
    ON mailbox_assignments (local_part, user_email)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS mailbox_assignments_user_email_idx
    ON mailbox_assignments (user_email)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS mail_messages (
      id text PRIMARY KEY,
      mailbox text NOT NULL,
      direction text NOT NULL,
      folder text NOT NULL DEFAULT 'INBOX',
      starred boolean NOT NULL DEFAULT false,
      resend_id text UNIQUE,
      message_id text,
      thread_key text NOT NULL,
      from_address text NOT NULL,
      to_addresses text[] NOT NULL,
      cc_addresses text[] NOT NULL DEFAULT ARRAY[]::text[],
      bcc_addresses text[] NOT NULL DEFAULT ARRAY[]::text[],
      subject text NOT NULL,
      snippet text,
      text_body text,
      html_body text,
      has_attachments boolean NOT NULL DEFAULT false,
      attachments jsonb,
      raw_headers jsonb,
      read_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_mailbox_folder_updated_at_idx
    ON mail_messages (mailbox, folder, updated_at)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_mailbox_folder_created_at_idx
    ON mail_messages (mailbox, folder, created_at)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_mailbox_folder_read_at_idx
    ON mail_messages (mailbox, folder, read_at)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_thread_key_created_at_idx
    ON mail_messages (thread_key, created_at)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_message_id_idx
    ON mail_messages (message_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS mail_messages_folder_updated_at_idx
    ON mail_messages (folder, updated_at)
  `;

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('mailboxes', 'mailbox_assignments', 'mail_messages')
    ORDER BY table_name
  `;

  console.log(
    "Webmail tables ready:",
    tables.map((t) => t.table_name).join(", "),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
