// Pure routing for the local snapshot and public-location draft.
// Unknown names are staged for explicit lookup, not sent automatically.
const allowedPlace=/^[\p{L}\p{M}][\p{L}\p{M}\s.,'’()-]{0,79}$/u;
export function classifyBoardSearch(input){
 const q=String(input||"").trim();if(!q)return{kind:"snapshot",text:""};
 const lower=q.toLowerCase();
 const placeIsSnapshot=/^(?:ahmedabad(?:,?\s*india)?|india)$/i.test(q);
 if(placeIsSnapshot||/\b(?:ahmedabad)\b/i.test(q)&&!/(?:\b(?:outside|other than)\b)/i.test(q))return{kind:"snapshot",text:q};
 // Exact public place phrase or explicit location suffix; no private address or arbitrary prompt sent.
 let candidate=q.match(/\b(?:for|in|around|near)\s+([\p{L}\p{M}][\p{L}\p{M}\s.,'’()-]{0,79})\s*\??$/iu)?.[1]?.trim();
 if(candidate&&allowedPlace.test(candidate)&&!/(?:cloud|snapshot|sentinel|landsat|satellite|source|mission|records?)/i.test(candidate))return{kind:"place",place:candidate};
 // Catalogue/filter terms remain within the known public snapshot; no hidden geocoding.
 if(/sentinel|landsat|copernicus|nasa|hls|cloud|scene\s*\d|\bT\d\d[A-Z]{3}\b|\d|%|unknown|observation|satellite|scene|record|snapshot/i.test(q))return{kind:"snapshot",text:q};
 if(allowedPlace.test(q)&&q.split(/\s+/).length<=5&&!/\b(?:what|why|how|help|form|choose|show|tell|need|want|apply)\b/i.test(q))return{kind:"place",place:q};
 return{kind:"clarify",message:"Search known catalogue metadata or type a public city or region name alone."};
}
export function suggestPublicPlace(name){
 return /^\s*odishna(?:,?\s+india)?\s*$/i.test(String(name))?"Odisha":null;
}
export function cachedPublicPlaces(name){
 const q=String(name).trim();
 if(/^jamnagar(?:,?\s+(?:gujarat|india))?(?:,?\s+india)?$/i.test(q))return [
 {name:"Jamnagar city",admin1:"Gujarat",country:"India",latitude:22.47292,longitude:70.06673,feature_code:"PPL",source:"GeoNames (verified public reference; not live)",sourceUrl:"https://www.geonames.org/1269317/jamnagar.html",note:"Public city reference point; choose a local observation radius."},
 {name:"Jamnagar district",admin1:"Gujarat",country:"India",latitude:22.25,longitude:70,feature_code:"ADM2",source:"GeoNames (verified public reference; not live)",sourceUrl:"https://www.geonames.org/1269318/jamnagar.html",note:"District reference point; chosen radius is local, not the whole district."},
 {name:"Jamnagar village",admin1:"Bihar",country:"India",latitude:25.27809,longitude:86.05115,feature_code:"PPL",source:"GeoNames (verified public reference; not live)",sourceUrl:"https://www.geonames.org/10894259/jamnagar.html",note:"Different place with the same name; select only if this is the intended region."}
 ];
 if(!/^(?:odisha|orissa|state of odisha|state of orissa)(?:,?\s+india)?$/i.test(String(name).trim()))return[];
 // GeoNames public CC BY reference entries independently verified 2027-01-01.
 return [
 {name:"State of Odisha",country:"India",latitude:20.5,longitude:84.41667,feature_code:"ADM1",source:"GeoNames (verified public reference; not live)",sourceUrl:"https://www.geonames.org/1261029/state-of-odisha.html",note:"State reference point; chosen radius covers only a local area, not the whole state."},
 {name:"Bhubaneswar municipality",admin1:"Odisha",country:"India",latitude:20.29219,longitude:85.82174,feature_code:"ADM3",source:"GeoNames (verified public reference; not live)",sourceUrl:"https://www.geonames.org/12683914/bhubaneswar-m-corp.html",note:"Municipality reference point; choose a radius or refine to another public place."}
 ];
}
