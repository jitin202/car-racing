import * as T from 'three'
import {TRACKS} from './data'
export const N=640, HALF=8
export type Sample={p:T.Vector3; f:T.Vector3; r:T.Vector3}
export class Track {
  group=new T.Group()
  samples:Sample[]=[]
  length=0
  constructor(public id:number) {
    const def=TRACKS[id]
    const curve=new T.CatmullRomCurve3(def.points.map(p=>new T.Vector3(...p)),true,'catmullrom',.45)
    this.length=curve.getLength()
    for(let i=0;i<N;i++) {
      const p=curve.getPointAt(i/N), f=curve.getTangentAt(i/N); f.y=0;f.normalize()
      this.samples.push({p,f,r:new T.Vector3(f.z,0,-f.x)})
    }
    const ground=new T.Mesh(new T.PlaneGeometry(2200,2200),new T.MeshStandardMaterial({color:def.ground,roughness:1}))
    ground.rotation.x=-Math.PI/2;ground.position.y=-5;ground.receiveShadow=true;this.group.add(ground)
    this.strip(-HALF,HALF,0,0x30343e)
    this.strip(-HALF-1,-HALF,.02,0x92939a);this.strip(HALF,HALF+1,.02,0x92939a)
    this.strip(-HALF+.2,-HALF+.34,.035,0xf1e9d5);this.strip(HALF-.34,HALF-.2,.035,0xf1e9d5)
    const marks:{p:T.Vector3; f:T.Vector3; w:number; l:number; c:number; h:number}[]=[]
    for(let i=0;i<N;i+=4) {
      const s=this.samples[i]
      if(i%12===0) marks.push({p:s.p.clone(),f:s.f,w:.13,l:3.5,c:0xbeb9a3,h:.025})
      for(const sign of [-1,1]) marks.push({p:s.p.clone().addScaledVector(s.r,sign*(HALF+.55)),f:s.f,w:.9,l:this.length/N*3.8,c:i%8===0?0xe45b42:0xe3d9c6,h:.05})
    }
    const start=this.samples[0]
    for(let x=0;x<16;x++) for(let z=0;z<2;z++) if((x+z)%2===0)
      marks.push({p:start.p.clone().addScaledVector(start.r,x-7.5).addScaledVector(start.f,z-1),f:start.f,w:1,l:1,c:0xffffff,h:.06})
    this.instances(marks)
    const rails:{p:T.Vector3; f:T.Vector3; w:number;l:number;c:number;h:number}[]=[]
    for(let i=0;i<N;i+=4) for(const sign of [-1,1]) {
      const s=this.samples[i],p=s.p.clone().addScaledVector(s.r,sign*(HALF+1.2));p.y+=.65
      rails.push({p,f:s.f,w:.16,l:this.length/N*4.1,c:0x777e89,h:.22})
      if(i%12===0) {const q=p.clone();q.y-=.3;rails.push({p:q,f:s.f,w:.18,l:.18,c:0x666b73,h:1})}
    }
    this.instances(rails)
    if(id===1||id===3)this.terrain()
    this.scenery()
    this.gates()
  }
  terrain() {
    for(const side of [-1,1]) {
      const v:number[]=[],indices:number[]=[]
      for(let i=0;i<=N;i++) {
        const s=this.samples[i%N]
        for(const [off,y] of [[9,s.p.y-.15],[17,s.p.y-1.8],[34,Math.max(-4.95,s.p.y*.42-5+Math.sin(i*.12)*1.5)],[65,-4.95]]) {
          const p=s.p.clone().addScaledVector(s.r,off*side);v.push(p.x,y,p.z)
        }
      }
      for(let i=0;i<N;i++)for(let j=0;j<3;j++) {const a=i*4+j;indices.push(a,a+4,a+1,a+1,a+4,a+5)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals()
      const m=new T.Mesh(g,new T.MeshStandardMaterial({color:this.id===1?0x586c54:0x7a925f,side:T.DoubleSide,flatShading:true,roughness:1}))
      m.receiveShadow=true;this.group.add(m)
    }
  }
  sample(t:number) {return this.samples[((Math.round(t*N)%N)+N)%N]}
  nearest(p:T.Vector3) {
    let best=Infinity,idx=0
    for(let i=0;i<N;i++) {const q=this.samples[i].p;const d=(q.x-p.x)**2+(q.z-p.z)**2;if(d<best){best=d;idx=i}}
    return idx
  }
  strip(a:number,b:number,y:number,color:number) {
    const v:number[]=[],ind:number[]=[]
    for(let i=0;i<=N;i++) {const s=this.samples[i%N];for(const d of [a,b]) {const p=s.p.clone().addScaledVector(s.r,d);v.push(p.x,p.y+y,p.z)}}
    for(let i=0;i<N;i++) {const n=i*2;ind.push(n,n+2,n+1,n+1,n+2,n+3)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals()
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.92}));m.receiveShadow=true;this.group.add(m)
  }
  instances(items:{p:T.Vector3;f:T.Vector3;w:number;l:number;c:number;h:number}[]) {
    const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.8}),items.length),d=new T.Object3D()
    items.forEach((v,i)=>{d.position.copy(v.p);d.rotation.y=Math.atan2(v.f.x,v.f.z);d.scale.set(v.w,.04,v.l);if(v.h>.1){d.scale.y=v.h}d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,new T.Color(v.c))})
    m.receiveShadow=true;this.group.add(m)
  }
  gates() {
    const metal=new T.MeshStandardMaterial({color:0x293646,metalness:.5,roughness:.4})
    const glow=new T.MeshBasicMaterial({color:this.id===0?0x66d5ff:0xffc477})
    const add=(parent:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:T.Material)=>{
      const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m)
    }
    for(const i of [0,160,320,480]) {
      const s=this.samples[i],g=new T.Group()
      g.position.copy(s.p);g.rotation.y=Math.atan2(s.f.x,s.f.z)
      for(const x of [-9.5,9.5]) {add(g,.5,6,.6,x,3,0,metal);add(g,.13,4,.64,x,3,0,glow)}
      add(g,19.5,.7,.7,0,6,0,metal);add(g,17,.09,.74,0,5.8,0,glow)
      if(typeof document!=='undefined') {
        const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96
        const ctx=canvas.getContext('2d')
        if(ctx) {
          ctx.fillStyle='#172232';ctx.fillRect(0,0,512,96)
          ctx.fillStyle=this.id===0?'#65d8ff':'#ffad62';ctx.fillRect(0,0,512,5);ctx.fillRect(0,91,512,5)
          ctx.font='bold italic 39px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eef6ff'
          ctx.fillText(i===0?'STREET CIRCUIT':('SECTOR 0'+i/160),256,48)
          const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
          const signMat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
          for(const dir of [-1,1]) {
            const sign=new T.Mesh(new T.PlaneGeometry(6,1.12),signMat)
            sign.position.set(0,6,dir*.39);if(dir<0)sign.rotation.y=Math.PI;g.add(sign)
          }
        }
      }
      this.group.add(g)
    }
  }
  scenery() {
    let seed=321+this.id*81
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
    const batches:Record<string,{p:T.Vector3;s:T.Vector3;c:number;r:number}[]>={}
    const add=(kind:string,x:number,y:number,z:number,a:number,b:number,c:number,col:number,r=0)=>{(batches[kind]??=[]).push({p:new T.Vector3(x,y,z),s:new T.Vector3(a,b,c),c:col,r})}
    for(let i=0;i<400;i++) {
      const x=(rand()-.5)*950,z=(rand()-.5)*850
      const q=new T.Vector3(x,0,z),s=this.samples[this.nearest(q)].p
      if(Math.hypot(x-s.x,z-s.z)<23) continue
      if(this.id===0) {
        const h=15+rand()*75,w=9+rand()*15
        add('box',x,h/2-5,z,w,h,w,rand()<.5?0x253248:0x303348)
        for(let k=1;k<Math.floor(h/4);k++) {
          const y=k*4-4,col=rand()<.55?0x4b9eb9:0xe2a77a
          for(const dx of [-.28,0,.28])add('window',x+dx*w,y,z+w/2+.06,w*.17,.6,.08,col)
          for(const dz of [-.25,.25])add('window',x+w/2+.06,y,z+dz*w,.08,.6,w*.32,col)
        }
      } else if(this.id===2) {
        if(rand()<.25&&Math.hypot(x-s.x,z-s.z)>65) add('rock',x,0,z,5+rand()*15,8+rand()*18,6+rand()*15,0x966043,rand()*6)
        else {add('rock',x,-3,z,1+rand()*4,1+rand()*4,2+rand()*4,0xb18154,rand()*6)}
      } else {
        if(rand()<.2) add('rock',x,-6,z,16+rand()*25,20+rand()*40,16+rand()*25,0x687a71,rand()*6)
        else add('tree',x,0,z,2+rand()*3,7+rand()*10,2+rand()*3,rand()<.5?0x315e47:0x497554)
      }
    }
    if(this.id===3) {
      const sea=new T.Mesh(new T.PlaneGeometry(900,1200),new T.MeshStandardMaterial({color:0x287e9e,roughness:.3,metalness:.18}))
      sea.rotation.x=-Math.PI/2;sea.position.set(620,-4.8,0);this.group.add(sea)
    }
    if(this.id===0) for(let i=0;i<N;i+=16) {
      const s=this.samples[i],p=s.p.clone().addScaledVector(s.r,10.5)
      add('box',p.x,p.y+3,p.z,.12,6,.12,0x565f70)
      add('window',p.x,p.y+6,p.z,1.1,.2,.6,0x7dd6f4)
    }
    for(const [kind,items] of Object.entries(batches)) {
      const geo=kind==='tree'?new T.ConeGeometry(1,1,7):kind==='rock'?new T.DodecahedronGeometry(1):new T.BoxGeometry(1,1,1)
      const mat=kind==='window'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:kind==='rock'||kind==='tree'})
      const m=new T.InstancedMesh(geo,mat,items.length),d=new T.Object3D()
      items.forEach((v,i)=>{d.position.copy(v.p);d.scale.copy(v.s);d.rotation.y=v.r;d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,new T.Color(v.c))})
      m.receiveShadow=true;this.group.add(m)
    }
  }
}
