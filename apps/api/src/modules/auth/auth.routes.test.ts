import { afterAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";

import { app } from "@/app";
import { db } from "@/db/connection";
import { users } from "@/db/schema";

const runId = Bun.randomUUIDv7().slice(-8);
const createdEmails: string[] = [];

const makeEmail = (label: string) => {
  const email = `test-${label}-${runId}@dearnote.local`;
  createdEmails.push(email);
  return email;
};

const extractCookieHeader = (
  setCookie: string | string[] | undefined,
): string => {
  if (!setCookie) return "";
  const list = Array.isArray(setCookie) ? setCookie : [setCookie];
  return list.map((cookie) => cookie.split(";")[0]).join("; ");
};

describe("Better Auth integration", () => {
  afterAll(async () => {
    if (createdEmails.length > 0) {
      await db.delete(users).where(inArray(users.email, createdEmails));
    }
    await app.close();
  });

  it("signs up without slug, auto-generates valid unique slug, and sets session cookie", async () => {
    const email = makeEmail("auto-slug");
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: {
        name: "Ana Teste",
        email,
        password: "strong-password-123",
      },
    });

    expect(response.statusCode).toBe(200);
    const cookie = extractCookieHeader(response.headers["set-cookie"]);
    expect(cookie.length).toBeGreaterThan(0);

    const body = response.json();
    expect(body.user.email).toBe(email);
    expect(typeof body.user.slug).toBe("string");
    expect(body.user.slug.length).toBeGreaterThanOrEqual(3);
    expect(body.user.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("signs up with explicit slug and normalizes it", async () => {
    const email = makeEmail("custom-slug");
    const slug = `Meu Slug ${runId}`;
    const expectedSlug = `meu-slug-${runId}`.toLowerCase();

    const response = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: {
        name: "Joao Teste",
        email,
        password: "strong-password-123",
        slug,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.user.slug).toBe(expectedSlug);
  });

  it("rejects sign-up with a reserved slug", async () => {
    const email = makeEmail("reserved-slug");
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: {
        name: "Reserved User",
        email,
        password: "strong-password-123",
        slug: "api",
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("rejects unauthenticated requests to protected routes", async () => {
    const notesRes = await app.inject({
      method: "GET",
      url: "/api/notes",
    });
    expect(notesRes.statusCode).toBe(401);

    const meRes = await app.inject({
      method: "GET",
      url: "/api/users/me",
    });
    expect(meRes.statusCode).toBe(401);
  });

  it("allows authenticated notes CRUD, profile read/update, and invalidates session on sign-out", async () => {
    const email = makeEmail("full-flow");
    const signUpRes = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: {
        name: "Maria Fluxo",
        email,
        password: "strong-password-123",
      },
    });

    expect(signUpRes.statusCode).toBe(200);
    const cookie = extractCookieHeader(signUpRes.headers["set-cookie"]);
    expect(cookie.length).toBeGreaterThan(0);

    const createNoteRes = await app.inject({
      method: "POST",
      url: "/api/notes",
      headers: { cookie },
      payload: {
        title: "Primeira nota",
        content: "Conteudo protegido por sessao",
      },
    });
    expect(createNoteRes.statusCode).toBe(200);
    const createdNote = createNoteRes.json();
    expect(createdNote.content).toBe("Conteudo protegido por sessao");

    const listNotesRes = await app.inject({
      method: "GET",
      url: "/api/notes",
      headers: { cookie },
    });
    expect(listNotesRes.statusCode).toBe(200);
    const listedNotes = listNotesRes.json();
    expect(listedNotes.data.length).toBe(1);
    expect(listedNotes.data[0].id).toBe(createdNote.id);

    const meRes = await app.inject({
      method: "GET",
      url: "/api/users/me",
      headers: { cookie },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().email).toBe(email);

    const newSlug = `maria-updated-${runId}`.toLowerCase();
    const patchMeRes = await app.inject({
      method: "PATCH",
      url: "/api/users/me",
      headers: { cookie },
      payload: {
        name: "Maria Atualizada",
        slug: newSlug,
      },
    });
    expect(patchMeRes.statusCode).toBe(200);
    expect(patchMeRes.json().name).toBe("Maria Atualizada");
    expect(patchMeRes.json().slug).toBe(newSlug);

    const signOutRes = await app.inject({
      method: "POST",
      url: "/api/auth/sign-out",
      headers: { cookie },
    });
    expect(signOutRes.statusCode).toBe(200);

    const afterSignOutRes = await app.inject({
      method: "GET",
      url: "/api/notes",
      headers: { cookie },
    });
    expect(afterSignOutRes.statusCode).toBe(401);
  });
});
