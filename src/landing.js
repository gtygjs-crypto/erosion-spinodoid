import { shapes,names } from './core/config.js'
const cover=document.querySelector('#arrival')
const still=matchMedia('(prefers-reduced-motion: reduce)')
const pieces=[
 ['浮岸','DRIFT','云层','斜面托起一道银色孔隙，像云间露出的岸线。'],
 ['冷锋','SPINE','冷银','一侧保留完整岩面，另一侧的裂隙向上攀升。'],
 ['潮线','TIDE','明暗交界','横向的断层与远处的光带重叠，目光沿缝隙移动。'],
 ['余温','EMBER','暖砂','浅色切面包围一处深腔，阴影勾出晶体的转折。']
]
const paths=['M1 21 15 6 26 4 32 19 22 24Z M1 21 21 15 26 4 M21 15 22 24','M11 25 9 14 19 1 24 18 21 25Z M19 1 15 16 21 25 M9 14 15 16 24 18','M1 15 6 9 32 6 29 14 32 19 4 22Z M1 15 29 14 M5 18 24 17','M5 13 16 2 28 9 25 21 12 25Z M5 13 18 15 28 9 M16 2 18 15 12 25']
const q=s=>cover.querySelector(s)
export let landing=1,front=1,piece=0
export const aim={x:0,y:0}
let busy=true,leaving=false,choose
const rail=q('.rail'),open=q('.openSeries'),edit=q('.editPiece')
rail.innerHTML=paths.map((d,i)=>`<button aria-label="${names[i]}" aria-pressed="${!i}"><svg viewBox="0 0 33 27" fill="none" stroke="currentColor"><path d="${d}"/></svg><small>0${i+1}</small></button>`).join('')
function label(){
 const [cn,en,place,desc]=pieces[piece]
 q('.piece').textContent=cn+'　'+en
 q('.caption').textContent=desc
 q('.index').textContent='0'+(piece+1)+' / 04　　'+shapes[piece]+'　'+names[piece]+'　·　'+place
 cover.dataset.tone=piece
 Array.from(rail.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===piece)))
}
label()
export function bindSeries(fn){choose=fn}
function load(v){
 busy=v
 cover.querySelectorAll('button').forEach(el=>el.disabled=v)
 edit.textContent=v?'生成中 …':'定制此件　↗'
 cover.classList.toggle('loading',v)
}
load(true)
export function readyToEnter(){
 load(false)
 open.textContent='浏览系列　↗'
 if(front)open.focus({preventScroll:true})
 else edit.focus({preventScroll:true})
}
function browse(i){
 if(busy||leaving)return
 cover.classList.add('look')
 const was=front
 front=0
 if(piece!==i){
  load(true)
  choose(i,()=>{piece=i;label();readyToEnter()})
 }else if(was) edit.focus({preventScroll:true})
}
Array.from(rail.children).forEach((b,i)=>b.onclick=()=>browse(i))
q('.prev').onclick=()=>browse((piece+3)%4)
q('.next').onclick=()=>browse((piece+1)%4)
open.onclick=()=>browse(piece)
q('.returnCover').onclick=()=>{
 front=1
 cover.classList.remove('look')
 open.focus({preventScroll:true})
}
const lock=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();browse((piece+(e.key==='ArrowRight'?1:3))%4)
 }else if(e.key==='Escape'&&!front)q('.returnCover').click()
 else if(!['Tab','Enter',' '].includes(e.key)&&!e.ctrlKey&&!e.metaKey)e.preventDefault()
 e.stopImmediatePropagation()
}
window.addEventListener('keydown',lock,true)
cover.onpointermove=e=>{
 if(still.matches)return
 aim.x=e.clientX/innerWidth-.5
 aim.y=e.clientY/innerHeight-.5
}
let startX
cover.onpointerdown=e=>{startX=e.target.closest('button')?null:e.clientX}
cover.onpointerup=e=>{
 if(startX!=null&&Math.abs(e.clientX-startX)>65)browse((piece+(e.clientX<startX?1:3))%4)
 startX=null
}
edit.onclick=()=>{
 if(busy||leaving)return
 leaving=true
 cover.classList.add('depart')
 const start=performance.now()
 function animate(now){
  const t=still.matches?1:Math.min(1,(now-start)/850)
  landing=1-t*t*(3-2*t)
  if(t<1)return requestAnimationFrame(animate)
  window.removeEventListener('keydown',lock,true)
  cover.remove()
  document.body.classList.remove('opening')
  document.querySelector('#env button')?.focus({preventScroll:true})
 }
 requestAnimationFrame(animate)
}
