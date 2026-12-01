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

### Ligar com um clique (Windows)

No **Menu Iniciar** há o atalho **Tarot dos Gatos** (com o ícone do gatinho). Ele liga o site
sem deixar janela aberta e abre **http://localhost:5178** no navegador. Se o site já estiver
ligado, só abre o navegador. Para deixar fixo no Iniciar: botão direito no atalho >
**Fixar em Iniciar** (o Windows não deixa um programa fazer isso sozinho).

Para desligar: atalho **Desligar Tarot dos Gatos** no Menu Iniciar (ou `atalho/desligar-tarot.cmd`).
O site também para quando o computador é desligado; é só clicar no atalho de novo.

| Arquivo | O que faz |
|---|---|
| `atalho/ligar-tarot.vbs` | testa a porta 5178; se não responde, roda `node server.mjs` oculto, espera ficar pronto e abre o navegador |
| `atalho/ligar-tarot.cmd` | o mesmo, para quem preferir dar duplo clique num `.cmd` |
| `atalho/desligar-tarot.cmd` | encerra o `node` que escuta na porta 5178 (não mexe em outro programa) |
| `atalho/criar-atalho.ps1` | cria os dois atalhos no Menu Iniciar e o ícone `tarot-gatos.ico` |

Se a pasta do site mudar de lugar, recrie os atalhos:

```sh
powershell -ExecutionPolicy Bypass -File atalho/criar-atalho.ps1
```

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

## Ordem das cartas

No menu do topo, **Ordem das cartas** (`ordem.html`) explica como ler a tiragem: a regra geral
(na ordem em que saíram, a 1ª primeiro), 1 carta, 3 cartas, tiragens de 6 e 7 cartas e a Cruz Celta
(10), com o nome e o peso de cada posição, e como somar cartas boas, pesadas e ambíguas e as invertidas.

## Estrutura

| Arquivo | O que é |
|---|---|
| `index.html`, `style.css`, `app.js` | a página (busca, filtros e cartão da carta) |
| `ordem.html` | página "Ordem das cartas" (como ler cada posição da tiragem) |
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
