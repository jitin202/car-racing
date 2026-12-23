import * as T from 'three'
import {CARS} from './data'
import {carModel} from './models'
import type {Save} from './save'
export function lights(scene:T.Scene,night=false) {
  const hemi=new T.HemisphereLight(night?0xb2c8ff:0xe5f2ff,night?0x443c52:0x8b7967,night?2:2.1);scene.add(hemi)
  const sun=new T.DirectionalLight(night?0xb3d7ff:0xffe1b4,night?2.1:2.6);sun.position.set(80,140,60);sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;sun.shadow.camera.far=400;sun.shadow.bias=-.0004
  scene.add(sun);scene.add(sun.target);return sun
}
export function skyDome(scene:T.Scene,id:number) {
  const tops=[0x08142e,0x4486b5,0x885582,0x388fca],horizons=[0x26344f,0xc2d6df,0xf1bd88,0xb7dce9]
  const mat=new T.ShaderMaterial({
    uniforms:{top:{value:new T.Color(tops[id])},horizon:{value:new T.Color(horizons[id])}},
    vertexShader:'varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top; uniform vec3 horizon; varying vec3 v; void main(){float h=normalize(v).y; gl_FragColor=vec4(mix(horizon,top,smoothstep(-0.03,0.52,h)),1.0); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    side:T.BackSide,depthWrite:false,fog:false
  })
  // Shader includes must begin on their own lines.
  mat.fragmentShader=mat.fragmentShader.replace('; #include',';\n#include')
  const dome=new T.Mesh(new T.SphereGeometry(1000,32,16),mat);dome.renderOrder=-10;scene.add(dome)
  if(id===2||id===3) {
    const sun=new T.Mesh(new T.SphereGeometry(id===2?30:18,24,16),new T.MeshBasicMaterial({color:id===2?0xffd38c:0xffebcb,fog:false}))
    sun.position.set(-300,100,-720);scene.add(sun)
  }
}
export class Showroom {
  scene=new T.Scene();camera=new T.PerspectiveCamera(34,1,.1,300);car?:ReturnType<typeof carModel>
  stage=new T.Group(); angle=.68; dragging=false; last=0
  constructor() {
    const s=this.scene;s.background=new T.Color(0x141d2b);s.fog=new T.FogExp2(0x141d2b,.022)
    lights(s,true)
    const warm=new T.PointLight(0xff6044,65,16);warm.position.set(-4,4,-4);s.add(warm)
    const cool=new T.PointLight(0x49bcff,80,18);cool.position.set(4,5,1);s.add(cool)
    const floor=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0x202a37,roughness:.35,metalness:.35}))
    floor.rotation.x=-Math.PI/2;floor.position.y=-.15;floor.receiveShadow=true;s.add(floor)
    const platform=new T.Mesh(new T.CylinderGeometry(4.4,4.55,.18,80),new T.MeshStandardMaterial({color:0x343c49,metalness:.6,roughness:.34}))
    platform.position.y=-.06;platform.receiveShadow=true;s.add(platform)
    for(const r of [4.27,4.48]) {
      const ring=new T.Mesh(new T.TorusGeometry(r,.018,6,100),new T.MeshBasicMaterial({color:r<4.4?0xf46b4b:0x4e6d84}))
      ring.rotation.x=Math.PI/2;ring.position.y=.045;s.add(ring)
    }
    const grid=new T.GridHelper(100,50,0x445063,0x303b4a);grid.position.y=-.14;s.add(grid)
    const blocks=new Map<string,{col:number;em:number;mat:T.Matrix4}[]>()
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,col:number,em=0)=>{
      const key=col+':'+em,arr=blocks.get(key)||[]
      arr.push({col,em,mat:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)});blocks.set(key,arr)
    }
    for(let i=-12;i<=12;i++) {
      const x=i*3,h=5+((i*i*17+23)%13)
      box(x,h/2-2,-24-(i*i%5)*2,2.6,h,4,0x263246)
      for(let j=0;j<3;j++) if((i+j)%3!==0)box(x,1+j*2.3,-21.9-(i*i%5)*2,1.8,.09,.08,j===1?0x4a99b6:0xe68862,1.6)
    }
    for(const arr of blocks.values()) {
      const {col,em}=arr[0],m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:em}),arr.length)
      arr.forEach((b,i)=>m.setMatrixAt(i,b.mat));s.add(m)
    }
    s.add(this.stage)
  }
  select(id:number,save:Save) {
    if(this.car) {this.stage.remove(this.car.root);dispose(this.car.root)}
    this.car=carModel(CARS[id],save.paint[id],save.wheels[id],save.stripes[id],save.lights[id])
    this.car.root.position.y=.04;this.stage.add(this.car.root)
  }
  render(dt:number,auto:boolean) {
    if(auto&&!this.dragging)this.angle+=dt*.10
    const a=this.angle
    this.camera.position.set(Math.sin(a)*8.2,2.55+Math.sin(a*.5)*.45,Math.cos(a)*8.2)
    this.camera.lookAt(0,.75,0)
  }
}
export function dispose(obj:T.Object3D) {
  obj.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if('map' in m)(m.map as T.Texture|null)?.dispose();m.dispose()})}})
}
