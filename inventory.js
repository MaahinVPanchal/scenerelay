import inventory from "./observation-inventory.json" with {type:"json"};
const records=inventory.records.map(r=>Object.freeze({...r}));
export const SNAPSHOT_PLACE=inventory.place;
let currentOffer=null,planDraft=null,planReceipt=null,version=0;
const clone=x=>structuredClone(x);
const emit=()=>{if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("scene-plan-changed"))};
export function snapshotInventory(){return clone(inventory)}
export function snapshotQuestion(text){
 if(typeof text!=="string"||!/\bahmedabad\b/i.test(text)||!/satellite|observation|scenes?|cloud|sentinel|landsat/i.test(text))return false;
 if(/\blive\b|\breal[- ]time\b|\bnew\s+(?:search|query)\b|\bjan(?:uary)?\b|\bfeb(?:ruary)?\b|\bmarch\b|\bapr(?:il)?\b|\bmay\s+\d{1,4}\b|\bjune\b|\bjuly\b|\baug(?:ust)?\b|\bsep(?:tember)?\b|\boct(?:ober)?\b|\bnov(?:ember)?\b|\b202[0-57-9]\b|\bform\b/i.test(text))return false;
 return true;
}
export function thresholdFromText(text){
 if(/cloud[- ]free|zero\s+cloud|\b0%\s*cloud/i.test(text))return {maxCloudCover:0,strict:false};
 const m=String(text).match(/(?:under|below|less than|at most|maximum|max(?:imum)?\s+cloud(?:\s+cover)?|up to|<=|<)\s*(\d+(?:\.\d+)?)\s*%/i);
 if(m){const max=Number(m[1]);if(max>=0&&max<=100)return {maxCloudCover:max,strict:/^(under|below|less than|<\s*\d)/i.test(m[0])}}
 return {};
}
export function querySnapshot(filters={}){
 const max=filters.maxCloudCover;
 if(max!==undefined&&(!Number.isFinite(max)||max<0||max>100))throw Error("Cloud threshold must be 0–100%.");
 const strict=filters.strict===true,has=max!==undefined;
 const selected=records.filter(r=>!has||(r.sceneCloudPercent!==null&&(strict?r.sceneCloudPercent<max:r.sceneCloudPercent<=max)));
 return {place:inventory.place,period:inventory.period,sourceSnapshot:true,catalogCount:records.length,filters:{maxCloudCover:has?max:null,strict},matchedCount:selected.length,unknownCloudCount:records.filter(r=>r.sceneCloudPercent===null).length,records:clone(selected),limitations:inventory.retrieval};
}
export function listSnapshotObservations(filters={}){
 const result=querySnapshot(filters);currentOffer={offerId:++version,records:clone(result.records),filters:result.filters};return {...result,offerId:currentOffer.offerId};
}
export function snapshotOffer(){return currentOffer?clone(currentOffer):null}
export function clearSnapshotOffer(){currentOffer=null;planDraft=null;emit()}
export function snapshotReply(r){
 const cloud=r.filters.maxCloudCover===null?"available metadata":r.filters.maxCloudCover===0?"reported 0% scene-cloud cover":(r.filters.strict?"below ":"at or below ")+r.filters.maxCloudCover+"% scene cloud";
 const rows=r.records.map((x,i)=> (i+1)+". "+x.datetime.slice(0,10)+" · "+x.sensor+" · "+x.provider+" · "+(x.sceneCloudPercent===null?"cloud metadata unknown":x.sceneCloudPercent+"% reported scene cloud")+" · ["+x.id+"]("+x.sourceUrl+")");
 const unknown=r.unknownCloudCount+" record(s) have unknown cloud percentage and cannot be called cloud-free.";
 return "Ahmedabad snapshot ("+r.period.start+" to "+r.period.end+"): "+r.matchedCount+" of "+r.catalogCount+" records match "+cloud+". This is a previously fetched catalogue, not a live or complete search.\n\n"+(rows.length?rows.join("\n"):"No matching known observations in this snapshot.")+"\n\n"+unknown+" Reported whole-scene cloud does not establish cloud-free pixels over your area. "+(rows.length?"Choose an option number (e.g. ‘I'll go for the first one’) to review a local observation plan.":"Try a wider threshold or an approved live search.");
}
const ordinal={first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15};
export function resolveSnapshotChoice(text){
 if(typeof text!=="string"||/\b(?:what|why|how|compare|difference|explain)\b/i.test(text))return null;
 const q=text.trim();const pick=/\b(?:choose|select|pick|take|want|use|go for|go with|plan|prefer|I'll have|I will have|go ahead)\b/i.test(q);
 const suffixMatches=[...q.matchAll(/\b(\d{1,3})(st|nd|rd|th)\b/gi)];
 const short=/^(?:the\s+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|\d{1,3}(?:st|nd|rd|th))(?:\s+(?:one|scene|option))?[.!]?$/i.test(q)||/^(?:option|scene)\s*\d{1,3}[.!]?$/i.test(q);
 if(!pick&&!short)return null;
 const refersToChoice=short||suffixMatches.length>0||/\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|option|scene\s*\d|this\s+scene|that\s+scene|this\s+one|that\s+one)\b/i.test(q)||records.some(r=>q.includes(r.id));if(!refersToChoice)return null;
 const exact=records.filter(r=>q.includes(r.id));if(exact.length===1)return {record:clone(exact[0])};if(exact.length>1)return {ambiguous:true,message:"Please select one exact scene."};
 if(!currentOffer)return {ambiguous:true,message:"No current numbered observation list. Ask for Ahmedabad observations or choose a scene on the board."};
 const words=Object.keys(ordinal).filter(k=>new RegExp("\\b"+k+"\\b","i").test(q));
 const nums=[...q.matchAll(/(?:\b(?:option|scene|number)\s*|#\s*)(\d{1,3})\b/gi)].map(m=>Number(m[1]));
 const validSuffix=n=>[11,12,13].includes(n%100)?"th":({1:"st",2:"nd",3:"rd"}[n%10]||"th");
 if(suffixMatches.some(m=>Number(m[1])<1||validSuffix(Number(m[1]))!==m[2].toLowerCase()))return {ambiguous:true,message:"Enter a valid ordinal or displayed option number (such as 3rd or option 3)."};
 const choices=[...new Set([...words.map(w=>ordinal[w]),...nums,...suffixMatches.map(m=>Number(m[1]))])];if(choices.length!==1){
  if(!choices.length&&/\b(?:this|that|the)\s+(?:scene|one)\b/i.test(q)&&currentOffer.records.length===1)return {record:clone(currentOffer.records[0])};
  return {ambiguous:true,message:"Which one? Choose the exact numbered option from the latest list or select a tile on the board."};
 }
 const r=currentOffer.records[choices[0]-1];return r?{record:clone(r)}:{ambiguous:true,message:"That option is not in the latest list. Please choose one of the displayed numbers."};
}
const purposes=["Vegetation research","Land-cover research","Built-environment research","General observation review"];
export function createSnapshotPlan(sceneId){
 const record=records.find(r=>r.id===sceneId);if(!record)throw Error("Unknown snapshot observation ID.");
 planDraft={draftId:++version,record:clone(record),confirmed:false};planReceipt=null;emit();
 const componentId="scene-plan-"+planDraft.draftId;
 return {componentId,presentation:{version:1,components:[{kind:"form",id:componentId,title:"Review selected observation",description:record.id+" · "+record.datetime+" · "+record.provider+" · "+(record.sceneCloudPercent===null?"cloud percentage unknown":record.sceneCloudPercent+"% reported scene cloud")+". This only prepares a local research plan and public metadata link, not imagery acquisition.",schema:{type:"object",properties:{sceneId:{type:"string",title:"Selected exact scene ID",enum:[record.id],default:record.id},purpose:{type:"string",title:"Research purpose",enum:purposes,default:purposes[3]},confirm:{type:"boolean",title:"I confirm this local observation plan; no external action is requested"}},required:["sceneId","purpose","confirm"]},submitLabel:"Confirm local observation plan"}]}};
}
export function stageSnapshotPlan(componentId,values){
 if(!planDraft||componentId!=="scene-plan-"+planDraft.draftId||planDraft.confirmed)throw Error("This selection is stale. Select the scene again.");
 if(values?.sceneId!==planDraft.record.id||!purposes.includes(values?.purpose)||values?.confirm!==true)throw Error("Review the exact scene, select research purpose and confirm before staging.");
 planDraft.confirmed=true;planReceipt={receiptId:"PLAN-"+planDraft.draftId,record:clone(planDraft.record),purpose:values.purpose,createdAt:new Date().toISOString(),status:"local-plan-only",externalAction:false,limitation:inventory.retrieval};emit();return clone(planReceipt);
}
export function getSnapshotPlan(){return planReceipt?clone(planReceipt):null}
