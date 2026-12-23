import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,buyCar,buyUpgrade,loadSave,reward,persist,levels} from './save'
import {CARS,stats} from './data'
import {Track,N} from './track'
import {Driver,aiInput,initPhysics,R} from './physics'
const store=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)}})
test('economy, upgrades and persistence',()=>{
  const s=fresh()
  assert.equal(buyCar(s,1),false)
  const before=stats(CARS[0],levels(s,0))
  assert.equal(buyUpgrade(s,0,0),true);assert.equal(s.credits,2350)
  assert.ok(stats(CARS[0],levels(s,0)).speed>before.speed)
  const result=reward(s,0,1,45,500,true)
  assert.ok(result.amount>2000);assert.equal(s.wins,1)
  persist(s);assert.equal(loadSave().credits,s.credits)
  s.credits=10000;assert.equal(buyCar(s,1),true);assert.equal(s.credits,1500);assert.equal(s.selected,1)
  store.set('street-circuit-racing-v1','{bad json');assert.equal(loadSave().credits,3000)
})
test('AI follows every circuit and completes ordered checkpoints',async()=>{
  await initPhysics()
  for(let id=0;id<4;id++) {
    const track=new Track(id),world=new R.World({x:0,y:0,z:0});world.timestep=1/60
    const d=new Driver(0,0,world,track,0,0)
    let tick=0
    for(;tick<18000&&d.finished===Infinity;tick++) {
      d.drive(aiInput(d,[d],1),1/60);world.step();d.updateTrack(1/60,tick/60,2)
    }
    assert.equal(d.lap,2,'Circuit '+id+' did not finish, progress '+d.progress.toFixed(0)+' / '+track.length.toFixed(0))
    assert.ok(d.nextCheckpoint>=9)
    assert.ok(d.idx>=0&&d.idx<N)
    world.free()
  }
})
