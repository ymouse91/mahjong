const red='#ba2826',blue='#163e69',green='#087151',ink='#192e39'
const label=t=>t<27?['Kolikot','Bambut','Merkit'][suit(t)]+' '+(t%9+1):t<31?winds[t-27]:t<34?dragons[t-31]+' lohikäärme':['Luumu','Orkidea','Krysanteemi','Bambu','Kevät','Kesä','Syksy','Talvi'][t-34]
const glyph=(x,y,n,c,s)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-family="Adobe Kaiti Std,KaiTi,STKaiti,serif" font-size="${s}" font-weight="bold">${n}</text>`
function face(t){
 let n=t%9+1,c=t===31||t>=34&&t<38?red:t===32||suit(t)===1?green:t<9||t===33||t>=38?blue:ink
 let tag=t<27?n:t<34?'ESWNRGW'[t-27]:(t-34)%4+1
 let a=`<text x="3" y="16" font-family="Arial" font-weight="bold" font-size="16" fill="${c}">${tag}</text>`
 if(t>=34){
  a+=glyph(48,17,'梅蘭菊竹春夏秋冬'[t-34],c,18)
  a+='<path d="M23 76Q42 55 30 34 M32 65Q11 67 11 47Q23 50 32 65 M35 58Q36 43 52 43Q47 56 35 58" fill="#227254" stroke="#227254" stroke-width="2"/>'
  for(let i=0;i<8;i++)a+=`<ellipse cx="28" cy="21" rx="5" ry="10" transform="rotate(${i*45} 28 31)" fill="${[red,blue,'#d78415',green][(t-34)%4]}" stroke="#fff4d6"/>`
  a+='<circle cx="28" cy="31" r="5" fill="#eaba42"/>'
 }else if(t===33)a+='<rect x="13" y="19" width="36" height="53" rx="2" fill="none" stroke="#204771" stroke-width="5"/><rect x="13" y="19" width="36" height="53" fill="none" stroke="#faf2db" stroke-width="2" stroke-dasharray="5 4"/>'
 else if(t>=27)a+=glyph(30,64,'東南西北中發'[t-27],c,49)
 else if(t>=18)a+=glyph(31,35,'一二三四五六七八九'[n-1],ink,31)+glyph(30,73,'萬',red,39)
 else if(t===9)a+='<path fill="#07694f" d="M17 76Q32 47 20 34Q13 17 30 16L46 23L32 25Q29 31 44 38Q55 55 30 56Z"/><path d="M13 68L27 40L38 44L25 63Z" fill="#154779"/><path d="M14 75L33 45M22 75L34 53M23 14L18 7M24 13L26 5" stroke="#c32626" stroke-width="3"/><circle cx="26" cy="21" r="2" fill="white"/>'
 else {
 let rows=[[],[1],[1,1],[1,1,1],[2,2],[2,1,2],[2,2,2],[1,3,3],[2,2,2,2],[3,3,3]][n]
 rows.forEach((cols,r)=>{
 for(let j=0;j<cols;j++){
 let x=30+(j-(cols-1)/2)*(cols===3?17:24)+(n===3?(1-r)*12:0),y=45+(r-(rows.length-1)/2)*(rows.length===4?17:rows.length===3?21:29)
 let color=n===1?green:n===5&&r===1||n===7&&!r||n===9&&r===1||n===3&&r===1?red:[green,blue,red][(r+j)% (n===3||n===9?3:2)]
 if(t<9){
 let z=n===1?2.45:n===2?1.38:cols===3||n===8?.84:1
 a+=`<g transform="translate(${x} ${y}) scale(${z})" fill="${color}"><circle r="9.5"/><circle r="7" stroke="#fff8df" stroke-width="1" stroke-dasharray="2 1"/><circle r="4.6" fill="#fff8df"/><circle r="3.5" fill="${n===1?red:color}"/><circle r="1.3" fill="#fff8df"/></g>`
 }else a+=`<g fill="${color}" transform="translate(${x} ${y}) scale(${n===8?.8:n===2?1.35:1})"><rect x="-4" y="-9" width="8" height="18" rx="3"/><path d="M-5 -7H5M-5 0H5M-5 7H5" stroke="${color}" stroke-width="3"/><path d="M-1 -5v3m0 4v3" stroke="#fff9db" stroke-width="1.5"/></g>`
 }
 })
 }
 return `<svg viewBox="0 0 60 82" aria-hidden="true">${a}</svg>`
}
const faces=Array.from({length:42},(_,t)=>face(t))
function tile(t,cl=''){return `<span class="tile ${cl}" title="${label(t)}">${faces[t]}</span>`}
