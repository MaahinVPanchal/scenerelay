import {getApproved,stageCityRequest} from "./site-actions.js";
export const SCENE_INTAKE_ID="scene-intake-v1";
export function wantsSceneIntake(text,interaction,approved=getApproved()){
 if(interaction||typeof text!=="string")return false;
 // Portable intake is an explicit site function, not inferred facts or a paid model response.
 const task=/satellite|observation|scene(?:s)?|earth observation|cloud cover/i.test(text);
 const asksForm=/\b(form|intake|select|fill in|collect)\b/i.test(text);
 const explicitForm=/^\s*(?:cruse\s+form|interactive\s+form|the\s+form|form)\s*[?.!]?\s*$/i.test(text) || (/\b(form|cruse)\b/i.test(text)&&/\b(show|get|give|open|create|render|display|bring|need|want|provide|launch)\b/i.test(text));
 const asksSearch=/\b(find|retrieve|search|plan|request|show|select|explore|look for|help)\b/i.test(text);
 return explicitForm || (task&&(asksForm||(!approved&&asksSearch)));
}
export function sceneIntakePresentation(){return {version:1,components:[{
 kind:"form",id:SCENE_INTAKE_ID,title:"Research observation scope",
 description:"Specify a public city, date range, area radius and maximum scene-level cloud cover. Submitting stages a local draft only; it does not send a catalog or agent request.",
 schema:{type:"object",properties:{
 cityQuery:{type:"string",title:"Public city or region",minLength:1,maxLength:80},
 radiusKm:{type:"number",title:"Area radius (km)",minimum:1,maximum:100,default:12},
 maxCloudCover:{type:"number",title:"Maximum scene cloud cover (%)",minimum:0,maximum:100,default:25},
 startDate:{type:"string",title:"Start date (UTC)",format:"date"},
 endDate:{type:"string",title:"End date (UTC)",format:"date"}
 },required:["cityQuery","radiusKm","maxCloudCover","startDate","endDate"]},
 submitLabel:"Stage city for review"
}]}}
export function submitSceneIntake(values){
 return stageCityRequest(values);
}
