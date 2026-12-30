import { boolean, snakeCase, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = snakeCase.table("users", {
  id: uuid()
    .primaryKey()
    .$defaultFn(() => Bun.randomUUIDv7()),
  email: text().notNull().unique(),
  emailVerified: boolean().default(false).notNull(),
  image: text(),
  slug: text().notNull().unique(),
  name: text().notNull(),

  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
