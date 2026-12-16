import { sql } from "drizzle-orm";
import {
  check,
  index,
  primaryKey,
  snakeCase,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./users";

export const diaryShare = snakeCase.table(
  "diary_shares",
  {
    ownerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    createdAt: timestamp().defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.readerId] }),
    index("diary_shares_reader_id_idx").on(table.readerId),
    check(
      "diary_shares_no_self_share",
      sql`${table.ownerId} <> ${table.readerId}`,
    ),
  ],
);
