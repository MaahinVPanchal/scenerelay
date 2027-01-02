// Fixed spectral threshold pilot metrics; reference semantics must be documented separately.
import {INDEX_DEFS} from './core.js';
export function confusionCounts({positiveBand,negativeBand,reference,eligible,index}){
 const n=reference.length;
 if(!INDEX_DEFS[index]||!n||positiveBand.length!==n||negativeBand.length!==n||eligible.length!==n)throw Error('Mismatched benchmark arrays or index');
 const t=INDEX_DEFS[index].cutoff;let tp=0,tn=0,fp=0,fn=0,excluded=0,invalid=0;
 for(let i=0;i<n;i++){
  if(![0,1].includes(eligible[i]))throw Error('Invalid binary eligibility');
  if(!eligible[i]){excluded++;continue}
  if(![0,1].includes(reference[i]))throw Error('Reference must be binary on eligible pixels');
  const a=positiveBand[i],b=negativeBand[i],den=a+b;
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||den<=0){invalid++;continue}
  const pred=(a-b)/den>t,truth=reference[i]===1;
  if(pred&&truth)tp++;else if(pred)fp++;else if(truth)fn++;else tn++;
 }
 return metricsFromCounts({total:n,tp,tn,fp,fn,excluded:excluded+invalid});
}
export function metricsFromCounts({total,tp,tn,fp,fn,excluded}){
 if(![total,tp,tn,fp,fn,excluded].every(v=>Number.isSafeInteger(v)&&v>=0)||total===0||tp+tn+fp+fn+excluded!==total)throw Error('Invalid confusion counts or denominator');
 const n=tp+tn+fp+fn;const ratio=(a,b)=>b?a/b:null;
 return {total,eligible:n,excluded,tp,tn,fp,fn,referencePositive:tp+fn,referenceNegative:tn+fp,
  precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn),iou:ratio(tp,tp+fp+fn),accuracy:ratio(tp+tn,n)};
}
const pct=x=>x===null?'Not defined':(100*x).toFixed(2)+'%';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
export function renderBenchmark(target,documented){
 const root=el('div');root.className='earth-benchmark-results';
 for(const p of documented.pilots){
  const article=el('article');article.className='earth-benchmark-case';
  article.append(el('h3',p.title),el('p',p.reference),el('p',p.method),el('p',p.limitations));
  const table=el('table'),head=el('thead'),tr=el('tr');
  for(const c of ['Case / index','Eligible / total','TP','TN','FP','FN','Precision','Recall','F1','IoU'])tr.append(el('th',c));head.append(tr);table.append(head);
  const tbody=el('tbody');for(const c of p.cases){const m=metricsFromCounts(c.counts),row=el('tr');for(const v of [c.title,m.eligible.toLocaleString('en-US')+' / '+m.total.toLocaleString('en-US'),m.tp,m.tn,m.fp,m.fn,pct(m.precision),pct(m.recall),pct(m.f1),pct(m.iou)])row.append(el('td',String(v)));tbody.append(row)}table.append(tbody);
  const scroll=el('div');scroll.className='earth-benchmark-scroll';scroll.append(table);article.append(scroll);
  for(const s of p.sources){const url=new URL(s.url);if(url.protocol!=='https:')throw Error('Untrusted benchmark source scheme');const a=el('a',s.label);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';article.append(a,el('br'))}
  root.append(article)
 }
 target.replaceChildren(root)
}