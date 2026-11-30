# RFC 014 — Corrigir sign-in do Monza

Status: Bug · Prioridade: P1 · Origem: reunião com Joseph em 2026-11-20

## Sintoma
Em produção (manzasearch.com), durante a call:
- Login com **Google** não funciona.
- Login com **senha** não completou (fluxo de "forgot password" também não foi concluído).
- Sem login, as imagens de ad das páginas (Img, Lit, Sound, Travel) não aparecem para o admin, o que bloqueia testar a feature.

## Código envolvido
- Auth: Clerk (`src/middleware.ts` com `clerkMiddleware()`)
- Convex: `convex/auth.config.ts` (`NEXT_PUBLIC_CLERK_FRONTEND_API_URL`), webhook em `convex/http.ts` (`CLERK_WEBHOOK_SECRET`)
- UI: `src/features/signin/components/` (`SigninButton`, `SignedInButton`, `UserSigninButton`), rota `src/app/(frontend)/signin/page.tsx`

## Investigar
- [ ] Logs do browser/Vercel ao tentar logar (erro exato).
- [ ] Clerk de produção: domínio, redirect URLs, OAuth do Google configurado com credenciais próprias (não as de dev).
- [ ] Env vars de produção do Clerk na Vercel e no Convex (`NEXT_PUBLIC_CLERK_FRONTEND_API_URL`, `CLERK_WEBHOOK_SECRET`).
- [ ] Webhook do Clerk → Convex criando o usuário em `users`.

## Critério de pronto
Login com Google e com senha funcionam em produção; usuário aparece na tabela `users` do Convex.
