# Tarot dos Gatos — busca local

Site local (HTML/CSS/JS puro, sem backend externo) para pesquisar as 78 cartas do guia
*Tarot dos Gatos — Guia Completo*: foto da carta, palavras-chave, significados na posição
normal e invertida (geral, amor, trabalho e dinheiro, espiritual), conselho, sim ou não e
perguntas para refletir.

## Como abrir

Precisa só do Node (qualquer versão recente). Dentro desta pasta:

```sh
node server.mjs
```

Depois abra **http://localhost:5178**. Para usar outra porta: `node server.mjs 8080`.

> Abrir o `index.html` direto (duplo clique) não funciona, porque o navegador bloqueia a
> leitura do `data/cartas.json` por `file://`. Use o servidor acima.

## Como buscar

- **Nome** em português ou inglês: `Louco`, `The Moon`, `três de copas`.
- **Palavra-chave ou assunto**: `ciúme`, `recomeço`, `ansiedade`.
- **Tema e posição pela própria busca**: `amor`, `trabalho`, `espiritual`, `invertida`,
  `amor invertida`, `ciúme amor`. Essas palavras viram filtro e o resultado mostra o trecho
  daquela área.
- **Filtros**: naipe/arcano (Maiores, Paus, Copas, Espadas, Ouros), tema e posição.
- Clique numa carta para ver tudo. Setas ← → passam de carta, `Esc` fecha, `/` foca a busca.
  Cada carta tem link próprio (ex.: `http://localhost:5178/#the-fool`).

## Estrutura

| Arquivo | O que é |
|---|---|
| `index.html`, `style.css`, `app.js` | a página (busca, filtros e cartão da carta) |
| `server.mjs` | servidor estático de um arquivo, sem dependências |
| `data/cartas.json` | as 78 cartas extraídas do PDF |
| `data/img/*.webp` | foto de cada carta (420 px, ~30 KB cada) |
| `tools/extrair.mjs` | script que gerou o JSON e as imagens a partir do PDF |
| `tools/simnao.mjs` | Sim / Não / Talvez de cada carta (normal e invertida) |

## Gerar os dados de novo (só se o PDF mudar)

O PDF não fica no repositório. Com ele em mãos:

```sh
cd tools
npm install
node extrair.mjs "C:/caminho/Tarot dos Gatos - Guia Completo.pdf" ../data
```

O script usa `pdfjs-dist` para ler o texto com posição (assim separa as palavras-chave de
cada posição) e as imagens de cada página, e `sharp` para salvar as fotos em WebP.

## Sim, não ou talvez

Cada carta mostra um selo **Sim**, **Não** ou **Talvez** no card e no detalhe (campo `sn` do
`data/cartas.json`, com `normal` e `invertida`).

- **Posição normal:** vem do próprio guia, da frase "Sim ou não?" de cada carta.
- **Posição invertida:** o guia não traz essa resposta, então segue a tabela padrão de tarô
  (a invertida enfraquece ou trava a resposta; cartas difíceis cujo sentido invertido é alívio,
  como o Diabo ou o Cinco de Copas, melhoram). A tabela fica em `tools/simnao.mjs`.
- No card, sem filtro de posição, a invertida aparece só quando muda a resposta. Com o filtro
  **Invertida**, o card mostra a resposta invertida.

Para regravar só esse campo, sem o PDF: `node tools/simnao.mjs data/cartas.json`.
