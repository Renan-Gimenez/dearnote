import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { users } from "@/db/schema";

const RESERVED_SLUGS = new Set([
  "api",
  "auth",
  "docs",
  "login",
  "signup",
  "register",
  "logout",
  "invites",
  "invite",
  "settings",
  "profile",
  "me",
  "notes",
  "users",
  "shares",
  "health",
]);

const SLUG_MIN_LENGTH = 3;
const SLUG_MAX_LENGTH = 40;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateSlug(
  slug: string,
): { ok: true } | { ok: false; message: string } {
  if (slug.length < SLUG_MIN_LENGTH || slug.length > SLUG_MAX_LENGTH) {
    return {
      ok: false,
      message: `Slug must be between ${SLUG_MIN_LENGTH} and ${SLUG_MAX_LENGTH} characters`,
    };
  }

  if (!SLUG_REGEX.test(slug)) {
    return {
      ok: false,
      message: "Slug can only contain lowercase letters, numbers, and hyphens",
    };
  }

  if (RESERVED_SLUGS.has(slug)) {
    return {
      ok: false,
      message: "This slug is reserved",
    };
  }

  return { ok: true };
}

const randomSuffix = () =>
  randomBytes(3)
    .toString("base64url")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 4)
    .padEnd(4, "0");

export async function generateUniqueSlug(seed: string): Promise<string> {
  let base = normalizeSlug(seed);
  if (base.length < SLUG_MIN_LENGTH || RESERVED_SLUGS.has(base)) {
    base = "user";
  }
  base = base.slice(0, SLUG_MAX_LENGTH - 5).replace(/-+$/, "") || "user";

  const candidate = base;
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.slug, candidate))
    .limit(1);

  if (!existing) {
    return candidate;
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    const withSuffix = `${base}-${randomSuffix()}`;
    const [collision] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.slug, withSuffix))
      .limit(1);

    if (!collision) {
      return withSuffix;
    }
  }

  return `${base}-${Bun.randomUUIDv7().slice(-8)}`;
}
