// Pixel panorama. Work in a small integer grid and scale with CSS.
function drawNight(price) {
 const canvas=document.getElementById('night');
 const w=canvas.width=Math.max(210,Math.round(canvas.clientWidth*104/canvas.clientHeight));
 const ctx=canvas.getContext('2d'),rand=randomSource(431);
 const ink='#0b1021', sky='#14132f', ice='#a5fff4', peach='#ff8863';
 function box(x,y,width,height,color){
  ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),width,height);
 }
 function orb(x,y,r,color){
  for(let i=-r;i<=r;i++){
   const dx=Math.round(Math.sqrt(r*r-i*i));
   box(x-dx,y+i,dx*2+1,1,color);
  }
 }
 function glow(x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'transparent');
  box(x-r,y-r,2*r,2*r,light);
 }
 const horizon=ctx.createLinearGradient(0,0,0,77);
 [sky,'#2b245b','#62478d','#d57496','#ffab78'].forEach((v,i)=>horizon.addColorStop(i/4,v));
 box(0,0,w,104,horizon);
 const sign=w-Math.round(Math.max(43,Math.min(w*.16,74))),roof=sign-105;
 const moon=Math.round(roof*.57);
 for(let i=0;i<w/2;i++){
  const x=rand()*w,y=rand()*50;
  if(i%19===0){box(x-1,y,3,1,'#e1acff');box(x,y-1,1,3,'#e1acff')}
  box(x,y,1,1,rand()<.5?'#ffffff66':'#fff');
 }
 glow(moon,28,40,'#ffb490aa');
 orb(moon,28,15,'#fff2c3');
 for(let i=0;i<5;i++)box(moon-16,32+i*3,34,1,'#ed967f');
 for(let i=0;i<w/10;i++){
  const x=rand()*w,y=20+rand()*33;
  box(x,y,5+Math.floor(rand()*32),1,'#ff999f66');
  box(x+6,y-2,Math.floor(rand()*14),2,'#613c8266');
 }
 // Hannover skyline and the Telemax mast.
 for(let layer=0;layer<2;layer++){
  for(let x=0;x<w;){
   const b=5+Math.floor(rand()*15),y=43+layer*11+Math.floor(rand()*20);
   const tone=layer?'#212344':'#513869';
   box(x,y,b,79-y,tone);box(x+2,y-2,b-4,2,tone);
   for(let j=x+2;j<x+b-1;j+=3)for(let k=y+2;k<76;k+=4)
     if(rand()>.56)box(j,k,1,2,rand()>.5?'#ffa77c':'#9494d9');
   x+=b+1;
  }
 }
 const mast=Math.floor(roof*.22);
 box(mast,10,1,64,ink);box(mast-1,23,3,48,ink);
 for(let i=0;i<4;i++){box(mast-4,24+i*3,10,2,ink);box(mast-4,24+i*3,6,1,'#a897dc')}
 box(mast,10,1,2,'#ff7760');glow(mast,10,5,'#ff5656aa');
 box(0,76,w,28,ink);
 for(let i=0;i<w;i++)box(rand()*w,77+rand()*22,Math.ceil(rand()*12),1,'#5d569434');
 for(let x=0;x<w;x+=26)box(x,95,16,1,'#958cab');
 // Convenience store, fluorescent canopy, pumps.
 box(roof+18,51,63,26,ink);
 for(let x=roof+20;x<roof+78;x+=8){
  box(x,55,7,17,'#5084a4');box(x,55,7,5,ice);
  for(let i=0;i<6;i++)box(x+rand()*5,62+rand()*9,2,2,rand()<.5?'#ffc483':'#c6fbff');
 }
 box(roof,40,96,10,ink);box(roof,40,96,5,'#fb5144');
 box(roof,40,96,1,'#ffcd87');box(roof,46,96,2,'#fff1c4');
 for(const x of [roof+8,roof+42,roof+80]){
  box(x,49,4,29,ink);box(x,50,1,20,'#b7d1fd');
  box(x-4,61,12,17,ink);box(x-3,62,9,13,'#ed4d47');
  box(x-2,63,7,6,ink);box(x-1,64,5,2,ice);
  box(x-6,77,16,2,'#8388ab');glow(x,49,15,'#ffd39799');
 }
 box(sign,26,32,52,ink);box(sign+1,27,30,11,peach);
 box(sign+1,49,30,2,ice);box(sign+4,53,24,24,'#252846');
 box(sign-2,78,36,2,'#8486a3');
 const digits={'0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71111','8':'75757','9':'75717','E':'74647','-':'00700'};
 function led(value,x,y,color){
  for(const char of value){
   if(char===','){box(x,y+4,1,2,color);x+=2;continue}
   [...digits[char]].forEach((bits,row)=>{
    for(let i=0;i<3;i++)if(bits & (4>>i))box(x+i,y+row,1,1,color);
   });x+=4;
  }
 }
 led('E10',sign+11,30,ink);led(price?de(price,3):'-,---',sign+7,41,ice);
 for(const x of [roof+9,roof+44,roof+82,sign+17]){
  for(let i=0;i<42;i++)box(x-8+rand()*14,80+rand()*19,1+Math.floor(rand()*7),1,rand()<.5?'#ff646550':'#7feeff44');
 }
 // Black Mokka in profile.
 const car=roof+18;
 box(car,77,46,5,'#050817');box(car+2,71,41,8,'#080e20');
 box(car+4,69,32,3,'#141728');box(car+8,64,21,6,'#111427');
 box(car+7,64,22,1,'#ff996a');box(car+10,65,8,4,'#58648a');
 for(let i=0;i<4;i++)box(car+20,65+i,8+i,1,'#939ac0');
 box(car+1,72,5,2,'#ff5355');box(car+38,72,6,1,ice);
 box(car+9,71,27,1,'#686587');glow(car+43,73,10,'#7ffbff8c');
 for(const x of [car+10,car+34]){orb(x,79,4,'#060817');orb(x,79,2,'#95869e');box(x,78,2,2,ink)}
}
