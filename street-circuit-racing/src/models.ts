import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Car} from './data'

function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Group) {
  const o=new T.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o
}
function hull(sections:number[][]) {
  const v:number[]=[],idx:number[]=[]
  for(const [z,w,lo,hi] of sections) {
    for(const [x,y] of [[-w*.84,lo],[-w,lo+.12],[-w,hi-.12],[-w*.82,hi],[w*.82,hi],[w,hi-.12],[w,lo+.12],[w*.84,lo]]) v.push(x,y,z)
  }
  for(let i=0;i<sections.length-1;i++) for(let j=0;j<8;j++) {
    const a=i*8+j,b=i*8+(j+1)%8,c=b+8,d=a+8; idx.push(a,b,d,b,c,d)
  }
  for(let j=1;j<7;j++) {idx.push(0,j+1,j); const n=(sections.length-1)*8;idx.push(n,n+j,n+j+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g
}
export function carModel(car:Car,paint?:string,wheel?:string,stripe=false,light?:string) {
  const root=new T.Group(), body=new T.Group();root.add(body)
  const color=new T.MeshPhysicalMaterial({color:paint||car.color,metalness:.48,roughness:.24,clearcoat:1,side:T.DoubleSide})
  const dark=new T.MeshStandardMaterial({color:0x161c25,roughness:.62,side:T.DoubleSide})
  const glass=new T.MeshPhysicalMaterial({color:0x213a50,metalness:.55,roughness:.17,clearcoat:1,side:T.DoubleSide})
  const rim=new T.MeshStandardMaterial({color:wheel||'#a6adb7',metalness:.8,roughness:.28})
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,body)
  const wide=car.shape===5?1.08:car.shape===1?1.04:1
  const nose=car.shape===1?1.02:.89
  const tailHeight=[.88,1.0,.96,.92,.84,.83][car.shape]
  mesh(hull([[-2.15,.85*wide,.38,tailHeight],[-1.5,1.02*wide,.35,1.08],[-.45,1.04*wide,.35,1.08],[.9,1.01*wide,.35,1.01],[1.8,.98*wide,.38,.82],[2.25,nose*wide,.42,.69]]),color,0,0,0,body)
  const roof=[1.48,1.59,1.56,1.46,1.38,1.32][car.shape],back=[-.8,-1,-.7,-.85,-.65,-.55][car.shape],front=[.25,.05,.3,.2,.2,.13][car.shape]
  mesh(hull([[-1.35,.74,1.0,1.15],[back,.73,1.01,roof],[front,.68,1.0,roof],[.92,.78,1.0,1.07]]),glass,0,0,0,body)
  box(1.32,.055,front-back,0,roof+.01,(front+back)/2,color)
  box(1.82,.13,.16,0,.43,2.2,dark);box(1.7,.12,.15,0,.43,-2.13,dark)
  box(.96,.14,.06,0,.59,2.24,dark)
  const lamp=new T.MeshStandardMaterial({color:light||'#c9efff',emissive:light||'#bceaff',emissiveIntensity:1.4})
  const tail=new T.MeshStandardMaterial({color:0xff3025,emissive:0xff190c,emissiveIntensity:2})
  for(const sign of [-1,1]) {
    box(.56,.13,.07,sign*.62,.60,2.23,dark)
    box(.47,.055,.03,sign*.62,.62,2.27,lamp)
    box(.58,.19,.075,sign*.59,.77,-2.15,dark)
    box(.49,.075,.055,sign*.59,.79,-2.198,tail)
    box(.22,.12,.34,sign*1.02,1.08,.34,color)
    box(.08,.08,2.8,sign*1.02,.43,-.15,dark)
    box(.035,.35,.08,sign*.72,1.27,-.5,dark)
    box(.045,.14,.65,sign*1.035,.80,-.84,dark)
    for(let k=0;k<3;k++) box(.05,.11,.035,sign*1.06,.81,-1.05+k*.18,color)
    for(const z of [-1.38,1.4]) {
      const arch=mesh(new T.TorusGeometry(.47,.055,6,24,Math.PI),color,sign*1.045,.43,z,body)
      arch.rotation.y=Math.PI/2
    }
    const rail=(a:T.Vector3,b:T.Vector3,w:number)=>{
      const v=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5)
      const m=box(w,v.length(),w,mid.x,mid.y,mid.z,color)
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
    }
    rail(new T.Vector3(sign*.77,1.03,.90),new T.Vector3(sign*.66,roof,front),.055)
    rail(new T.Vector3(sign*.74,1.04,-1.34),new T.Vector3(sign*.72,roof,back),.08)
  }
  for(let i=-2;i<=2;i++)box(.04,.15,.3,i*.28,.37,-2.05,dark)
  for(const x of [-.47,.47]) {
    const vent=box(.26,.014,.42,x,.89,1.43,dark);vent.rotation.x=.3
  }
  if(car.shape>=2) {
    box(.10,.25,.12,-.66,1.12,-1.7,dark);box(.10,.25,.12,.66,1.12,-1.7,dark)
    box(1.98,.09,.38,0,1.26,-1.75,color)
  }
  if(car.shape===1) box(.52,.15,.7,0,1.04,1.25,dark)
  if(car.shape===3) for(const x of [-.78,.78])box(.20,.13,.48,x,1.27,-1.75,dark)
  if(car.shape===4||car.shape===5) {
    box(1.5,.07,.4,0,.48,2.29,dark)
    for(const x of [-.82,.82])box(.07,.25,.55,x,1.3,-1.75,dark)
  }
  if(stripe) for(const x of [-.19,.19]) {box(.18,.018,1.05,x,1.01,1.39,dark);box(.18,.02,.95,x,1.53,-.27,dark)}
  // Bake the stationary body panels by material to reduce draw calls.
  const batches=new Map<T.Material,T.BufferGeometry[]>()
  for(const child of [...body.children]) if(child instanceof T.Mesh && !Array.isArray(child.material)) {
    child.updateMatrix()
    const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone()
    g.applyMatrix4(child.matrix)
    for(const key of Object.keys(g.attributes)) if(key!=='position'&&key!=='normal')g.deleteAttribute(key)
    const batch=batches.get(child.material)||[];batch.push(g);batches.set(child.material,batch)
    body.remove(child);child.geometry.dispose()
  }
  for(const [material,geometries] of batches) {
    const g=mergeGeometries(geometries)!
    const m=new T.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;body.add(m)
    geometries.forEach(x=>x.dispose())
  }
  const wheels:T.Group[]=[]
  for(const x of [-1,1]) for(const z of [-1.38,1.4]) {
    const w=new T.Group();w.position.set(x*.96,.43,z);root.add(w);wheels.push(w)
    const tire=mesh(new T.CylinderGeometry(.43,.43,.29,20),dark,0,0,0,w);tire.rotation.z=Math.PI/2
    const disk=mesh(new T.CylinderGeometry(.29,.29,.305,12),rim,0,0,0,w);disk.rotation.z=Math.PI/2
    const hub=mesh(new T.CylinderGeometry(.10,.10,.32,10),dark,0,0,0,w);hub.rotation.z=Math.PI/2
    const spokes:T.BufferGeometry[]=[]
    for(let j=0;j<5;j++) {
      const a=j*Math.PI*2/5,g=new T.BoxGeometry(.32,.045,.38)
      g.rotateX(a);spokes.push(g)
    }
    const spokeGeo=mergeGeometries(spokes)!;mesh(spokeGeo,dark,0,0,0,w);spokes.forEach(g=>g.dispose())
  }
  const proportions=[[1,1],[1.05,1.10],[.98,1.02],[.96,.97],[1.10,.97],[1.13,1.06]][car.shape]
  root.scale.set(proportions[0],1,proportions[1])
  return {root,body,wheels}
}
