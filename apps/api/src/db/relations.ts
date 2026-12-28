import { defineRelations } from "drizzle-orm";

import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    notes: r.many.notes({
      from: r.users.id,
      to: r.notes.authorId,
    }),
    sessions: r.many.sessions({
      from: r.users.id,
      to: r.sessions.userId,
    }),
    accounts: r.many.accounts({
      from: r.users.id,
      to: r.accounts.userId,
    }),
    sharesGiven: r.many.diaryShare({
      from: r.users.id,
      to: r.diaryShare.ownerId,
      alias: "diary_owner",
    }),
    sharesReceived: r.many.diaryShare({
      from: r.users.id,
      to: r.diaryShare.readerId,
      alias: "diary_reader",
    }),
  },
  sessions: {
    user: r.one.users({
      from: r.sessions.userId,
      to: r.users.id,
      optional: false,
    }),
  },
  accounts: {
    user: r.one.users({
      from: r.accounts.userId,
      to: r.users.id,
      optional: false,
    }),
  },
  notes: {
    author: r.one.users({
      from: r.notes.authorId,
      to: r.users.id,
      optional: false,
    }),
  },
  diaryShare: {
    owner: r.one.users({
      from: r.diaryShare.ownerId,
      to: r.users.id,
      alias: "diary_owner",
      optional: false,
    }),
    reader: r.one.users({
      from: r.diaryShare.readerId,
      to: r.users.id,
      alias: "diary_reader",
      optional: false,
    }),
  },
}));
