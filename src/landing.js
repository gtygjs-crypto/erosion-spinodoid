const cover = document.getElementById('arrival')
const enter = cover.querySelector('button')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const hidden = [...document.body.children].filter(el => el instanceof HTMLElement && el !== cover && !el.inert)
hidden.forEach(el => el.inert = true)
const lock = event => {
  if (event.key !== 'Tab' && event.key !== 'Enter' && event.key !== ' ') event.preventDefault()
  event.stopImmediatePropagation()
}
window.addEventListener('keydown', lock, true)
cover.onpointermove = e => {
  if (motion.matches) return
  aim.x = e.clientX / innerWidth - .5
  aim.y = e.clientY / innerHeight - .5
}
export const aim = {x:0,y:0}
export let landing = 1
export function readyToEnter(){
  if (!enter.disabled) return
  enter.disabled = false
  enter.querySelector('span').textContent = '进入创作'
  enter.focus({preventScroll:true})
}
enter.onclick = () => {
  if (cover.classList.contains('depart')) return
  cover.classList.add('depart')
  const start = performance.now()
  function animate(now){
    const t = motion.matches ? 1 : Math.min(1,(now-start)/900)
    landing = 1-t*t*(3-2*t)
    if(t<1) return requestAnimationFrame(animate)
    window.removeEventListener('keydown', lock, true)
    hidden.forEach(el=>el.inert=false)
    cover.remove()
    document.body.classList.remove('opening')
    document.querySelector('#env button')?.focus({preventScroll:true})
  }
  requestAnimationFrame(animate)
}
