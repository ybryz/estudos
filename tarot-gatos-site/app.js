'use strict';

const AREAS = { geral: 'Geral', amor: 'Amor e relações', trabalho: 'Trabalho e dinheiro', espiritual: 'Espiritual' };
const POS = { normal: 'Normal', invertida: 'Invertida' };
const SN = { sim: 'Sim', nao: 'Não', talvez: 'Talvez' };

// Palavras que viram filtro em vez de termo de busca ("amor invertida" = área amor, posição invertida)
const AREA_WORDS = {
  amor: 'amor', amores: 'amor', relacao: 'amor', relacoes: 'amor', relacionamento: 'amor', relacionamentos: 'amor',
  trabalho: 'trabalho', dinheiro: 'trabalho', carreira: 'trabalho', financas: 'trabalho', emprego: 'trabalho',
  espiritual: 'espiritual', espiritualidade: 'espiritual',
  conselho: 'conselho',
};
const POS_WORDS = { invertida: 'invertida', invertido: 'invertida', invertidas: 'invertida', reversed: 'invertida', normal: 'normal', upright: 'normal' };

const $ = (s) => document.querySelector(s);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const state = { q: '', suit: '', area: '', pos: '' };
let cards = [];

function index(c) {
  const f = {
    nome: norm([c.name, c.en, c.number, c.suit || 'arcano maior', c.arcana === 'maior' ? 'arcanos maiores' : 'arcanos menores'].join(' | ')),
    kw: { normal: norm(c.kw.normal.join(' | ')), invertida: norm(c.kw.invertida.join(' | ')) },
    text: {},
    conselho: norm(c.conselho.join(' ')),
    extra: norm([c.imagem.join(' '), c.simnao, c.refletir.join(' '), c.elemento, c.astrologia, c.numerologia].join(' | ')),
  };
  for (const p of Object.keys(POS)) for (const a of Object.keys(AREAS)) f.text[p + '.' + a] = norm(c[p][a].join(' '));
  c._f = f;
}

function parse(q) {
  const terms = [];
  let area = '';
  let pos = '';
  for (const raw of norm(q).split(/\s+/).filter(Boolean)) {
    if (AREA_WORDS[raw] && !area) area = AREA_WORDS[raw];
    else if (POS_WORDS[raw] && !pos) pos = POS_WORDS[raw];
    else if (raw.length > 1 || /\d/.test(raw)) terms.push(raw);
  }
  return { terms, area, pos, facetWords: norm(q).split(/\s+/).filter((w) => AREA_WORDS[w] || POS_WORDS[w]) };
}

// Campos onde procurar, respeitando tema e posição. Cada campo: [rótulo, texto, peso, origem p/ trecho]
function fields(c, area, pos) {
  const f = c._f;
  const ps = pos ? [pos] : ['normal', 'invertida'];
  const out = [];
  if (!area || area === 'nome') out.push(['nome', f.nome, 100]);
  if (area === 'nome') return out;
  if (!area || area === 'kw') for (const p of ps) out.push(['kw.' + p, f.kw[p], 40]);
  if (area === 'kw') return out;
  if (area === 'conselho') return [['conselho', f.conselho, 10]];
  const as = area ? [area] : Object.keys(AREAS);
  for (const p of ps) for (const a of as) out.push([p + '.' + a, f.text[p + '.' + a], 4]);
  if (!area) {
    if (!pos) out.push(['conselho', f.conselho, 3], ['extra', f.extra, 1]);
  }
  return out;
}

function count(hay, t) {
  let n = 0;
  let i = hay.indexOf(t);
  while (i !== -1 && n < 20) { n++; i = hay.indexOf(t, i + t.length); }
  return n;
}

function search() {
  const p = parse(state.q);
  const area = state.area || p.area;
  const pos = state.pos || p.pos;
  const res = [];
  for (const c of cards) {
    if (state.suit === 'maior' ? c.arcana !== 'maior' : state.suit && c.suit !== state.suit) continue;
    const fs = fields(c, area, pos);
    let score = 0;
    let hit = null;
    let ok = true;
    for (const t of p.terms) {
      let ts = 0;
      for (const [label, hay, w] of fs) {
        const n = count(hay, t);
        if (n) { ts += w * (1 + Math.min(n, 5) / 5); if (!hit && label !== 'nome') hit = { label, t }; }
      }
      if (!ts) { ok = false; break; }
      score += ts;
    }
    if (!ok) continue;
    // Só filtros (ex.: "amor"): sobe quem tem a palavra no nome ou nas palavras-chave
    if (!p.terms.length) for (const w of p.facetWords) score += count(c._f.nome, w) * 50 + count(c._f.kw.normal + c._f.kw.invertida, w) * 20;
    res.push({ c, score, hit });
  }
  if (p.terms.length || p.facetWords.length) res.sort((a, b) => b.score - a.score || a.c.n - b.c.n);
  return { res, area, pos, terms: p.terms };
}

function highlight(text, terms) {
  let html = esc(text);
  if (!terms.length) return html;
  // casa ignorando acento: monta mapa índice-normalizado -> índice-original
  const n = norm(text);
  const marks = [];
  for (const t of terms) {
    let i = n.indexOf(t);
    while (i !== -1) { marks.push([i, i + t.length]); i = n.indexOf(t, i + t.length); }
  }
  if (!marks.length) return html;
  marks.sort((a, b) => a[0] - b[0]);
  let out = '';
  let last = 0;
  for (const [s, e] of marks) {
    if (s < last) continue;
    out += esc(text.slice(last, s)) + '<mark>' + esc(text.slice(s, e)) + '</mark>';
    last = e;
  }
  return out + esc(text.slice(last));
}

function sourceText(c, label) {
  if (label.startsWith('kw.')) return null;
  if (label === 'conselho') return c.conselho.join(' ');
  if (label === 'extra') return [c.imagem.join(' '), c.simnao, c.refletir.join(' ')].join(' ');
  const [p, a] = label.split('.');
  return c[p][a].join(' ');
}

function labelOf(label) {
  if (label === 'conselho') return 'Conselho';
  if (label === 'extra') return 'Imagem / reflexão';
  const [p, a] = label.split('.');
  return (a ? AREAS[a] : 'Palavras-chave') + ' · ' + POS[p].toLowerCase();
}

function snippet(c, hit, area, pos, terms) {
  let label = hit && hit.label;
  if (!label || label.startsWith('kw.')) {
    if (area === 'nome' || area === 'kw' || (!area && !pos)) return '';
    label = area === 'conselho' ? 'conselho' : (pos || 'normal') + '.' + (area || 'geral');
  }
  const text = sourceText(c, label);
  if (!text) return '';
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const t = hit && !hit.label.startsWith('kw.') ? hit.t : null;
  let s = t ? sentences.find((x) => norm(x).includes(t)) : sentences[0];
  s = (s || sentences[0]).trim();
  if (s.length > 220) s = s.slice(0, 217).replace(/\s\S*$/, '') + '…';
  return `<p class="snip"><span class="src">${labelOf(label)}</span>${highlight(s, terms)}</p>`;
}

// Selo Sim/Não/Talvez. No card: a resposta da posição pedida; sem filtro, a invertida só aparece se mudar.
function snBadge(v, label) {
  return `<span class="sn sn-${v}">${label ? `<small>${label}</small> ` : ''}${SN[v]}</span>`;
}

function snTile(c, pos) {
  if (pos) return `<p class="sn-row">${snBadge(c.sn[pos], pos === 'invertida' ? 'Invertida' : '')}</p>`;
  const inv = c.sn.invertida !== c.sn.normal ? snBadge(c.sn.invertida, 'Invertida') : '';
  return `<p class="sn-row">${snBadge(c.sn.normal, inv ? 'Normal' : '')}${inv}</p>`;
}

function kwChips(list, terms, cls) {
  return list.map((k) => `<li class="${cls}">${highlight(k, terms)}</li>`).join('');
}

function render() {
  const { res, area, pos, terms } = search();
  const grid = $('#grid');
  const bits = [];
  if (area) bits.push($('#area').querySelector(`option[value="${area}"]`).textContent.toLowerCase());
  if (pos) bits.push('posição ' + pos);
  $('#status').textContent = `${res.length} ${res.length === 1 ? 'carta' : 'cartas'}` + (bits.length ? ` · ${bits.join(' · ')}` : '');
  if (!res.length) {
    grid.innerHTML = `<li class="empty">Nenhuma carta encontrada.<br><small>Tente outra palavra, tire um filtro ou busque pelo nome em inglês.</small></li>`;
    return;
  }
  const showKw = pos ? [pos] : ['normal', 'invertida'];
  grid.innerHTML = res.map(({ c, hit }) => `
    <li class="tile">
      <a href="#${c.id}" class="tile-link" aria-label="${esc(c.name)}">
        <img src="data/${c.img}" alt="" loading="lazy" width="420" height="721" class="${pos === 'invertida' ? 'flip' : ''}">
        <div class="tile-body">
          <p class="meta">${c.arcana === 'maior' ? 'Arcano Maior · ' + esc(c.number) : esc(c.suit)}</p>
          <h2>${highlight(c.name, terms)}</h2>
          <p class="en">${highlight(c.en, terms)}</p>
          ${snTile(c, pos)}
          ${showKw.map((p) => `<ul class="kw" aria-label="${POS[p]}"><li class="tag ${p}">${POS[p]}</li>${kwChips(c.kw[p].slice(0, 4), terms, '')}</ul>`).join('')}
          ${snippet(c, hit, area, pos, terms)}
        </div>
      </a>
    </li>`).join('');
}

function section(title, paras, terms) {
  return `<h4>${title}</h4>` + paras.map((p) => `<p>${highlight(p, terms)}</p>`).join('');
}

function openCard(id) {
  const i = cards.findIndex((c) => c.id === id);
  const dlg = $('#detail');
  if (i < 0) { if (dlg.open) dlg.close(); return; }
  const c = cards[i];
  const { terms, pos: qpos } = search();
  const prev = cards[(i + 77) % 78];
  const next = cards[(i + 1) % 78];
  const startPos = state.pos || qpos || 'normal';
  const posBlock = (p) => `
    <section class="pos-panel" data-panel="${p}" ${p === startPos ? '' : 'hidden'}>
      <ul class="kw big">${kwChips(c.kw[p], terms, '')}</ul>
      ${Object.entries(AREAS).map(([a, t]) => section(t, c[p][a], terms)).join('')}
    </section>`;
  $('#d-body').innerHTML = `
    <div class="d-bar">
      <a class="nav" href="#${prev.id}" aria-label="Anterior: ${esc(prev.name)}">‹ <span>${esc(prev.name)}</span></a>
      <button class="close" type="button" aria-label="Fechar">×</button>
      <a class="nav" href="#${next.id}" aria-label="Próxima: ${esc(next.name)}"><span>${esc(next.name)}</span> ›</a>
    </div>
    <div class="d-grid">
      <figure class="d-photo">
        <img src="data/${c.img}" alt="Foto da carta ${esc(c.name)} (${esc(c.en)})" width="420" height="721" class="${startPos === 'invertida' ? 'flip' : ''}">
      </figure>
      <div class="d-head">
        <p class="meta">${c.arcana === 'maior' ? 'Arcano Maior' : 'Arcano Menor · ' + esc(c.suit)} · ${esc(c.number)}</p>
        <h2 id="d-name">${esc(c.name)}</h2>
        <p class="en">${esc(c.en)}</p>
        <dl class="corr">
          <div><dt>Elemento</dt><dd>${esc(c.elemento)}</dd></div>
          <div><dt>Astrologia</dt><dd>${esc(c.astrologia)}</dd></div>
          <div><dt>Numerologia</dt><dd>${esc(c.numerologia)}</dd></div>
        </dl>
        <div class="yesno">
          <p class="sn-row">${snBadge(c.sn.normal, 'Normal')}${snBadge(c.sn.invertida, 'Invertida')}</p>
          <p><strong>Sim ou não?</strong> ${highlight(c.simnao, terms)}</p>
          <p class="sn-note">${c.sn.invertida === c.sn.normal ? 'Invertida, a resposta não muda. ' : ''}O guia só traz a resposta da posição normal; a da invertida segue a tabela padrão de tarô.</p>
        </div>
      </div>
    </div>
    <div class="seg d-tabs" role="tablist">
      <button role="tab" data-tab="normal" class="${startPos === 'normal' ? 'on' : ''}">Posição normal</button>
      <button role="tab" data-tab="invertida" class="${startPos === 'invertida' ? 'on' : ''}">Posição invertida</button>
    </div>
    ${posBlock('normal')}${posBlock('invertida')}
    <aside class="advice">
      <h3>Conselho da carta</h3>
      ${c.conselho.map((p) => `<p>${highlight(p, terms)}</p>`).join('')}
    </aside>
    <details class="more">
      <summary>A imagem</summary>
      ${c.imagem.map((p) => `<p>${highlight(p, terms)}</p>`).join('')}
    </details>
    <details class="more" open>
      <summary>Para refletir</summary>
      <ul class="questions">${c.refletir.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
    </details>
    <p class="src-page">Página ${c.page} do guia</p>`;
  document.title = `${c.name} · Tarot dos Gatos`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  $('#d-body').scrollTop = 0;
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) openCard(id);
  else {
    if ($('#detail').open) $('#detail').close();
    document.title = 'Tarot dos Gatos';
  }
}

function closeDetail() {
  history.pushState('', '', location.pathname + location.search);
  route();
}

function bind() {
  let timer;
  const q = $('#q');
  q.addEventListener('input', () => {
    clearTimeout(timer);
    $('#clear').hidden = !q.value;
    timer = setTimeout(() => { state.q = q.value; render(); }, 120);
  });
  $('#clear').addEventListener('click', () => { q.value = ''; state.q = ''; $('#clear').hidden = true; render(); q.focus(); });
  $('#suits').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.suit = b.dataset.suit;
    for (const x of $('#suits').children) x.classList.toggle('on', x === b);
    render();
  });
  $('#pos').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.pos = b.dataset.pos;
    for (const x of $('#pos').children) x.classList.toggle('on', x === b);
    render();
  });
  $('#area').addEventListener('change', (e) => { state.area = e.target.value; render(); });

  const dlg = $('#detail');
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('.close')) closeDetail();
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      for (const b of dlg.querySelectorAll('[data-tab]')) b.classList.toggle('on', b === tab);
      for (const s of dlg.querySelectorAll('[data-panel]')) s.hidden = s.dataset.panel !== tab.dataset.tab;
      dlg.querySelector('.d-photo img').classList.toggle('flip', tab.dataset.tab === 'invertida');
    }
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeDetail(); });
  document.addEventListener('keydown', (e) => {
    if (!dlg.open) {
      if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
      return;
    }
    if (e.key === 'ArrowRight') dlg.querySelector('.nav:last-child').click();
    if (e.key === 'ArrowLeft') dlg.querySelector('.nav:first-child').click();
  });
  window.addEventListener('hashchange', route);
}

async function main() {
  try {
    const r = await fetch('data/cartas.json');
    cards = await r.json();
  } catch {
    $('#status').innerHTML = 'Não consegui carregar <code>data/cartas.json</code>. Abra o site pelo servidor: <code>node server.mjs</code>.';
    return;
  }
  cards.forEach(index);
  const params = new URLSearchParams(location.search);
  if (params.get('q')) { $('#q').value = params.get('q'); state.q = params.get('q'); $('#clear').hidden = false; }
  bind();
  render();
  route();
}

main();
