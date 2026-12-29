import "server-only";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { cloudEnabled, sql } from "./cloud-store";
import { file, folder } from "./inventory";

type Account = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
};
type Registration = Omit<Account, "id"> & { phoneNumber: string };

export function accountsAvailable(origin: string) {
  return (
    !!process.env.JWT_SECRET &&
    (!!process.env.DATABASE_URL || useLocalAccounts(origin))
  );
}

function useLocalAccounts(origin: string) {
  return (
    !cloudEnabled() &&
    process.env.PRINCORR_LOCAL_ACCOUNTS === "true" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname)
  );
}

async function localAccounts() {
  const { DatabaseSync } = await import("node:sqlite");
  mkdirSync(folder, { recursive: true });
  const db = new DatabaseSync(file("accounts.sqlite"));
  db.exec(`CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    password_hash TEXT NOT NULL, phone_number TEXT NOT NULL
  )`);
  return db;
}

export async function findAccount(email: string, origin: string) {
  if (!useLocalAccounts(origin)) {
    const [row] =
      await sql()`SELECT id, email, name, password_hash AS "passwordHash" FROM users WHERE email = ${email} LIMIT 1`;
    return row as Account | undefined;
  }
  const db = await localAccounts();
  try {
    return db
      .prepare(
        "SELECT id, email, name, password_hash AS passwordHash FROM customers WHERE email = ?",
      )
      .get(email) as Account | undefined;
  } finally {
    db.close();
  }
}

export type CheckoutContact = { name?: string; email?: string; tel?: string };

export async function findCheckoutContact(id: string, origin: string) {
  if (!useLocalAccounts(origin)) {
    const [row] =
      await sql()`SELECT name, email, phone_number AS tel FROM users WHERE id = ${id}::uuid LIMIT 1`;
    return row as CheckoutContact | undefined;
  }
  const db = await localAccounts();
  try {
    return db
      .prepare(
        "SELECT name, email, phone_number AS tel FROM customers WHERE id = ?",
      )
      .get(id) as CheckoutContact | undefined;
  } finally {
    db.close();
  }
}

export async function createAccount(account: Registration, origin: string) {
  if (!useLocalAccounts(origin)) {
    const rows =
      await sql()`INSERT INTO users (email, name, password_hash, phone_number)
      VALUES (${account.email}, ${account.name}, ${account.passwordHash}, ${account.phoneNumber})
      ON CONFLICT (email) DO NOTHING RETURNING id`;
    return rows.length === 1;
  }
  const db = await localAccounts();
  try {
    return (
      db
        .prepare("INSERT OR IGNORE INTO customers VALUES (?, ?, ?, ?, ?)")
        .run(
          randomUUID(),
          account.email,
          account.name,
          account.passwordHash,
          account.phoneNumber,
        ).changes === 1
    );
  } finally {
    db.close();
  }
}
