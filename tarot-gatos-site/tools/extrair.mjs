// uso (dentro de tools/, depois de npm install): node extrair.mjs "<caminho do PDF>" ../data
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';
import { simNao } from './simnao.mjs';
import fs from 'fs'; import path from 'path';
const [,, pdfPath, outDir] = process.argv;
fs.mkdirSync(path.join(outDir,'img'),{recursive:true});
const doc = await pdfjs.getDocument({url: pdfPath, verbosity:0}).promise;
const squash = s => s.replace(/\s+/g,'').toLowerCase();
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const SUITS = {paus:'Paus',copas:'Copas',espadas:'Espadas',ouros:'Ouros'};
const SECTIONS = {'aimagem':'imagem','posiçãonormal':'@normal','posiçãoinvertida':'@invertida','geral':'geral','amorerelações':'amor','trabalhoedinheiro':'trabalho','espiritual':'espiritual','conselhodacarta':'conselho','pararefletir':'refletir'};

async function pageLines(n){
  const p = await doc.getPage(n); const tc = await p.getTextContent();
  const items = tc.items.filter(i=>i.str.trim() && i.transform[4] < 560 && !(i.transform[5] < 40 && /^\d+$/.test(i.str.trim())))
    .map(i=>({x:i.transform[4], y:i.transform[5], h:i.height, s:i.str}));
  items.sort((a,b)=> b.y-a.y || a.x-b.x);
  const lines=[];
  for (const it of items){ const l=lines.find(l=>Math.abs(l.y-it.y)<2.5); if(l){l.items.push(it);} else lines.push({y:it.y,x:it.x,h:it.h,items:[it]}); }
  for (const l of lines){ l.items.sort((a,b)=>a.x-b.x); l.x=l.items[0].x; l.h=Math.max(...l.items.map(i=>i.h)); l.text=l.items.map(i=>i.s).join(' ').replace(/\s+/g,' ').trim(); }
  return {p, lines};
}

const pages=[]; for (let n=1;n<=doc.numPages;n++) pages.push(await pageLines(n));
const isStart = pg => pg.lines.some(l=>l.y>770 && /^ARCANO/.test(squash(l.text).toUpperCase()));
const cards=[];
for (let i=0;i<pages.length;i++){
  if(!isStart(pages[i])) continue;
  const n=i+1, L=pages[i].lines;
  const head=squash(L.find(l=>l.y>770).text);
  const arcana = head.includes('maior')?'maior':'menor';
  const suitKey = Object.keys(SUITS).find(k=>head.endsWith(k));
  const name = L.find(l=>l.h>=20).text;
  const numLine = L.find(l=>l.y<740 && l.y>715 && l.x>240);
  const number = numLine.items[0].s.trim(); const en = numLine.items.slice(1).map(i=>i.s).join(' ').trim();
  const field = lab => { const k=L.findIndex(l=>l.items[0].s.trim()===lab); if(k<0) return ''; let t=L[k].items.slice(1).map(i=>i.s).join(' ');
    for(let j=k+1;j<L.length && L[j].x>300 && L[j].x<330;j++) t+=' '+L[j].text; return t.replace(/\s+/g,' ').trim(); };
  const yN=L.find(l=>squash(l.text)==='normal').y, yI=L.find(l=>squash(l.text)==='invertida').y;
  const simLine=L.findIndex(l=>/^Sim ou não\?/.test(l.text)); const yS=L[simLine].y;
  const pills=(a,b)=>L.filter(l=>l.y<a && l.y>b).flatMap(l=>l.items.map(i=>i.s.trim()));
  let simnao=L[simLine].text.replace(/^Sim ou não\?\s*/,''); for(let j=simLine+1;j<L.length && L[j].x>240 && L[j].h<10;j++) simnao+=' '+L[j].text;
  const card={ id:'', n:cards.length, arcana, suit: suitKey?SUITS[suitKey]:null, number, name, en,
    elemento:field('Elemento'), astrologia:field('Astrologia'), numerologia:field('Numerologia'),
    kw:{normal:pills(yN,yI), invertida:pills(yI,yS)}, simnao:simnao.replace(/\s+/g,' ').trim(), page:n,
    imagem:[], normal:{geral:[],amor:[],trabalho:[],espiritual:[]}, invertida:{geral:[],amor:[],trabalho:[],espiritual:[]}, conselho:[], refletir:[] };
  card.id = slug(card.en); card.sn = simNao(card);
  // corpo: da "A imagem" até o próximo início de carta / página de capítulo
  let pos=null, sec=null, started=false, prev=null;
  for (let j=i;j<pages.length;j++){
    if (j>i && (isStart(pages[j]) || pages[j].lines.some(l=>l.h>=18))) break;
    for (const l of pages[j].lines){
      const sq=squash(l.text);
      if (sq==='aimagem') started=true;
      if (!started) continue;
      if (SECTIONS[sq]){ const s=SECTIONS[sq]; if(s[0]==='@'){pos=s.slice(1);} else sec=s; prev=null; continue; }
      if (/^Que bom|^Consulta rápida/.test(l.text)) continue;
      let arr = sec==='imagem'?card.imagem : sec==='conselho'?card.conselho : sec==='refletir'?card.refletir : (pos&&sec?card[pos][sec]:null);
      if(!arr) continue;
      const newPara = !prev || prev.arr!==arr || (prev.page===j && prev.y-l.y>19) || (prev.page!==j && /[.!?:]$/.test(arr[arr.length-1]));
      if (newPara) arr.push(l.text); else { const last=arr[arr.length-1]; arr[arr.length-1] = /[A-Za-zÀ-ú]-$/.test(last) ? last+l.text : last+' '+l.text; }
      prev={arr,y:l.y,page:j};
    }
  }
  card.refletir = card.refletir.join(' ').split(/(?<=\?)\s+/).map(s=>s.trim()).filter(Boolean);
  // foto: maior imagem desenhada no topo da página inicial
  const ops = await pages[i].p.getOperatorList(); const names=[...new Set(ops.fnArray.map((f,k)=>f===pdfjs.OPS.paintImageXObject?ops.argsArray[k][0]:null).filter(Boolean))];
  const imgs = names.map(nm=>pages[i].p.objs.get(nm)).filter(o=>o.height>o.width*1.4 && o.width>500);
  let best=null;
  for (const o of imgs){ const ch=o.data.length/(o.width*o.height);
    const buf=await sharp(Buffer.from(o.data),{raw:{width:o.width,height:o.height,channels:ch}}).resize({width:420}).webp({quality:76}).toBuffer();
    if(!best||buf.length>best.length) best=buf; }
  if (best){ fs.writeFileSync(path.join(outDir,'img',card.id+'.webp'),best); card.img='img/'+card.id+'.webp'; }
  else console.error('sem imagem', card.name);
  cards.push(card);
}
fs.writeFileSync(path.join(outDir,'cartas.json'), JSON.stringify(cards));
console.log('cartas', cards.length);
for (const c of cards){ const miss=[]; for(const p of ['normal','invertida']) for(const s of ['geral','amor','trabalho','espiritual']) if(!c[p][s].length) miss.push(p+'.'+s);
  if(!c.imagem.length) miss.push('imagem'); if(!c.conselho.length) miss.push('conselho'); if(c.refletir.length<2) miss.push('refletir'); if(c.kw.normal.length<3||c.kw.invertida.length<3) miss.push('kw'); if(!c.img) miss.push('img');
  if(miss.length) console.log('FALTA', c.name, miss.join(',')); }
