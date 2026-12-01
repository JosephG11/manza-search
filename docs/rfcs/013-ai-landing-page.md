# RFC 013 — AI: novos pontos de entrada e landing page (desktop e mobile)

Status: Implementado e testado logado (2026-11-30) · Prioridade: P1 (paralelo ao artigo) · Bloqueio: ícones do Joseph (mandados pelo LinkedIn)
Origem: reunião com Joseph em 2026-11-20 + vídeo `a.i_changes_v1` de 2026-11-22 ([transcrição](../transcripts/2026-11-22-ai-changes-video.md))

## Contexto
O chat da AI (Mistral) hoje é simples e, nas palavras do Joseph, "chato". Ele mandou mockups de uma tela inicial nova para desktop e mobile. No vídeo explicou também **onde a AI deve abrir**: o bloco que hoje abre o dicionário passa a abrir a AI, e o dicionário vai para o menu Storage.

## Código existente
- Bloco vermelho "D" na home = **dicionário**: `DictionaryButton` (`src/features/dictionary/components/DictionaryButton.tsx`), usado em `src/app/(frontend)/page.tsx:59`.
- Robô laranja no QuiG: `MistralButton` (`src/features/mistral/components/MistralButton.tsx`, ícone `Bot` do lucide, `bg-[#fa520f]`).
- Chat: `MistralChat`, `MistralDialog` (`src/features/mistral/components/`); rota `src/app/api/mistral-chat/route.ts` (`mistral-small-latest`).
- Laranja escrito direto no código: `bg-[#fa520f]` em `MistralButton.tsx:6` e `MistralChat.tsx:44,76`.
- Menu Storage: `src/features/storage/components/StorageMenu.tsx` (Filo, Dashboard, Calculator, RoadMap).

## Proposta

### 1. Pontos de entrada (vídeo de 2026-11-22, primeira coisa a fazer)
- **Bloco "D" da home → AI**: trocar o ícone do dicionário pelo **ícone novo da AI (preto)**. O clique abre a **AI / dashboard da AI (Mistral)** em vez do dicionário.
- **Dicionário → Storage**: tirar o dicionário da home e colocar como item novo no `StorageMenu`, com o ícone dele. Joseph: "não é importante, mas é um extra que podemos ter".
- **AI também no Storage**: adicionar um item "AI" (a "pasta" da AI) no `StorageMenu`, com o ícone novo, que abre o Mistral. Joseph: "recall it down here as well, because it's important".
- **QuiG**: trocar o ícone de robô (`Bot`) do `MistralButton` pelo ícone novo da AI (Joseph chamou de "ring").
- Ordem pedida: (1) trocar o ícone, (2) adicionar a pasta da AI que abre o Mistral, (3) repetir no Storage e trocar os ícones, (4) dicionário no Storage.

### 2. Tamanho de fonte e ícones do Storage
- Hoje convivem dois tamanhos diferentes e o menu fica "desbalanceado". Manter o formato, mas **aumentar os ícones e os nomes** dos itens (`size-10` / `size-5` e o texto `font-serif` sem tamanho definido) até ficarem iguais à referência que ele apontou na tela. Pelo vídeo, a referência parece ser o título "Storage" ou o QuiG. Confirmar.

### 3. Start page (antes da primeira mensagem)
- Label ("My AI" / "AI"), ícone novo (preto) e texto "Hello".
- **4 ou 5 sugestões de prompt** clicáveis. O clique preenche a barra de digitar. O texto pode ser inventado.
- Tudo some quando o usuário começa a digitar ou envia a primeira mensagem.

### 4. Visual
- Trocar o laranja (`#fa520f`) pelo **azul claro Monza**, usando token do tema em vez de hex solto.
- Ícone quadrado novo: na reunião de 20/11 o Joseph pediu para trocar "o D vermelho". O vídeo mostra que o D vermelho é o bloco do dicionário, que vira o bloco da AI. Ou seja, **o ícone novo vai nesse bloco**.

### 5. Mobile
- "Hello, ask Monza anything", sugestões, barra de digitar e botão de enviar azul claro.

**Fora de escopo agora**: chats salvos (ficam para depois).

## Assets (o Joseph já mandou ou vai mandar pelo LinkedIn)
- Ícone da AI: **1000x1000 px, fundo transparente, sem o texto "AI"**. A gente redimensiona para mobile.
- Ícone quadrado novo.
- Imagens da landing page.

## Perguntas abertas
- [ ] O ícone "ring" do QuiG é o mesmo ícone novo da AI ou é outro?
- [ ] O clique no bloco da home abre o dialog atual do Mistral ou uma página/dashboard própria da AI?
- [ ] Qual é exatamente a referência de tamanho de fonte no Storage?
- [ ] Texto exato do label: "My AI", "AI" ou "Monza AI"?
- [ ] O hex do azul claro Monza já existe em `cssVariables.js` / tailwind?

## Entrega em fases
1. Pontos de entrada: bloco da home abre a AI, ícones novos, AI e dicionário no Storage, fonte do Storage maior.
2. Start page com sugestões e troca de cores.
3. Versão mobile.

## Critério de pronto
- Bloco da home e item do Storage abrem a AI com o ícone novo. O dicionário continua acessível pelo Storage. O QuiG usa o ícone novo. Itens do Storage com tamanho uniforme.
- Ao abrir a AI aparece a start page com ícone, "Hello" e sugestões. Clicar numa sugestão preenche o input. Cores em azul claro. Versão mobile conforme o mockup.
- 2026-11-30: fases 1–3 implementadas com **ícone provisório** (`src/features/mistral/components/AiIcon.tsx`; trocar só esse arquivo quando o Joseph mandar o asset). Bloco "D" da home → AI (`HomeAiButton`); dicionário e AI no Storage; QuiG usa o ícone novo; um único dialog da AI montado no layout (`stores/mistralStore`). Storage: ícones `size-14` e labels `text-2xl` (mesmo tamanho do título "Storage"). Start page com "My AI", ícone, "Hello" (no mobile, "Hello, ask Monza anything") e 5 sugestões que preenchem o input. Laranja trocado pelo token `secondary-blue`. Falta comparar com os mockups do Joseph.
