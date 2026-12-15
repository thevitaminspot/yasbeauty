import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { MailAttachment } from "@/lib/mail-attachments";

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: text("category")
      .$type<"lip-pigments" | "brow-pigments" | "aftercare" | "kits">()
      .notNull(),
    price: integer("price").notNull(),
    /** Optional compare-at / slash price (₦). Shown struck through when above price. */
    wasPrice: integer("was_price"),
    volume: text("volume").notNull(),
    stock: integer("stock").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    tagline: text("tagline").notNull(),
    description: text("description").notNull(),
    image: text("image").notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    bestseller: boolean("bestseller").notNull().default(false),
    shade: text("shade"),
    ingredients: text("ingredients").notNull(),
    usage: text("usage").notNull(),
    cautions: jsonb("cautions").$type<string[]>().notNull().default([]),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("products_category_idx").on(table.category)],
);

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  duration: text("duration").notNull(),
  fromPrice: integer("from_price").notNull(),
  /** Optional compare-at / slash price (₦). Shown struck through when above fromPrice. */
  wasPrice: integer("was_price"),
  /** Booking deposit in ₦. When null, falls back to booking-deposit defaults. */
  deposit: integer("deposit"),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  image: text("image").notNull(),
  featured: boolean("featured").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orders = pgTable(
  "orders",
  {
    reference: text("reference").primaryKey(),
    /** Unguessable public customer tracking token (/orders/[token]) */
    accessToken: text("access_token").unique(),
    /** Paystack payment status (e.g. success) */
    status: text("status").notNull(),
    /** Fulfilment workflow after payment */
    fulfillmentStatus: text("fulfillment_status")
      .$type<"confirmed" | "packed" | "sent" | "delivered">()
      .notNull()
      .default("confirmed"),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    email: text("email").notNull(),
    customer: jsonb("customer")
      .$type<{
        name: string;
        phone: string;
        city: string;
        address: string;
      }>()
      .notNull(),
    items: jsonb("items")
      .$type<{ id: string; name: string; quantity: number; unitPrice: number }[]>()
      .notNull(),
    delivery: jsonb("delivery").$type<{
      zone: "abuja" | "nigeria" | "international";
      areaId?: string;
      areaName: string;
      fee: number;
    }>(),
    /** Checkout notes (landmark, gate code, etc.) */
    notes: text("notes").notNull().default(""),
    channel: text("channel").$type<"paystack" | "whatsapp">().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("orders_email_idx").on(table.email),
    index("orders_status_created_idx").on(table.status, table.createdAt),
    index("orders_created_at_idx").on(table.createdAt),
  ],
);

export const deliverySettings = pgTable("delivery_settings", {
  id: text("id").primaryKey().default("default"),
  abujaAreas: jsonb("abuja_areas")
    .$type<{ id: string; name: string; price: number }[]>()
    .notNull(),
  outOfAbujaPrice: integer("out_of_abuja_price").notNull(),
  internationalPrice: integer("international_price").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    serviceId: text("service_id").notNull(),
    serviceName: text("service_name").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    preferredDate: text("preferred_date").notNull(),
    preferredTime: text("preferred_time").notNull(),
    notes: text("notes").notNull().default(""),
    /** Deposit amount in kobo (Paystack). */
    depositAmount: integer("deposit_amount").notNull().default(0),
    depositPaid: boolean("deposit_paid").notNull().default(false),
    depositReference: text("deposit_reference"),
    status: text("status")
      .$type<"pending" | "confirmed" | "completed" | "cancelled">()
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("bookings_email_idx").on(table.email),
    index("bookings_deposit_paid_created_idx").on(
      table.depositPaid,
      table.createdAt,
    ),
    index("bookings_deposit_reference_idx").on(table.depositReference),
    index("bookings_preferred_date_idx").on(table.preferredDate),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("messages_created_at_idx").on(table.createdAt)],
);

export const blockedDates = pgTable("blocked_dates", {
  id: text("id").primaryKey(),
  date: text("date").notNull().unique(),
  reason: text("reason").notNull().default(""),
});

export const availability = pgTable("availability", {
  id: text("id").primaryKey().default("default"),
  openWeekdays: jsonb("open_weekdays").$type<boolean[]>().notNull(),
  slots: jsonb("slots")
    .$type<{ id: string; label: string }[]>()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const trainingSettings = pgTable("training_settings", {
  id: text("id").primaryKey().default("default"),
  mode: text("mode").$type<"cohorts" | "tba">().notNull().default("cohorts"),
  cohorts: jsonb("cohorts")
    .$type<{ id: string; month: number; year: number }[]>()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type MailDirection = "INBOUND" | "OUTBOUND";
export type MailFolder = "INBOX" | "SENT" | "DRAFTS" | "ARCHIVE" | "TRASH";

export const mailboxes = pgTable("mailboxes", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  localPart: text("local_part").notNull().unique(),
  label: text("label"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const mailboxAssignments = pgTable(
  "mailbox_assignments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    localPart: text("local_part")
      .notNull()
      .references(() => mailboxes.localPart, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    userEmail: text("user_email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("mailbox_assignments_local_part_user_email_idx").on(
      table.localPart,
      table.userEmail,
    ),
    index("mailbox_assignments_user_email_idx").on(table.userEmail),
  ],
);

export const mailMessages = pgTable(
  "mail_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    mailbox: text("mailbox").notNull(),
    direction: text("direction").$type<MailDirection>().notNull(),
    folder: text("folder").$type<MailFolder>().notNull().default("INBOX"),
    starred: boolean("starred").notNull().default(false),
    resendId: text("resend_id").unique(),
    messageId: text("message_id"),
    threadKey: text("thread_key").notNull(),
    fromAddress: text("from_address").notNull(),
    toAddresses: text("to_addresses").array().notNull(),
    ccAddresses: text("cc_addresses").array().notNull().default([]),
    bccAddresses: text("bcc_addresses").array().notNull().default([]),
    subject: text("subject").notNull(),
    snippet: text("snippet"),
    textBody: text("text_body"),
    htmlBody: text("html_body"),
    hasAttachments: boolean("has_attachments").notNull().default(false),
    attachments: jsonb("attachments").$type<MailAttachment[] | null>(),
    rawHeaders: jsonb("raw_headers").$type<Record<string, string> | null>(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("mail_messages_mailbox_folder_updated_at_idx").on(
      table.mailbox,
      table.folder,
      table.updatedAt,
    ),
    index("mail_messages_mailbox_folder_created_at_idx").on(
      table.mailbox,
      table.folder,
      table.createdAt,
    ),
    index("mail_messages_mailbox_folder_read_at_idx").on(
      table.mailbox,
      table.folder,
      table.readAt,
    ),
    index("mail_messages_thread_key_created_at_idx").on(
      table.threadKey,
      table.createdAt,
    ),
    index("mail_messages_message_id_idx").on(table.messageId),
    index("mail_messages_folder_updated_at_idx").on(
      table.folder,
      table.updatedAt,
    ),
  ],
);
