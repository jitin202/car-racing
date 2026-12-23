import * as T from 'three'
import {TRACKS,CARS} from './data'
import {Track,N,HALF} from './track'
import {Driver,aiInput,R} from './physics'
import {lights,dispose,skyDome} from './showroom'
import {AudioEngine} from './audio'
import type {Save} from './save'

export const formatTime=(n:number)=> Number.isFinite(n)?Math.floor(n/60).toString().padStart(2,'0')+':'+(n%60).toFixed(2).padStart(5,'0'):'--:--.––'
export class Race {
  scene=new T.Scene();camera=new T.PerspectiveCamera(63,1,.12,1300)
  track:Track; world:R.World; drivers:Driver[]=[]; sun:T.DirectionalLight
  time=0; countdown=3.5; paused=false; done=false; cameraMode:number; accumulator=0
  private camReady=false;private countSound=4;private hitSound=0
  private smoke:T.Points;private smokeGeo:T.BufferGeometry;private smokeLife=new Float32Array(160);private smokePos=new Float32Array(480);private smokeCursor=0
  private skid:T.LineSegments;private skidGeo:T.BufferGeometry;private skidPos=new Float32Array(2400*6);private skidCursor=0
  private previous?:T.Vector3
  private cameraPos=new T.Vector3()
  private look=new T.Vector3()
  private sparks:T.Points;private sparkPos=new Float32Array(120*3);private sparkLife=new Float32Array(120);private sparkCursor=0
  boosting=false
  constructor(public save:Save,public trackId:number,public laps:number,public difficulty:number,public opponents:number,public audio:AudioEngine,public onFinish:(r:Race)=>void) {
    const def=TRACKS[trackId];this.scene.background=new T.Color(def.sky);this.scene.fog=new T.FogExp2(def.fog,trackId===0?.0025:.0018)
    this.sun=lights(this.scene,trackId===0)
    skyDome(this.scene,trackId)
    this.track=new Track(trackId);this.scene.add(this.track.group)
    this.world=new R.World({x:0,y:0,z:0});this.world.timestep=1/60
    this.cameraMode=save.settings.camera
    for(let i=0;i<=opponents;i++) {
      const car=i===0?save.selected:(save.selected+i)%CARS.length
      const t=i===0?0:-(Math.ceil(i/2)*6)/this.track.length
      const d=new Driver(i,car,this.world,this.track,t,i===0?-2.4:i%2===1?2.4:-2.4,i===0?save:undefined)
      this.drivers.push(d);this.scene.add(d.model.root)
    }
    this.smokeGeo=new T.BufferGeometry();this.smokeGeo.setAttribute('position',new T.BufferAttribute(this.smokePos,3))
    this.smoke=new T.Points(this.smokeGeo,new T.PointsMaterial({color:0xd8e3ea,size:.55,transparent:true,opacity:.42,depthWrite:false}))
    this.smoke.frustumCulled=false;this.scene.add(this.smoke)
    this.skidGeo=new T.BufferGeometry();this.skidGeo.setAttribute('position',new T.BufferAttribute(this.skidPos,3))
    this.skid=new T.LineSegments(this.skidGeo,new T.LineBasicMaterial({color:0x171b23,transparent:true,opacity:.65}));this.skid.frustumCulled=false;this.scene.add(this.skid)
    const sparkGeo=new T.BufferGeometry();sparkGeo.setAttribute('position',new T.BufferAttribute(this.sparkPos,3))
    this.sparks=new T.Points(sparkGeo,new T.PointsMaterial({color:0x62cfff,size:.22,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}))
    this.sparks.frustumCulled=false;this.scene.add(this.sparks)
  }
  get player(){return this.drivers[0]}
  get position() {return 1+this.drivers.slice(1).filter(d=>d.finished<Infinity || (this.player.finished===Infinity&&d.progress>this.player.progress)).length}
  update(dt:number,keys:Set<string>,pad?:Gamepad|null) {
    if(this.paused||this.done)return
    if(this.countdown>0) {
      this.countdown-=dt
      const n=Math.ceil(this.countdown)
      if(n!==this.countSound){this.countSound=n;this.audio.beep(n>0?'count':'go')}
      return
    }
    this.accumulator+=Math.min(dt,.1)
    const has=(...k:string[])=>k.some(x=>keys.has(x))
    const throttle=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0)+(pad?(pad.buttons[7]?.value||0)-(pad.buttons[6]?.value||0):0)
    const steer=(has('KeyD','ArrowRight')?1:0)-(has('KeyA','ArrowLeft')?1:0)+(pad?.axes[0]||0)
    const hand=has('Space')||!!pad?.buttons[0]?.pressed, nitro=has('ShiftLeft','ShiftRight')||!!pad?.buttons[1]?.pressed
    this.boosting=nitro&&this.player.fuel>0&&this.player.speed>4
    while(this.accumulator>=1/60) {
      this.accumulator-=1/60;this.time+=1/60
      this.player.drive({throttle,steer,hand,nitro},1/60)
      for(const d of this.drivers.slice(1))d.drive(aiInput(d,this.drivers,this.difficulty),1/60)
      this.world.step()
      for(const d of this.drivers)d.updateTrack(1/60,this.time,this.laps)
      if(this.player.hit>.8&&this.hitSound<=0){this.audio.beep('hit');this.hitSound=.4}
      this.hitSound-=1/60
      this.effects(1/60)
      if(this.player.finished<Infinity) {this.done=true;this.audio.beep('win');this.onFinish(this);break}
    }
    this.audio.update(this.player.speed,this.player.gear,throttle,this.player.slide,nitro,this.player.carId,!this.done)
  }
  effects(dt:number) {
    const p=this.player.model.root.position
    if(this.player.slide>.10&&this.player.speed>10) {
      for(let j=0;j<2;j++) {
        const i=this.smokeCursor++%160;this.smokeLife[i]=.5
        this.smokePos[i*3]=p.x+(Math.random()-.5)*2;this.smokePos[i*3+1]=p.y+.3;this.smokePos[i*3+2]=p.z+(Math.random()-.5)*2
      }
      if(this.previous) {
        const rx=Math.cos(this.player.yaw),rz=-Math.sin(this.player.yaw)
        for(const side of [-.9,.9]) {
          const k=(this.skidCursor++%2400)*6
          this.skidPos.set([this.previous.x+rx*side,this.previous.y+.04,this.previous.z+rz*side,p.x+rx*side,p.y+.04,p.z+rz*side],k)
        }
        this.skidGeo.attributes.position.needsUpdate=true
      }
      this.previous=p.clone()
    } else this.previous=undefined
    for(let i=0;i<160;i++)if(this.smokeLife[i]>0){this.smokeLife[i]-=dt;this.smokePos[i*3+1]+=dt*.8;if(this.smokeLife[i]<=0)this.smokePos[i*3+1]=-1000}
    this.smokeGeo.attributes.position.needsUpdate=true
    if(this.boosting) for(let j=0;j<3;j++) {
      const i=this.sparkCursor++%120;this.sparkLife[i]=.32
      this.sparkPos.set([p.x-Math.sin(this.player.yaw)*2+(Math.random()-.5)*.9,p.y+.4,p.z-Math.cos(this.player.yaw)*2+(Math.random()-.5)*.9],i*3)
    }
    for(let i=0;i<120;i++)if(this.sparkLife[i]>0) {
      this.sparkLife[i]-=dt;this.sparkPos[i*3+1]+=dt*.4
      if(this.sparkLife[i]<=0)this.sparkPos[i*3+1]=-1000
    }
    this.sparks.geometry.attributes.position.needsUpdate=true
  }
  renderCamera(dt:number) {
    const d=this.player,p=d.model.root.position, f=new T.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw))
    const dist=this.save.settings.distance
    let target:T.Vector3
    if(this.cameraMode===2)target=p.clone().addScaledVector(f,1.5).add(new T.Vector3(0,1.12,0))
    else target=p.clone().addScaledVector(f,-(this.cameraMode===1?4.8:8.2)*dist).add(new T.Vector3(Math.cos(d.yaw)*d.slide*.7,this.cameraMode===1?2.1:3.15,-Math.sin(d.yaw)*d.slide*.7))
    const alpha=this.camReady?1-Math.exp(-dt*(this.cameraMode===2?22:8)):1
    this.cameraPos.lerp(target,alpha)
    const floor=this.track.samples[d.idx].p.y+1
    this.cameraPos.y=Math.max(floor,this.cameraPos.y)
    this.camera.position.copy(this.cameraPos)
    const aim=p.clone().addScaledVector(f,this.cameraMode===2?18:3).add(new T.Vector3(0,.85,0))
    this.look.lerp(aim,alpha);this.camera.lookAt(this.look);this.camReady=true
    this.camera.fov=T.MathUtils.lerp(this.camera.fov,58+Math.min(17,d.speed*.23),Math.min(1,dt*3));this.camera.updateProjectionMatrix()
    this.sun.position.copy(p).add(new T.Vector3(80,140,60));this.sun.target.position.copy(p)
    d.model.root.visible=this.cameraMode!==2
    for(const other of this.drivers.slice(1)) {
      const q=other.model.root.position
      other.model.root.visible=Math.hypot(q.x-this.camera.position.x,q.z-this.camera.position.z)>5.2
    }
  }
  mapPath() {
    const pts=this.track.samples.filter((_,i)=>i%8===0).map(s=>s.p)
    const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs),scale=130/Math.max(Math.max(...xs)-minX,Math.max(...zs)-minZ)
    const xy=(p:T.Vector3)=>[12+(p.x-minX)*scale,12+(p.z-minZ)*scale]
    return {path:pts.map((p,i)=>{const [x,y]=xy(p);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}).join(' ')+' Z',dots:this.drivers.map(d=>xy(d.model.root.position))}
  }
  dispose() {this.world.free();dispose(this.scene)}
}
