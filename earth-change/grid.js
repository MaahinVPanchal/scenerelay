const DEG=Math.PI/180,A=6378137,E2=0.0066943799901413165,EP2=E2/(1-E2),K=.9996;
export const LEGACY_REGION='Kankaria Lake, Ahmedabad (1 km square)';
export const KANKARIA_CENTRE='Kankaria Lake, Ahmedabad (public centre)';
const LEGACY_BBOX=[253600,2545680,254600,2546680],LEGACY_WGS=[72.59597,23.00126,72.60589,23.01044];
// WGS84 northern UTM (Snyder series, normal 6-degree zone).
export function projectUTM(lat,lon,zone){
 const p=lat*DEG,d=(lon-(zone*6-183))*DEG,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),T=t*t,C=EP2*c*c,N=A/Math.sqrt(1-E2*s*s),q=c*d;
 const M=A*((1-E2/4-3*E2**2/64-5*E2**3/256)*p-(3*E2/8+3*E2**2/32+45*E2**3/1024)*Math.sin(2*p)+(15*E2**2/256+45*E2**3/1024)*Math.sin(4*p)-35*E2**3/3072*Math.sin(6*p));
 return [500000+K*N*(q+(1-T+C)*q**3/6+(5-18*T+T*T+72*C-58*EP2)*q**5/120),K*(M+N*t*(q*q/2+(5-T+9*C+4*C*C)*q**4/24+(61-58*T+T*T+600*C-330*EP2)*q**6/720))];
}
export function inverseUTM(e,n,zone){
 const M=n/K,mu=M/(A*(1-E2/4-3*E2**2/64-5*E2**3/256)),e1=(1-Math.sqrt(1-E2))/(1+Math.sqrt(1-E2));
 const p=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1**2/16-55*e1**4/32)*Math.sin(4*mu)+151*e1**3/96*Math.sin(6*mu)+1097*e1**4/512*Math.sin(8*mu);
 const s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),T=t*t,C=EP2*c*c,N=A/Math.sqrt(1-E2*s*s),R=A*(1-E2)/(1-E2*s*s)**1.5,D=(e-500000)/(N*K);
 const lat=p-N*t/R*(D*D/2-(5+3*T+10*C-4*C*C-9*EP2)*D**4/24+(61+90*T+298*C+45*T*T-252*EP2-3*C*C)*D**6/720);
 const lon=zone*6-183+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T+24*T*T-3*C*C+8*EP2)*D**5/120)/c/DEG;
 return [lon,lat/DEG];
}
export function deriveGrid(scope){
 const widthKm=scope?.widthKm===undefined?1:scope.widthKm;
 if(![1,3,5].includes(widthKm))throw Error('Choose an exact reviewed square width of 1, 3 or 5 km.');
 const widthMeters=widthKm*1000,half=widthMeters/2,nativeSize=widthMeters/10,sclSize=widthMeters/20;
 const dimension={widthKm,widthMeters,nativeSize,sclSize,pixelSizeMeters:10};
 const fixed=scope?.latitude===undefined&&scope?.longitude===undefined&&[LEGACY_REGION,KANKARIA_CENTRE].includes(scope?.region);
 if(fixed&&widthKm===1)return {...dimension,zone:43,epsg:32643,bboxMeters:[...LEGACY_BBOX],wgsBbox:[...LEGACY_WGS],center:{latitude:23.00585,longitude:72.60093},legacy:true};
 const {latitude,longitude}=scope??{};
 // Rectangular service envelope, not a national-boundary test; reviewed public places only.
 if(!fixed&&(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<6||latitude>38||longitude<68||longitude>98))throw Error('Use reviewed public coordinates within the supported India-region envelope (6–38° N, 68–98° E).');
 const zone=fixed?43:Math.floor((longitude+180)/6)+1,[e,n]=fixed?[254100,2546180]:projectUTM(latitude,longitude,zone),x=Math.round(e/20)*20,y=Math.round(n/20)*20,bboxMeters=[x-half,y-half,x+half,y+half];
 // Each dimension is an exact multiple of both 10m and 20m. Include central-meridian
 // extrema for squares which straddle it, then round outward for conservative catalog coverage.
 const corners=[];for(const dx of [-half,half])for(const dy of [-half,half])corners.push(inverseUTM(x+dx,y+dy,zone));
 if(x-half<500000&&x+half>500000)for(const dy of [-half,half])corners.push(inverseUTM(500000,y+dy,zone));
 const bounds=[Math.floor(Math.min(...corners.map(c=>c[0]))*1e6)/1e6-1e-6,Math.floor(Math.min(...corners.map(c=>c[1]))*1e6)/1e6-1e-6,Math.ceil(Math.max(...corners.map(c=>c[0]))*1e6)/1e6+1e-6,Math.ceil(Math.max(...corners.map(c=>c[1]))*1e6)/1e6+1e-6];
 if(bounds[0]<zone*6-186||bounds[2]>zone*6-180)throw Error('Square spans a UTM zone boundary. Choose a nearby public place within one zone or reduce the reviewed width.');
 const [centerLon,centerLat]=inverseUTM(x,y,zone);
 return {...dimension,zone,epsg:32600+zone,bboxMeters,wgsBbox:bounds,center:{latitude:centerLat,longitude:centerLon},legacy:false};
}
