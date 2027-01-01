import {classifyBoardSearch,cachedPublicPlaces,suggestPublicPlace} from "./board-search-routing.js";
import {stageCityRequest,getDraft,getCityRequest,getApproved} from "./site-actions.js";
import {mountDecorativeSphere} from "./decorative-sphere.js";
import {mountGooeyNavigation,mountEmberFlow} from "./visual-motion.js";
// SceneRelay wide-board review: preserve original live controls, native runtime and actions.
import {snapshotInventory} from "./inventory.js";
const $=id=>document.getElementById(id);
const main=document.querySelector("main"),board=$("snapshot-board"),assistant=$("assistant"),scope=document.querySelector(".scope-panel"),live=scope?.nextElementSibling,peer=$("run-peer")?.closest("section"),oldWorkspace=scope?.parentElement,footer=main?.querySelector("footer");
if(!main||!board||!assistant||!scope||!live||!peer)throw Error("Unexpected workspace markup.");
const el=(tag,cls,text)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const details=(name,child,open=false)=>{const d=el("details","board-disclosure"),sum=el("summary","",name);d.open=open;d.append(sum,child);return d};
const snapshot=snapshotInventory(),rowsById=new Map(snapshot.records.map(r=>[r.id,r]));
const header=document.querySelector(".topbar"),nav=el("nav","board-nav");
nav.setAttribute("aria-label","Workspace");
const home=el("a","board-logo","SceneRelay");home.href="#home";nav.append(home);
const navItems=el("span","board-nav-links");for(const [name,id] of [["Board","snapshot-board"],["Sources","sources"],["Connect","connect"],["Ask","assistant"]]){const a=el("a","",name);a.href="#"+id;navItems.append(a)}const src=el("a","","Source");src.href="./agent-manifest.json";src.target="_blank";src.rel="noopener noreferrer";navItems.append(src);nav.append(navItems);header.replaceChildren(nav);
const mast=el("section","board-mast");mast.id="home";mast.append(el("h1","","SceneRelay"),el("p","board-tagline","Find public observations for your next Earth research question."),el("p","board-subtext","An observation board and native agent workspace using verified satellite catalogue metadata."));
const search=el("form","board-search");const query=el("input","");query.type="search";query.id="board-query";query.placeholder="Search a public city or region, cloud-free, Sentinel-2, or a date";query.setAttribute("aria-label","Search observations or public region");const searchBtn=el("button","board-dark","Search");searchBtn.type="submit";const askBtn=el("button","board-light","Ask agent");askBtn.type="button";search.append(query,searchBtn,askBtn);mast.append(search);
const scopeHint=el("p","board-context","Search the Ahmedabad snapshot, or type another public city or region (e.g. Odisha) to open a reviewed live research scope.");mast.append(scopeHint);const searchStatus=el("p","board-search-status","");searchStatus.id="board-search-status";searchStatus.setAttribute("role","status");mast.append(searchStatus);
const controls=el("div","board-controls");const filter=$("inventory-filter");const filterLabel=filter?.closest("label");if(filterLabel)controls.append(filterLabel);
const sourceFilters=el("span","source-filters");for(const [key,label] of [["Copernicus","Copernicus"],["NASA","NASA"]]){const labelNode=el("label","source-filter"),i=el("input");i.type="checkbox";i.checked=true;i.value=key;i.dataset.boardSource=key;labelNode.append(i,document.createTextNode(label));sourceFilters.append(labelNode)}controls.append(sourceFilters);
const reset=el("button","board-reset","Reset");reset.type="button";controls.append(reset);mast.append(controls);
const boardCount=$("inventory-count");if(boardCount)mast.append(boardCount);
const intro=main.querySelector(".intro");if(intro)intro.hidden=true;main.prepend(mast);mountDecorativeSphere(mast);
const boardTitle=board.querySelector("h2");if(boardTitle)boardTitle.textContent="Ahmedabad snapshot";
const snapshotNote=$("snapshot-note");if(snapshotNote)snapshotNote.textContent=snapshot.place+" · "+snapshot.period.start+" to "+snapshot.period.end+" · fetched "+snapshot.sources[0].fetchedAt.slice(0,10)+" UTC";
const originalControls=board.querySelector(".inventory-controls");if(originalControls&&!originalControls.textContent.trim())originalControls.hidden=true;
const provenance=el("section","board-section");provenance.id="sources";provenance.append(el("h2","","Sources"),el("p","board-muted","These two catalogue queries produced the published snapshot. Metadata only; unknown scene clouds never qualify as cloud-free."));
const sourceList=el("ul","board-source-list");for(const item of snapshot.sources){const li=el("li");const a=el("a","",item.provider);a.href=item.queryUrl;a.target="_blank";a.rel="noopener noreferrer";li.append(a,document.createTextNode(" · "+item.count+" records · fetched "+item.fetchedAt));sourceList.append(li)}provenance.append(sourceList);
const connect=el("section","board-section");connect.id="connect";connect.append(el("h2","","Connect"),el("p","board-muted","For other places and dates, review a live scope. Independent QuakeShield requests require explicit consent; local plan selection never sends them."));
const status=el("p","board-status","Assistant idle · no peer request dispatched");status.id="preview-agent-state";status.setAttribute("role","status");connect.append(status);
const scopeD=details("Live research scope",scope,false),liveD=details("Live catalog results and evidence",live,false),peerD=details("Independent peer · permission required",peer,false);connect.append(scopeD,liveD,peerD);window.addEventListener("scene-scope-changed",()=>{scopeD.open=true;const req=getCityRequest(),d=getDraft();scopeD.querySelector("summary").textContent="Live research scope · "+(req?.cityQuery||d.regionLabel)});window.addEventListener("scene-catalog-result",()=>{liveD.open=true;const approved=getApproved();liveD.querySelector("summary").textContent="Live catalog results · "+(approved?.regionLabel||"reviewed scope");live.querySelector("h2").textContent="Live catalog results · "+(approved?.regionLabel||"reviewed scope");live.scrollIntoView({block:"start"})});
const askTitle=assistant.querySelector("h2");if(askTitle)askTitle.textContent="Ask SceneRelay";
const help=askTitle?.nextElementSibling;if(help?.tagName==="P")help.textContent="Ask about cloud-free Ahmedabad observations, then choose a numbered result. Confirm a local plan; no imagery is downloaded or external action submitted.";
const provider=assistant.querySelector(".provider");if(provider){let d=details("Connect an AI provider (BYOK)",provider,false);assistant.insertBefore(d,assistant.querySelector("#load-agent"))}
const plan=$("selected-plan");const planBox=el("section","board-section board-plan");planBox.id="plan";planBox.append(el("h2","","Selected observation"));if(plan)planBox.append(plan);
const native=$("agent-app");const short=el("div","board-shortcuts");for(const [label,prompt] of [["Cloud-free Ahmedabad","Do you have cloud-free satellite observations for Ahmedabad?"],["New region","Show me a research scope form."]]){const b=el("button","board-light",label);b.type="button";b.onclick=()=>prefill(prompt);short.append(b)}assistant.insertBefore(short,native);
function prefill(prompt){assistant.scrollIntoView({block:"start"});const field=native?.querySelector("#ns-input");if(field){field.value=prompt;field.dispatchEvent(new Event("input",{bubbles:true}));field.focus()}else{searchStatus.textContent="The assistant is still loading. Try Ask again when the native assistant is ready."}}
askBtn.onclick=()=>prefill(query.value.trim()||"Do you have cloud-free satellite observations for Ahmedabad?");
board.classList.add("board-section");assistant.classList.add("board-section");main.append(board,provenance,connect,assistant,planBox);if(footer)main.append(footer);if(oldWorkspace&&!oldWorkspace.children.length)oldWorkspace.remove();
const list=$("inventory-list");let activeSnapshotQuery="";
function decorateRows(){
 for(const tr of list?.querySelectorAll("tr")||[]){
  const cells=tr.querySelectorAll("td");if(tr.dataset.boardReady||cells.length!==5)continue;
  const a=cells[0].querySelector("a");if(!a)continue;const id=a.textContent,record=rowsById.get(id);if(!record)continue;
  tr.dataset.boardReady="true";tr.dataset.recordId=id;
  const tile=(record.id.match(/(?:_|\.)T([0-9]{2}[A-Z]{3})(?:_|\.)/)||[])[1];
  const mission=record.sensor.replace(/sentinel-2([abc])/i,(_,x)=>"Sentinel-2"+x.toUpperCase());
  const title=el("strong","scene-title",mission+(tile?" · T"+tile:""));const meta=el("span","scene-subtitle",record.provider);const rationale=el("div","scene-rationale");const desc=el("p","","Reported cloud percentage is scene-level metadata; not proof of cloud-free pixels at the chosen research location.");const code=el("code","",record.id);a.textContent="Open exact source metadata";rationale.append(code,desc,a);const d=details("Source & record",rationale,false);cells[0].replaceChildren(title,meta,d);cells[1].textContent=record.datetime.replace("T"," ").slice(0,16)+" UTC";cells[2].textContent=record.sensor.replace(/sentinel-2([abc])/i,(_,x)=>"Sentinel-2"+x.toUpperCase());cells[3].textContent=record.sceneCloudPercent===null?"Unknown":record.sceneCloudPercent+"%";cells[3].className="board-cloud "+(record.sceneCloudPercent===null?"unknown":record.sceneCloudPercent<=10?"low":"high");cells[4].querySelector("button")?.classList.add("board-plan-button");
 }
}
function applyTermFilter(){
 decorateRows();const term=activeSnapshotQuery.toLowerCase().trim(),clean=term.replace(/cloud[- ]free|\b0%(?=\s|$)|\b(?:satellite|observations?|scenes?|for|in|ahmedabad|find|do|you|have|any|show|me|please)\b/gi," ").replace(/[^a-z0-9_.%\- ]+/g," ").trim().split(/\s+/).filter(Boolean);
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
decorateRows();applyTermFilter();if(list)new MutationObserver(applyTermFilter).observe(list,{childList:true,subtree:true});
let firstSettings=true;const update=()=>{const settings=native?.querySelector(".ns-settings");if(firstSettings&&settings){settings.open=false;firstSettings=false}const busy=native?.querySelector(".ns-inputbar")?.dataset.turnActive==="true",peerText=$("peer-status")?.textContent||"No peer request dispatched.";status.textContent="Assistant "+(busy?"working":"idle")+" · "+peerText;status.classList.toggle("working",busy)};
if(native){new MutationObserver(update).observe(native,{subtree:true,childList:true,attributes:true,attributeFilter:["data-turn-active"]});update()}
if($("peer-status"))new MutationObserver(update).observe($("peer-status"),{subtree:true,childList:true,characterData:true});
$("nebius-help")?.addEventListener("click",()=>{native?.querySelector(".ns-settings")?.scrollIntoView({block:"center"})});
document.documentElement.dataset.previewLayout="true";
mountGooeyNavigation(nav,navItems);mountEmberFlow(board);
