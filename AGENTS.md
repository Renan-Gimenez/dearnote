<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

<!-- bmad:context -->
<!-- Verified 2026-12-14 against b8fe248. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## dearnote

Aplicação web de diário digital pessoal com compartilhamento privado por convite de uso único. Monorepo Turborepo com Bun (`1.3.12`), TypeScript, Fastify 5, Drizzle ORM (`1.0.0-rc.6`) e PostgreSQL (com Redis e `apps/web` em React + Vite planejados no PRD). O PRD canônico (escopo, invariantes e mapa de épicos E01–E04) fica em `_bmad-output/prd-dearnote/prd-dearnote.md`.

## Policy

- Trabalhe em branches de feature a partir de `develop` e abra PR para `develop` (nunca commite direto em `main`); siga Conventional Commits (ex.: `feat(api): ...`, `chore(api): ...`).
- Nunca edite nem importe código de `z-references/` — são apenas referências visuais de layout; código de produção vai em `apps/` e `packages/`.
- Nunca edite manualmente arquivos de migration já aplicados em `apps/api/drizzle/`; gere novas migrations com `bun --cwd apps/api run db:generate` (triggers SQL customizadas entram na nova migration).
- Nunca commite `.env` ou segredos; ao adicionar variável em `apps/api/src/config/env.ts`, atualize `apps/api/.env.example`.

## Where things are

- PRD de produto (escopo, invariantes INV-1..INV-5 e épicos E01–E04): `_bmad-output/prd-dearnote/prd-dearnote.md`
- Entrada da API e rotas: `apps/api/src/server.ts`, `apps/api/src/app.ts`, `apps/api/src/modules/app-routes.ts` (OpenAPI/Scalar em `/docs` fora de produção)
- Banco, schemas e relações Drizzle: `apps/api/src/db/connection.ts`, `apps/api/src/db/schema/index.ts`, `apps/api/src/db/relations.ts`
- Infraestrutura local (PostgreSQL `dearnote-pg`): `compose.yaml`
- `packages/ui`, `packages/eslint-config` e `packages/typescript-config` ainda são stubs do starter `create-turbo`, sem app consumidor.

## Running and verifying

- Runtime e package manager exigidos: Bun `1.3.12` (`devEngines.packageManager`) e Node `>=24` (`engines.node`). Use `bun`, `bun run`, `bun install`, `bunx` e `bun test` em vez de `npm`/`yarn`/`pnpm`/`node`/`jest`/`vitest`.
- Suba o banco com `docker compose up -d` antes de iniciar `apps/api` ou rodar migrations; `apps/api/src/config/env.ts` falha no startup se `HOST`, `DATABASE_URL` ou `NODE_ENV` faltarem (`PORT` padrão `3333`).
- Scripts de banco rodam no workspace da API: `bun --cwd apps/api run db:generate`, `db:migrate`, `db:check` e `db:studio`.
- `bun run build`, `bun run lint` e `bun run check-types` na raiz não cobrem `apps/api` (o `apps/api/package.json` não define essas tasks). Para checar tipos na API, rode `bunx tsc --noEmit -p apps/api/tsconfig.json`.

## Conventions that differ from defaults

- Em `apps/api/`: Bun carrega `.env` nativamente — não instale nem importe `dotenv`.
- Em `apps/api/`: use Fastify (`fastify` + `fastify-type-provider-zod`) para HTTP e `drizzle-orm/node-postgres` (`pg`) para Postgres — nunca `express`, `Bun.serve()` ou `Bun.sql` (para Redis, use `Bun.redis` em vez de `ioredis`).
- Em `apps/api/`: importe Zod sempre de `"zod/v4"` (nunca `"zod"`).
- Em `apps/api/`: defina tabelas com `snakeCase.table(...)`, relações com `defineRelations(...)` em `apps/api/src/db/relations.ts` e IDs primários com `Bun.randomUUIDv7()`.
- Em `apps/api/`: `updated_at` é atualizado pela trigger SQL `update_updated_at()` (criada em `apps/api/drizzle/20261212041114_create_users_table/migration.sql`) — toda nova tabela com `updated_at` precisa adicionar `CREATE TRIGGER <tabela>_updated_at BEFORE UPDATE ON <tabela> FOR EACH ROW EXECUTE FUNCTION update_updated_at();` na migration.
- Em `apps/api/`: tipar rotas com `FastifyPluginAsyncZod` e declarar schemas Zod de entrada/saída (alimentam `/docs` e o client Hey API).

<!-- /bmad:context -->
