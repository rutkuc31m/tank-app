// Local preferences and observations. No keys or coordinates are sent to map providers until a route is opened.
let area='',forecast=null,favOnly=false,periodHours=24,archive=[],tripKey='',volume=0;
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
function showHistory(){
 const s=list[current];if(!s)return;
 const now=Date.now(),start=now-periodHours*3600000;
 const points=[...archive,...lsJson('t_history',[])].filter(([t,p])=>t>=start&&t<=now&&p[s.id]>0)
  .sort((a,b)=>a[0]-b[0]).map(([t,p])=>[t,p[s.id]/1000]);
 document.querySelectorAll('[data-hours]').forEach(b=>b.classList.toggle('on',+b.dataset.hours===periodHours));
 const title='<p>'+escapeHtml(s.brand||s.name)+' · '+escapeHtml(s.street||'')+'</p>';
 if(points.length<2){$('trend').innerHTML=title+'<p>Ab zwei Messungen siehst du hier den Verlauf.</p>';return}
 const prices=points.map(p=>p[1]),min=Math.min(...prices),max=Math.max(...prices);
 const width=Math.max(280,$('history').clientWidth),x=t=>8+(t-start)/(now-start)*(width-16),y=p=>max===min?70:126-(p-min)/(max-min)*112;
 const path=points.map(([t,p],i)=>(i&&t-points[i-1][0]<3*3600000?'L':'M')+x(t)+' '+y(p)).join(' ');
 $('trend').innerHTML=title+`<div class="metrics"><b>Min. ${de(min,3)} €</b><span>Max. ${de(max,3)} €</span></div>
 <svg class="curve" role="img" aria-label="E10-Preis in Euro pro Liter" viewBox="0 0 ${width} 140" preserveAspectRatio="none">
 <path d="M8 14H${width-8}M8 70H${width-8}M8 126H${width-8}" stroke="#ffffff30" stroke-dasharray="4 5"/>
 <path d="${path}" fill="none" stroke="#efb574" stroke-width="3"/>${points.map(([t,p])=>'<circle cx="'+x(t)+'" cy="'+y(p)+'" r="3" fill="#fed19a"/>').join('')}
 <circle id="marker" r="7" stroke="#fff" fill="#956335"/></svg>
 <div class="metrics"><small>−${periodHours===24?'24 h':'7 Tage'}</small><output id="reading"></output><small>Jetzt</small></div>
 <input id="scrub" aria-label="Messung" type="range" min="0" max="${points.length-1}" value="${points.length-1}">`;
 function show(i){
  const [t,p]=points[i];$('marker').setAttribute('cx',x(t));$('marker').setAttribute('cy',y(p));
  $('reading').textContent=stamp(t)+' · '+de(p,3)+' €/L';
 }
 $('scrub').oninput=e=>show(+e.target.value);show(points.length-1);
 document.querySelector('.curve').onclick=e=>{
  const box=e.currentTarget.getBoundingClientRect(),at=(e.clientX-box.left)*width/box.width;
  const i=points.reduce((best,[t],j)=>Math.abs(x(t)-at)<Math.abs(x(points[best][0])-at)?j:best,0);
  $('scrub').value=i;show(i);
 };
}
document.querySelectorAll('[data-hours]').forEach(b=>b.onclick=()=>{periodHours=+b.dataset.hours;showHistory()});
fetch('./prices.json').then(r=>r.json()).then(data=>{if(Array.isArray(data.samples)){archive=data.samples;showHistory()}}).catch(()=>{});

if('serviceWorker' in navigator&&window.isSecureContext&&!window.localPreview){
 navigator.serviceWorker.register('./offline.js').catch(()=>{});
}
