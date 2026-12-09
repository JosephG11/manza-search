# RFC 012 — Álbuns de música (music)

Status: Substituída pela RFC 016 · Prioridade: P3 (próxima semana) · Origem: reunião com Joseph em 2026-11-20 · Depende de: RFC 008

## Contexto
Terceira opção do botão "+". Joseph pediu para "deixar espaço" agora e detalhar na semana seguinte.

## Proposta (inicial)
- Álbum = **capa (cover photo)** + lista de faixas **MP3** dentro.
- Álbum criado vai para a biblioteca `music`; seções de música (ex.: página Sound) puxam dessa biblioteca.
- Reservar a opção no menu do "+" e o tipo no modelo de `contentLinks` (RFC 008) desde já.

## Riscos
- Armazenamento e banda de MP3 (Cloudinary? Convex storage?). Custo.
- Direitos autorais do áudio enviado.

## Perguntas abertas
- [ ] Onde guardar os arquivos de áudio?
- [ ] Player: onde toca, continua tocando ao navegar?
- [ ] Metadados: artista, ano, gênero?

## Critério de pronto
A definir na próxima reunião.

## Decisões
- 2026-11-30: **pós-lançamento** (depois de 2027-01-15). Agora só reservar a opção no "+" (desabilitada) e o tipo `music` no modelo. Arquivos, quando entrar, no Cloudinary.
