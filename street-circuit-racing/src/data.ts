export type Car = { name:string; className:string; price:number; color:number; speed:number; accel:number; handling:number; brake:number; grip:number; drift:number; pitch:number; shape:number }
export const CARS:Car[] = [
  {name:'Vela S1',className:'Street sport',price:0,color:0xf24936,speed:57,accel:15,handling:1,brake:21,grip:1,drift:1,pitch:1,shape:0},
  {name:'Ironclad GT',className:'Muscle',price:8500,color:0xdda438,speed:62,accel:17,handling:.84,brake:19,grip:.88,drift:1.3,pitch:.72,shape:1},
  {name:'Kairo R',className:'Street tuner',price:12000,color:0x39a8d8,speed:61,accel:16,handling:1.13,brake:22,grip:1.04,drift:1.2,pitch:1.25,shape:2},
  {name:'Sora Drift',className:'Drift special',price:15500,color:0xb482ef,speed:59,accel:17,handling:1.18,brake:22,grip:.87,drift:1.55,pitch:1.4,shape:3},
  {name:'Aureon X',className:'Supercar',price:26000,color:0x64d6ad,speed:73,accel:21,handling:1.08,brake:25,grip:1.14,drift:.9,pitch:1.12,shape:4},
  {name:'Vector R9',className:'Track prototype',price:40000,color:0xf0eee4,speed:81,accel:24,handling:1.23,brake:28,grip:1.23,drift:.84,pitch:1.5,shape:5}
]
export const TRACKS = [
  {name:'City Circuit',tag:'Night run',color:'#f65c42',sky:0x17223a,fog:0x202941,ground:0x242c38,points:[[0,0,-160],[120,0,-150],[205,0,-65],[185,0,65],[90,0,135],[-35,0,120],[-145,0,155],[-215,0,45],[-165,0,-85],[-80,0,-145]]},
  {name:'Mountain Circuit',tag:'Alpine pass',color:'#7ba9a0',sky:0x9ab9ce,fog:0xa6bdc9,ground:0x486349,points:[[0,12,-180],[100,20,-155],[175,31,-85],[145,39,5],[200,47,95],[105,42,155],[10,30,120],[-55,18,155],[-170,12,90],[-190,21,-15],[-110,25,-60],[-85,16,-145]]},
  {name:'Desert Circuit',tag:'Sunset flats',color:'#e5a34f',sky:0xe3a06e,fog:0xe4ac7e,ground:0xb6804e,points:[[0,0,-180],[150,0,-175],[250,0,-100],[240,0,10],[150,0,105],[10,0,145],[-160,0,130],[-235,0,45],[-200,0,-65],[-115,0,-150]]},
  {name:'Coastal Circuit',tag:'Ocean drive',color:'#4abbd0',sky:0x81bfdf,fog:0x9dc9d9,ground:0x739567,points:[[0,4,-175],[110,8,-150],[195,12,-70],[175,7,45],[215,3,125],[100,2,165],[0,7,120],[-100,13,150],[-205,18,75],[-195,13,-40],[-110,6,-115]]}
] as const
export const UPGRADES = [
  {name:'Engine',base:650,desc:'Power and top speed'},
  {name:'Tires',base:480,desc:'Grip and drift control'},
  {name:'Transmission',base:550,desc:'Acceleration and response'},
  {name:'Brakes',base:420,desc:'Stopping power'},
  {name:'Suspension',base:500,desc:'Cornering stability'},
  {name:'Weight reduction',base:750,desc:'Acceleration and handling'},
  {name:'Nitro',base:620,desc:'Boost power and capacity'}
]
export const PAINTS = ['#f24936','#2da9df','#f1b544','#72d6ac','#a489ed','#e6e8ed','#252c38']
export const upgradeCost = (i:number,level:number) => Math.round(UPGRADES[i].base * (1+level*.85))
export function stats(car:Car,u:number[]) {
  return {speed:car.speed*(1+u[0]*.045),accel:car.accel*(1+u[0]*.035+u[2]*.055+u[5]*.045),handling:car.handling*(1+u[4]*.065+u[5]*.03),brake:car.brake*(1+u[3]*.08),grip:car.grip*(1+u[1]*.055+u[4]*.025),nitro:1+u[6]*.12}
}
