# RFC 016 — Álbuns de música, My music e player

Status: Implementado (2026-12-09), testado deslogado e com dados semeados no Convex dev · Origem: vídeos do Joseph de 2026-12-03/04 ([parte 1](../transcripts/2026-12-04-music-album-part1-video.md), [parte 2](../transcripts/2026-12-04-music-album-part2-video.md)) · Substitui: RFC 012

## Pedido
- Criar álbum no Manza Studios, como o livro: capa, informações, loja (nome, link, preço), uma segunda capa para o pop-up e upload de MP3 (vira a lista de faixas).
- Card do álbum com botões; ao abrir, pop-up com **DL** (manda todas as faixas para o Filo), **RI** (readers information: gravadora, lançamento, produtores, compositores, idioma, público, gêneros) e **SH** (loja da banda).
- Em cada faixa: **P** (tocar), **D** (salvar essa faixa) e **S** (compartilhar).
- **My music** no Filo: capa do álbum, título, duração, play.
- **Player** num canto da tela: play/pause, anterior/próxima, escolher faixa, e a música continua enquanto a pessoa navega.
- Álbuns entram nos containers dos artigos (aba Music do pocket).

## Implementação
- Convex: `albums`, `albumTracks`, `savedTracks` (`convex/albums.ts`, `convex/myMusic.ts`). Mesmas regras dos livros: editor cria, autor/admin edita, soft delete, draft/published.
- MP3 no Cloudinary (pasta `monza-music`, `resource_type` video), assinado pela mesma rota de upload (`kind: 'audio'`). Limite de 50MB por arquivo, 100 faixas por álbum.
- Rotas: `/music`, `/music/new`, `/music/[id]` (link do S), `/music/[id]/edit`. "+" do QuiG: "Create music album" liberado.
- Pocket: aba Music habilitada; container `music` nos artigos; prateleira "Albums" na página Sound.
- "D"/"DL" salvam por referência em My music (até 500 faixas). "DL" não baixa arquivo para o computador.
- Player: `MusicPlayer` no layout raiz + store zustand (`musicPlayerStore`).

## Decisões
- 2026-12-09: "D"/"DL" = salvar em My music (o que o vídeo descreve), não baixar o arquivo. Download real do MP3 fica para conversa sobre direitos autorais.
- 2026-12-09: "S" copia "faixa — artista (álbum) link" para a área de transferência.
- 2026-12-09: o "E" (pin/save) do card não entrou: pin/save do Filo só conhece conteúdo do Payload. Fica para quando migrar.

## Perguntas abertas
- [ ] Custo de armazenamento/banda de MP3 no Cloudinary (plano atual).
- [ ] Direitos autorais do áudio enviado.
- [ ] Player no mobile: hoje é o mesmo cartão flutuante, sem layout próprio.
