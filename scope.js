const DAY=86400000;
export const DEFAULT_SCOPE={regionLabel:"Ahmedabad, India",latitude:23.05,longitude:72.575,radiusKm:12,maxCloudCover:100,startDate:"2026-12-01",endDate:"2026-12-31"};
export const SCOPE_SCHEMA={type:"object",additionalProperties:false,required:["regionLabel","latitude","longitude","radiusKm","startDate","endDate"],properties:{regionLabel:{type:"string",minLength:1,maxLength:80},latitude:{type:"number",minimum:-90,maximum:90},longitude:{type:"number",minimum:-180,maximum:180},radiusKm:{type:"number",minimum:1,maximum:100},maxCloudCover:{type:"number",minimum:0,maximum:100},startDate:{type:"string",format:"date"},endDate:{type:"string",format:"date"}}};
const round=(n,p=5)=>Number(n.toFixed(p));
function date(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error("Dates must be YYYY-MM-DD.");const ms=Date.parse(s+"T00:00:00Z");if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==s)throw Error("Invalid calendar date.");return ms}
function number(n,name,min,max){if(typeof n!=="number"||!Number.isFinite(n)||n<min||n>max)throw Error(name+" must be between "+min+" and "+max+".");return n}
export function validateScope(raw,now=new Date()){
 const regionLabel=String(raw?.regionLabel??"").trim();if(!regionLabel||regionLabel.length>80||/[\r\n<>@]/.test(regionLabel))throw Error("Use a public city or region label, not an address.");
 const latitude=number(raw.latitude,"Latitude",-90,90),longitude=number(raw.longitude,"Longitude",-180,180),radiusKm=number(raw.radiusKm,"Radius in km",1,100);
 const maxCloudCover=number(raw.maxCloudCover??100,"Maximum scene cloud cover (%)",0,100);
 const startDate=raw.startDate,endDate=raw.endDate,start=date(startDate),end=date(endDate),today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(start>end||end>today||end-start>365*DAY)throw Error("Use an ordered historical date range of at most 366 days, not future dates.");
 const phi=latitude*Math.PI/180,delta=radiusKm/6371,radToDeg=180/Math.PI,south=Math.max(-90,(phi-delta)*radToDeg),north=Math.min(90,(phi+delta)*radToDeg);
 let boxes;
 if(south<=-90||north>=90){throw Error("This AOI reaches a pole; try a smaller non-polar area. No polar box is fabricated.");}
 else{const deltaLon=Math.asin(Math.min(1,Math.sin(delta)/Math.cos(phi)))*radToDeg,west=longitude-deltaLon,east=longitude+deltaLon;
 if(west<-180)boxes=[[west+360,south,180,north],[-180,south,east,north]];
 else if(east>180)boxes=[[west,south,180,north],[-180,south,east-360,north]];
 else boxes=[[west,south,east,north]];}
 boxes=boxes.map(b=>b.map(n=>round(n)));
 if(boxes.some(b=>!(b[0]<b[2]&&b[1]<b[3])||b[0]<-180||b[2]>180||b[1]<-90||b[3]>90))throw Error("Area could not be represented safely.");
 return {regionLabel,latitude,longitude,radiusKm,maxCloudCover,startDate,endDate,crs:"OGC:CRS84 (longitude, latitude)",boxes,peerCoordinates:{lat:round(latitude,1),lon:round(longitude,1)}};
}
