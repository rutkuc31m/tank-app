// Local preferences and observations. No keys or coordinates are sent to map providers until a route is opened.
let area='',forecast=null,favOnly=false,archive=[],tripKey='',volume=0;
function rollPrice(previous,price){
 const node=document.querySelector('.price');
 const start=performance.now(),from=Number(previous.replace(',','.')),to=Number(price.replace(',','.'));
 function tick(now){
   if(!node.isConnected)return;
   const t=Math.min(1,Math.max(0,(now-start)/330));
   const value=de(from+(to-from)*(1-(1-t)**3),3);
   node.firstChild.data=value.slice(0,-1);
   node.querySelector('sup').textContent=value.slice(-1);
   if(t<1)requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}
const favorites=new Set(lsJson('t_favorites',[]));
const stamp=d=>new Date(d).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const money=n=>de(n,2)+' €';
function clearArea(){
 area='';st.stations=[];st.updated=null;st.prevPrices={};current=0;list=[];tripKey='';
}
function bindArea(pos,saved){
 const key=[st.useGps?'gps':'city',Number(pos.lat).toFixed(3),Number(pos.lng).toFixed(3),st.radius].join('/');
 if(area===key)return;
 clearArea();area=key;
 if(saved?.area===key&&Array.isArray(saved.stations)){
   st.stations=saved.stations;st.updated=new Date(saved.ts);
 }
}
window.addEventListener('online',()=>{if(st.key&&!st.loading)load()});
window.addEventListener('offline',()=>{if(st.updated)$('status').textContent='Offline · Stand '+stamp(st.updated)});
function openWeather(){
 // Next 12 hours in 2-hour steps, starting with the next full hour.
 const rows=[],first=forecast?.time?.findIndex(t=>t*1000>Date.now())??-1;
 if(first>=0)forecast.time.forEach((t,i)=>{
  if(i<first||(i-first)%2||t-forecast.time[first]>=12*3600)return;
  const time=new Date(t*1000).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});
  const rain=forecast.precipitation_probability?.[i];
  rows.push(`<div class="forecast"><time>${time}</time><span>${weatherType(forecast.weather_code[i])[1]}<small>Regenrisiko ${rain==null?'–':Number(rain)+' %'}</small></span><b>${Math.round(forecast.temperature_2m[i])} °C</b></div>`);
 });
 $('hours').innerHTML='<p>'+escapeHtml(weatherPlace)+' · '+escapeHtml($('weather').textContent)+'</p><h3>Nächste 12 Stunden</h3>'+(rows.join('')||'<p>Keine Stundenprognose verfügbar.</p>')+'<small>Open-Meteo</small>';
 if(!$('weatherDialog').open)$('weatherDialog').showModal();
}
const logos={aral:'svg',jet:'svg',shell:'svg',esso:'png',star:'png',avia:'svg',hem:'jpg',total:'svg',q1:'png'};
function brandMark(s){
 const name=(s.brand||s.name||'').trim().toLowerCase().replace(/^totalenergies/,'total');
 const key=Object.keys(logos).find(k=>name===k||name.startsWith(k+' ')||name.startsWith(k+'-'));
 return key?'<img class="brand" alt="" src="brands/'+key+'.'+logos[key]+'">':'<span class="brand plain">'+escapeHtml(name.slice(0,2).toUpperCase())+'</span>';
}
function applyFavorites(){
 $('onlyFav').setAttribute('aria-pressed',favOnly);
 $('onlyFav').textContent=(favOnly?'★':'☆')+' Favoriten'+(favorites.size?' · '+favorites.size:'');
 let shown=0;
 sortedStations().forEach((s,i)=>{
  const row=$('row-'+i);if(!row)return;
  const fav=favorites.has(s.id),star=row.querySelector('.star');
  star.setAttribute('aria-pressed',fav);star.textContent=fav?'★':'☆';
  row.hidden=favOnly&&!fav;if(!row.hidden)shown++;
 });
 $('noFav').hidden=!favOnly||shown>0;
}
function toggleFavorite(i){
 const id=sortedStations()[i].id;
 if(favorites.has(id))favorites.delete(id);else favorites.add(id);
 lsJsonSet('t_favorites',[...favorites]);applyFavorites();
}
$('onlyFav').onclick=()=>{favOnly=!favOnly;applyFavorites()};
$('maps').value=lsGet('t_maps','google');
$('maps').onchange=()=>{
 lsSet('t_maps',$('maps').value);
 const selected=list[current];
 if(selected)document.querySelector('.route').href=mapsUrl(selected);
 sortedStations().forEach((s,i)=>{const a=$('row-'+i)?.querySelector('.map');if(a)a.href=mapsUrl(s)});
};
function updateTrip(litres){
 volume=litres;
 const best=list[0],selected=list[current];
 // Compare the cheapest with the selected station, or the nearest if the best is already selected.
 const other=selected.e10>best.e10?selected:list.reduce((a,b)=>a.dist<b.dist?a:b);
 const key=other.id+'|'+best.id;
 if(key!==tripKey){
   tripKey=key;
   $('extraKm').value=Math.max(0,2*(best.dist-other.dist)).toFixed(1);
 }
 $('extra').hidden=other.e10===best.e10;
 const km=$('extraKm').valueAsNumber;
 const label=s=>(s.brand||s.name)+' ('+de(s.dist,1)+' km)';
 $('tripNote').textContent=label(best)+' statt '+label(other)+' · Vorschlag aus Hin- und Rückweg per Luftlinie. Fahrstrecke anpassen.';
 if(!Number.isFinite(km)||km<0||km>999){$('net').textContent='–';$('math').textContent='Bitte 0 bis 999 km angeben.';return}
 const saving=litres*(other.e10-best.e10),fuel=km*CAR.consumption/100*best.e10;
 const net=Math.round(saving*100)-Math.round(fuel*100);
 $('net').textContent=money(Math.abs(net)/100)+(net<0?' Mehrkosten':' gespart');
 $('net').className=net<0?'up':'down';
 $('math').textContent=de(litres,1)+' L · '+money(saving)+' Preisvorteil − '+money(fuel)+' Spritkosten';
}
$('extraKm').oninput=()=>updateTrip(volume);
const week=7*86400000;
function recordHistory(){
 const now=Date.now(),samples=lsJson('t_history',[]).filter(([time])=>time>=now-week);
 const prices={};
 for(const s of st.stations)if(s.id&&s.isOpen&&num(s.e10))prices[s.id]=Math.round(s.e10*1000);
 // Keep the latest quote per station in each quarter hour.
 const last=samples.at(-1);
 if(last&&Math.floor(last[0]/900000)===Math.floor(now/900000)&&last[2]===area)samples.pop();
 samples.push([now,prices,area]);lsJsonSet('t_history',samples);
}
// Price history as plain-language cards: traffic light, summary, times of day, week.
const BLOCKS=[['Morgens','6–10 Uhr',6,10],['Mittags','10–14 Uhr',10,14],['Nachmittags','14–18 Uhr',14,18],['Abends','18–22 Uhr',18,22],['Nachts','22–6 Uhr',22,30]];
const clock=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
function blockOf(t){const h=new Date(t).getHours();return BLOCKS.findIndex(([,, a,b])=>{const x=h<6?h+24:h;return x>=a&&x<b})}
function showHistory(){
 const s=list[current];if(!s)return;
 const now=Date.now(),cur=num(s.e10);
 const points=[...archive,...lsJson('t_history',[])].filter(([t,p])=>t>=now-week&&t<=now&&p[s.id]>0)
  .sort((a,b)=>a[0]-b[0]).map(([t,p])=>[t,p[s.id]/1000]);
 if(cur)points.push([now,cur]);
 const title='<p class="hist-where">'+escapeHtml(s.brand||s.name)+' · '+escapeHtml(s.street||'')+'</p>';
 const day=points.filter(([t])=>t>=now-86400000);
 if(day.length<3){$('trend').innerHTML=title+'<p>Es werden noch Preise gesammelt. Nach ein paar Stunden siehst du hier, wann Tanken günstig ist.</p>';return}
 const lo=day.reduce((a,b)=>b[1]<a[1]?b:a),hi=day.reduce((a,b)=>b[1]>a[1]?b:a);
 const avg=day.reduce((sum,p)=>sum+p[1],0)/day.length,price=cur||day.at(-1)[1];
 const pos=hi[1]>lo[1]?(price-lo[1])/(hi[1]-lo[1]):0;
 // Times of day from up to 7 days; a block needs at least two readings.
 const sums=BLOCKS.map(()=>[0,0]);
 points.forEach(([t,p])=>{const i=blockOf(t);if(i>=0){sums[i][0]+=p;sums[i][1]++}});
 const blocks=BLOCKS.map((b,i)=>sums[i][1]>1?[...b,sums[i][0]/sums[i][1]]:null).filter(Boolean);
 const best=blocks.length>2?blocks.reduce((a,b)=>b[4]<a[4]?b:a):null;
 const [color,icon,head,sub]=pos<.34?['good','✓','Guter Moment zum Tanken','Der Preis liegt im unteren Bereich der letzten 24 Stunden.']
  :pos<.67?['mid','~','Geht so','Mittleres Niveau der letzten 24 Stunden.']:['bad','!','Lieber warten','Gerade eher teuer im Vergleich zu den letzten 24 Stunden.'];
 const diff=price-avg,ct=n=>de(Math.abs(n)*100,1)+' ct';
 const yesterday=new Date(lo[0]).toDateString()!==new Date().toDateString();
 let html=title+`<div class="hist-card"><div class="light"><i class="${color}">${icon}</i><div><b>${head}</b><small>${sub}</small></div></div>
 <ul class="facts"><li>Jetzt<b>${de(price,3)} €</b></li><li>Günstigster (24 h)<b>${de(lo[1],3)} € · ${clock(lo[0])}</b></li><li>Teuerster (24 h)<b>${de(hi[1],3)} € · ${clock(hi[0])}</b></li></ul></div>`;
 html+=`<div class="hist-card"><p class="say">Gerade kostet E10 <strong>${de(price,3)} €</strong>. ${Math.abs(diff)<.0005?'Das ist <em>genau der Schnitt</em> der letzten 24 Stunden.':'Das ist <em class="'+(diff<0?'good':'bad')+'">'+ct(diff)+' '+(diff<0?'günstiger':'teurer')+'</em> als der Schnitt der letzten 24 Stunden.'} Am günstigsten war es ${yesterday?'gestern':'heute'} um <strong>${clock(lo[0])} Uhr</strong>.</p>
 ${best?`<div class="tip">💡 Tipp: Meist am günstigsten <b>${best[0].toLowerCase()} (${best[1]})</b>.</div>`:''}</div>`;
 if(blocks.length>2){
  const bmin=Math.min(...blocks.map(b=>b[4])),bmax=Math.max(...blocks.map(b=>b[4]));
  html+='<h3>Wann tanken?</h3><div class="hist-card">'+blocks.map(([n,r,,,p])=>{
   const f=bmax>bmin?(p-bmin)/(bmax-bmin):0,[c,l]=f<.25?['good','günstig']:f<.7?['mid','mittel']:['bad','teuer'];
   return `<div class="slot${p===bmin?' best':''}"><span>${n}<small>${r}</small></span><span class="pill ${c}">${l}</span><b>${de(p,3)}</b></div>`}).join('')+'</div>';
 }
 const days=[];
 for(let i=0;i<7;i++){
  const d=new Date();d.setDate(d.getDate()-i);
  const ps=points.filter(([t])=>new Date(t).toDateString()===d.toDateString());
  if(ps.length)days.push([d,ps.reduce((a,b)=>b[1]<a[1]?b:a),i]);
 }
 if(days.length>1){
  const dmin=Math.min(...days.map(d=>d[1][1]));
  html+='<h3>Tiefstpreis pro Tag</h3><div class="hist-card">'+days.map(([d,[t,p],i])=>`<div class="day${p===dmin?' top':''}"><span class="${i?'':'today'}">${i?d.toLocaleDateString('de-DE',{weekday:'short'}):'Heute'}</span><small>${d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})} · um ${clock(t)}</small><b>${de(p,3)}</b></div>`).join('')+'</div>';
 }
 $('trend').innerHTML=html;
}
fetch('./prices.json').then(r=>r.json()).then(data=>{if(Array.isArray(data.samples)){archive=data.samples;showHistory()}}).catch(()=>{});

if('serviceWorker' in navigator&&window.isSecureContext&&!window.localPreview){
 navigator.serviceWorker.register('./offline.js').catch(()=>{});
}
