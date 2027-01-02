import test from 'node:test';import assert from 'node:assert/strict';
import {confusionCounts,metricsFromCounts} from './benchmark.js';
test('fixed production NDWI threshold and common eligibility preserve explicit denominator',()=>{
 const r=confusionCounts({index:'NDWI',positiveBand:[.4,.1,.5,.1,.2,.2],negativeBand:[.1,.3,.1,.3,.2,.2],reference:[1,0,0,1,1,1],eligible:[1,1,1,1,0,1]});
 assert.deepEqual([r.tp,r.tn,r.fp,r.fn,r.excluded],[1,1,1,2,1]);assert.equal(r.eligible,5);assert.equal(r.precision,.5);assert.equal(r.recall,1/3);assert.equal(r.f1,.4);assert.equal(r.iou,.25);
});
test('NDVI uses fixed 0.3 cutoff, invalid denominator excluded and undefined scores null',()=>{
 const r=confusionCounts({index:'NDVI',positiveBand:[.69,.5,0],negativeBand:[.31,.5,0],reference:[0,0,1],eligible:[1,1,1]});assert.equal(r.fp,1);assert.equal(r.tn,1);assert.equal(r.excluded,1);assert.equal(r.recall,null);
 const all=metricsFromCounts({total:10,tp:0,tn:10,fp:0,fn:0,excluded:0});assert.equal(all.precision,null);assert.equal(all.f1,null);assert.equal(all.iou,null);
 assert.throws(()=>metricsFromCounts({total:11,tp:0,tn:10,fp:0,fn:0,excluded:0}));
});
import fs from 'node:fs';
test('checked actual pilot count totals, fixed denominators and mixed-case agreement',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('./benchmark-evidence.json',import.meta.url)));
 const [water,land]=evidence.pilots;
 const pooled=metricsFromCounts(water.cases[0].counts),parts=water.cases.slice(1).map(x=>metricsFromCounts(x.counts));
 for(const k of ['tp','tn','fp','fn','excluded','total'])assert.equal(parts.reduce((a,m)=>a+m[k],0),pooled[k]);
 assert.equal(pooled.eligible,773072);assert.ok(Math.abs(pooled.iou-.865338)<.000001);
 const ndvi=metricsFromCounts(land.cases[0].counts);
 assert.equal(ndvi.eligible,49883);assert.ok(Math.abs(ndvi.f1-.94231749)<1e-7);
 assert.equal(metricsFromCounts(land.cases[3].counts).recall,null);
});