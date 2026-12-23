import image0 from './plates/0.webp?inline'
import image1 from './plates/1.webp?inline'
import image2 from './plates/2.webp?inline'
import image3 from './plates/3.webp?inline'
const plates=[image0,image1,image2,image3]
const cover=document.querySelector('#arrival')
const still=matchMedia('(prefers-reduced-motion: reduce)')
const paths=['M1 21 15 6 26 4 32 19 22 24Z M1 21 21 15 26 4 M21 15 22 24','M11 25 9 14 19 1 24 18 21 25Z M19 1 15 16 21 25 M9 14 15 16 24 18','M1 15 6 9 32 6 29 14 32 19 4 22Z M1 15 29 14 M5 18 24 17','M5 13 16 2 28 9 25 21 12 25Z M5 13 18 15 28 9 M16 2 18 15 12 25']
const q=s=>cover.querySelector(s)
let front=true,piece=0
export const aim={x:0,y:0}
export const onCover=()=>front && !cover.hidden
const names=['斜坡岩','裂峰岩','断层岩','棱晶岩']
let ready=false,visited=false
const rail=q('.rail'),open=q('.openSeries'),edit=q('.editPiece')
rail.innerHTML=paths.map((d,i)=>`<button aria-label="${names[i]}" aria-pressed="${!i}"><svg viewBox="0 0 33 27" fill="none" stroke="currentColor"><path d="${d}"/></svg><small>0${i+1}</small></button>`).join('')
const plate=q('.plate')
function label(){
 q('.index').textContent='MUSEUM　 /　 0'+(piece+1)+'　—　04'
 cover.dataset.tone=piece
 for(const img of plate.children)img.src=plates[piece]
 Array.from(rail.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===piece)))
}
function browse(i){
 front=false
 piece=i
 label()
 cover.classList.add('look')
 if(!still.matches)plate.animate([{opacity:.1,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:480,easing:'ease-out'})
}
function home(){
 front=true
 aim.x=aim.y=0
 piece=0
 label()
 cover.classList.remove('look')
 open.focus({preventScroll:true})
}
function setButton(){
 edit.disabled=!ready
 edit.textContent=ready?(visited?'继续交互　↗':'进入交互　↗'):'岩体生成中 …'
}
export function readyToEnter(){
 ready=true
 setButton()
}
Array.from(rail.children).forEach((b,i)=>b.onclick=()=>browse(i))
q('.prev').onclick=()=>browse((piece+3)%4)
q('.next').onclick=()=>browse((piece+1)%4)
open.onclick=()=>{browse(0);q('.next').focus({preventScroll:true})}
q('.returnCover').onclick=home
const lock=e=>{
 if(cover.hidden)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();browse((piece+(e.key==='ArrowRight'?1:3))%4)
 }else if(e.key==='Escape'&&!front)home()
 else if(!['Tab','Enter',' '].includes(e.key)&&!e.ctrlKey&&!e.metaKey)e.preventDefault()
 e.stopImmediatePropagation()
}
window.addEventListener('keydown',lock,true)
cover.onpointermove=e=>{
 if(!front||still.matches)return
 aim.x=e.clientX/innerWidth-.5
 aim.y=e.clientY/innerHeight-.5
}
cover.onpointerleave=()=>{aim.x=aim.y=0}
let startX
cover.onpointerdown=e=>{startX=e.target.closest('button')?null:e.clientX}
cover.onpointerup=e=>{
 if(!front&&startX!=null&&Math.abs(e.clientX-startX)>65)browse((piece+(e.clientX<startX?1:3))%4)
 startX=null
}
edit.onclick=()=>{
 if(!ready||cover.hidden)return
 visited=true
 document.body.classList.remove('opening')
 cover.hidden=true
 document.querySelector('#museumHome').focus({preventScroll:true})
 if(!still.matches)document.querySelector('body > canvas').animate([{opacity:0},{opacity:1}],{duration:520})
}
export function returnHome(){
 cover.hidden=false
 document.body.classList.add('opening')
 setButton()
 home()
}
returnHome()
