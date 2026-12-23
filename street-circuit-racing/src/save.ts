import { CARS, PAINTS, UPGRADES, upgradeCost } from './data'
export type Save = {credits:number; owned:number[]; selected:number; upgrades:Record<number,number[]>; paint:Record<number,string>; wheels:Record<number,string>; stripes:Record<number,boolean>; lights:Record<number,string>; tireMode:Record<number,boolean>; best:Record<number,number>; races:number; wins:number; settings:{quality:string; engine:number; effects:number; camera:number; unit:string; distance:number}}
const KEY='street-circuit-racing-v1'
export function fresh():Save { return {credits:3000,owned:[0],selected:0,upgrades:{},paint:{},wheels:{},stripes:{},lights:{},tireMode:{},best:{},races:0,wins:0,settings:{quality:'High',engine:65,effects:65,camera:0,unit:'km/h',distance:1}} }
const number = (v:unknown,d:number,min:number,max:number) => typeof v==='number' && Number.isFinite(v) ? Math.max(min,Math.min(max,v)) : d
export function loadSave():Save {
  const s=fresh()
  try {
    const r=JSON.parse(localStorage.getItem(KEY)||'null')
    if(!r || typeof r!=='object') return s
    s.credits=number(r.credits,3000,0,1e9)
    s.owned=[...new Set([0,...(Array.isArray(r.owned)?r.owned:[]).filter((x:unknown)=>Number.isInteger(x)&&Number(x)>=0&&Number(x)<CARS.length)])] as number[]
    s.selected=s.owned.includes(r.selected)?r.selected:0
    for(const id of s.owned) {
      if(Array.isArray(r.upgrades?.[id])) s.upgrades[id]=UPGRADES.map((_,i)=>Math.floor(number(r.upgrades[id][i],0,0,3)))
      for(const k of ['paint','wheels','lights'] as const) if(/^#[0-9a-f]{6}$/i.test(r[k]?.[id])) s[k][id]=r[k][id]
      s.stripes[id]=r.stripes?.[id]===true
      s.tireMode[id]=r.tireMode?.[id]===true
    }
    for(let i=0;i<4;i++) if(number(r.best?.[i],0,0,1e6)>0) s.best[i]=r.best[i]
    s.races=number(r.races,0,0,1e8); s.wins=number(r.wins,0,0,1e8)
    const t=r.settings||{}
    s.settings={quality:['Low','High'].includes(t.quality)?t.quality:'High',engine:number(t.engine,65,0,100),effects:number(t.effects,65,0,100),camera:Math.floor(number(t.camera,0,0,2)),unit:t.unit==='mph'?'mph':'km/h',distance:number(t.distance,1,.75,1.5)}
  } catch { /* Use defaults if storage is unavailable or malformed. */ }
  return s
}
export function persist(s:Save) { try {localStorage.setItem(KEY,JSON.stringify(s))} catch { /* Storage can be disabled. */ } }
export function levels(s:Save,id:number) { return s.upgrades[id] || UPGRADES.map(()=>0) }
export function buyUpgrade(s:Save,id:number,i:number) {
  const u=[...levels(s,id)], cost=upgradeCost(i,u[i])
  if(!s.owned.includes(id)||u[i]>=3||s.credits<cost) return false
  s.credits-=cost; u[i]++; s.upgrades[id]=u; persist(s); return true
}
export function buyCar(s:Save,id:number) {
  if(!CARS[id] || s.owned.includes(id) || s.credits<CARS[id].price) return false
  s.credits-=CARS[id].price; s.owned.push(id); s.selected=id; persist(s); return true
}
export function reward(s:Save,track:number,position:number,time:number,drift:number,objective:boolean) {
  const best=!s.best[track]||time<s.best[track]
  const amount=900+Math.max(0,8-position)*280+(position===1?1200:0)+(best?700:0)+Math.min(1000,Math.floor(drift/20))+(drift>=250?400:0)+(objective?500:0)
  if(best) s.best[track]=time
  s.credits+=amount; s.races++; if(position===1)s.wins++; persist(s)
  return {amount,best}
}
export { PAINTS }
