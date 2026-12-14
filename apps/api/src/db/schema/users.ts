import { uuid, timestamp, text, snakeCase } from "drizzle-orm/pg-core";

export const users = snakeCase.table("users", {
  id: uuid()
    .primaryKey()
    .$defaultFn(() => Bun.randomUUIDv7()),
  email: text().notNull().unique(),
  slug: text().notNull().unique(),
  name: text().notNull(),

  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
