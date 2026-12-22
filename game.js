const winds=['Itä','Etelä','Länsi','Pohjoinen'], dragons=['Punainen','Vihreä','Valkoinen']
const values=[1,2,4,8,16,24,32,48,64,96,128]
const count=(a,t)=>a.filter(x=>x===t).length
const sort=a=>a.sort((x,y)=>x-y)
const remove=(a,t)=>{let i=a.indexOf(t);if(i<0)throw Error('Puuttuva laatta '+t);a.splice(i,1)}
const suit=t=>Math.floor(t/9)
const seat=(g,i)=>(i-g.dealer+4)%4
function score(g,i,extra=null,rob=false){
 const p=g.players[i],self=extra===null,hand=sort(self?[...p.h]:[...p.h,extra])
 const all=hand.concat(p.m.flatMap(m=>m.tiles)), wind=seat(g,i)
 const suits=new Set(all.filter(t=>t<27).map(suit)), honors=all.some(t=>t>=27)
 let best=null
 function evaluate(groups,pair,special){
  if(isZJ(g)){
   const result=zjScore(g,i,extra,rob,hand,groups,pair,special)
   if(!best||result.points>best.points)best=result
   return
  }
  let items=[]
  const add=(name,n)=>items.push([name,n])
  if(self){
   add(g.replacement?'Korvausnosto':'Oma nosto',1)
   if(!p.d.length&&!g.called)add(wind?'Maan siunaus':'Taivaan siunaus',10)
  }
  if(rob)add('Kongin ryöstö',1)
  if(!g.wall.length&&!rob)add(self?'Viimeinen nosto':'Viimeinen poisheitto',1)
  if(!p.m.some(m=>!m.hidden))add('Suljettu käsi',1)
  if(special)add(...special)
  else {
   const sets=groups.concat(p.m.map(m=>m.tiles)), triples=sets.filter(a=>a[0]===a[1]).map(a=>a[0])
   if(!triples.length)add('Neljä suoraa',1)
   if(triples.length===4){
    add('Neljä kolmosta',3)
    if(!p.m.some(m=>!m.hidden)&&(self||extra===pair))add('Neljä piilokolmosta',8)
   }
   if(sets.every(a=>a.length===4))add('Neljä kongia',18)
   if(triples.includes(27+wind))add('Oma tuuli',1)
   if(triples.includes(27+g.round))add('Kierrostuuli',1)
   let ds=triples.filter(t=>t>=31),ws=triples.filter(t=>t>=27&&t<31)
   if(ds.length===3)add('Kolme suurta lohikäärmettä',8)
   else if(ds.length===2&&pair>=31)add('Kolme pientä lohikäärmettä',5)
   else ds.forEach(t=>add(dragons[t-31]+' lohikäärme',1))
   if(ws.length===4)add('Neljä suurta tuulta',15)
   if(ws.length===3&&pair>=27&&pair<31)add('Neljä pientä tuulta',10)
   if(!p.m.length&&!honors&&suits.size===1&&[0,1,2,3,4,5,6,7,8].every(r=>count(hand,9*suit(hand[0])+r)>=(r===0||r===8?3:1)))add('Yhdeksän porttia',15)
  }
  if(!suits.size)add('Vain arvotiiliä',10)
  if(suits.size===1)add(honors?'Puoliväri':'Täysväri',honors?3:7)
  if(!p.f.length)add('Ei kukkia tai vuodenaikoja',1)
  for(let k=0;k<2;k++){
   let base=34+k*4
   if(p.f.includes(base+wind))add(k?'Oma vuodenaika':'Oma kukka',1)
   if(p.f.filter(t=>t>=base&&t<base+4).length===4)add(k?'Kaikki vuodenajat':'Kaikki kukat',2)
  }
  if(p.f.length===8)add('Kaikki bonuslaatat',8)
  const fan=items.reduce((s,x)=>s+x[1],0)
  if(!best||fan>best.fan)best={items,fan,base:values[Math.min(10,fan)],hand,groups,pair}
 }
 if(!p.m.length){
  if([0,8,9,17,18,26,27,28,29,30,31,32,33].every(t=>hand.includes(t))&&new Set(hand).size===13)evaluate([],null,['Kolmetoista orpoa',13,'orphans'])
  if(hand.every(t=>count(hand,t)%2===0))evaluate([],null,['Seitsemän paria',5,'pairs'])
 }
 function split(a,sets,pair){
  if(!a.length)return evaluate(sets,pair)
  let t=a[0]
  if(a[2]===t)split(a.slice(3),[...sets,a.slice(0,3)],pair)
  if(t<27&&t%9<7&&a.includes(t+1)&&a.includes(t+2)){
   let b=a.slice(1); remove(b,t+1);remove(b,t+2)
   split(b,[...sets,[t,t+1,t+2]],pair)
  }
 }
 for(let t of new Set(hand))if(count(hand,t)>=2){
  let a=hand.slice();remove(a,t);remove(a,t);split(a,[],t)
 }
 return best
}
function deal(previous){
 const g={...previous,players:previous.players.map(({name,ai,pts})=>({name,ai,pts,h:[],m:[],d:[],f:[]})),discards:[],wall:Array.from({length:isZJ(previous)?136:144},(_,i)=>i<136?i%34:i-102),called:false,result:null,offer:null,last:null,queue:[],number:(previous.number||0)+1}
 for(let i=g.wall.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[g.wall[i],g.wall[j]]=[g.wall[j],g.wall[i]]}
 if(isZJ(g))g.reserve=g.wall.splice(0,14)
 for(let p of g.players){while(p.h.length<13)take(g,p);sort(p.h)}
 draw(g,g.dealer)
 return g
}
function take(g,p,back=false){
 while(g.wall.length){
  let t
  if(back&&isZJ(g)){
   t=g.reserve.shift()
   g.reserve.push(g.wall.shift())
  }else t=back?g.wall.shift():g.wall.pop()
  if(t<34){p.h.push(t);g.replacement=back;return t}
  p.f.push(t);back=true
 }
 return null
}
function draw(g,i,back=false){
 g.turn=i;g.offer=null;g.phase='play';g.drawn=take(g,g.players[i],back)
 if(g.drawn===null)finish(g,null)
}
function finish(g,i,result){
 let delta=[0,0,0,0],from=g.offer?.from??null
 const responsible=isZJ(g)&&i!==null?zjResponsible(g,i):from
 if(i!==null)for(let j=0;j<4;j++)if(j!==i){
  if(isZJ(g)){
   const base=result.points
   delta[j]=responsible===null||base<=25?-base:j===responsible?50-3*base:-25
  }else delta[j]=-result.base*(from===null||from===j?2:1)
  delta[i]-=delta[j]
 }
 g.players.forEach((p,j)=>p.pts+=delta[j])
 g.phase='end';g.result={...result,i,from,responsible,rob:!!g.offer?.rob,delta}
}
function lastDeal(g){
 if(isZJ(g))return g.number>=(g.dealLimit||16)
 if(g.dealLimit)return g.number>=g.dealLimit
 return g.round===3&&g.dealer===3&&g.result.i!==null&&g.result.i!==g.dealer
}
function nextDeal(g){
 if(lastDeal(g))return {...g,phase:'done'}
 if(isZJ(g)||g.dealLimit||(g.result.i!==null&&g.result.i!==g.dealer)){
  g.dealer=(g.dealer+1)%4
  if(!g.dealer)g.round++
 }
 return deal(g)
}
function offer(g,t,rob=false){
 const from=g.turn
 g.offer={from,t,rob};g.queue=[]
 let calls=[],chow=[]
 for(let n=1;n<4;n++){
  let i=(from+n)%4,h=g.players[i].h,s=score(g,i,t,rob)
  if(wins(g,s))g.queue.push({i,opts:[{type:'Mahjong',s}]})
  if(rob||!g.wall.length)continue
  let opts=[]
  if(count(h,t)>=3)opts.push({type:'Kong',use:[t,t,t]})
  if(count(h,t)>=2)opts.push({type:'Pung',use:[t,t]})
  if(opts.length)calls.push({i,opts})
  if(n===1&&t<27)for(let x=t-2;x<=t;x++){
   let use=[x,x+1,x+2].filter(v=>v!==t)
   if(use.every(v=>suit(v)===suit(t)&&h.includes(v)))chow.push({type:'Chow',use})
  }
 }
 g.queue.push(...calls)
 if(chow.length)g.queue.push({i:(from+1)%4,opts:chow})
 advance(g)
}
function advance(g){
 if(g.queue.length){g.phase='claim';g.turn=g.queue[0].i;return}
 let {from,t,rob}=g.offer
 if(rob){
  let p=g.players[from];remove(p.h,t);sort(p.h)
  p.m.find(m=>m.tiles[0]===t&&m.tiles[1]===t).tiles.push(t)
  draw(g,from,true)
 }else draw(g,(from+1)%4)
}
function claim(g,opt){
 let {i}=g.queue.shift(),p=g.players[i],{from,t}=g.offer
 if(!opt)return advance(g)
 if(opt.s)return finish(g,i,opt.s)
 g.players[from].d.pop();g.last=null
 opt.use.forEach(x=>remove(p.h,x))
 p.m.push({tiles:sort([...opt.use,t])})
 g.called=true;g.queue=[];g.offer=null;g.drawn=null;g.phase='play'
 if(opt.type==='Kong')draw(g,i,true)
}
function discard(g,index){
 let p=g.players[g.turn],t=p.h.splice(index,1)[0]
 if(isZJ(g))g.discards.push({from:g.turn,t})
 sort(p.h);p.d.push(t);g.last=g.turn;offer(g,t)
}
function kongs(g){
 let p=g.players[g.turn]
 return g.drawn===null||!g.wall.length?[]:[...new Set(p.h)].filter(t=>count(p.h,t)===4||p.m.some(m=>m.tiles[0]===t&&m.tiles[1]===t))
}
function kong(g,t){
 let p=g.players[g.turn];g.called=true
 if(count(p.h,t)<4)return offer(g,t,true)
 p.h=sort(p.h.filter(x=>x!==t));p.m.push({tiles:[t,t,t,t],hidden:true});draw(g,g.turn,true)
}
function bot(g){
 let i=g.turn,p=g.players[i],h=p.h
 const advanced=['normal','hard'].includes(g.difficulty)
 const valuable=t=>t>=31||t===27+seat(g,i)||(!isZJ(g)&&t===27+g.round)
 if(g.phase==='claim'){
  let o=g.queue[0].opts[0],t=g.offer.t
  if(advanced)return claim(g,o.s?o:plan(g))
  let accept=o.s||o.type==='Kong'||(o.type==='Pung'&&(valuable(t)||p.m.length||new Set(h).size<=h.length-3))
  if(o.type==='Chow'&&p.m.some(m=>valuable(m.tiles[0])))accept=o.use.every(x=>count(h,x)===1)
  return claim(g,accept?o:null)
 }
 let s=g.drawn===null?null:score(g,i)
 if(wins(g,s))return finish(g,i,s)
 let ks=kongs(g);if(ks.length)return kong(g,ks[0])
 if(advanced)return discard(g,plan(g))
 const weight=t=>Math.random()+5*(count(h,t)-1)+(valuable(t)?1.5:0)+(t<27?h.reduce((a,x)=>a+(suit(x)===suit(t)?[0,2.4,1.3][Math.abs(t-x)]||0:0),0):0)
 let w=h.map(weight);discard(g,w.indexOf(Math.min(...w)))
}


// Old saves used a fixed three-fan minimum.
const minimum=g=>isZJ(g)?0:g.minFan??3
const wins=(g,s)=>s!=null&&(isZJ(g)?s.points>=1:s.fan>=minimum(g))

// Evaluate ordinary draws without looking at the wall or opponents' hands.
function prospects(g,i,h,m){
 const player={...g.players[i],h,m}
 const state={...g,called:true,wall:[null],replacement:false,players:g.players.map((p,j)=>j===i?player:p)}
 const visible=g.players.flatMap(p=>p.d.concat(p.m.flatMap(group=>group.tiles))).concat(g.players[i].h)
 let best=-1,winning=[]
 for(let t=0;t<34;t++){
  if(count(visible,t)>=4)continue
  const s=score(state,i,t)
  if(!s)continue
  best=Math.max(best,s.points??s.fan)
  if(isZJ(g)||s.fan+1>=minimum(g))winning.push(t)
 }
 return {best,winning}
}
function moveWarning(g,action){
 const i=g.turn,p=g.players[i],limit=minimum(g)
 if(action.skip&&g.queue[0].opts[0].s)return 'Voit voittaa jaon tällä laatalla. Ohittamalla luovut tästä voitosta.'
 if(action.discard!=null){
  if(g.drawn!==null&&wins(g,score(g,i)))return 'Voit voittaa jaon nyt. Jos heität laatan, luovut tästä voitosta.'
  const after=index=>prospects(g,i,p.h.filter((_,k)=>k!==index),p.m).winning
  if(!after(action.discard).length){
   for(let j=0;j<p.h.length;j++){
    if(p.h[j]===p.h[action.discard])continue
    const alternatives=after(j)
    if(alternatives.length)return 'Tämän heiton jälkeen mikään tavallinen oma nosto ei riitä voittoon nykyisillä bonuksilla. Jos heität laatan «'+label(p.h[j])+'», voit voittaa esimerkiksi nostamalla laatan «'+label(alternatives[0])+'».'
   }
  }
 }
 if(action.kong!=null&&wins(g,score(g,i)))return 'Voit voittaa jo nyt. Kongin jälkeen tarvitset uuden voittavan noston.'
 if(!limit||p.m.length!==3)return ''
 let h=p.h.slice(),m=p.m.slice()
 if(action.opt?.use){
  action.opt.use.forEach(t=>remove(h,t))
  m.push({tiles:sort([...action.opt.use,g.offer.t])})
 }else if(action.kong!=null&&count(h,action.kong)===4){
  h=h.filter(t=>t!==action.kong)
  m.push({tiles:Array(4).fill(action.kong),hidden:true})
 }else return ''
 const results=h.map(t=>prospects(g,i,[t],m))
 const best=Math.max(...results.map(r=>r.best))
 if(best<0)return 'Neljännen ryhmän jälkeen tarvitset parin. Jäljelle jäävien laattojen kaikki muut kappaleet ovat jo näkyvissä.'
 if(best<limit)return 'Neljäs ryhmä lukitsee käden. Jäljelle jäävällä parin odotuksella saat nykyisillä bonuksilla enintään '+best+' fania poisheitosta ja '+(best+1)+' fania omalla nostolla. Voittoraja on '+limit+' fania. '+(best+1<limit?'Tarvitset vielä lisäpisteitä esimerkiksi viimeisestä nostosta.':'Tavallinen poisheitto ei riitä voittoon.')
 return ''
}


// Standard hand distance, seven pairs and thirteen orphans. Zero means one tile away.
function distance(h,open){
 const c=Array(34).fill(0)
 for(const t of h)c[t]++
 let best=8
 if(!open){
  best=Math.min(best,6-c.reduce((n,x)=>n+Math.floor(x/2),0))
  const ends=[0,8,9,17,18,26,27,28,29,30,31,32,33]
  best=Math.min(best,13-ends.filter(t=>c[t]).length-Number(ends.some(t=>c[t]>1)))
 }
 function search(t,m,parts,pair,left){
  while(t<34&&!c[t])t++
  if(t===34||m===4){
   best=Math.min(best,8-2*m-Math.min(parts,4-m)-pair)
   return
  }
  if(8-2*m-parts-pair-Math.ceil(left*2/3)>=best)return
  c[t]--
  if(c[t]>=2){
   c[t]-=2;search(t,m+1,parts,pair,left-3);c[t]+=2
  }
  const next=t<27&&t%9<8&&c[t+1],far=t<27&&t%9<7&&c[t+2]
  if(next&&far){
   c[t+1]--;c[t+2]--;search(t,m+1,parts,pair,left-3);c[t+1]++;c[t+2]++
  }
  if(c[t]){
   c[t]--
   if(!pair)search(t,m,parts,1,left-2)
   if(m+parts<4)search(t,m,parts+1,pair,left-2)
   c[t]++
  }
  if(m+parts<4){
   if(next){c[t+1]--;search(t,m,parts+1,pair,left-2);c[t+1]++}
   if(far){c[t+2]--;search(t,m,parts+1,pair,left-2);c[t+2]++}
  }
  search(t+1,m,parts,pair,left-1)
  c[t]++
 }
 search(0,open,0,0,h.length)
 return best
}

// Only public information and the active player's tiles enter the strategy.
function plan(g){
 const i=g.turn,p=g.players[i],hard=g.difficulty==='hard'
 const others=g.players.filter((_,j)=>j!==i)
 const left=Array(34).fill(4)
 for(const t of p.h)left[t]--
 for(const x of g.players){
  for(const t of x.d)left[t]--
  for(const m of x.m)for(const t of m.tiles)left[t]--
 }
 const valuable=t=>Number(t>=31)+Number(t===27+seat(g,i))+Number(!isZJ(g)&&t===27+g.round)
 const risk=t=>others.reduce((sum,x)=>{
  const shown=x.m.flatMap(m=>m.tiles), suits=new Set(shown.filter(a=>a<27).map(suit))
  const sameSuit=suits.size===1&&suits.has(suit(t))&&x.m.length>=2
  const nearby=t<27&&x.d.some(a=>suit(a)===suit(t)&&Math.abs(a-t)<=1)
  const threat=(1+x.m.length*.55)*(sameSuit?2.3:1)*(x.d.includes(t)?.26:nearby?.7:1)
  return sum+threat*(t>=27?left[t]*.32:.55+left[t]*.16)
 },0)
 function potential(h,m){
  const all=h.concat(m.flatMap(a=>a.tiles))
  let fan=Number(!m.some(a=>!a.hidden))+Number(!isZJ(g)&&!p.f.length)+p.f.filter(t=>(t-34)%4===seat(g,i)).length
  const suits=[0,0,0]
  for(const t of all)if(t<27)suits[suit(t)]++
  const off=suits.reduce((a,b)=>a+b,0)-Math.max(...suits)
  fan+=Math.max(0,3-off*1.1)
  let pairs=0
  for(const t of new Set(all)){
   const n=count(all,t)
   if(n>=2)pairs++
   fan+=valuable(t)*(n>=3?1:n===2&&left[t]?0.6:0)
  }
  if(m.every(a=>a.tiles[0]===a.tiles[1]))fan+=Math.max(0,pairs-2)*.7
  return fan
 }
 function rate(h,m,drop){
  const d=distance(h,m.length)
  let outs=0,points=0,usable=0
  const preview={...g,called:true,wall:[null],replacement:false,players:[]}
  preview.players[i]={h,m,f:p.f,d:p.d}
  for(let t=0;t<34;t++){
   if(!left[t])continue
   if(!d){
    const s=score(preview,i,t)
    if(!s||(!isZJ(g)&&s.fan+1<minimum(g)))continue
    const weight=wins(g,s)?1:.35
    outs+=left[t]*weight
    points+=left[t]*weight*Math.min(10,isZJ(g)?Math.sqrt(s.points):s.fan)
   }else if(h.some(x=>x===t||(t<27&&suit(t)===suit(x)&&Math.abs(t-x)<=2))){
    usable+=left[t]
    if(hard&&distance([...h,t],m.length)<d)outs+=left[t]
   }
  }
  const fan=potential(h,m)
  const defense=hard&&drop!=null?risk(drop)*(g.wall.length<25?1.7:.5):0
  return -22*d+Math.min(fan,isZJ(g)?2:minimum(g))*3+fan*.55+usable*.09+
   (d?Math.min(14,outs*.4):outs?15+outs*2+points*.28:-30)-defense
 }
 function best(h,m){
  let value=-Infinity,index=-1
  for(const t of new Set(h)){
   let j=h.indexOf(t),v=rate(h.filter((_,k)=>k!==j),m,t)
   if(v>value){index=j;value=v}
  }
  return {value,index}
 }
 if(g.phase==='play')return best(p.h,p.m).index
 let value=rate(p.h,p.m,null)+1,choice=null
 for(const o of g.queue[0].opts){
  let h=p.h.slice()
  o.use.forEach(t=>remove(h,t))
  let m=[...p.m,{tiles:sort([...o.use,g.offer.t])}]
  const v=o.type==='Kong'?rate(h,m,null)+2:best(h,m).value
  if(v>value){choice=o;value=v}
 }
 return choice
}


// Zung Jung v3.3, Alan Kwan. Rule references and credits in the in-game guide.
// Keys double as the identifiers used by the scoring tests and guide.
function isZJ(g){return g?.rules==='zj'}
const zjSeries={
 sequences:'1.1',closed:'1.2',middle:'1.3',mixed:'2.1',pure:'2.1',gates:'2.2',
 value:'3.1',smallDragons:'3.2',bigDragons:'3.2',wind2:'3.3',wind3:'3.3',windPair:'3.3',wind4:'3.3',honors:'3.4',
 allPungs:'4.1',hidden2:'4.2',hidden3:'4.2',hidden4:'4.2',kong1:'4.3',kong2:'4.3',kong3:'4.3',kong4:'4.3',
 identical2:'5.1',double:'5.1',identical3:'5.1',identical4:'5.1',across:'6.1',similarPair:'6.2',similar:'6.2',
 straight:'7.1',run3:'7.2',run4:'7.2',edgeMixed:'8.1',edgePure:'8.1',outerMixed:'8.1',outerPure:'8.1',
 finalDraw:'9.1',finalDiscard:'9.1',supplement:'9.2',rob:'9.3',heaven:'9.4',earth:'9.4',orphans:'10.1',pairs:'10.2'
}
const zjPatterns={
 sequences:['Neljä suoraa',5],closed:['Suljettu tavallinen käsi',5],middle:['Vain numeroita 2–8',5],
 mixed:['Yksi maa ja arvolaattoja',40],pure:['Vain yksi maa',80],gates:['Yhdeksän porttia',480],
 value:['Oman tuulen tai lohikäärmeen kolmonen, kukin',10],
 smallDragons:['Kaksi lohikäärmekolmosta ja kolmannen pari',40],bigDragons:['Kolme lohikäärmekolmosta',130],
 wind2:['Kaksi tuulikolmosta ja kolmannen pari',30],wind3:['Kolme tuulikolmosta',120],windPair:['Kolme tuulikolmosta ja neljännen pari',320],wind4:['Neljä tuulikolmosta',400],honors:['Vain arvolaattoja',320],
 allPungs:['Neljä kolmosta',30],hidden2:['Kaksi piilokolmosta',5],hidden3:['Kolme piilokolmosta',30],hidden4:['Neljä piilokolmosta',125],
 kong1:['Yksi kong',5],kong2:['Kaksi kongia',20],kong3:['Kolme kongia',120],kong4:['Neljä kongia',480],
 identical2:['Kaksi samaa suoraa',10],double:['Kaksi eri paria samanlaisia suoria',60],identical3:['Kolme samaa suoraa',120],identical4:['Neljä samaa suoraa',480],
 across:['Sama suora kaikissa kolmessa maassa',35],similarPair:['Sama numero kahdessa maassa kolmosena ja kolmannessa parina',30],similar:['Sama kolmonen kolmessa maassa',120],
 straight:['Suorat 123, 456 ja 789 samassa maassa',40],run3:['Kolme peräkkäistä kolmosta samassa maassa',100],run4:['Neljä peräkkäistä kolmosta samassa maassa',200],
 edgeMixed:['Jokaisessa ryhmässä ja parissa 1, 9 tai arvolaatta',40],edgePure:['Jokaisessa ryhmässä ja parissa 1 tai 9',50],outerMixed:['Vain ykkösiä, yhdeksikköjä ja arvolaattoja',100],outerPure:['Vain ykkösiä ja yhdeksikköjä',400],
 finalDraw:['Viimeinen nosto',10],finalDiscard:['Viimeinen poisheitto',10],supplement:['Voitto kongin korvausnostolla',10],rob:['Kongin ryöstö',10],
 heaven:['Taivaan siunaus',155],earth:['Maan siunaus',155],orphans:['Kolmetoista orpoa',160],pairs:['Seitsemän paria',30]
}
function zjScore(g,i,extra,rob,hand,groups,pair,special){
 const p=g.players[i],self=extra===null,win=self?p.h.at(-1):extra
 const sets=groups.concat(p.m.map(x=>x.tiles)),all=hand.concat(p.m.flatMap(x=>x.tiles))
 const numbered=all.filter(t=>t<27),oneSuit=new Set(numbered.map(suit)).size===1
 const honors=numbered.length!==all.length,edge=t=>t>=27||t%9===0||t%9===8
 const scored=[]
 const add=(code,custom)=>{const [name,n]=zjPatterns[code];scored.push([custom||name,n])}
 if(!g.wall.length&&!rob)add(self?'finalDraw':'finalDiscard')
 if(self&&g.replacement)add('supplement')
 if(rob)add('rob')
 if(!g.called&&!rob){
  if(self&&i===g.dealer&&!p.d.length)add('heaven')
  if(!self&&i!==g.dealer&&g.discards?.length===1&&g.discards[0].from===g.dealer)add('earth')
 }
 if(!numbered.length)add('honors')
 if(oneSuit)add(honors?'mixed':'pure')
 if(!all.some(edge))add('middle')
 if(special)add(special[2])
 else{
  const triplet=a=>a[0]===a[1]
  const seq=sets.filter(a=>!triplet(a)).map(a=>a[0])
  const pung=sets.filter(triplet).map(a=>a[0])
  if(!seq.length)add('allPungs')
  if(!pung.length)add('sequences')
  if(p.m.every(m=>m.hidden))add('closed')
  if(!p.m.length&&oneSuit&&!honors){
   const before=hand.slice();remove(before,win)
   if(before.map(t=>t%9+1).join('')==='1112345678999')add('gates')
  }
  for(const t of pung){
   if(t===27+seat(g,i))add('value','Oma tuuli')
   if(t>=31)add('value',dragons[t-31]+' lohikäärme')
  }
  const dragonsN=pung.filter(t=>t>=31).length,ws=pung.filter(t=>t>=27&&t<31).length
  if(dragonsN===3)add('bigDragons')
  else if(dragonsN===2&&pair>=31)add('smallDragons')
  const windPair=pair>=27&&pair<31
  if(ws===4)add('wind4')
  else if(ws===3)add(windPair?'windPair':'wind3')
  else if(ws===2&&windPair)add('wind2')
  // Only an incoming discard which must complete a triplet exposes it.
  const exposed=!self&&pair!==win&&!groups.some(a=>!triplet(a)&&a.includes(win))
  const hidden=groups.filter(triplet).length+p.m.filter(m=>m.hidden).length-Number(exposed)
  if(hidden>=2)add('hidden'+hidden)
  const k=sets.filter(a=>a.length===4).length
  if(k)add('kong'+k)
  const freq=[...new Set(seq)].map(t=>count(seq,t))
  const max=Math.max(0,...freq)
  if(max>=2)add(freq.filter(n=>n===2).length===2?'double':'identical'+max)
  const across=a=>a.some(t=>t<9&&a.includes(t+9)&&a.includes(t+18))
  if(across(seq))add('across')
  if(across(pung))add('similar')
  else if(pair<27&&across([...pung,pair]))add('similarPair')
  if(seq.some(t=>t%9===0&&seq.includes(t+3)&&seq.includes(t+6)))add('straight')
  const consecutive=n=>pung.some(t=>t<27&&t%9<=9-n&&Array.from({length:n},(_,j)=>t+j).every(x=>pung.includes(x)))
  if(consecutive(4))add('run4')
  else if(consecutive(3))add('run3')
 }
 if(!special||special[2]!=='orphans'){
  if(all.every(edge))add(honors?'outerMixed':'outerPure')
  else if(!special&&edge(pair)&&sets.every(a=>a.some(edge)))add(honors?'edgeMixed':'edgePure')
 }
 if(!scored.length)scored.push(['Käsi ilman pistekuvioita',1])
 const highest=scored.reduce((a,b)=>a[1]>=b[1]?a:b)
 const items=highest[1]>=320?[highest]:scored
 const raw=items.reduce((sum,x)=>sum+x[1],0)
 const points=highest[1]>=320?highest[1]:Math.min(320,raw)
 return {items,points,raw,base:points,hand,groups,pair}
}
function zjResponsible(g,i){
 if(!g.offer)return null
 const history=g.discards||[]
 let start=history.length-1
 while(start>=0&&history[start].from!==i)start--
 const first=history.slice(Math.max(start,0)).find(d=>d.t===g.offer.t)
 if(first?.from===i)return null
 return first?.from??g.offer.from
}
