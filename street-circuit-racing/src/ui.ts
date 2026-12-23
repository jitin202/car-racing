import {CARS,TRACKS,UPGRADES,PAINTS,stats,upgradeCost} from './data'
import {levels,type Save} from './save'
import {formatTime,type Race} from './race'
export const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))
const icons:Record<string,string>={
  bolt:'M13 2 4 14h7l-1 8 10-13h-7z',
  flag:'M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0',
  car:'M3 16v-4l3-2 2-5h8l2 5 3 2v4h-2v3h-3v-3H8v3H5v-3zm3-5h12M6 14h3m6 0h3',
  map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15',
  gear:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-2-5h4l1 3 3 1 3 2-1 4 1 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 1-4-1-3 3-2 3-1z',
  wrench:'M14 4a6 6 0 0 0-7 8L3 17l4 4 6-6a6 6 0 0 0 7-8l-4 4-4-3z',
  arrow:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',coin:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3 6h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v12'
}
export const icon=(name:string)=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||''}"/></svg>`
export const btn=(action:string,label:string,cls='',ic='',value='')=>`<button class="btn ${cls}" data-action="${action}" data-value="${value}">${ic?icon(ic):''}<span>${label}</span></button>`
export function header(s:Save,home:boolean) {
  return `<header class="topbar"><button class="brand" data-action="home" aria-label="Main menu"><span class="mark"><svg viewBox="0 0 44 36"><path d="M11 3h29l-5 7H17l-4 5h20l-13 18H1l5-7h12l4-6H3z" fill="currentColor"/></svg></span><span>STREET CIRCUIT<small>RACING</small></span></button><div class="top-right"><span class="online-dot"></span><span class="local-label">LOCAL PROFILE</span><div class="credits">${icon('coin')} <b>${s.credits.toLocaleString()}</b><small>CR</small></div></div></header>`
}
export function home(s:Save) {
  const c=CARS[s.selected]
  return `<main class="home-content"><div class="eyebrow"><span class="dash"></span> ARCADE MOTORSPORT</div>
    <h1>STREET<br/>CIRCUIT <em>RACING</em></h1>
    <p class="hero-copy">Own the road. Master the corners.<br/>Your next race starts here.</p>
    <div class="menu-actions">${btn('quick','Quick Race','primary','flag')}${btn('cars','Choose Car','','car')}${btn('garage','Garage','','wrench')}${btn('tracks','Track Selection','','map')}${btn('settings','Settings','','gear')}</div>
  </main><div class="show-label"><span class="eyebrow">CURRENT VEHICLE</span><strong>${c.name}</strong><span>${c.className} <i> / </i> ${Math.round(c.speed*3.6)} KM/H</span></div>
  <footer class="bottom-bar"><span><b>01</b> &nbsp; STREET CIRCUIT RACING</span><span>ARCADE SERIES &nbsp; / &nbsp; SEASON 01</span><span>v1.0</span></footer>`
}
export function garage(s:Save,id:number,tab:string,choose:boolean) {
  const c=CARS[id],owned=s.owned.includes(id),u=levels(s,id),st=stats(c,u)
  const stat=(label:string,value:number,max:number)=>`<div class="stat"><span>${label}</span><div><i style="width:${Math.min(100,value/max*100)}%"></i></div><b>${Math.round(value)}</b></div>`
  const tabs=choose?'':`<div class="tabs">${['Performance','Appearance'].map(t=>btn('tab',t,tab===t?'active':'','',t)).join('')}</div>`
  let content=''
  if(!choose&&tab==='Performance') content=`<div class="upgrade-list"><div class="upgrade"><div><b>Tire compound</b><small>${s.tireMode[id]?'Drift · reduced grip':'Street · balanced grip'}</small></div><button data-action="tires" ${!owned?'disabled':''}>Switch</button></div>${UPGRADES.map((up,i)=>{
    const next=[...u];next[i]++;const n=stats(c,next),cost=upgradeCost(i,u[i])
    const change=[`+${((n.speed-st.speed)*3.6).toFixed(0)} km/h`,`+${((n.grip/st.grip-1)*100).toFixed(0)}% grip`,`+${((n.accel/st.accel-1)*100).toFixed(0)}% accel`,`+${(n.brake-st.brake).toFixed(1)} brake`,`+${((n.handling/st.handling-1)*100).toFixed(0)}% handling`,`+${((n.accel/st.accel-1)*100).toFixed(0)}% accel`,`+${((n.nitro/st.nitro-1)*100).toFixed(0)}% boost`][i]
    return `<div class="upgrade"><div><b>${up.name}</b><small>Level ${u[i]}/3 · ${u[i]<3?change:'MAX'}</small></div><button data-action="upgrade" data-value="${i}" ${!owned||u[i]>=3||s.credits<cost?'disabled':''}>${u[i]>=3?'MAX':cost+' CR'}</button></div>`
  }).join('')}</div>`
  if(!choose&&tab==='Appearance') content=`<div class="custom"><b>Body paint</b><div class="swatches">${PAINTS.map(p=>`<button aria-label="Paint ${p}" style="--swatch:${p}" data-action="paint" data-value="${p}" ${!owned?'disabled':''}></button>`).join('')}</div>
    <b>Wheel color</b><div class="swatches">${['#a6adb7','#252c38','#e2b55a','#f24936','#e6e8ed'].map(p=>`<button aria-label="Wheel ${p}" style="--swatch:${p}" data-action="wheel" data-value="${p}" ${!owned?'disabled':''}></button>`).join('')}</div>
    <b>Headlights</b><div class="swatches">${['#c9efff','#fff0c2','#a489ed','#72d6ac'].map(p=>`<button aria-label="Lights ${p}" style="--swatch:${p}" data-action="light" data-value="${p}" ${!owned?'disabled':''}></button>`).join('')}</div>
    ${btn('stripe',s.stripes[id]?'Remove stripes':'Add racing stripes','','',String(id))}</div>`
  return `<section class="side-panel"><div class="panel-head">${btn('home','Back','quiet','back')}<span class="eyebrow">VEHICLE BAY</span></div>
    <div class="car-heading"><span class="eyebrow">${c.className}</span><h2>${c.name}</h2><div class="pill">${owned?(s.selected===id?'EQUIPPED':'OWNED'):'FOR SALE'}</div></div>
    <div class="car-switch">${btn('prev','', 'square','back')}<span>${String(id+1).padStart(2,'0')} / 06</span>${btn('next','','square','arrow')}</div>
    <div class="stats">${stat('Top speed',st.speed*3.6,360)}${stat('Acceleration',st.accel,30)}${stat('Handling',st.handling*100,160)}${stat('Grip',st.grip*100,160)}</div>
    ${owned?btn('equip',s.selected===id?'Equipped':'Select Car','primary','car'):`<button class="btn primary" data-action="buycar" ${s.credits<c.price?'disabled':''}>${icon('coin')} ${s.credits<c.price?'Insufficient Credits':'Buy · '+c.price.toLocaleString()+' CR'}</button>`}
    ${tabs}${content}</section><div class="drag-hint">↔ &nbsp; DRAG TO ROTATE</div>`
}
export function trackSvg(id:number) {
  const pts=TRACKS[id].points, xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2]),minX=Math.min(...xs),minZ=Math.min(...zs)
  const k=145/Math.max(Math.max(...xs)-minX,Math.max(...zs)-minZ)
  const arr=pts.map(p=>[16+(p[0]-minX)*k,16+(p[2]-minZ)*k])
  const path=arr.map(([x,y],i)=>{const prev=arr[(i+arr.length-1)%arr.length],next=arr[(i+1)%arr.length];return (i?'':'M'+(prev[0]+x)/2+' '+(prev[1]+y)/2)+' Q'+x+' '+y+' '+(x+next[0])/2+' '+(y+next[1])/2}).join(' ')+' Z'
  return `<svg viewBox="0 0 180 180" class="track-map"><path d="${path}" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="${(arr[0][0]+arr[arr.length-1][0])/2}" cy="${(arr[0][1]+arr[arr.length-1][1])/2}" r="4" fill="#fff"/></svg>`
}
export function tracks(id:number,difficulty:number,laps:number,opponents:number) {
  return `<section class="full-panel"><div class="section-heading">${btn('home','Back','quiet','back')}<span class="eyebrow">RACE SETUP</span><h2>Track Selection</h2></div>
  <div class="track-grid">${TRACKS.map((t,i)=>`<button class="track-card ${i===id?'selected':''}" data-action="track" data-value="${i}" style="--track:${t.color}"><div class="map-preview">${trackSvg(i)}</div><div><small>${t.tag}</small><b>${t.name}</b></div></button>`).join('')}</div>
  <div class="race-options"><label>Difficulty <select data-setting="difficulty">${['Easy','Medium','Hard'].map((x,i)=>`<option value="${i}" ${difficulty===i?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>Laps <select data-setting="laps">${[2,3,4,5].map(x=>`<option ${x===laps?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>Opponents <select data-setting="opponents">${[3,4,5,6,7].map(x=>`<option ${x===opponents?'selected':''}>${x}</option>`).join('')}</select></label>
  ${btn('start','Start Race','primary','flag')}</div></section>`
}
export function settings(s:Save) {
  const v=s.settings
  return `<section class="side-panel settings-panel"><div class="panel-head">${btn('home','Back','quiet','back')}<span class="eyebrow">OPTIONS</span></div><h2>Settings</h2>
  <div class="settings-fields">
  <label>Graphics quality <select data-setting="quality">${['Low','High'].map(x=>`<option ${v.quality===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>Engine volume <input type="range" min="0" max="100" data-setting="engine" value="${v.engine}"></label>
  <label>Effects volume <input type="range" min="0" max="100" data-setting="effects" value="${v.effects}"></label>
  <label>Camera <select data-setting="camera">${['Chase','Close chase','Hood'].map((x,i)=>`<option value="${i}" ${v.camera===i?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>Camera distance <input type="range" min=".75" max="1.5" step=".05" data-setting="distance" value="${v.distance}"></label>
  <label>Speed unit <select data-setting="unit">${['km/h','mph'].map(x=>`<option ${v.unit===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <h3>Controls</h3><div class="controls-list">${[['W / ↑','Accelerate'],['S / ↓','Brake / reverse'],['A D / ← →','Steer'],['Space','Handbrake'],['Shift','Nitro'],['C','Camera'],['Esc','Pause']].map(([k,a])=>`<div><kbd>${k}</kbd><span>${a}</span></div>`).join('')}</div>
  ${btn('reset','Reset Progress','danger')}</div></section>`
}
export function hud(r:Race) {
  const map=r.mapPath()
  return `<div class="hud"><div class="hud-top"><div class="hud-box"><small>POSITION</small><b id="pos"></b></div><div class="hud-box"><small>LAP</small><b id="lap"></b></div><div class="hud-box timer"><small>RACE TIME</small><b id="time"></b></div><div class="hud-box"><small>BEST LAP</small><b id="best"></b></div></div>
  <div class="minimap"><svg viewBox="0 0 155 155"><path d="${map.path}" stroke="#1b202b" stroke-width="9" fill="none"/><path d="${map.path}" stroke="#a1adba" stroke-width="4" fill="none"/><g id="dots"></g></svg><small>${TRACKS[r.trackId].name}</small></div>
  <div class="speedo"><div class="rpm"><i id="rpm"></i></div><div><b id="speed">0</b><span>${r.save.settings.unit}</span><strong id="gear">1</strong></div><small> NITRO </small><div class="nitro"><i id="fuel"></i></div></div>
  <div class="drift-display" id="drift"></div><div class="countdown" id="count"></div>
  <button class="pause-btn" data-action="pause">Ⅱ &nbsp; Pause</button>
  <div class="objectives"><small>RACE OBJECTIVES</small><span id="obj-place">○ &nbsp; Finish in the top 3</span><span id="obj-drift">○ &nbsp; Earn 250 drift points</span></div>
  <div class="touch-controls"><button data-key="KeyA">◀</button><button data-key="KeyD">▶</button><button data-key="Space">Drift</button><button data-key="ShiftLeft">N₂O</button><button data-key="KeyS">Brake</button><button data-key="KeyW">Gas</button></div></div>`
}
export function updateHud(r:Race) {
  const p=r.player,el=(id:string)=>document.getElementById(id)
  document.getElementById('overlay')?.classList.toggle('boosting',r.boosting)
  const set=(id:string,t:string)=>{const e=el(id);if(e)e.textContent=t}
  set('pos',r.position+' / '+r.drivers.length);set('lap',Math.min(r.laps,p.lap+1)+' / '+r.laps)
  set('time',formatTime(r.time));set('best',formatTime(Math.min(p.bestLap,r.save.best[r.trackId]||Infinity)))
  set('speed',String(Math.round(p.speed*(r.save.settings.unit==='mph'?2.237:3.6))));set('gear',String(p.gear))
  set('count',r.countdown>0?String(Math.min(3,Math.ceil(r.countdown))):'')
  set('drift',p.multiplier>1.1?`DRIFT  ${Math.floor(p.drift)}  ×${p.multiplier.toFixed(1)}`:`DRIFT  ${Math.floor(p.drift)}`)
  set('obj-place',r.position<=3?'●   Top 3 position':'○   Reach the top 3')
  set('obj-drift',p.drift>=250?'●   Drift challenge complete':'○   Earn 250 drift points')
  const fuel=el('fuel'),rpm=el('rpm');if(fuel)fuel.style.width=p.fuel*100+'%';if(rpm)rpm.style.width=Math.min(100,p.speed/p.stats.speed*100)+'%'
  const dots=el('dots');if(dots) dots.innerHTML=r.mapPath().dots.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===0?4:2.8}" fill="${i===0?'#ff6247':'#64c4ff'}"/>`).join('')
}
export function pause() {return `<div class="modal"><section><span class="eyebrow">RACE PAUSED</span><h2>Paused</h2>${btn('resume','Resume','primary')}${btn('retry','Restart Race')}${btn('leave','Main Menu')}</section></div>`}
export function results(r:Race,amount:number,best:boolean) {
  return `<div class="modal"><section class="results"><span class="eyebrow">RACE COMPLETE</span><h2>${r.position===1?'Victory':'Finish'}</h2>
    <div class="result-grid">${[['Position',r.position+' / '+r.drivers.length],['Race time',formatTime(r.time)],['Best lap',formatTime(r.player.bestLap)],['Drift points',Math.floor(r.player.drift).toLocaleString()]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    <div class="reward">${icon('coin')} +${amount.toLocaleString()} CR ${best?'<small>PERSONAL BEST</small>':''}</div>
    <p class="objective-result">Top 3: ${r.position<=3?'Complete':'Incomplete'} · Drift challenge: ${r.player.drift>=250?'Complete':'Incomplete'}</p>
    ${btn('retry','Retry','primary')}${btn('garage','Garage')}${btn('leave','Main Menu')}</section></div>`
}
