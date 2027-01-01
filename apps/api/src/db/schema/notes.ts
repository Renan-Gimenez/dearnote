import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  smallint,
  snakeCase,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./users";

export const notes = snakeCase.table(
  "notes",
  {
    id: uuid()
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text(),
    content: text().notNull(),
    isPrivate: boolean().default(false).notNull(),
    energyLevel: smallint(),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    createdAt: timestamp().defaultNow().notNull(),
    updatedAt: timestamp().defaultNow().notNull(),
  },
  (table) => [
    index("notes_author_id_created_at_idx").on(table.authorId, table.createdAt),
    check(
      "notes_energy_level_range",
      sql`${table.energyLevel} IS NULL OR (${table.energyLevel} >= 1 AND ${table.energyLevel} <= 4)`,
    ),
  ],
);
