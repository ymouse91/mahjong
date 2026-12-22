// Heights are mirrored horizontally except for the winding dragon.
const Solitaire=(()=>{
 const layouts=[
  ['Perhonen',1,["110010","121011","122111","011111","001011","012111","012100","010000"]],
  ['Sydän',1,["011100","122211","122222","112222","011222","001111","000011","000001"]],
  ['Kilpikonna',2,["0111111","0001222","0011233","1111234","1111234","0011233","0001222","0111111"]],
  ['Pyramidi',2,["11111","12222","12233","12233","12233","12233","12222","11111"]],
  ['Temppeli',2,["000011","000122","001233","112344","000221","112233","001222","001212","112232"]],
  ['Lohikäärme',3,["00110000001110","01232100001210","12333321112321","01122333333210","00001222221000","00001232100000","01223321001110","12332100123321","00001111221000"]],
  ['Linnoitus',3,["331111","332222","112001","112012","112012","112001","332222","331111"]],
  ['Torni',3,["1111","1222","1244","1247","1247","1244","1222","1111"]]
 ].map(([name,stars,rows])=>{
  const cells=[]
  rows.forEach((half,y)=>{
   const line=name==='Lohikäärme'?half:half+[...half].reverse().join('')
   for(let x=0;x<line.length;x++)for(let z=0;z<Number(line[x]);z++)cells.push({x,y,z})
  })
  cells.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x)
  cells.forEach((c,i)=>{
   c.id=i
   const near=(dx,dz)=>cells.findIndex(o=>o.x===c.x+dx&&o.y===c.y&&o.z===c.z+dz)
   c.up=near(0,1);c.left=near(-1,0);c.right=near(1,0)
   const offset=name==='Torni' ? .078 : .115
   c.u=c.x-offset*c.z;c.v=c.y*1.35-offset*1.35*c.z
  })
  const minX=Math.min(...cells.map(c=>c.u)),minY=Math.min(...cells.map(c=>c.v))
  cells.forEach(c=>{c.u-=minX;c.v-=minY})
  return {name,stars,cells,w:Math.max(...cells.map(c=>c.u))+1.13,h:Math.max(...cells.map(c=>c.v))+1.55}
 })
 function mix(a){
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
  }
  return a
 }
 const kind=t=>t<34?t:t<38?34:38
 const free=(c,live)=>live[c.id]&&!live[c.up]&&(!live[c.left]||!live[c.right])
 function matches(board,live,values){
  const pairs=[],seen=new Map()
  for(const c of board.cells)if(free(c,live)){
   const key=kind(values[c.id]),group=seen.get(key)||[]
   for(const i of group)pairs.push([i,c.id])
   group.push(c.id);seen.set(key,group)
  }
  return pairs
 }
 // Construct a complete legal removal order first, then assign matching tiles.
 function path(board,initial){
  for(let attempt=0;attempt<80;attempt++){
   const live=initial.slice(),steps=[]
   let left=live.filter(Boolean).length
   while(left){
    const choices=mix(board.cells.filter(c=>free(c,live)))
    if(choices.length<2)break
    // Empty taller columns first near the end to avoid a lone stack.
    if(left<22||attempt>5)choices.sort((a,b)=>b.z-a.z)
    const pair=[choices[0].id,choices[1].id]
    steps.push(pair)
    for(const i of pair)live[i]=false
    left-=2
   }
   if(!left)return steps
  }
  return null
 }
 function generate(board,guaranteed){
  const n=board.cells.length
  const pairs=mix(Array.from({length:68},(_,i)=>[i%34,i%34])).slice(0,n/2-4)
  for(const base of [34,38]){
   const a=mix([base,base+1,base+2,base+3])
   pairs.push(a.slice(0,2),a.slice(2))
  }
  const live=Array(n).fill(true),values=[]
  if(!guaranteed)return {values:mix(pairs.flat()),live,solution:[]}
  const solution=path(board,live)
  if(!solution)throw Error('Muodostelmalle ei löytynyt purkujärjestystä')
  mix(pairs).forEach((pair,j)=>solution[j].forEach((i,k)=>values[i]=pair[k]))
  return {values,live,solution}
 }
 return {layouts,free,kind,matches,generate}
})()

function openSolitaire(){
 const {layouts,free,kind,matches,generate}=Solitaire
 const root=$('welcome'),key='mahjong.solo.1'
 const store=JSON.parse(localStorage.getItem(key)||'null')||{
  settings:{guaranteed:true,highlight:true,hints:true,undo:true,time:true},stats:{},index:0
 }
 const save=()=>localStorage.setItem(key,JSON.stringify(store))
 const clockText=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
 let game=store.game,board,chosen=null,hint=[],since=null,interval
 const controller=new AbortController(),signal=controller.signal
 const bind=(id,fn)=>$(id).onclick=fn
 const settings={guaranteed:'Ratkaistava jako',highlight:'Korosta vapaat laatat',hints:'Vihjeet',undo:'Siirron peruminen',time:'Ajanotto'}
 const opts=()=>Object.entries(settings).map(([k,name])=>`<label><input type="checkbox" data-option="${k}" ${store.settings[k]?'checked':''}>${name}</label>`).join('')
 const preview=b=>`<svg viewBox="-3 -3 ${b.w*10+6} ${b.h*10+6}" aria-hidden="true">${b.cells.map(c=>`<g transform="translate(${10*c.u} ${10*c.v})"><rect y="1.7" x=".7" width="9.7" height="13" rx="1" fill="#573e1e"/><rect width="9.7" height="13" rx="1.2" stroke="#58422e" stroke-width=".45" fill="${['#f7e5b9','#e9ba74','#d97651','#ba4132','#963026','#7b251f','#56181b'][c.z]}"/></g>`).join('')}</svg>`
 function picker(){
  pause();clearInterval(interval)
  root.className='soloMenu';window.scrollTo(0,0)
  root.innerHTML=`<section class="soloChooser">
  <div class="soloHead"><button id="soloBack">‹ Alkuun</button><h2>Mahjong-pasianssi</h2><button id="soloHelp">Ohjeet</button></div>
  ${game?`<button class="continueSolo" id="soloContinue">Jatka peliä · ${layouts[game.index].name} · ${game.live.filter(Boolean).length} laattaa</button>`:''}
  <div class="soloLine"><h3>Valitse muodostelma</h3><button id="randomShape">Satunnainen</button></div>
  <div class="soloGrid">${layouts.map((b,i)=>{
   const stat=store.stats[i]
   return `<button data-shape="${i}" aria-pressed="${store.index===i}">${preview(b)}<strong>${b.name}</strong><span><b aria-label="${['','Helppo','Keskitaso','Vaikea'][b.stars]}">${'★'.repeat(b.stars)}${'☆'.repeat(3-b.stars)}</b> · ${b.cells.length} laattaa</span><small>Voitot ${stat?.wins||0} · Paras ${stat?.best!=null?clockText(stat.best):'–'}</small></button>`
  }).join('')}</div>
  <div class="soloOptions">${opts()}</div>
  <p id="guaranteeNote"></p>
  <button class="gold" id="soloStart"></button></section>`
  bind('soloBack',()=>{controller.abort();root.className='';home()})
  bind('soloHelp',help)
  if(game)bind('soloContinue',play)
  function select(index){
   store.index=index;save()
   root.querySelectorAll('[data-shape]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.shape===index))
   $('soloStart').textContent='Aloita · '+layouts[index].name
  }
  function note(){
   $('guaranteeNote').textContent=store.settings.guaranteed?'Jaolle on ratkaisu. Parien valinta vaikuttaa siihen, pääsetkö loppuun.':'Täysin satunnainen jako voi olla mahdoton ratkaista.'
  }
  select(store.index);note()
  root.querySelectorAll('[data-shape]').forEach(el=>el.onclick=()=>select(+el.dataset.shape))
  root.querySelectorAll('[data-option]').forEach(el=>el.onchange=()=>{store.settings[el.dataset.option]=el.checked;save();note()})
  bind('randomShape',()=>select((store.index+1+Math.floor(Math.random()*(layouts.length-1)))%layouts.length))
  bind('soloStart',()=>game?ask('Aloitetaanko uusi jako?','Keskeneräinen pasianssi korvataan. Neljän pelaajan peli säilyy.',[['Aloita',startGame]]):startGame())
 }
 function startGame(){
  const index=store.index,options={...store.settings}
  game=store.game={index,options,...generate(layouts[index],options.guaranteed),history:[],elapsed:0}
  save();play()
 }
 function pause(){
  if(since!==null){game.elapsed+=performance.now()-since;since=null;save()}
 }
 function resumeClock(){
  if(!game?.options.time||document.hidden||!$('soloClock')||$('modal').open||since!==null)return
  since=performance.now()
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resumeClock(),{signal})
 window.addEventListener('pagehide',pause,{signal})
 window.addEventListener('pageshow',resumeClock,{signal})
 function ask(title,body,actions=[],force=false){
  pause()
  const m=$('modal')
  m.innerHTML=`<h2>${title}</h2><p>${body}</p>${actions.map(([label],i)=>`<button class="gold" data-answer="${i}">${label}</button>`).join('')}${force?'':'<button class="soloCancel">Takaisin</button>'}`
  const close=()=>{m.close();resumeClock()}
  m.oncancel=e=>{e.preventDefault();if(!force)close()}
  if(!force)m.querySelector('.soloCancel').onclick=close
  m.querySelectorAll('[data-answer]').forEach((el,i)=>el.onclick=()=>{m.close();actions[i][1]()})
  m.showModal();m.scrollTop=0
 }
 function help(){
  ask('Mahjong-pasianssi',`Poista kaikki laatat pareittain. Napauta ensin yhtä vapaata laattaa ja sitten sen paria.</p>
   <p><b>Vapaa laatta</b> on päällimmäisenä ja sen vasen tai oikea sivu on auki samassa kerroksessa. Kultainen reunus kertoo valinnasta.</p>
   <p>Yhdistä kaksi samanlaista laattaa. Poikkeuksena kukat sopivat keskenään ja vuodenajat keskenään numerosta riippumatta.</p>
   <div class="soloExamples">Kukat ${tiles([34,35,36,37])}</div><div class="soloExamples">Vuodenajat ${tiles([38,39,40,41])}</div>
   <p>Vihje näyttää vapaan parin. Ratkaistavassa jaossa se suosii alkuperäistä ratkaisua, kun sitä voi vielä seurata. Jos jäät jumiin, voit perua siirtoja tai aloittaa saman jaon alusta.</p>
   <p>Aika pysähtyy valikossa ja ohjeissa. Paras aika tallentuu vain ajanoton ollessa käytössä. Asetukset koskevat uutta jakoa.`)
 }
 function play(){
  clearInterval(interval)
  board=layouts[game.index];chosen=null;hint=[]
  root.className='soloGame';window.scrollTo(0,0)
  root.innerHTML=`<div class="soloHead"><button id="soloMenu">‹ Valikko</button><h2>${board.name}</h2><button id="soloHelp">Ohjeet</button></div>
  <div class="soloCounts"><span id="soloLeft"></span><span id="soloPairs"></span>${game.options.time?'<span id="soloClock"></span>':''}</div>
  <div id="soloField"><div id="soloStack"></div></div>
  <div id="soloMessage" role="status"></div>
  <div class="soloBar">${game.options.undo?'<button id="soloUndo">↶ Peru</button>':''}${game.options.hints?'<button id="soloHint">Vihje</button>':''}<button id="soloRestart">Alusta</button><button id="soloNew">Uusi jako</button></div>`
  bind('soloMenu',picker);bind('soloHelp',help)
  bind('soloRestart',()=>ask('Sama jako alusta?','Poistetut laatat palaavat paikoilleen ja ajanotto alkaa alusta.',[['Aloita alusta',restart]]))
  bind('soloNew',()=>ask('Uusi jako?','Laatat sekoitetaan uudelleen samaan muodostelmaan.',[['Uusi jako',redeal]]))
  if(game.options.undo)bind('soloUndo',undo)
  if(game.options.hints)bind('soloHint',suggest)
  if(game.options.time){
   const tick=()=>{if($('soloClock')&&game)$('soloClock').textContent=clockText(game.elapsed+(since===null?0:performance.now()-since))}
   tick();interval=setInterval(tick,500)
  }
  $('soloStack').innerHTML=board.cells.map(c=>`<button class="stone" style="left:${100*c.u/board.w}%;top:${100*c.v/board.h}%;z-index:${c.z+1}" aria-label="${label(game.values[c.id])}, kerros ${c.z+1}">${tile(game.values[c.id])}</button>`).join('')
  $('soloStack').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>pick(i))
  resize();resumeClock();drawBoard()
 }
 function resize(){
  const field=$('soloField')
  if(!field)return
  const w=Math.min((field.clientWidth-10)/board.w,(field.clientHeight-12)/board.h)
  $('soloStack').style.cssText=`--unit:${w}px;width:${w*board.w}px;height:${w*board.h}px`
 }
 window.addEventListener('resize',resize,{signal})
 function redeal(){
  game={index:game.index,options:game.options,...generate(board,game.options.guaranteed)}
  restart()
 }
 function restart(){
  pause();game.live.fill(true);game.history=[];game.elapsed=0;store.game=game;save();play()
 }
 function undo(){
  if(!game.history.length)return
  for(const i of game.history.pop())game.live[i]=true
  chosen=null;hint=[];save();resumeClock();drawBoard()
 }
 function suggest(){
  const pairs=matches(board,game.live,game.values)
  hint=game.solution.find(([i,j])=>game.live[i]&&game.live[j]&&free(board.cells[i],game.live)&&free(board.cells[j],game.live))||pairs[0]||[]
  chosen=null;drawBoard('Vihje · Valitse kultareunainen pari')
 }
 function pick(i){
  if(!free(board.cells[i],game.live)){
   $('soloMessage').textContent=game.live[board.cells[i].up]?'Laatan päällä on toinen laatta.':'Laatan molemmat sivut ovat kiinni.'
   return
  }
  hint=hint.includes(i)?hint.filter(j=>j!==i):[];clickSound()
  if(chosen===i){chosen=null;hint=[];drawBoard();return}
  if(chosen!==null&&kind(game.values[i])===kind(game.values[chosen])){
   game.live[i]=game.live[chosen]=false;game.history.push([chosen,i]);chosen=null;hint=[]
   pause();save()
   if(!game.live.some(Boolean))return win()
   resumeClock();drawBoard();return
  }
  chosen=i;drawBoard(label(game.values[i])+' · Valitse pari')
 }
 function drawBoard(message=''){
  const pairs=matches(board,game.live,game.values)
  $('soloLeft').textContent=game.live.filter(Boolean).length+' laattaa'
  $('soloPairs').textContent='Vapaita pareja '+pairs.length
  $('soloMessage').textContent=message||(!pairs.length?'Ei vapaita pareja':'Valitse kaksi samanlaista vapaata laattaa')
  if($('soloUndo'))$('soloUndo').disabled=!game.history.length
  if($('soloHint'))$('soloHint').disabled=!pairs.length
  Array.from($('soloStack').children).forEach((el,i)=>{
   el.hidden=!game.live[i]
   if(el.hidden)return
   const c=board.cells[i],available=free(c,game.live)
   el.classList.toggle('dim',game.options.highlight&&!available)
   el.classList.toggle('covered',!!game.live[c.up])
   el.classList.toggle('marked',i===chosen||hint.includes(i))
   el.setAttribute('aria-pressed',i===chosen)
   el.tabIndex=available?0:-1
  })
  if(!pairs.length){
   const actions=game.options.undo&&game.history.length?[['Peru siirto',undo]]:[]
   actions.push(['Sama jako alusta',restart],['Uusi jako',redeal],['Valikko',picker])
   ask('Ei vapaita pareja','Voit palata laudalle tarkastelemaan tilannetta tai valita uuden jaon.',actions)
  }
 }
 function win(){
  clearInterval(interval)
  const stat=store.stats[game.index]??={wins:0}
  stat.wins++
  const record=game.options.time&&(stat.best==null||game.elapsed<stat.best)
  if(record)stat.best=game.elapsed
  const info=board.name+' · '+game.history.length+' paria'+(game.options.time?' · '+clockText(game.elapsed):'')+(record?'<br>Uusi paras aika!':'')
  delete store.game;save()
  $('soloStack').innerHTML=''
  ask('Kaikki parit löytyivät!',info,[['Uusi jako',redeal],['Muodostelmat',()=>{game=null;picker()}]],true)
 }
 picker()
}
