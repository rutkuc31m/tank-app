// Local preferences and observations. No keys or coordinates are sent to map providers until a route is opened.
let area='',forecast=null,favOnly=false,archive=[],volume=0;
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
 area='';st.stations=[];st.updated=null;st.prevPrices={};current=0;list=[];shown=[];
}
function bindArea(pos,saved){
 const key=[st.useGps?'gps':'city',Number(pos.lat).toFixed(3),Number(pos.lng).toFixed(3),MAX_RADIUS].join('/');
 if(area===key)return;
 // Small GPS movements keep the list; only the distances change until new prices arrive.
 const [mode,lat,lng]=area.split('/');
 if(mode==='gps'&&st.useGps&&st.stations.length&&kmBetween({lat:+lat,lng:+lng},pos)<=5){
   st.stations=st.stations.map(s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng)?{...s,dist:Math.round(kmBetween(pos,s)*10)/10}:s);
   area=key;return;
 }
 clearArea();area=key;
 if(saved?.area===key&&Array.isArray(saved.stations)){
   st.stations=plausibleStations(saved.stations);st.updated=new Date(saved.ts);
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
  rows.push(`<div class="forecast"><time>${time}</time><span>${weatherType(forecast.weather_code[i])[1]}<small>Regenrisiko ${rain==null?'–':Number(rain)+' %'}</small>${Number.isFinite(rain)?`<i class="rain-track" aria-hidden="true" style="--rain:${Math.min(100,Math.max(0,rain))}%"></i>`:''}</span><b>${Math.round(forecast.temperature_2m[i])} °C</b></div>`);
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
 let visible=0;
 shown.forEach((s,i)=>{
  const row=$('row-'+i);if(!row)return;
  const fav=favorites.has(s.id),star=row.querySelector('.star');
  star.setAttribute('aria-pressed',fav);star.textContent=fav?'★':'☆';
  row.hidden=favOnly&&!fav;if(!row.hidden)visible++;
 });
 kuerzen();
 $('noFav').hidden=!favOnly||visible>0;
 $('noFav').textContent=favorites.size?'Keiner deiner Favoriten liegt im gewählten Umkreis.':'Hier gibt es noch keine Favoriten. Tippe auf den Stern einer Station.';
}
function toggleFavorite(i){
 const id=shown[i].id;
 if(favorites.has(id))favorites.delete(id);else favorites.add(id);
 lsJsonSet('t_favorites',[...favorites]);applyFavorites();
}
$('onlyFav').onclick=()=>{favOnly=!favOnly;applyFavorites()};
$('maps').value=lsGet('t_maps','google');
$('maps').onchange=()=>{
 lsSet('t_maps',$('maps').value);
 const selected=list[current];
 if(selected)document.querySelector('.route').href=mapsUrl(selected);
 shown.forEach((s,i)=>{const a=$('row-'+i)?.querySelector('.map');if(a)a.href=mapsUrl(s)});
 if(list.length)updateTrip(volume);
};
// Detour check without input: compare every open station with the nearest one.
// Extra distance = there and back, straight line × ROAD as a road estimate.
let spend=0;
function updateTrip(litres,euros=spend){
 volume=litres;spend=euros;
 // All open stations in the radius, not just the listed ones: the nearest is often not among the cheapest.
 const open=allStations().filter(s=>s.isOpen&&num(s.e10));
 const near=open.length>1&&open.reduce((a,b)=>b.dist<a.dist?b:a);
 const cheap=near&&open.reduce((a,b)=>b.e10<a.e10||b.e10===a.e10&&b.dist<a.dist?b:a);
 $('extra').hidden=!near||cheap.e10>=near.e10;
 $('urteil').hidden=true;
 if($('extra').hidden)return;
 const km=s=>Math.max(0,2*(s.dist-near.dist)*ROAD),drive=s=>km(s)*CAR.consumption/100*s.e10;
 const net=s=>litres*(near.e10-s.e10)-drive(s);
 const best=open.reduce((a,b)=>net(b)>net(a)?b:a,near),go=best!==near&&net(best)>=.1;
 const name=s=>escapeHtml(s.brand||s.name),ct=s=>de((near.e10-s.e10)*100,1)+' ct';
 const eur=n=>de(n,Number.isInteger(n)?0:2)+' €';
 const tank=full?'vollmachst':'für '+eur(Math.round(euros*100)/100)+' tankst';
 // Smallest fill-up (in euros) where the saving covers the detour.
 const from=s=>{const l=drive(s)/(near.e10-s.e10);return l>CAR.tank?'Lohnt sich nicht mal beim Volltank.':'Lohnt sich ab ca. '+de(Math.ceil(l*s.e10),0)+' € Tanken.'};
 const where=st.useGps&&st.gpsPos?'ab deinem Standort':'ab '+escapeHtml(st.ipLoc?.city||'Ortsmitte');
 // Stations outside the list have no row to jump to, so offer the route instead.
 const link=s=>list.includes(s)?(list[current]===s?'':`<button class="action" onclick="selectStation(${list.indexOf(s)},true)">${name(s)} anzeigen →</button>`)
  :Number.isFinite(s.lat)&&Number.isFinite(s.lng)?`<a class="action" style="display:inline-block" href="${mapsUrl(s)}" target="_blank" rel="noopener">Route zu ${name(s)} →</a>`:'';
 let html;
 if(go){
  html=`<div class="verdict good"><i>✓</i><div><b>Ja, fahr zu ${name(best)}</b><small>Du sparst ${money(net(best))}, wenn du ${tank}</small></div></div>
  <p>${ct(best)} billiger als ${name(near)}, nur ${de(km(best),1)} km Umweg. ${from(best)}</p>`+link(best);
 }else{
  html=`<div class="verdict bad"><i>✕</i><div><b>Nein, tank bei ${name(near)}</b><small>${de(near.dist,1)} km entfernt</small></div></div>
  <p>${name(cheap)} ist ${ct(cheap)} billiger, aber wenn du ${tank}, kostet der Umweg (${de(km(cheap),1)} km) mehr, als du sparst. ${from(cheap)}</p>`+(list.includes(near)?'':link(near));
 }
 // Verdict for the selected station, right above the route button.
 const sel=list[current];
 if(sel&&open.some(s=>s.id===sel.id)){
  const target=go?best:near,same=sel.id===target.id,mine=net(sel),amount=full?'beim Volltank':'bei '+eur(Math.round(euros*100)/100);
  $('urteil').className=same?'good':'bad';
  $('urteil').innerHTML=same?(go?`<b>Umweg lohnt sich</b> Du sparst ${money(mine)} ${amount}`:'<b>Kein Umweg nötig</b> Die nächste Station ist die beste Wahl')
   :`<b>${go&&mine>=.1?'Es geht noch günstiger':'Umweg lohnt sich nicht'}</b> `+(go||mine<=0?`${name(target)} ist ${de(target.dist,1)} km weg und ${amount} unterm Strich günstiger`:`Du sparst nur ${money(mine)} ${amount}`);
  $('urteil').hidden=false;
  if(!same&&$('difference').textContent.startsWith('✓')){$('difference').textContent='Bester Literpreis';$('basis').textContent=go||mine<=0?'Mit Umweg ist '+(target.brand||target.name)+' günstiger':'Der Umweg bringt fast nichts';}
 }
 $('trip').innerHTML=html+`<small class="hint">Hin und zurück ${where}, Straßen-km geschätzt · Mokka 7,0 L/100 km</small>`;
}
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
// Until enough own readings exist, the Niedersachsen daily average (SpritFuchs) fills the gaps.
const BLOCKS=[['Morgens','6–10 Uhr',6,10],['Mittags','10–14 Uhr',10,14],['Nachmittags','14–18 Uhr',14,18],['Abends','18–22 Uhr',18,22],['Nachts','22–6 Uhr',22,30]];
const clock=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let region={name:'',days:[]};
function blockOf(t){const h=new Date(t).getHours();return BLOCKS.findIndex(([,, a,b])=>{const x=h<6?h+24:h;return x>=a&&x<b})}
function showHistory(){
 const s=list[current];if(!s)return;
 const now=Date.now(),cur=num(s.e10);
 const points=[...archive,...lsJson('t_history',[])].filter(([t,p])=>t>=now-week&&t<=now&&p[s.id]>0)
  .sort((a,b)=>a[0]-b[0]).map(([t,p])=>[t,p[s.id]/1000]);
 if(cur)points.push([now,cur]);
 const title='<p class="hist-where">'+escapeHtml(s.brand||s.name)+' · '+escapeHtml(s.street||'')+'</p>';
 const day=points.filter(([t])=>t>=now-86400000),own=day.length>=3;
 const oldest=ymd(new Date(now-7*86400000)),nds=region.days.filter(d=>d.date>=oldest&&d.e10>0);
 const ndsAvg=nds.length?nds.reduce((sum,d)=>sum+d.e10,0)/nds.length:0;
 const price=cur||day.at(-1)?.[1];
 if(!price||(!own&&!nds.length)){$('trend').innerHTML=title+'<p>Es werden noch Preise gesammelt. Nach ein paar Stunden siehst du hier, wann Tanken günstig ist.</p>';return}
 const ct=n=>de(Math.abs(n)*100,1)+' ct',weekday=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'long'});
 // Times of day from up to 7 days; a block needs at least two readings.
 const sums=BLOCKS.map(()=>[0,0]);
 points.forEach(([t,p])=>{const i=blockOf(t);if(i>=0){sums[i][0]+=p;sums[i][1]++}});
 const blocks=BLOCKS.map((b,i)=>sums[i][1]>1?[...b,sums[i][0]/sums[i][1]]:null).filter(Boolean);
 const best=blocks.length>2?blocks.reduce((a,b)=>b[4]<a[4]?b:a):null;
 const tip=best?`Meist am günstigsten <b>${best[0].toLowerCase()} (${best[1]})</b>.`:'';
 let light,facts,say,scale='';
 if(own){
  const lo=day.reduce((a,b)=>b[1]<a[1]?b:a),hi=day.reduce((a,b)=>b[1]>a[1]?b:a);
  const avg=day.reduce((sum,p)=>sum+p[1],0)/day.length,pos=hi[1]>lo[1]?(price-lo[1])/(hi[1]-lo[1]):0,diff=price-avg;
  if(hi[1]>lo[1])scale=`<div class="price-scale" aria-hidden="true" style="--position:${pos*100}%"><span>${de(lo[1],3)}</span><i></i><span>${de(hi[1],3)}</span></div>`;
  light=pos<.34?['good','✓','Guter Moment zum Tanken','Der Preis liegt im unteren Bereich der letzten 24 Stunden.']
   :pos<.67?['mid','~','Geht so','Mittleres Niveau der letzten 24 Stunden.']:['bad','!','Lieber warten','Gerade eher teuer im Vergleich zu den letzten 24 Stunden.'];
  facts=`<li>Günstigster (24 h)<b>${de(lo[1],3)} € · ${clock(lo[0])}</b></li><li>Teuerster (24 h)<b>${de(hi[1],3)} € · ${clock(hi[0])}</b></li>`;
  if(hi[1]-lo[1]<.0005){
   light=['mid','~','Preis unverändert','Der Preis hat sich in unseren Messungen der letzten 24 Stunden nicht bewegt.'];
   facts=`<li>Jetzt<b>${de(price,3)} €</b></li>`;
  }
  const yesterday=new Date(lo[0]).toDateString()!==new Date().toDateString();
  say=hi[1]-lo[1]<.0005?'Ob Warten sich lohnt, lässt sich daraus nicht ablesen.':(Math.abs(diff)<.0005?'Das ist <em>genau der Schnitt</em> der letzten 24 Stunden.':'Das ist <em class="'+(diff<0?'good':'bad')+'">'+ct(diff)+' '+(diff<0?'günstiger':'teurer')+'</em> als der Schnitt der letzten 24 Stunden.')
   +` Am günstigsten war es ${yesterday?'gestern':'heute'} um <strong>${clock(lo[0])} Uhr</strong>.`;
 }else{
  const diff=price-ndsAvg,low=nds.reduce((a,b)=>b.e10<a.e10?b:a);
  light=diff<=-.02?['good','✓','Guter Preis','Günstiger als der Schnitt in '+region.name+' der letzten 7 Tage.']
   :diff<.02?['mid','~','Normaler Preis','Etwa auf dem Niveau von '+region.name+' der letzten 7 Tage.']:['bad','!','Eher teuer','Teurer als der Schnitt in '+region.name+' der letzten 7 Tage.'];
  facts=`<li>Jetzt hier<b>${de(price,3)} €</b></li><li>Ø ${escapeHtml(region.name)} (7 Tage)<b>${de(ndsAvg,3)} €</b></li><li>Günstigster Tag<b>${weekday(low.date)} · ${de(low.e10,3)} €</b></li>`;
  say=(Math.abs(diff)<.0005?'Das ist <em>genau der Schnitt</em>':'Das ist <em class="'+(diff<0?'good':'bad')+'">'+ct(diff)+' '+(diff<0?'günstiger':'teurer')+'</em> als der Schnitt')+` in ${escapeHtml(region.name)} der letzten 7 Tage.`;
 }
 let html=title+`<div class="hist-card"><div class="light"><i class="${light[0]}">${light[1]}</i><div><b>${light[2]}</b><small>${light[3]}</small></div></div>${scale}<ul class="facts">${facts}</ul><p class="say">${say}</p>${tip&&`<p class="tipzeile">${tip}</p>`}</div>`;
 if(blocks.length>2){
  const bmin=Math.min(...blocks.map(b=>b[4])),bmax=Math.max(...blocks.map(b=>b[4]));
  html+='<section class="periods"><h3>Wann tanken?</h3><div class="hist-card">'+blocks.map(([n,r,,,p])=>{
   const f=bmax>bmin?(p-bmin)/(bmax-bmin):0,[c,l]=f<.25?['good','günstig']:f<.7?['mid','mittel']:['bad','teuer'];
   return `<div class="slot${p===bmin?' best':''}"><span>${n}<small>${r}</small></span><span class="pill ${c}">${l}</span><b>${de(p,3)}</b></div>`}).join('')+'</div></section>';
 }
 // One row per day: own lowest price where we have readings, otherwise the regional average.
 const rows=[];
 for(let i=0;i<7;i++){
  const d=new Date();d.setDate(d.getDate()-i);
  const ps=points.filter(([t])=>new Date(t).toDateString()===d.toDateString());
  const reg=nds.find(x=>x.date===ymd(d));
  if(ps.length>1||(ps.length&&!reg)){const [t,p]=ps.reduce((a,b)=>b[1]<a[1]?b:a);rows.push([d,i,p,t===now?"jetzt":"um "+clock(t),false])}
  else if(reg)rows.push([d,i,reg.e10,'Ø '+region.name,true]);
 }
 if(rows.length>1){
  const mixed=rows.some(r=>r[4])&&rows.some(r=>!r[4]),dmin=mixed?null:Math.min(...rows.map(r=>r[2]));
  html+='<section class="periods"><h3>Preise der Woche</h3><div class="hist-card">'+rows.map(([d,i,p,note,isRegion])=>`<div class="day${p===dmin?' top':''}${isRegion?' region':''}"><span class="${i?'':'today'}">${i?d.toLocaleDateString('de-DE',{weekday:'long'}):'Heute'}</span><small>${d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})} · ${escapeHtml(note)}</small><b>${de(p,3)}</b></div>`).join('')+'</div></section>';
 }
 if(nds.length&&(!own||rows.some(r=>r[4])))html+='<small class="credit">Ø '+escapeHtml(region.name)+': <a href="https://derspritfuchs.de/open-data" target="_blank" rel="noopener">SpritFuchs</a> / Tankerkönig, CC BY-NC-SA 4.0. Wird durch eigene Messungen ersetzt.</small>';
 $('trend').innerHTML=html;
}
// Clean readings stored before the price check existed.
lsJsonSet('t_history',plausibleSamples(lsJson('t_history',[])));
fetch('./prices.json').then(r=>r.json()).then(data=>{
 if(Array.isArray(data.samples))archive=plausibleSamples(data.samples);
 if(Array.isArray(data.state?.days))region={name:data.state.name||'Region',days:data.state.days};
 showHistory();
}).catch(()=>{});

if('serviceWorker' in navigator&&window.isSecureContext&&!window.localPreview){
 navigator.serviceWorker.register('./offline.js').catch(()=>{});
}
