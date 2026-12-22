const $=id=>document.getElementById(id)
let g=JSON.parse(localStorage.getItem('hk1')||'null'),view=0,selected=-1,timer,context,muted=localStorage.mute==='yes',locked=false
const humanCount=()=>g?g.players.filter(p=>!p.ai).length:1
const signed=x=>x>0?'+'+x:x
const tiles=a=>a.map(t=>tile(t)).join('')
function soundIcon(){
 $('sound').innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18"/>${muted?'<path d="M2 2L22 22"/>':''}</svg>`
}
document.addEventListener('pointerdown',()=>{if(!muted&&window.AudioContext){context??=new AudioContext();context.resume()}})
function clickSound(){
 if(!context||muted)return
 for(let f of [780,1280,2350]){
 let o=context.createOscillator(),v=context.createGain()
 o.frequency.value=f;v.gain.value=.048;v.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.073)
 o.connect(v).connect(context.destination);o.start();o.stop(context.currentTime+.08)
 }
}
$('sound').onclick=()=>{muted=!muted;localStorage.mute=muted?'yes':'no';soundIcon();clickSound()}
soundIcon()
function popup(html,force=false){
 clearTimeout(timer)
 let m=$('modal')
 m.innerHTML=(force?'':'<button id="close" aria-label="Sulje">×</button>')+html
 m.oncancel=e=>{e.preventDefault();if(!force)resume()}
 if(!force)$('close').onclick=resume
 if(!m.open)m.showModal()
 m.scrollTop=0
}
function resume(){$('modal').close();if(!document.body.classList.contains('home'))render()}
function dealLabel(g){
 return 'Jako '+g.number+(g.dealLimit?'/'+g.dealLimit:'')
}
function start(n,minFan=3,warnings=true,difficulty='normal',dealLimit=0){
 document.body.classList.remove('home')
 view=0;locked=false
 g=deal({minFan,warnings,difficulty,dealLimit,dealer:0,round:0,players:Array.from({length:4},(_,i)=>({name:i<n?n===1?'Sinä':'Pelaaja '+(i+1):['','Aino','Leo','Mika'][i],ai:i>=n,pts:0}))})
 update()
}
function setup(force=false){
 popup(`<h2>Uusi peli</h2><p><label for="length">Pelin pituus</label>
 <select id="length" aria-describedby="lengthHint">${[1,4,8,16,0].map(n=>`<option value="${n}" ${n===(g?.dealLimit??0)?'selected':''}>${n?n+(n===1?' jako':' jakoa'):'Perinteinen · 4 tuulikierrosta'}</option>`).join('')}</select>
 <small id="lengthHint"></small></p>
 <label for="people">Ihmispelaajia samalla laitteella</label><select id="people">${[1,2,3,4].map(n=>`<option value="${n}" ${humanCount()===n?'selected':''}>${n} + ${4-n} tekoälypelaajaa</option>`).join('')}</select>
 <fieldset id="level"><legend>Tekoälyn taso</legend>
 <div>${Object.entries(levels).map(([v,n])=>`<label><input type="radio" name="difficulty" value="${v}" ${v===(g?.difficulty??'normal')?'checked':''}><span>${n}</span></label>`).join('')}</div>
 <small id="description"></small></fieldset>
 <label for="limit">Voittoraja</label>
 <select id="limit">${['0 · Kaikki valmiit kädet','1 · Vähintään yksi fan','3 · Vähintään kolme fania'].map(x=>`<option value="${x[0]}" ${+x[0]===(g?.minFan??3)?'selected':''}>${x}</option>`).join('')}</select>
 <label class="advice"><input type="checkbox" id="warnings" ${g?.warnings===false?'':'checked'}> Varoita riskialttiista siirroista</label>
 <p>${g&&g.phase!=='done'?'Aloittaminen korvaa nykyisen ottelun.':''} Useampi pelaaja vuorottelee samalla näytöllä.</p><button class="gold" id="start">Aloita ottelu</button>`,force)
 const difficulty=()=>document.querySelector('[name=difficulty]:checked').value
 $('level').onchange=()=>$('description').textContent=descriptions[difficulty()]
 $('level').onchange()
 $('people').onchange=()=>$('level').hidden=+$('people').value===4
 $('people').onchange()
 $('length').onchange=()=>{
  const n=+$('length').value
  $('lengthHint').textContent=n===0?'Vähintään 16 jakoa. Jakaja jatkaa voiton tai tasapelin jälkeen.':n===1?'Ottelu päättyy ensimmäiseen jakoon myös tasapelissä.':'Jakaja vaihtuu joka jaossa. Myös tasapelit lasketaan mukaan.'
 }
 $('length').onchange()
 $('start').onclick=()=>{$('modal').close();start(+$('people').value,+$('limit').value,$('warnings').checked,difficulty(),+$('length').value)}
}
$('new').onclick=()=>setup()
function guide(){
 const limit=g&&g.phase!=='done'?minimum(g):null
 const hand=[[24,25,26],[11,12,13],[5,5,5],[2,2,2],[3,3]]
 const example=hand.map(a=>`<span class="group">${tiles(a)}</span>`).join('')
 const list=entries=>entries.map(([name,n])=>row(name,n)).join('')
 return `<article class="guide">
 <h2>Peliohjeet</h2>
 <p>Kokoa <strong>neljä ryhmää ja pari</strong>. Pari on kaksi samanlaista laattaa. Voit voittaa myös seitsemällä parilla tai kolmellatoista orvolla.</p>
 <p class="limit">${limit===null?'Uudessa pelissä valitset voittorajaksi 0, 1 tai 3 fania.':limit===0?'Ottelun voittoraja on 0 fania. Kaikki valmiit kädet kelpaavat.':'Ottelun voittoraja on '+limit+' '+(limit===1?'fan':'fania')+'.'} Fanit mittaavat käden arvoa. Saat voiton vasta, kun käsi on valmis ja fanit riittävät.</p>
 <details open><summary>Oma vuoro</summary>
 <p>Jokainen saa 13 laattaa. Itä aloittaa. Vuoro etenee järjestyksessä itä, etelä, länsi, pohjoinen. Peli nostaa laatan puolestasi. Pöydän keskellä näkyy muurissa jäljellä olevien laattojen määrä.</p>
 <p>Jos voit voittaa, paina <b>Mahjong</b>. Muuten valitse poistettava laatta ja paina <b>Heitä</b> tai napauta samaa laattaa uudelleen.</p>
 </details>
 <details><summary>Minkä laatan saan poimia?</summary>
 <p>Voit ottaa vain viimeisimmän vastustajan poisheiton ennen seuraavaa nostoa. Peli pysähtyy, kun valinta on sinun. Aiemmat poisheitot jäävät pöydälle.</p>
 <div class="sample">${tiles([11,12,13])}</div>
 <p><b>Chow eli suora.</b> Kolme peräkkäistä numeroa samasta maasta. Saat ottaa puuttuvan laatan vain vuorojärjestyksessä sinua edeltävältä pelaajalta.</p>
 <div class="sample">${tiles([5,5,5])}</div>
 <p><b>Pung eli kolmonen.</b> Jos sinulla on kaksi samaa laattaa, saat ottaa kolmannen keneltä tahansa vastustajalta.</p>
 <div class="sample">${tiles([31,31,31,31])}</div>
 <p><b>Kong eli nelonen.</b> Jos sinulla on kolme samaa, saat ottaa neljännen keneltä tahansa vastustajalta. Saat korvausnoston ennen heittoasi.</p>
 <p><b>Mahjong eli voitto.</b> Voit ottaa voittolaatan keneltä tahansa vastustajalta myös suoraan tai pariin. Pelkkää paria varten laattaa ei saa ottaa, ellei se tuo voittoa.</p>
 <p>Valitse <b>Poimi</b> haluamasi ryhmän kohdalta tai <b>Ohita</b>. Poimittu ryhmä jää näkyviin eikä sen laattoja voi vaihtaa. Chow’n tai pungin jälkeen heität yhden laatan ilman nostoa.</p>
 <p>Voitto on etusijalla, sitten pung ja kong, viimeisenä chow. Tasatilanteessa etusijan saa heittäjästä laskien vuorojärjestyksessä ensimmäinen. Kun muuri on tyhjä, viimeisen poisheiton voi ottaa vain voittoon.</p>
 </details>
 <details><summary>Miksi valmis käsi ei aina voita?</summary>
 <p>Olet avannut kaksi suoraa ja kaksi kolmosta. Kädessäsi on yksi kolikkonelonen. Vastustaja heittää toisen.</p>
 <div class="example" aria-label="Merkit 7–9, bambut 3–5, kolme kolikkokuutosta, kolme kolikkokolmosta ja kolikkonelosten pari">${example}</div>
 <p>Nelonen täydentäisi parin. Jos sinulla ei ole kukkia eikä vuodenaikoja, saat siitä yhden fanin. Ryhmistä ei tässä esimerkissä tule lisää pisteitä.</p>
 ${row('Tavallinen poisheitto','1 fan')}${row('Tavallinen oma nosto','2 fania')}${row('Muurin viimeinen laatta omalla nostolla','3 fania')}
 <p>Kun raja on 0 tai 1, voit ottaa nelosen voittoon. Kolmen fanin rajalla tavallinen poisheitto tai oma nosto ei riitä. Viimeisestä omasta nostosta saat sekä oman noston että viimeisen laatan pisteen.</p>
 </details>
 <details><summary>Laatat ja bonuslaatat</summary>
 <p>Kolme maata ovat kolikot, bambut ja merkit. Jokaisessa on numerot 1–9. Lintu on bambujen ykkönen.</p>
 <div class="sample">${tiles([0,9,18])}</div>
 <p>Arvolaattoja ovat tuulet ja lohikäärmeet. Niistä ei voi tehdä suoria.</p>
 <div class="sample">${tiles([27,28,29,30])}</div>
 <p>E on itä, S etelä, W länsi ja N pohjoinen. Oma tuulesi näkyy nimesi vieressä ja kierrostuuli yläpalkissa.</p>
 <div class="sample">${tiles([31,32,33])}</div>
 <p>R on punainen, G vihreä ja sinisellä kehyksellä merkitty W valkoinen lohikäärme.</p>
 <div class="sample">${tiles([34,35,36,37])} ${tiles([38,39,40,41])}</div>
 <p>Kukat ja vuodenajat siirtyvät sivuun ja saat tilalle uuden laatan. Oma bonusnumerosi määräytyy istumatuulen mukaan. Idän numero on 1, etelän 2, lännen 3 ja pohjoisen 4.</p>
 </details>
 <details><summary>Suljettu käsi ja kongit</summary>
 <p>Käsi on suljettu, kun et ole avannut ryhmää toisen pelaajan laatalla. Toisen poisheitolla voittaminen ei yksin avaa kättä.</p>
 <p>Voit omalla nostovuorollasi ilmoittaa neljä samanlaista laattaa suljetuksi kongiksi tai täydentää avoimen pungin kongiksi. Suljettu kong säilyttää suljetun käden pisteen.</p>
 <p>Jos vastustaja täydentää avointa pungia, voit ottaa lisätyn laatan voittoon. Tätä kutsutaan kongin ryöstöksi. Ryöstö antaa yhden fanin. Maksut lasketaan kuten poisheitosta, joten kongia täydentävä pelaaja maksaa kaksinkertaisen perusmaksun. Oman noston fania ei tule.</p><p>Pelkkä kongin ilmoittaminen ei anna nostopistettä. Jos voitat korvausnostolla, saat nostosta yhden fanin ja maksut kuten omalla nostolla.</p>
 </details>
 <details><summary>Fanitaulukko</summary>
 <p>Peli valitsee arvokkaimman ryhmittelyn ja laskee yhteensopivien rivien fanit yhteen. Kong lasketaan myös kolmoseksi. Tässä pelissä Hongkongin vanhan tyylin lisäsääntöinä ovat suljettu käsi, seitsemän paria ja neljä piilokolmosta.</p>
 <h3>Voittotapa</h3>
 ${list([['Oma nosto, myös korvausnosto',1],['Kongin ryöstö',1],['Muurin viimeinen nosto tai sitä seuraava poisheitto',1],['Suljettu käsi',1],['Voitto ensimmäisellä omalla nostolla ennen yhtäkään ryhmän avausta tai kongia',10]])}
 <p>Ensimmäisen oman noston bonus koskee kaikkia. Jakajalle se on taivaan siunaus ja muille maan siunaus. Kukaan ei ole saanut avata ryhmää tai ilmoittaa kongia ennen voittoa. Tavalliset poisheitot eivät estä bonusta. Siunaus 10 + oma nosto 1 + suljettu käsi 1 = vähintään 12 fania.</p><h3>Ryhmät ja maat</h3>
 ${list([['Neljä suoraa',1],['Oman tuulen kolmonen',1],['Kierrostuulen kolmonen',1],['Lohikäärmekolmonen, kukin erikseen',1],['Neljä kolmosta',3],['Puoliväri eli yhtä maata ja arvolaattoja',3],['Kaksi lohikäärmekolmosta ja kolmannen lohikäärmeen pari',5],['Täysväri eli vain yhtä maata ilman arvolaattoja',7],['Kolme lohikäärmekolmosta',8],['Neljä piilokolmosta, joista yksikään ei valmistu poisheitolla',8],['Vain arvolaattoja',10],['Kolme tuulikolmosta ja neljännen tuulen pari',10],['Neljä tuulikolmosta',15],['Neljä kongia',18]])}
 <h3>Mitkä fanit lasketaan yhteen?</h3><p>Neljä piilokolmosta antaa 8 fania, neljä kolmosta 3 ja suljettu käsi 1. Saat siis vähintään 12 fania. Suljetun käden piste lasketaan myös tuuli- ja lohikäärmekuvioiden kanssa, jos käsi on suljettu.</p><p>Oman tuulen ja kierrostuulen kolmosista saa fanit myös 10 ja 15 fanin tuulikuvioissa. Sama kolmonen voi antaa molemmat fanit. Pelkkä pari ei anna tuulipisteitä. Jos kaikki laatat ovat tuulia tai lohikäärmeitä, saat lisäksi 10 fania.</p><p>Viiden ja kahdeksan fanin lohikäärmekuviot korvaavat yksittäisten lohikäärmekolmosten pisteet.</p>
 <h3>Erikoiskädet ilman avauksia tai kongeja</h3>
 ${list([['Seitsemän paria. Neljä samaa laattaa käy kahdesta parista.',5],['Kolmetoista orpoa. Jokaisen maan 1 ja 9, kaikki seitsemän arvolaattaa ja yksi näistä 13 laatasta toistamiseen.',13],['Yhdeksän porttia. Samasta maasta 1112345678999 ja vielä yksi saman maan laatta.',15]])}
 <h3>Kukat ja vuodenajat</h3>
 ${list([['Ei yhtään bonuslaattaa',1],['Oma kukka',1],['Oma vuodenaika',1],['Kaikki neljä kukkaa',2],['Kaikki neljä vuodenaikaa',2],['Kaikki kahdeksan bonuslaattaa',8]])}
 </details>
 <details><summary>Maksut ja ottelun voittaja</summary>
 <p>Fanien yhteismäärä määrää perusmaksun. Maksu ei enää kasva kymmenen fanin jälkeen.</p>
 ${row('Fanit','Perusmaksu')}${values.map((v,i)=>row(i===10?'10 tai enemmän':i,v)).join('')}
 <p><b>Oma nosto.</b> Kaikki kolme vastustajaa maksavat kaksinkertaisen perusmaksun. Kolmella fanilla saat 16 + 16 + 16 eli 48 pistettä.</p>
 <p><b>Voitto poisheitolla.</b> Heittäjä maksaa kaksinkertaisen perusmaksun ja kaksi muuta tavallisen. Kolmella fanilla saat 16 + 8 + 8 eli 32 pistettä.</p>
 <p>Kaikki aloittavat nollasta. Pisteet voivat mennä miinukselle. Jos muuri tyhjenee ilman voittoa, kukaan ei maksa.</p>
 <p><b>Kiinteä pituus.</b> Valitse 1, 4, 8 tai 16 jakoa. Jokainen jako lasketaan mukaan tuloksesta riippumatta. Jakaja vaihtuu joka jaossa ja kierrostuuli neljän jaon välein.</p>
 <p><b>Perinteinen ottelu.</b> Neljä tuulikierrosta kestää vähintään 16 jakoa. Jakaja jatkaa voittaessaan tai tasapelissä. Muuten jakovuoro siirtyy seuraavalle. Kun jokaisen jakovuoro on päättynyt, kierrostuuli vaihtuu.</p>
 <p>Itä on jakaja. Kierrokset etenevät järjestyksessä itä, etelä, länsi ja pohjoinen. Lopuksi eniten pisteitä kerännyt voittaa.</p>
 </details>
 <details><summary>Asetukset ja pelin jatkaminen</summary>
 <p>Valitse <b>Uusi peli</b> ja ihmispelaajien määrä. Muut paikat täytetään tekoälyillä. Ihmispelaajat käyttävät samaa laitetta vuorotellen. Anna laite nimetylle pelaajalle ennen kuin painat <b>Näytä käsi</b>.</p>
 <p>Kaikki tekoälyt pelaavat samalla tasolla. Helppo suosii pareja ja suoria. Normaali arvioi käden valmistumista ja fanipisteitä. Vaikea ennakoi myös nostoja ja vastustajien tarpeita.</p>
 <p>Valinnaiset varoitukset huomauttavat esimerkiksi voiton ohittamisesta tai neljännen ryhmän avaamisesta liian vähillä faneilla. Voit palata harkitsemaan tai valita <b>Tee silti</b>.</p>
 <p>Ottelu tallentuu automaattisesti tähän selaimeen. Palaa alkuun napauttamalla pelipöydän Mahjong-otsikkoa ja valitse <b>Jatka peliä</b>. Uuden ottelun aloittaminen korvaa vanhan tallennuksen.</p>
 </details></article>`
}
$('help').onclick=()=>popup(guide())
function row(name,value){return `<div class="row"><span>${name}</span><b>${value}</b></div>`}
function result(){
 let r=g.result,done=g.phase==='done',p=g.players[r.i]
 let ranking=[...g.players].sort((a,b)=>b.pts-a.pts)
 popup(`<h2>${done?'Ottelun tulokset':p?p.name+' · Mahjong!':'Tasapeli'}</h2>`+
 (done?ranking.map(x=>row(x.name,x.pts)).join(''): (p?`
 <p>${r.from===null?'Oma nosto':'Poisheittäjä · '+g.players[r.from].name}</p>
 <div class="won">${tiles(r.hand)} ${tiles(p.m.flatMap(m=>m.tiles))}</div><div class="won">${tiles(p.f)}</div>
 ${r.items.map(([n,v])=>row(n,v+' fan')).join('')}${row('Yhteensä · '+r.fan+' fan','Perusmaksu '+r.base)}`:`<p>Muuri tyhjeni. ${lastDeal(g)?'Ottelu päättyi.':g.dealLimit?'Jakaja vaihtuu.':'Jakaja jatkaa.'}</p>`)+
 '<h3>Pisteet</h3>'+g.players.map((x,j)=>row(x.name,signed(r.delta[j])+' → '+x.pts)).join(''))+
 `<button id="next" class="gold">${done?'Alkuun':lastDeal(g)?'Lopputulokset':'Seuraava jako'}</button>`,true)
 $('next').onclick=()=>{if(done)return home();$('modal').close();g=nextDeal(g);locked=humanCount()>1;update()}
}
function update(){
 localStorage.setItem('hk1',JSON.stringify(g));selected=-1;clickSound()
 if(humanCount()>1&&(g.players[g.turn].ai||g.turn!==view))locked=true
 render()
}
function badge(i){
 let p=g.players[i]
 return `<div class="badge ${i===g.turn?'active':''}"><b>${'ESWN'[seat(g,i)]}</b><strong>${p.name}</strong>${p.ai?'<small>AI</small>':''}<em>${p.pts}</em></div>`
}
function exposed(p){return p.m.map(m=>`<span class="group">${tiles(m.tiles)}</span>`).join('')+tiles(p.f)}
function render(){
 clearTimeout(timer)
 if(['done','end'].includes(g.phase)){ $('rack').innerHTML='';result();return }
 if(locked&&!g.players[g.turn].ai){
 $('rack').innerHTML='';$('board').innerHTML='';$('actions').innerHTML=''
 popup(`<h2>${g.players[g.turn].name}</h2><p>Anna laite vuorossa olevalle pelaajalle.</p><button class="gold" id="reveal">Näytä käsi</button>`,true)
 $('reveal').onclick=()=>{view=g.turn;locked=false;resume()};return
 }
 let mine=g.players[view],active=g.players[g.turn],play=!active.ai&&g.phase==='play'
 $('round').innerHTML=`<span>${winds[g.round]}${g.dealLimit?'':' · '+(g.dealer+1)+'/4'}</span><i></i>${dealLabel(g)} · ${minimum(g)} fan`
 const canPick=g.phase==='claim'&&g.turn===view&&!active.ai&&!g.offer.rob
 let board=''
 for(let k=0;k<4;k++){
 let i=(view+k)%4,p=g.players[i]
 if(k)board+=`<div class="side s${k}"><div class="backs">${'<i></i>'.repeat(p.h.length)}${exposed(p)}</div>${badge(i)}</div>`
 board+=`<div class="river r${k}">${p.d.map((t,j)=>{
  if(!canPick||g.offer.from!==i||j!==p.d.length-1)return tile(t)
  return `<button aria-label="Poimi · ${label(t)}">${tile(t,'latest')}</button>`
 }).join('')}</div>`
 }
 $('board').innerHTML=board+`<div id="compass">${[0,1,2,3].map(k=>`<b class="w${k} ${(view+k)%4===g.turn?'lit':''}">${'ESWN'[seat(g,(view+k)%4)]}</b>`).join('')}<strong>${g.wall.length}</strong><small>MUURI</small></div>`
 $('rack').innerHTML=locked?'':mine.h.map((t,j)=>`<button class="piece ${j===selected?'picked':''} ${view===g.turn&&g.drawn!==null&&j===mine.h.length-1&&play?'drawn':''}" aria-label="${label(t)}" ${play?'':'disabled'}>${tile(t)}</button>`).join('')
 const buttons=[]
 let status=''
 if(active.ai){
 status=active.name+' miettii…'
 timer=setTimeout(()=>{bot(g);update()},650)
 }else if(play){
 status=selected<0?'Valitse poistettava laatta':label(mine.h[selected])
 let s=g.drawn===null?null:score(g,view)
 if(wins(g,s))buttons.push(['Mahjong · '+s.fan+' fan',()=>finish(g,view,s)])
 else if(s)status='Vain '+s.fan+' fan · tarvitset '+minimum(g)
 for(let t of kongs(g))buttons.push(['Kong '+tile(t),()=>kong(g,t),false,{kong:t}])
 buttons.push(['Heitä',()=>discard(g,selected),selected<0,{discard:selected}])
 }else{
 status=g.players[g.offer.from].name+(g.offer.rob?' · Kong ':' heitti ')+tile(g.offer.t)+' · '+(g.queue[0].opts.length>1?'Valitse ryhmä':'Voit poimia laatan')
 g.queue[0].opts.forEach(o=>buttons.push([o.s?'Mahjong · '+o.s.fan+' fan':'Poimi · '+o.type+' '+tiles(sort([...o.use,g.offer.t])),()=>claim(g,o),false,{opt:o}]))
 buttons.push(['Ohita',()=>claim(g,null),false,{skip:true}])
 }
 $('actions').innerHTML=`<div id="me">${badge(view)}<div class="extras">${exposed(mine)}</div></div><div id="prompt"><span role="status">${status}</span>${buttons.map(([html,fn,off],i)=>`<button class="${i===0?'gold':''}" ${off?'disabled':''}>${html}</button>`).join('')}</div>`
 $('actions').classList.toggle('claiming',!active.ai&&!play)
 const offered=document.querySelector('.river button')
 if(offered)offered.onclick=()=>{
  const opts=g.queue[0].opts
  if(opts.length===1)perform(0)
  else $('prompt').querySelector('button').focus()
 }
 fit();document.querySelectorAll('.piece').forEach((el,j)=>el.onclick=()=>{
 if(j===selected){perform(buttons.length-1)}else{selected=j;clickSound();render()}
 })
 function perform(index){
  const [,run,disabled,action]=buttons[index]
  if(disabled)return
  const reason=action&&g.warnings!==false&&moveWarning(g,action)
  if(!reason){run();update();return}
  popup(`<h2>Tarkista siirto</h2><p>${reason}</p><div class="decision"><button class="gold" id="rethink">Palaa peliin</button><button id="proceed">Tee silti</button></div>`)
  $('rethink').onclick=resume
  $('proceed').onclick=()=>{$('modal').close();run();update()}
 }
 document.querySelectorAll('#prompt button').forEach((el,j)=>el.onclick=()=>perform(j))
}
$('logo').innerHTML=tile(31)
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js')
function fit(){
 if(document.body.classList.contains('home'))return
 let board=$('board'),top=document.querySelector('.s2')
 if(!top||!$('me'))return
 let a=top.getBoundingClientRect().bottom+7,b=$('actions').getBoundingClientRect().top-9
 let available=Math.min((b-a)/2,innerWidth*.39)
 let rows=Math.max(2,...g.players.map(p=>Math.ceil(p.d.length/7)))
 let radius=Math.min(available*.34,innerWidth*.105,innerHeight*.081)
 let d=Math.min((available-radius-12-rows*3)/(1.37*rows),(available+radius-19)/7,innerHeight*.042)
 board.style.setProperty('--center',(a+b)/2-document.querySelector('main').getBoundingClientRect().top+'px')
 board.style.setProperty('--discard',Math.max(7,d)+'px')
 board.style.setProperty('--ring',radius+'px')
}
window.addEventListener('resize',fit)
fit()

const levels={easy:'Helppo',normal:'Normaali',hard:'Vaikea'}
const descriptions={
 easy:'Suosii pareja, kolmosia ja suoria.',
 normal:'Arvioi käden valmistumista, saatavilla olevia laattoja ja fanipisteitä.',
 hard:'Ennakoi nostoja ja arvioi myös, mitä laattoja vastustajat saattavat tarvita.'
}
function home(){
 clearTimeout(timer)
 $('modal').close()
 document.body.classList.add('home')
 const saved=g&&g.phase!=='done'
 $('welcome').innerHTML=`
 <div class="homeGuides">
 <a href="output/pdf/Mahjong-pistelasku.pdf" target="_blank" rel="noopener" aria-label="Pistelaskuopas PDF, avautuu uuteen välilehteen">Pistelaskuopas <small>PDF</small></a>
 <button id="rulesHome">Peliohjeet</button>
 </div>
 <section class="cover">
 <h1>Mahjong</h1><div class="ornament">Hongkong</div>
 <div class="displayTiles" aria-hidden="true">${[9,4,31,25,32].map((t,j)=>`<div style="--j:${j-2}">${tile(t)}</div>`).join('')}</div>
 ${saved?'<button id="continue" class="primary">Jatka peliä</button>':''}
 <button id="begin" class="${saved?'secondary':'primary'}">Mahjong · 4 pelaajaa</button><button id="soloBegin" class="secondary">Mahjong-pasianssi</button>
 <div class="meta">${saved?dealLabel(g)+' · '+minimum(g)+' fan'+(humanCount()<4?' · '+levels[g.difficulty??'easy']:''):'Hongkong  ◆  Pasianssi'}</div>
 </section>`
 $('begin').onclick=()=>setup()
 $('soloBegin').onclick=openSolitaire
 $('rulesHome').onclick=()=>$('help').click()
 if(saved)$('continue').onclick=()=>{
  document.body.classList.remove('home')
  locked=humanCount()>1
  render()
 }
}

document.querySelector('header h1').onclick=home
home()
