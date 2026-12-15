/**
 * Idempotent: ensure delivery workflow, order tracking token, and product visibility columns exist.
 * Usage: npx tsx scripts/ensure-order-columns.ts
 */
import { randomBytes } from "crypto";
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
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS fulfillment_status text NOT NULL DEFAULT 'confirmed'`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery jsonb`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS access_token text`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS orders_access_token_unique ON orders (access_token) WHERE access_token IS NOT NULL`;
  await sql`UPDATE orders SET fulfillment_status = 'confirmed' WHERE fulfillment_status IS NULL`;

  const missingTokens = await sql`SELECT reference FROM orders WHERE access_token IS NULL OR access_token = ''`;
  for (const row of missingTokens) {
    const token = randomBytes(24).toString("base64url");
    await sql`UPDATE orders SET access_token = ${token} WHERE reference = ${row.reference} AND (access_token IS NULL OR access_token = '')`;
  }

  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true`;

  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS deposit_amount integer NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS deposit_paid boolean NOT NULL DEFAULT false`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS deposit_reference text`;
  await sql`
    CREATE TABLE IF NOT EXISTS delivery_settings (
      id text PRIMARY KEY DEFAULT 'default',
      abuja_areas jsonb NOT NULL,
      out_of_abuja_price integer NOT NULL,
      international_price integer NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  const cols = await sql`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE (table_name = 'orders' AND column_name IN ('fulfillment_status', 'delivery', 'notes', 'access_token'))
       OR (table_name = 'products' AND column_name = 'is_active')
    ORDER BY table_name, column_name
  `;
  console.log(
    "columns ready:",
    cols.map((c) => `${c.table_name}.${c.column_name}`).join(", "),
  );
  console.log(`backfilled access_token on ${missingTokens.length} order(s).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
