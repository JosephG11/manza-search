# RFC 015 — Chave do Mistral em produção (env var)

Status: Aguardando Joseph · Prioridade: P1 · Origem: reunião com Joseph em 2026-11-20 · Relacionado: RFC 001

## Contexto
O Mistral parou porque estourou o free tier (ver RFC 001). Joseph vai assinar o plano pago (~US$15/mês) e criar a chave na conta dele. A chave não precisa ser enviada para o dev: ele mesmo cria a env var na Vercel, igual foi feito com a `WEATHER_API_KEY`.

## O que mandar para o Joseph
- Nome da variável: **`MISTRAL_API_KEY`** (o `@ai-sdk/mistral` lê essa por padrão; usado em `src/app/api/mistral-chat/route.ts`).

## Passo a passo (Vercel)
1. Settings → Environment Variables → Add.
2. Nome `MISTRAL_API_KEY` (tudo maiúsculo), valor = chave do console Mistral.
3. Tipo **config** (como foi feito com o weather; revisar depois para secret).
4. Ambientes: Production, Preview e Development.
5. Save → Redeploy do último deploy de `main`.
6. Testar o chat da AI em produção e olhar os logs.

## Local
Atualizar `MISTRAL_API_KEY` no `.env` local com a chave nova quando o Joseph liberar.

## Critério de pronto
Chat da AI responde em produção com a chave nova.
