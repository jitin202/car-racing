import * as T from 'three'
import './style.css'
import {CARS} from './data'
import {loadSave,persist,fresh,buyCar,buyUpgrade,reward} from './save'
import {Showroom} from './showroom'
import {AudioEngine} from './audio'
import {initPhysics} from './physics'
import {Race} from './race'
import * as UI from './ui'

const app=document.getElementById('app')!
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15
app.appendChild(renderer.domElement)
const overlay=document.createElement('div');overlay.id='overlay';app.appendChild(overlay)
const audio=new AudioEngine(), showroom=new Showroom()
let save=loadSave(),screen='home',preview=save.selected,tab='Performance',track=0,difficulty=1,laps=3,opponents=5,race:Race|undefined
let ready=false,dragX:number|undefined,dragMoved=false
const keys=new Set<string>()
function soundSettings(){audio.engineLevel=save.settings.engine/100;audio.effectsLevel=save.settings.effects/100}
function quality(){renderer.setPixelRatio(Math.min(window.devicePixelRatio,save.settings.quality==='Low'?1:2));renderer.shadowMap.enabled=save.settings.quality!=='Low';resize()}
function resize() {
  const w=window.innerWidth,h=window.innerHeight
  renderer.setSize(w,h);showroom.camera.aspect=w/h
  if(w>850)showroom.camera.setViewOffset(w,h,-w*.195,0,w,h)
  else showroom.camera.clearViewOffset()
  showroom.camera.updateProjectionMatrix()
  if(race){race.camera.aspect=w/h;race.camera.updateProjectionMatrix()}
}
function clearRace() {
  if(race){race.dispose();race=undefined}
  keys.clear()
}
function renderUI() {
  overlay.classList.remove('boosting')
  app.className=screen==='race'?'racing':screen==='tracks'?'selection':'menu'
  if(screen==='race'&&race) {
    overlay.innerHTML=UI.hud(race)
    if(race.paused)overlay.insertAdjacentHTML('beforeend',UI.pause())
    return
  }
  let content=''
  if(screen==='home')content=UI.home(save)
  if(screen==='garage'||screen==='cars')content=UI.garage(save,preview,tab,screen==='cars')
  if(screen==='tracks')content=UI.tracks(track,difficulty,laps,opponents)
  if(screen==='settings')content=UI.settings(save)
  overlay.innerHTML=UI.header(save,screen==='home')+content
  showroom.select(screen==='garage'||screen==='cars'?preview:save.selected,save)
}
function navigate(to:string) {
  if(to!=='race')clearRace()
  screen=to
  if(to==='garage'||to==='cars'){preview=save.selected;tab='Performance'}
  renderUI()
}
function startRace() {
  if(!ready)return
  clearRace();screen='race'
  race=new Race(save,track,laps,difficulty,opponents,audio,r=>{
    const result=reward(save,track,r.position,r.player.bestLap,r.player.drift,r.position<=3)
    overlay.insertAdjacentHTML('beforeend',UI.results(r,result.amount,result.best))
  })
  resize();renderUI();audio.beep('start')
}
function togglePause() {
  if(!race||race.done)return
  race.paused=!race.paused;keys.clear();renderUI()
}
function changeSetting(key:string,value:string) {
  if(key==='difficulty')difficulty=Number(value)
  else if(key==='laps')laps=Number(value)
  else if(key==='opponents')opponents=Number(value)
  else if(key==='quality'){save.settings.quality=value;quality()}
  else if(key==='engine'||key==='effects'){save.settings[key]=Number(value);soundSettings()}
  else if(key==='camera')save.settings.camera=Number(value)
  else if(key==='distance')save.settings.distance=Number(value)
  else if(key==='unit')save.settings.unit=value
  persist(save)
}
overlay.addEventListener('input',e=>{
  const t=e.target as HTMLInputElement
  if(t.dataset.setting)changeSetting(t.dataset.setting,t.value)
})
overlay.addEventListener('change',e=>{
  const t=e.target as HTMLSelectElement
  if(t.dataset.setting)changeSetting(t.dataset.setting,t.value)
})
overlay.addEventListener('click',async e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('[data-action]')
  if(!b||b.disabled)return
  await audio.start();audio.beep('menu')
  const a=b.dataset.action,v=b.dataset.value||'',n=Number(v)
  switch(a) {
    case 'home':case 'leave':navigate('home');break
    case 'garage':case 'cars':case 'tracks':case 'settings':navigate(a);break
    case 'quick':startRace();break
    case 'start':case 'retry':startRace();break
    case 'pause':case 'resume':togglePause();break
    case 'track':track=n;renderUI();break
    case 'prev':case 'next':preview=(preview+(a==='next'?1:5))%CARS.length;renderUI();break
    case 'tab':tab=v;renderUI();break
    case 'equip':if(save.owned.includes(preview)){save.selected=preview;persist(save);renderUI()}break
    case 'buycar':if(buyCar(save,preview))renderUI();break
    case 'upgrade':if(buyUpgrade(save,preview,n))renderUI();break
    case 'tires':if(save.owned.includes(preview)){save.tireMode[preview]=!save.tireMode[preview];persist(save);renderUI()}break
    case 'paint':case 'wheel':case 'light':case 'stripe':
      if(save.owned.includes(preview)) {
        if(a==='paint')save.paint[preview]=v
        if(a==='wheel')save.wheels[preview]=v
        if(a==='light')save.lights[preview]=v
        if(a==='stripe')save.stripes[preview]=!save.stripes[preview]
        persist(save);renderUI()
      }break
    case 'reset':overlay.insertAdjacentHTML('beforeend',`<div class="modal"><section><span class="eyebrow">LOCAL PROFILE</span><h2>Reset progress?</h2><p>All cars, credits and upgrades will be reset.</p>${UI.btn('confirmreset','Reset Progress','danger')}${UI.btn('cancelreset','Cancel')}</section></div>`);break
    case 'confirmreset':save=fresh();persist(save);soundSettings();quality();renderUI();break
    case 'cancelreset':renderUI();break
  }
})
window.addEventListener('pointerdown',()=>void audio.start(),{passive:true})
renderer.domElement.addEventListener('pointerdown',e=>{dragX=e.clientX;dragMoved=false;renderer.domElement.setPointerCapture(e.pointerId)})
renderer.domElement.addEventListener('pointermove',e=>{
  if(dragX===undefined)return
  const dx=e.clientX-dragX;dragX=e.clientX
  if(screen==='garage'||screen==='cars'){showroom.angle-=dx*.008;dragMoved=true}
})
renderer.domElement.addEventListener('pointerup',()=>{dragX=undefined})
renderer.domElement.addEventListener('pointercancel',()=>{dragX=undefined})
overlay.addEventListener('pointerdown',e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-key]')
  if(b?.dataset.key){keys.add(b.dataset.key);b.setPointerCapture(e.pointerId)}
})
for(const event of ['pointerup','pointercancel'])overlay.addEventListener(event,e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-key]');if(b?.dataset.key)keys.delete(b.dataset.key)
})
window.addEventListener('keydown',e=>{
  if((e.target as HTMLElement).matches('input,select,button')&&screen!=='race')return
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight'].includes(e.code)&&screen==='race')e.preventDefault()
  keys.add(e.code)
  if(e.repeat)return
  if(e.code==='Escape'&&screen==='race')togglePause()
  else if(e.code==='Escape'&&screen!=='home')navigate('home')
  if(e.code==='KeyC'&&race&&!race.paused){race.cameraMode=(race.cameraMode+1)%3}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();if(race&&!race.paused&&!race.done)togglePause()})
window.addEventListener('resize',resize)
soundSettings();quality();renderUI()
initPhysics().then(()=>{ready=true}).catch(err=>{
  console.error(err);overlay.insertAdjacentHTML('beforeend','<div class="error">Physics failed to initialize. Refresh to try again.</div>')
})
let last=performance.now(),hudTick=0
function frame(now:number) {
  const dt=Math.min(.2,(now-last)/1000);last=now
  if(screen==='race'&&race) {
    const pad=navigator.getGamepads?.().find(p=>p!==null)
    race.update(dt,keys,pad);race.renderCamera(dt)
    renderer.render(race.scene,race.camera)
    hudTick+=dt;if(hudTick>.08){UI.updateHud(race);hudTick=0}
  } else {
    showroom.render(dt,screen==='home'&&!dragMoved)
    renderer.render(showroom.scene,showroom.camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
