const $=id=>document.getElementById(id)
const aiNames=['Nipa','Otso','Sylvi']
function readMatch(key){
 const match=JSON.parse(localStorage.getItem(key)||'null')
 match?.players.filter(p=>p.ai).forEach((p,i)=>{p.name=aiNames[i]})
 return match
}
const saveKey=match=>isZJ(match)?'zj1':'hk1'
const initialMatch=readMatch(localStorage.lastMahjong==='zj1'?'zj1':'hk1')
let g=initialMatch,view=0,selected=-1,timer,context,muted=localStorage.mute==='yes',locked=false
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
function start(n,minFan=3,warnings=true,difficulty='normal',dealLimit=0,rules='hk'){
 document.body.classList.remove('home')
 view=0;locked=false
 g=deal({rules,minFan,warnings,difficulty,dealLimit:rules==='zj'?(dealLimit||16):dealLimit,dealer:0,round:0,players:Array.from({length:4},(_,i)=>({name:i<n?n===1?'Sinä':'Pelaaja '+(i+1):aiNames[i-n],ai:i>=n,pts:0}))})
 update()
}
function setup(force=false){
 popup(`<h2>Uusi peli</h2><p><label for="rules">Pelisäännöt</label>
 <select id="rules"><option value="hk">Hongkong</option><option value="zj">Zung Jung 3.3</option></select>
 <small id="ruleHint"></small></p><p><label for="length">Pelin pituus</label>
 <select id="length" aria-describedby="lengthHint">${[1,4,8,16,0].map(n=>`<option value="${n}" ${n===(g?.dealLimit??0)?'selected':''}>${n?n+(n===1?' jako':' jakoa'):'Perinteinen · 4 tuulikierrosta'}</option>`).join('')}</select>
 <small id="lengthHint"></small></p>
 <label for="people">Ihmispelaajia samalla laitteella</label><select id="people">${[1,2,3,4].map(n=>`<option value="${n}" ${humanCount()===n?'selected':''}>${n} + ${4-n} tekoälypelaajaa</option>`).join('')}</select>
 <fieldset id="level"><legend>Tekoälyn taso</legend>
 <div>${Object.entries(levels).map(([v,n])=>`<label><input type="radio" name="difficulty" value="${v}" ${v===(g?.difficulty??'normal')?'checked':''}><span>${n}</span></label>`).join('')}</div>
 <small id="description"></small></fieldset>
 <div id="fanSetting"><label for="limit">Voittoraja</label>
 <select id="limit">${['0 · Kaikki valmiit kädet','1 · Vähintään yksi fan','3 · Vähintään kolme fania'].map(x=>`<option value="${x[0]}" ${+x[0]===(g?.minFan??3)?'selected':''}>${x}</option>`).join('')}</select>
 </div><label class="advice"><input type="checkbox" id="warnings" ${g?.warnings===false?'':'checked'}> Varoita riskialttiista siirroista</label>
 <p id="replacing"></p><button class="gold" id="start">Aloita ottelu</button>`,force)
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
 $('rules').value=g?.rules??'hk'
 let oldLength=$('length').value
 $('rules').onchange=()=>{
  const zj=$('rules').value==='zj'
  const previous=readMatch(zj?'zj1':'hk1')
  $('replacing').textContent=previous&&previous.phase!=='done'?'Aloittaminen korvaa aiemman '+(zj?'Zung Jung':'Hongkong')+' -ottelun.':'Hongkong ja Zung Jung tallentuvat erikseen.'
  $('fanSetting').hidden=zj
  $('length').querySelector('[value="0"]').disabled=zj
  $('length').querySelector('[value="0"]').hidden=zj
  if(zj&&$('length').value==='0')$('length').value='16'
  if(!zj&&oldLength==='0'&&$('length').value==='16')$('length').value='0'
  $('length').onchange()
  $('ruleHint').textContent=zj?'Kaikki valmiit kädet hyväksytään. Voittaja saa käden arvon kolminkertaisena.':'Valitse faniraja. Kukat ja vuodenajat ovat mukana.'
 }
 $('length').addEventListener('change',()=>oldLength=$('length').value)
 $('rules').onchange()
 $('start').onclick=()=>{$('modal').close();start(+$('people').value,+$('limit').value,$('warnings').checked,difficulty(),+$('length').value,$('rules').value)}
}
$('new').onclick=()=>setup()
function guide(){
 const limit=g&&!isZJ(g)&&g.phase!=='done'?minimum(g):null
 const hand=[[24,25,26],[11,12,13],[5,5,5],[2,2,2],[3,3]]
 const example=hand.map(a=>`<span class="group">${tiles(a)}</span>`).join('')
 const list=entries=>entries.map(([name,n])=>row(name,n)).join('')
 return `<article class="guide">
 <h2>Hongkong</h2>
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
 <p>Ottelu tallentuu automaattisesti tähän selaimeen. Palaa alkuun napauttamalla pelipöydän Mahjong-otsikkoa ja valitse <b>Jatka · Hongkong</b>. Uusi ottelu korvaa vain saman sääntöversion tallennuksen.</p>
 </details></article>`
}
function zjGuide(){
 const sections=[
 ['Peruskuviot','sequences closed middle mixed pure gates'],
 ['Tuulet ja lohikäärmeet','value smallDragons bigDragons wind2 wind3 windPair wind4 honors'],
 ['Kolmoset ja kongit','allPungs hidden2 hidden3 hidden4 kong1 kong2 kong3 kong4'],
 ['Samat ja peräkkäiset ryhmät','identical2 double identical3 identical4 across similarPair similar straight run3 run4'],
 ['Ykköset ja yhdeksiköt','edgeMixed edgePure outerMixed outerPure'],
 ['Voittotapa','finalDraw finalDiscard supplement rob heaven earth'],
 ['Erikoiskädet','orphans pairs']
 ]
 return `<article class="guide"><h2>Zung Jung</h2>
 <p class="limit"><b>Jokainen valmis käsi voi voittaa.</b> Kerää neljä ryhmää ja pari, seitsemän paria tai kolmetoista orpoa. Ilman pistekuvioita käsi on yhden pisteen arvoinen.</p>
 <details open><summary>Oma vuoro</summary>
 <p>Jakaja eli itä aloittaa. Peli nostaa laatan automaattisesti. Valitse laatta ja paina <b>Heitä</b> tai napauta sitä uudelleen. Voita painamalla <b>Mahjong</b>.</p>
 <p>Pelissä on 136 laattaa ilman kukkia ja vuodenaikoja. Muurin laskuri näyttää jäljellä olevat nostot. 14 laattaa jää varalle. Jakaja vaihtuu aina, myös tasapelissä. Valitse 1, 4, 8 tai 16 jakoa. Eniten pisteitä kerännyt voittaa.</p></details>
 <details><summary>Laatat ja poimiminen</summary>
 <div class="sample">${tiles([0,9,18,27,28,29,30,31,32,33])}</div>
 <p>Kolikot, bambut ja merkit ovat numeromaita. Lintu on bambujen ykkönen. Arvolaatat ovat tuulet E, S, W, N sekä lohikäärmeet R, G ja kehystetty W. Oma tuuli näkyy nimesi vieressä. Kierrostuulesta ei saa pisteitä.</p>
 <p>Voit poimia vain viimeisen poisheiton. <b>Chow</b> on kolme peräkkäistä numeroa samaa maata, ja laatan saat vain edeltävältä pelaajalta. <b>Pung</b> on kolme samaa, <b>kong</b> neljä. Niihin voit ottaa laatan keneltä tahansa. Poimittu ryhmä jää avoimeksi. Heitä yksi laatta, kongin jälkeen vasta korvausnoston jälkeen.</p>
 <p>Voittoon saa ottaa laatan keneltä tahansa myös suoraan tai pariin. Voitto ohittaa muut huudot, sitten pung ja kong ohittavat chow’n. Tasatilanteessa lähin vuorojärjestyksessä voittaa. Viimeisen poisheiton saa vain voittoon.</p>
 <p>Oman noston jälkeen voit ilmoittaa neljä samaa suljetuksi kongiksi tai täydentää avoimen pungin kongiksi. Vastustaja voi ryöstää täydennyslaatan voittoon. Suljettua kongia ei voi ryöstää.</p></details>
 <details><summary>Pisteet ja maksut</summary>
 <p>Valitse arvokkain ryhmittely ja laske eri sarjojen pisteet yhteen. Samasta sarjasta saat vain arvokkaimman kuvion. Poikkeus on sarja 3.1. Jokainen oman tuulen tai lohikäärmeen kolmonen tai kong antaa 10 pistettä myös osana suurempaa kuviota. Kolmesta lohikäärmekolmosesta saat vähintään 130 + 30 = 160 pistettä.</p>
 <div class="example">${[[31,31,31],[32,32,32],[0,1,2],[11,12,13],[33,33]].map(a=>'<span class="group">'+tiles(a)+'</span>').join('')}</div>
 <p>Esimerkiksi kaksi avointa lohikäärmekolmosta ja kolmannen pari tuottavat tässä 40 + 10 + 10 eli 60 pistettä. Voittaja saa 3 × 60 eli 180 pistettä.</p>
 <p>Yhdistelmän katto on 320 pistettä. Jos yksittäinen kuvio on vähintään 320 pisteen arvoinen, vain arvokkain tällainen kuvio lasketaan.</p>
 <p><b>Oma nosto</b> tai enintään 25 pisteen käsi jakaa maksut tasan. Kukin maksaa käden arvon. Oman noston perusteella ei tule erillistä pistebonusta.</p>
 <p><b>Voitto poisheitolla</b> yli 25 pisteen kädellä tarkoittaa, että kaksi muuta maksaa 25 kumpikin ja vastuupelaaja loput. Esimerkin 180 pisteestä hänen osuutensa on 130. Kongin ryöstö käsitellään poisheittona.</p>
 <p><b>Maksuvastuu.</b> Tarkastelu alkaa voittajan edellisestä poisheitosta, se mukaan lukien. Ensimmäisenä saman laatan tuona aikana heittänyt vastaa lisämaksusta. Jos se oli voittaja itse, kaikki maksavat yhtä paljon. Tasapelissä kukaan ei maksa.</p></details>
 <details><summary>Kaikki 44 pistekuviota</summary>
 <p>Rivin alussa on sarjan numero. Laske samasta sarjasta vain arvokkain kuvio. Sarjassa 3.1 jokainen pisteisiin oikeuttava ryhmä lasketaan erikseen.</p>
 ${sections.map(([name,keys])=>'<h3>'+name+'</h3>'+keys.split(' ').map(k=>{
  const [title,points]=zjPatterns[k]
  const description=k==='double'?'Kaksi paria samanlaisia suoria. Parit saavat olla eri maista.':k==='finalDraw'?'Voitto itse nostetulla muurin viimeisellä käytettävissä olevalla laatalla.':title
  return row('<strong>'+zjSeries[k]+'</strong> · '+description,points)
 }).join('')).join('')}
 <p>Kong lasketaan myös kolmoseksi. Poisheitolla valmistuva kolmonen on avoin. Voitto poisheitolla ei kuitenkaan vie suljetun käden pisteitä. Erikoiskädet eivät saa suljetun käden pisteitä.</p>
 <p>Seitsemässä parissa neljä samaa voi olla kaksi paria. Voit lisätä kuviot, jotka eivät vaadi suoria, kolmosia tai kongeja. Esimerkiksi seitsemän paria pelkistä numeroista 2–8 antaa 30 + 5 = 35 pistettä.</p>
 <p>Kolmessatoista orvossa on jokaisen maan 1 ja 9, kaikki seitsemän arvolaattaa ja yksi näistä uudelleen. Yhdeksän porttia edellyttää, että kädessä on ennen voittoa 1112345678999 samaa maata ja voittolaatta on samaa maata.</p>
 <p>Taivaan siunaus tarkoittaa voittoa idän alkuperäisillä 14 laatalla. Maan siunaus tarkoittaa voittoa idän ensimmäisellä poisheitolla. Kumpikaan ei päde kongin jälkeen.</p></details>
 <p>Alan Kwan · Zung Jung 3.3 · <a target="_blank" rel="noopener" href="https://www.zj-mahjong.info/zj33_rules_eng.html">Säännöt</a> · <a target="_blank" rel="noopener" href="https://www.zj-mahjong.info/zj33_patterns_eng.html">Pistekuviot</a></p></article>`
}
function openRules(zj=isZJ(g)){
 popup((zj?zjGuide():guide())+'<button id="otherRules" class="gold">'+(zj?'Hongkongin ohjeet':'Zung Jungin ohjeet')+'</button>')
 $('otherRules').onclick=()=>openRules(!zj)
}
function valueLabel(s){return isZJ(g)?s.points+' p':s.fan+' fan'}
function breakdown(r){
 if(!isZJ(g))return r.items.map(([n,v])=>row(n,v+' fan')).join('')+row('Yhteensä · '+r.fan+' fan','Perusmaksu '+r.base)
 return r.items.map(([n,v])=>row(n,v+' p')).join('')+
 (r.raw>r.points?row('Pistekatto',r.raw+' → '+r.points):'')+
 row('Käden arvo',r.points+' p')+row('Voittajalle','3 × '+r.points+' = '+3*r.points+' p')+
 (r.points>25&&r.responsible!=null?row('Lisämaksun maksaa',g.players[r.responsible].name):'<p>Kaikki maksavat yhtä paljon.</p>')
}

$('help').onclick=()=>openRules()
function row(name,value){return `<div class="row"><span>${name}</span><b>${value}</b></div>`}
function result(){
 let r=g.result,done=g.phase==='done',p=g.players[r.i]
 let ranking=[...g.players].sort((a,b)=>b.pts-a.pts)
 popup(`<h2>${done?'Ottelun tulokset':p?p.name+' · Mahjong!':'Tasapeli'}</h2>`+
 (done?ranking.map(x=>row(x.name,x.pts)).join(''): (p?`
 <p>${r.from===null?'Oma nosto':(r.rob?'Kongin ryöstö · ':'Poisheittäjä · ')+g.players[r.from].name}</p>
 <div class="won">${tiles(r.hand)} ${tiles(p.m.flatMap(m=>m.tiles))}</div><div class="won">${tiles(p.f)}</div>
 ${breakdown(r)}`:`<p>Muuri tyhjeni. ${lastDeal(g)?'Ottelu päättyi.':g.dealLimit?'Jakaja vaihtuu.':'Jakaja jatkaa.'}</p>`)+
 '<h3>Pisteet</h3>'+g.players.map((x,j)=>row(x.name,signed(r.delta[j])+' → '+x.pts)).join(''))+
 `<button id="next" class="gold">${done?'Alkuun':lastDeal(g)?'Lopputulokset':'Seuraava jako'}</button>`,true)
 $('next').onclick=()=>{if(done)return home();$('modal').close();g=nextDeal(g);locked=humanCount()>1;update()}
}
function update(){
 localStorage.setItem(saveKey(g),JSON.stringify(g));localStorage.lastMahjong=saveKey(g);selected=-1;clickSound()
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
 $('round').innerHTML=isZJ(g)?`<span>Zung Jung</span><i></i>${dealLabel(g)}` :`<span>${winds[g.round]}${g.dealLimit?'':' · '+(g.dealer+1)+'/4'}</span><i></i>${dealLabel(g)} · ${minimum(g)} fan`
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
 if(wins(g,s))buttons.push(['Mahjong · '+valueLabel(s),()=>finish(g,view,s)])
 else if(s)status='Vain '+s.fan+' fan · tarvitset '+minimum(g)
 for(let t of kongs(g))buttons.push(['Kong '+tile(t),()=>kong(g,t),false,{kong:t}])
 buttons.push(['Heitä',()=>discard(g,selected),selected<0,{discard:selected}])
 }else{
 status=g.players[g.offer.from].name+(g.offer.rob?' · Kong ':' heitti ')+tile(g.offer.t)+' · '+(g.queue[0].opts.length>1?'Valitse ryhmä':'Voit poimia laatan')
 g.queue[0].opts.forEach(o=>buttons.push([o.s?'Mahjong · '+valueLabel(o.s):'Poimi · '+o.type+' '+tiles(sort([...o.use,g.offer.t])),()=>claim(g,o),false,{opt:o}]))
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
 normal:'Arvioi käden valmistumista, saatavilla olevia laattoja ja pisteitä.',
 hard:'Ennakoi nostoja ja arvioi myös, mitä laattoja vastustajat saattavat tarvita.'
}
function home(){
 clearTimeout(timer)
 $('modal').close()
 document.body.classList.add('home')
 const saved=g&&g.phase!=='done'
 const other=readMatch(isZJ(g)?'hk1':'zj1')
 const alternate=other&&other.phase!=='done'
 $('welcome').innerHTML=`
 <div class="homeGuides">
 <a href="output/pdf/Mahjong-pistelasku.pdf" target="_blank" rel="noopener" aria-label="Hongkongin pistelaskuopas PDF, avautuu uuteen välilehteen"><span>Hongkong<em>in pisteet</em></span><small>PDF</small></a>
 <a href="output/pdf/Zung-Jung-pistelasku.pdf" target="_blank" rel="noopener" aria-label="Zung Jungin pistelaskuopas PDF, avautuu uuteen välilehteen"><span>Zung Jung<em>in pisteet</em></span><small>PDF</small></a>
 <button id="rulesHome">Peliohjeet</button>
 </div>
 <section class="cover">
 <h1>Mahjong</h1><div class="ornament">Hongkong · Zung Jung</div>
 <div class="displayTiles" aria-hidden="true">${[9,4,31,25,32].map((t,j)=>`<div style="--j:${j-2}">${tile(t)}</div>`).join('')}</div>
 ${saved?`<button id="continue" class="primary">Jatka · ${isZJ(g)?'Zung Jung':'Hongkong'}</button>`:''}
 ${alternate?`<button id="otherMatch" class="secondary">Jatka · ${isZJ(other)?'Zung Jung':'Hongkong'}</button>`:''}
 <button id="begin" class="${saved?'secondary':'primary'}">Mahjong · 4 pelaajaa</button><button id="soloBegin" class="secondary">Mahjong-pasianssi</button>
 <div class="meta">${saved?dealLabel(g)+' · '+(isZJ(g)?'Zung Jung':minimum(g)+' fan')+(humanCount()<4?' · '+levels[g.difficulty??'easy']:''):'4 pelaajaa  ◆  0–3 tekoälyä'}</div>
 </section>`
 $('begin').onclick=()=>setup()
 $('soloBegin').onclick=openSolitaire
 $('rulesHome').onclick=()=>$('help').click()
 if(saved)$('continue').onclick=()=>continueGame(g)
 if(alternate)$('otherMatch').onclick=()=>continueGame(other)
 function continueGame(match){
  g=match;view=0;selected=-1;localStorage.lastMahjong=saveKey(g)
  document.body.classList.remove('home')
  locked=humanCount()>1
  render()
 }
}

document.querySelector('header h1').onclick=home
home()
