import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {CARS, stats} from './data'
import {carModel} from './models'
import {Track, N, HALF} from './track'
import type {Save} from './save'
import {levels} from './save'

export type Input={throttle:number; steer:number; hand:boolean; nitro:boolean}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export class Driver {
  model:ReturnType<typeof carModel>
  body:R.RigidBody
  yaw=0; idx=0; progress=0; nextCheckpoint=1; lap=0; lapStart=0; bestLap=Infinity
  speed=0; drift=0; multiplier=1; slide=0; fuel=1; gear=1; finished=Infinity
  lastIdx=0; hit=0; distance=0
  driftTires=false
  stats:ReturnType<typeof stats>
  constructor(public id:number, public carId:number, world:R.World, public track:Track, t:number, lateral:number, save?:Save) {
    const s=track.sample(t),p=s.p.clone().addScaledVector(s.r,lateral)
    this.yaw=Math.atan2(s.f.x,s.f.z)
    this.idx=this.lastIdx=((Math.round(t*N)%N)+N)%N
    this.progress=t*track.length
    this.stats=stats(CARS[carId],save?levels(save,carId):[0,0,0,0,0,0,0])
    this.driftTires=!!save?.tireMode[carId]
    if(this.driftTires)this.stats.grip*=.88
    this.model=carModel(CARS[carId],save?.paint[carId],save?.wheels[carId],save?.stripes[carId],save?.lights[carId])
    this.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y+.1,p.z).setLinearDamping(0).setAngularDamping(0).enabledTranslations(true,false,true).lockRotations())
    world.createCollider(R.ColliderDesc.ball(1.05).setFriction(.1).setRestitution(.15).setMass(1100),this.body)
    this.sync()
  }
  drive(input:Input,dt:number) {
    const v=this.body.linvel(),f=new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw)),r=new T.Vector3(f.z,0,-f.x)
    let forward=v.x*f.x+v.z*f.z, side=v.x*r.x+v.z*r.z
    const throttle=clamp(input.throttle,-1,1)
    let force=0
    if(throttle>0) force=forward<-.8?this.stats.brake:this.stats.accel*Math.max(.18,1-Math.max(0,forward)/this.stats.speed)
    if(throttle<0) force=forward>1?-this.stats.brake:-this.stats.accel*.48
    forward+=force*Math.abs(throttle)*dt
    forward*=Math.exp(-(.12+Math.abs(forward)*.002)*dt)
    const boost=input.nitro&&this.fuel>0&&forward>4
    if(boost) {forward+=17*this.stats.nitro*dt;this.fuel=Math.max(0,this.fuel-dt/(2.8*this.stats.nitro))}
    else this.fuel=Math.min(1,this.fuel+dt*.13*this.stats.nitro)
    const max=this.stats.speed*(boost?1.25:1)
    forward=clamp(forward,-12,max)
    const steer=clamp(input.steer,-1,1)
    const turn=steer* Math.min(1,Math.abs(forward)/5)* (1.9/(1+Math.abs(forward)*.025))*this.stats.handling * Math.sign(forward||1)
    this.yaw=wrap(this.yaw+turn*dt*(input.hand?1.45:1))
    side-=turn*forward*dt*.68
    const grip=(input.hand?1.45:7.5)*this.stats.grip/(CARS[this.carId].drift*(this.driftTires?1.25:1))
    side*=Math.exp(-grip*dt)
    if(input.hand) forward*=Math.exp(-.38*dt)
    const nf=new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw)),nr=new T.Vector3(nf.z,0,-nf.x)
    this.body.setLinvel({x:nf.x*forward+nr.x*side,y:0,z:nf.z*forward+nr.z*side},true)
    this.slide=Math.atan2(Math.abs(side),Math.max(1,Math.abs(forward)))
    if(forward>10&&this.slide>.10) {
      this.multiplier=Math.min(5,this.multiplier+dt*.55)
      this.drift+=forward*this.slide*dt*13*this.multiplier
    } else this.multiplier=Math.max(1,this.multiplier-dt*1.5)
    this.speed=Math.abs(forward)
    this.gear=Math.min(6,Math.max(1,Math.floor(Math.max(0,forward)/11)+1))
  }
  updateTrack(dt:number,time:number,laps:number) {
    const pos=this.body.translation(),p=new T.Vector3(pos.x,pos.y,pos.z)
    const idx=this.track.nearest(p),s=this.track.samples[idx]
    const lateral=p.clone().sub(s.p).dot(s.r)
    if(Math.abs(lateral)>HALF-.65) {
      const q=s.p.clone().addScaledVector(s.r,Math.sign(lateral)*(HALF-.7))
      this.body.setTranslation({x:q.x,y:s.p.y+.1,z:q.z},true)
      const v=this.body.linvel(),dot=v.x*s.r.x+v.z*s.r.z
      this.body.setLinvel({x:(v.x-s.r.x*dot*1.35)*.78,y:0,z:(v.z-s.r.z*dot*1.35)*.78},true)
      this.hit=1
    } else this.body.setTranslation({x:pos.x,y:s.p.y+.1,z:pos.z},true)
    let delta=idx-this.lastIdx
    if(delta>N/2)delta-=N
    if(delta< -N/2)delta+=N
    // Reject discontinuous jumps so a reset or collision cannot skip checkpoints.
    if(Math.abs(delta)<N*.035) this.progress+=delta/N*this.track.length
    this.idx=idx;this.lastIdx=idx;this.hit=Math.max(0,this.hit-dt*3)
    while(this.progress>=this.nextCheckpoint*this.track.length/4 && this.finished===Infinity) {
      if(this.nextCheckpoint%4===0) {
        const lapTime=time-this.lapStart;this.bestLap=Math.min(this.bestLap,lapTime);this.lapStart=time;this.lap++
        if(this.lap>=laps) this.finished=time
      }
      this.nextCheckpoint++
    }
    this.sync()
  }
  sync() {
    const p=this.body.translation()
    this.model.root.position.set(p.x,p.y+.03,p.z);this.model.root.rotation.y=this.yaw
    this.model.body.rotation.z=-Math.min(.09,this.slide*.14)
    this.model.body.rotation.x=-.015*Math.min(1,this.speed/20)
    for(const w of this.model.wheels)w.rotation.x+=this.speed*.012
  }
}
export function aiInput(d:Driver,others:Driver[],difficulty:number):Input {
  const t=d.track, look=clamp(d.speed*.32,7,20), step=look/t.length
  const target=t.sample(d.idx/N+step), ahead=t.sample(d.idx/N+step*2.6)
  let lane=Math.sin(d.id*2.4)*2.1
  const p=d.body.translation(),f=new T.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw))
  for(const o of others) if(o!==d) {
    const q=o.body.translation(),v=new T.Vector3(q.x-p.x,0,q.z-p.z),r=new T.Vector3(f.z,0,-f.x)
    if(v.dot(f)>0&&v.dot(f)<12&&Math.abs(v.dot(r))<3) lane=clamp(-Math.sign(v.dot(r)||1)*4,-4,4)
  }
  const goal=target.p.clone().addScaledVector(target.r,lane)
  const desired=Math.atan2(goal.x-p.x,goal.z-p.z),err=wrap(desired-d.yaw)
  const bend=Math.acos(clamp(target.f.dot(ahead.f),-1,1))
  const targetSpeed=d.stats.speed*(.63+difficulty*.105)*clamp(1-bend*(.85-difficulty*.12),.40,1)
  return {steer:clamp(err*(2.5+difficulty*.55),-1,1),throttle:d.speed>targetSpeed+2?-1:1,hand:false,nitro:false}
}
export async function initPhysics() {await R.init()}
export {R}
