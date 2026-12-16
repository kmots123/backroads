const fs=require('fs'),path=require('path');
const {JSDOM,VirtualConsole}=require('jsdom');
let html=process.env.HTML||fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const lf=fs.readFileSync(require.resolve('leaflet/dist/leaflet.js'),'utf8');
const qr=fs.readFileSync(require.resolve('qrcodejs/qrcode.min.js')).toString();
html=html.replace(/<script src="[^"]*leaflet[^"]*"><\/script>/,()=>'<script>'+lf+'</script>').replace(/<script src="[^"]*qrcode[^"]*"><\/script>/,()=>'<script>'+qr+'</script>').replace(/<link[^>]+stylesheet[^>]+>/g,'');
const R=3958.8,rad=d=>d*Math.PI/180;
const hav=(a,b)=>{const dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]);const x=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function enc(pts){let pl=0,pn=0,o='';const e=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=32){s+=String.fromCharCode((32|(v&31))+63);v>>=5}return s+String.fromCharCode(v+63)};for(const[a,b]of pts){const la=Math.round(a*1e6),lo=Math.round(b*1e6);o+=e(la-pl)+e(lo-pn);pl=la;pn=lo}return o}
function dec(str){let i=0,la=0,lo=0;const out=[];while(i<str.length){for(const k of[0,1]){let b,s=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5}while(b>=32);const d=r&1?~(r>>1):r>>1;if(k)lo+=d;else la+=d}out.push([la/1e6,lo/1e6])}return out}
let lastRoute=[],calls={};
async function fakeFetch(url,opt={}){const u=String(url);const host=new URL(u).host;calls[host]=(calls[host]||0)+1;
 const ok=j=>({ok:true,status:200,json:async()=>j,text:async()=>JSON.stringify(j)});
 if(u.includes('valhalla')&&u.endsWith('/route')){const b=JSON.parse(opt.body);const L=b.locations.map(l=>[l.lat,l.lon]);const pts=[];
  for(let k=0;k<L.length-1;k++)for(let t=0;t<40;t++){const f=t/40;pts.push([L[k][0]+(L[k+1][0]-L[k][0])*f+Math.sin(t)*0.002,L[k][1]+(L[k+1][1]-L[k][1])*f])}pts.push(L[L.length-1]);
  let len=0;for(let i=1;i<pts.length;i++)len+=hav(pts[i-1],pts[i]);
  return ok({trip:{legs:[{shape:enc(pts)}],summary:{length:len,time:len/38*3600,has_toll:false}}})}
 if(u.includes('trace_attributes')){const b=JSON.parse(opt.body);const pts=dec(b.encoded_polyline);const edges=[];
  for(let i=0;i<pts.length-1;i+=5){const j=Math.min(i+5,pts.length-1);let l=0;for(let k=i+1;k<=j;k++)l+=hav(pts[k-1],pts[k]);
   edges.push({length:l,road_class:['secondary','tertiary','primary'][i%3],density:3,curvature:(i*7)%14,traffic_signal:i%50===0,lane_count:1,names:[['GA 20','Yellow Creek Road','GA 372'][(i/5|0)%3]],begin_shape_index:i,end_shape_index:j,weighted_grade:(i%40===0)?9:1,end_node:{}})}
  return ok({edges})}
 if(u.includes('open-meteo')){const t0=new Date();t0.setMinutes(0,0,0);const time=[],n=240;for(let i=-24;i<n;i++){const d=new Date(t0.getTime()+i*3600e3);time.push(d.toISOString().slice(0,16))}
  const sunsets=[];for(let d=-1;d<10;d++){const x=new Date(t0);x.setDate(x.getDate()+d);x.setHours(17,30,0,0);sunsets.push(x.toISOString().slice(0,16))}
  return ok({hourly:{time,temperature_2m:time.map((_,i)=>50+i%10),precipitation_probability:time.map(()=>10),wind_gusts_10m:time.map(()=>15),weather_code:time.map(()=>1)},daily:{sunset:sunsets}})}
 if(u.includes('overpass')||u.includes('mail.ru')){const q=decodeURIComponent(opt.body.slice(5));const nums=q.match(/around:800,([-\d.,]+)\)/)[1].split(',').map(Number);const p=[];for(let i=0;i<nums.length;i+=2)p.push([nums[i],nums[i+1]]);const at=f=>p[Math.floor(p.length*f)];const el=(f,tags)=>({type:'node',lat:at(f)[0]+0.001,lon:at(f)[1],tags});
  return ok({elements:[el(.2,{amenity:'fuel',name:'QT',brand:'QuikTrip'}),el(.5,{amenity:'fuel',name:'Shell'}),el(.3,{amenity:'restaurant',name:'Smokey BBQ',cuisine:'barbecue'}),el(.6,{amenity:'ice_cream',name:'Scoops'}),el(.4,{tourism:'viewpoint',name:'Big Overlook'}),el(.7,{natural:'waterfall'}),el(.8,{leisure:'park',name:'Dog Park'}),el(.55,{leisure:'park',name:'River Park'})]})}
 if(u.includes('nominatim'))return ok([{lat:'34.5',lon:'-84.0',display_name:'Somewhere, Lumpkin County, Georgia'}]);
 throw new Error('unexpected '+u)}
const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push('jsdomError '+(e.message||e)));vc.on('error',e=>errors.push('console.error '+e));
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://kmots123.github.io/backroads/',virtualConsole:vc,beforeParse(w){
 w.fetch=(u,o)=>{const h=new URL(String(u)).host;calls[h]=(calls[h]||0)+1;return fetch(u,o)};w.SVGElement.prototype.createSVGRect=()=>({});w.SVGElement.prototype.getBBox=()=>({x:0,y:0,width:0,height:0});w.AbortSignal.timeout=AbortSignal.timeout;
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition:ok=>ok({coords:{latitude:34.0754,longitude:-84.2941}})}});
 w.HTMLDialogElement&&(w.HTMLDialogElement.prototype.showModal=function(){this.open=true},w.HTMLDialogElement.prototype.close=function(){this.open=false});
 w.localStorage.setItem('br_home',JSON.stringify({lat:34.1015,lon:-84.5194,label:'Home'}));
 w.localStorage.setItem('br_prefs',JSON.stringify({start:'here',mode:'loop',by:'time',style:'cruise',mins:90,miles:50}));
}});
const w=dom.window,$=id=>w.document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
(async()=>{
 await sleep(200);
 console.log('default by:',w.__br.S.by,'| amt:',$('amtOut').textContent);
 async function go(label){const r0=w.__br.results();click($('goBtn'));for(let i=0;i<1800&&($('goBtn').disabled||w.__br.results()===r0);i++)await sleep(50);
  lastRoute=w.__br.results()[0]?.pts||[];if(!w.__br.results().length){console.log('NO RESULTS status=',$('status').textContent,errors);process.exit(1)}await sleep(300);
  const R=w.__br.results();console.log('\n==',label,'| status:',JSON.stringify($('status').textContent),'| n=',R.length);
  R.forEach(r=>console.log(' -',w.document.querySelectorAll('.opt h3')[R.indexOf(r)]?.textContent,'|',Math.round(r.len),'mi |',r.mode,'| legs',!!r.legs,'| pax',r.pax));
  console.log(' card:',w.document.querySelector('.opt .via')?.textContent,'|',[...w.document.querySelectorAll('.opt')[0].querySelectorAll('.stats b')].map(b=>b.textContent).join(' / '));
  console.log(' links:',[...w.document.querySelectorAll('.opt')[0].querySelectorAll('a')].map(a=>a.textContent).join(', '));
  for(let i=0;i<60&&!$('wx').textContent;i++)await sleep(500);
  console.log(' weather:',$('wx').textContent.replace(/\s+/g,' ').slice(0,200),'| alerts:',$('wxWarn').textContent);
  for(let i=0;i<360&&/Looking/.test($('scenic').textContent);i++)await sleep(500);
  console.log(' scenic:',$('scenic').textContent.replace(/\s+/g,' ').slice(0,160));console.log(' food:',$('food').textContent.replace(/\s+/g,' ').slice(0,160));console.log(' gas:',$('gas').textContent.replace(/\s+/g,' ').slice(0,120));
  console.log(' breaks hidden:',$('breakBox').classList.contains('hide'),'|',$('breaks').textContent.replace(/\s+/g,' ').slice(0,250));}
 // 1 loop, distance (default after migration)
 click(w.document.querySelector('#startSeg [data-v=home]'));await go('loop by distance');
 // 2 destination, time, passenger, leave later
 click(w.document.querySelector('#modeSeg [data-v=dest]'));console.log('destBox hidden?',$('destBox').classList.contains('hide'));
 click(w.document.querySelector('#destChips button'));console.log('dest:',JSON.stringify(w.__br.S.dest));
 click(w.document.querySelector('#bySeg [data-v=time]'));$('amt').value=180;$('amt').dispatchEvent(new w.Event('input'));
 click(w.document.querySelector('#paxSeg [data-v=pax]'));console.log('paxNote:',$('paxNote').textContent);
 click(w.document.querySelector('#leaveSeg [data-v=later]'));console.log('leaveAt:',$('leaveAt').value,'hidden',$('leaveAt').classList.contains('hide'));
 await go('destination, 3h, passenger, later');
 const r=w.__br.results()[0];const g0=w.__br.gLink(r.legs[0]),g1=w.__br.gLink(r.legs[1]);console.log(' there link ends:',g0.match(/destination=([^&]+)/)[1],'| back link ends:',g1.match(/destination=([^&]+)/)[1]);
 // send dialog + leg toggle
 click(w.document.querySelector('[data-act=send]'));console.log(' qrNote:',$('qrNote').textContent);click($('qrLeg'));console.log(' qrNote after toggle:',$('qrNote').textContent,'| qr has canvas/img:',!!$('qr').querySelector('canvas,img,table'));
 // save fav
 click(w.document.querySelector('[data-act=save]'));$('nameForm').dispatchEvent(new w.Event('submit',{cancelable:true}));await sleep(50);console.log(' favs:',$('favs').textContent.replace(/\s+/g,' ').slice(0,200));
 /* dest search skipped: Nominatim blocks non-browser clients */ if(0){
 $('destQ').value='Vogel State Park, GA';$('destForm').dispatchEvent(new w.Event('submit',{cancelable:true}));await sleep(3000);click($('destRes').querySelector('button'));console.log(' search dest:',JSON.stringify(w.__br.S.dest),'| destNow:',$('destNow').textContent);
 }
 // 3 way home solo now
 click(w.document.querySelector('#modeSeg [data-v=home]'));click(w.document.querySelector('#startSeg [data-v=here]'));click(w.document.querySelector('#paxSeg [data-v=solo]'));click(w.document.querySelector('#leaveSeg [data-v=now]'));
 await go('way home');
 console.log('\nERRORS:',errors.length?errors:'none','| calls',JSON.stringify(calls));
 process.exit(0)})();
