// Sim / Não / Talvez de cada carta.
// - Posição normal: vem do próprio guia (a frase "Sim ou não?" de cada carta começa com Sim, Não ou Talvez).
// - Posição invertida: o guia não traz. Usamos a tabela padrão de tarô: a invertida enfraquece ou
//   bloqueia a resposta (Sim vira Não, ou Talvez quando o sentido invertido é só atraso), e as cartas
//   difíceis cujo sentido invertido é alívio ou recuperação (Diabo, Cinco de Copas, Oito de Espadas…)
//   melhoram. A escolha de cada carta segue as palavras-chave invertidas do próprio guia.

const INVERTIDA = {
  // Arcanos Maiores
  'the-fool': 'nao', 'the-magician': 'nao', 'the-high-priestess': 'nao', 'the-empress': 'nao',
  'the-emperor': 'nao', 'the-hierophant': 'nao', 'the-lovers': 'nao', 'the-chariot': 'nao',
  'strength': 'nao', 'the-hermit': 'nao', 'wheel-of-fortune': 'nao', 'justice': 'nao',
  'the-hanged-man': 'nao', 'death': 'nao', 'temperance': 'nao', 'the-devil': 'sim',
  'the-tower': 'talvez', 'the-star': 'talvez', 'the-moon': 'sim', 'the-sun': 'talvez',
  'judgement': 'nao', 'the-world': 'talvez',
  // Paus
  'ace-of-wands': 'nao', 'two-of-wands': 'nao', 'three-of-wands': 'talvez', 'four-of-wands': 'talvez',
  'five-of-wands': 'sim', 'six-of-wands': 'nao', 'seven-of-wands': 'nao', 'eight-of-wands': 'talvez',
  'nine-of-wands': 'nao', 'ten-of-wands': 'talvez', 'page-of-wands': 'talvez', 'knight-of-wands': 'nao',
  'queen-of-wands': 'nao', 'king-of-wands': 'nao',
  // Copas
  'ace-of-cups': 'nao', 'two-of-cups': 'nao', 'three-of-cups': 'nao', 'four-of-cups': 'sim',
  'five-of-cups': 'sim', 'six-of-cups': 'talvez', 'seven-of-cups': 'sim', 'eight-of-cups': 'talvez',
  'nine-of-cups': 'nao', 'ten-of-cups': 'nao', 'page-of-cups': 'nao', 'knight-of-cups': 'nao',
  'queen-of-cups': 'nao', 'king-of-cups': 'nao',
  // Espadas
  'ace-of-swords': 'nao', 'two-of-swords': 'talvez', 'three-of-swords': 'talvez', 'four-of-swords': 'talvez',
  'five-of-swords': 'talvez', 'six-of-swords': 'talvez', 'seven-of-swords': 'talvez', 'eight-of-swords': 'sim',
  'nine-of-swords': 'talvez', 'ten-of-swords': 'talvez', 'page-of-swords': 'nao', 'knight-of-swords': 'nao',
  'queen-of-swords': 'nao', 'king-of-swords': 'nao',
  // Ouros
  'ace-of-pentacles': 'nao', 'two-of-pentacles': 'nao', 'three-of-pentacles': 'nao', 'four-of-pentacles': 'nao',
  'five-of-pentacles': 'sim', 'six-of-pentacles': 'nao', 'seven-of-pentacles': 'nao', 'eight-of-pentacles': 'nao',
  'nine-of-pentacles': 'nao', 'ten-of-pentacles': 'nao', 'page-of-pentacles': 'talvez', 'knight-of-pentacles': 'nao',
  'queen-of-pentacles': 'nao', 'king-of-pentacles': 'nao',
};

const FROM_TEXT = { sim: 'sim', 'não': 'nao', talvez: 'talvez' };

// Devolve { normal, invertida } com 'sim' | 'nao' | 'talvez'. Falha alto se faltar alguma carta.
export function simNao(card) {
  const m = card.simnao.match(/^(Sim|Não|Talvez)\b/i);
  if (!m) throw new Error(`"Sim ou não?" de ${card.id} não começa com Sim, Não ou Talvez: ${card.simnao}`);
  const invertida = INVERTIDA[card.id];
  if (!invertida) throw new Error(`Falta o sim/não invertido de ${card.id} em tools/simnao.mjs`);
  return { normal: FROM_TEXT[m[1].toLowerCase()], invertida };
}

// Uso direto (sem o PDF): node simnao.mjs ../data/cartas.json  → grava o campo "sn" em cada carta
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const fs = await import('node:fs');
  const file = process.argv[2];
  const cards = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (cards.length !== 78) throw new Error(`esperava 78 cartas, achei ${cards.length}`);
  for (const c of cards) c.sn = simNao(c);
  fs.writeFileSync(file, JSON.stringify(cards));
  const tally = (p) => cards.reduce((t, c) => ((t[c.sn[p]] = (t[c.sn[p]] || 0) + 1), t), {});
  console.log('normal', tally('normal'), 'invertida', tally('invertida'),
    'mudam na invertida:', cards.filter((c) => c.sn.normal !== c.sn.invertida).length);
}
