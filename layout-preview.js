import {classifyBoardSearch,cachedPublicPlaces,suggestPublicPlace} from "./board-search-routing.js";
import {stageCityRequest,getDraft,getCityRequest,getApproved} from "./site-actions.js";
import {mountDecorativeSphere} from "./decorative-sphere.js";
import {mountGooeyNavigation,mountEmberFlow} from "./visual-motion.js";
// SceneRelay wide-board review: preserve original live controls, native runtime and actions.
import {snapshotInventory} from "./inventory.js";
const $=id=>document.getElementById(id);
const board=$("snapshot-board"),assistant=$("assistant"),scope=document.querySelector(".scope-panel"),liveD=$("live-catalog-panel"),live=liveD?.querySelector("section"),scopeD=$("live-scope-panel"),connect=$("connect");
const el=(tag,cls,text)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const snapshot=snapshotInventory(),rowsById=new Map(snapshot.records.map(r=>[r.id,r]));
const nav=document.querySelector(".board-nav"),navItems=document.querySelector(".board-nav-links"),mast=$("home"),search=document.querySelector(".board-search"),query=$("board-query"),searchBtn=search.querySelector(".board-dark"),askBtn=search.querySelector(".board-light"),searchStatus=$("board-search-status"),filter=$("inventory-filter"),sourceFilters=document.querySelector(".source-filters"),reset=document.querySelector(".board-reset"),boardCount=$("inventory-count"),status=$("preview-agent-state"),native=$("agent-app");
if(!board||!assistant||!scope||!live||!nav||!mast)throw Error("Unexpected workspace markup.");
mountDecorativeSphere(mast);
window.addEventListener("scene-scope-changed",()=>{scopeD.open=true;const req=getCityRequest(),d=getDraft();scopeD.querySelector("summary").textContent="Live research scope · "+(req?.cityQuery||d.regionLabel)});window.addEventListener("scene-catalog-result",()=>{liveD.open=true;const approved=getApproved();liveD.querySelector("summary").textContent="Live catalog results · "+(approved?.regionLabel||"reviewed scope");live.querySelector("h2").textContent="Live catalog results · "+(approved?.regionLabel||"reviewed scope");live.scrollIntoView({block:"start"})});
for(const button of assistant.querySelectorAll("[data-prefill]")){button.disabled=false;button.onclick=()=>prefill(button.dataset.prefill)}
for(const control of [searchBtn,askBtn,filter,reset,...sourceFilters.querySelectorAll("input")])control.disabled=false;
function prefill(prompt){assistant.scrollIntoView({block:"start"});const field=native?.querySelector("#ns-input");if(field){field.value=prompt;field.dispatchEvent(new Event("input",{bubbles:true}));field.focus()}else{searchStatus.textContent="The assistant is still loading. Try Ask again when the native assistant is ready."}}
askBtn.onclick=()=>prefill(query.value.trim()||"Do you have cloud-free satellite observations for Ahmedabad?");
const list=$("inventory-list");let activeSnapshotQuery="";
function applyTermFilter(){
 const term=activeSnapshotQuery.toLowerCase().trim(),clean=term.replace(/cloud[- ]free|\b0%(?=\s|$)|\b(?:satellite|observations?|scenes?|for|in|ahmedabad|find|do|you|have|any|show|me|please)\b/gi," ").replace(/[^a-z0-9_.%\- ]+/g," ").trim().split(/\s+/).filter(Boolean);
 const selected=[...sourceFilters.querySelectorAll("input:checked")].map(i=>i.value);let shown=0;
 for(const tr of list?.querySelectorAll("tr[data-record-id]")||[]){const r=rowsById.get(tr.dataset.recordId);if(!r)continue;const hay=[r.id,r.datetime,r.provider,r.sensor,snapshot.place,r.sceneCloudPercent===null?"unknown":r.sceneCloudPercent+"%"].join(" ").toLowerCase();const source=selected.some(x=>r.provider.includes(x));const visible=source&&clean.every(x=>hay.includes(x));if(tr.hidden===visible)tr.hidden=!visible;if(visible)shown++}
 if(boardCount)boardCount.textContent=shown+" of "+snapshot.records.length+" Ahmedabad snapshot records · No live request";return shown;
}
function openPublicScope(place){
 const draft=getDraft(),form=$("scope-form");
 const number=(name,backup)=>{const n=form?.elements[name]?.valueAsNumber;return Number.isFinite(n)?n:backup};
 const chosen={cityQuery:place,radiusKm:number("radiusKm",draft.radiusKm),maxCloudCover:number("maxCloudCover",draft.maxCloudCover),startDate:form?.elements.startDate?.value||draft.startDate,endDate:form?.elements.endDate?.value||draft.endDate};
 try {stageCityRequest(chosen)} catch {try{stageCityRequest({cityQuery:place,radiusKm:draft.radiusKm,maxCloudCover:draft.maxCloudCover,startDate:draft.startDate,endDate:draft.endDate})}catch(e){searchStatus.textContent=e.message;return}};
 activeSnapshotQuery="";if(filter)filter.value="all";for(const x of sourceFilters.querySelectorAll("input"))x.checked=true;filter?.dispatchEvent(new Event("change",{bubbles:true}));applyTermFilter();
 searchStatus.textContent=place+" is not in the Ahmedabad snapshot. A separate live scope is opened below. Select a public location and review dates, radius and consent before reading catalogs.";
 scopeD.open=true;connect.scrollIntoView({block:"start"});
 if(cachedPublicPlaces(place).length||suggestPublicPlace(place)){$("find-city")?.click()}else{$("city-query")?.focus({preventScroll:true});$("geo-status").textContent="Public location draft ready. Select Find location to request public geocoding, or enter verified coordinates manually."}
}
function submitSearch(){
 const route=classifyBoardSearch(query.value);
 if(route.kind==="place"){openPublicScope(route.place);return}
 if(route.kind==="clarify"){searchStatus.textContent=route.message;return}
 activeSnapshotQuery=route.text;
 if(/cloud[- ]free|\b0%(?=\s|$)/i.test(activeSnapshotQuery)&&filter){filter.value="0";filter.dispatchEvent(new Event("change",{bubbles:true}))}
 const shown=applyTermFilter();searchStatus.replaceChildren();
 if(shown===0){searchStatus.append(document.createTextNode("No matching records in the Ahmedabad snapshot. Change the filters or "));const link=el("a","","open live research");link.href="#connect";link.onclick=()=>{scopeD.open=true};searchStatus.append(link,document.createTextNode("."));searchStatus.scrollIntoView({block:"center"})}
 else{searchStatus.textContent=shown+" matching records in the Ahmedabad snapshot.";board.scrollIntoView({block:"start"})}
}
query.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.isComposing){event.preventDefault();search.requestSubmit(searchBtn)}});search.onsubmit=e=>{e.preventDefault();submitSearch()};sourceFilters.onchange=applyTermFilter;filter?.addEventListener("change",applyTermFilter);reset.onclick=()=>{query.value="";activeSnapshotQuery="";for(const x of sourceFilters.querySelectorAll("input"))x.checked=true;if(filter){filter.value="all";filter.dispatchEvent(new Event("change",{bubbles:true}))}applyTermFilter();searchStatus.textContent="Snapshot search and filters reset. Any separate live research draft remains unchanged.";};
applyTermFilter();if(list)new MutationObserver(applyTermFilter).observe(list,{childList:true,subtree:true});
let firstSettings=true;const update=()=>{const settings=native?.querySelector(".ns-settings");if(firstSettings&&settings){settings.open=false;firstSettings=false}const busy=native?.querySelector(".ns-inputbar")?.dataset.turnActive==="true",peerText=$("peer-status")?.textContent||"No peer request dispatched.";status.textContent="Assistant "+(busy?"working":"idle")+" · "+peerText;status.classList.toggle("working",busy)};
if(native){new MutationObserver(update).observe(native,{subtree:true,childList:true,attributes:true,attributeFilter:["data-turn-active"]});update()}
if($("peer-status"))new MutationObserver(update).observe($("peer-status"),{subtree:true,childList:true,characterData:true});
$("nebius-help")?.addEventListener("click",()=>{native?.querySelector(".ns-settings")?.scrollIntoView({block:"center"})});

mountGooeyNavigation(nav,navItems);mountEmberFlow(board);

// Save only the visitor's non-sensitive visual palette preference locally.
const paletteChoices=[...document.querySelectorAll('input[name="scene-palette"]')];
const allowedPalettes=new Set(['green','ember','coral','blue']);
const applyPalette=(value,persist=false)=>{if(!allowedPalettes.has(value))value='green';document.documentElement.dataset.scenePalette=value;for(const input of paletteChoices)input.checked=input.value===value;if(persist){try{localStorage.setItem('scenerelay-palette',value)}catch{}}};
let rememberedPalette='green';try{rememberedPalette=localStorage.getItem('scenerelay-palette')||'green'}catch{}applyPalette(rememberedPalette);for(const input of paletteChoices)input.addEventListener('change',()=>{if(input.checked)applyPalette(input.value,true)});