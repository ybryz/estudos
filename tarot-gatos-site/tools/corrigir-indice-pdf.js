// Corrige os destinos do índice lateral (marcadores/outline) do PDF do Tarot dos Gatos.
//
// Problema: os marcadores usavam /XYZ <left> <top> 0 (ex.: cartas com left≈244, top≈769),
// então o visualizador abria a página rolada para a direita e para baixo, cortando o topo.
// Correção: todo marcador passa a apontar para [página /Fit] (página inteira, desde o topo);
// links internos /XYZ (se houver) recebem o mesmo tratamento, e o PDF abre na página 1 em /Fit.
// O original não é alterado: é gerada uma cópia "(corrigido)".
//
// Uso:  node corrigir-indice-pdf.js "<entrada.pdf>" ["<saida.pdf>"]
// Requer: npm i pdf-lib@1.17.1
const fs = require('fs');
const path = require('path');
const { PDFDocument, PDFName, PDFArray, PDFDict, PDFRef } = require('pdf-lib');

async function main() {
  const entrada = process.argv[2];
  if (!entrada) { console.error('Uso: node corrigir-indice-pdf.js <entrada.pdf> [saida.pdf]'); process.exit(1); }
  const saida = process.argv[3] ||
    path.join(path.dirname(entrada), path.basename(entrada, '.pdf') + ' (corrigido).pdf');
  if (path.resolve(saida) === path.resolve(entrada)) throw new Error('A saída não pode sobrescrever o original.');

  const doc = await PDFDocument.load(fs.readFileSync(entrada), { updateMetadata: false });
  const ctx = doc.context;
  const N = (s) => PDFName.of(s);
  const paginas = doc.getPages();
  const indicePorRef = new Map(paginas.map((p, i) => [p.ref.toString(), i + 1]));

  // Recebe um destino (array) e devolve [pageRef /Fit]; null se não for destino de página.
  const paraFit = (dest) => {
    const arr = ctx.lookup(dest);
    if (!(arr instanceof PDFArray) || arr.size() < 2) return null;
    const pg = arr.get(0);
    if (!(pg instanceof PDFRef) || !indicePorRef.has(pg.toString())) return null;
    return ctx.obj([pg, N('Fit')]);
  };

  // 1) Marcadores (outline)
  let marcadores = 0, semDestino = [];
  const raiz = ctx.lookup(doc.catalog.get(N('Outlines')));
  const percorrer = (ref) => {
    while (ref) {
      const item = ctx.lookup(ref);
      const titulo = item.get(N('Title'));
      const nome = titulo && titulo.decodeText ? titulo.decodeText() : String(titulo);
      let novo = null;
      if (item.get(N('Dest'))) {
        novo = paraFit(item.get(N('Dest')));
        if (novo) item.set(N('Dest'), novo);
      } else if (item.get(N('A'))) {
        const acao = ctx.lookup(item.get(N('A')));
        if (acao instanceof PDFDict && String(acao.get(N('S'))) === '/GoTo') {
          novo = paraFit(acao.get(N('D')));
          if (novo) acao.set(N('D'), novo);
        }
      }
      novo ? marcadores++ : semDestino.push(nome);
      if (item.get(N('First'))) percorrer(item.get(N('First')));
      ref = item.get(N('Next'));
    }
  };
  if (raiz) percorrer(raiz.get(N('First')));

  // 2) Links internos nas páginas (ex.: sumário clicável), se existirem
  let links = 0;
  for (const p of paginas) {
    const annots = p.node.Annots();
    if (!annots) continue;
    for (let i = 0; i < annots.size(); i++) {
      const a = ctx.lookup(annots.get(i));
      if (!(a instanceof PDFDict) || String(a.get(N('Subtype'))) !== '/Link') continue;
      if (a.get(N('Dest'))) {
        const novo = paraFit(a.get(N('Dest')));
        if (novo) { a.set(N('Dest'), novo); links++; }
      } else if (a.get(N('A'))) {
        const acao = ctx.lookup(a.get(N('A')));
        if (acao instanceof PDFDict && String(acao.get(N('S'))) === '/GoTo') {
          const novo = paraFit(acao.get(N('D')));
          if (novo) { acao.set(N('D'), novo); links++; }
        }
      }
    }
  }

  // 3) Abertura: página 1 inteira, com o índice lateral visível
  doc.catalog.set(N('OpenAction'), ctx.obj([paginas[0].ref, N('Fit')]));
  doc.catalog.set(N('PageMode'), N('UseOutlines'));

  fs.writeFileSync(saida, await doc.save({ updateFieldAppearances: false }));
  console.log(`Páginas: ${paginas.length}`);
  console.log(`Marcadores corrigidos para /Fit: ${marcadores}`);
  if (semDestino.length) console.log(`Marcadores sem destino de página (não alterados): ${semDestino.join(', ')}`);
  console.log(`Links internos corrigidos: ${links}`);
  console.log(`Cópia gerada: ${saida}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
