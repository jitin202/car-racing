import {CARS} from './data'
export class AudioEngine {
  ctx?:AudioContext; motor?:OscillatorNode; harmonic?:OscillatorNode; volume?:GainNode; fx?:GainNode
  noise?:AudioBuffer; tire?:AudioBufferSourceNode; tireGain?:GainNode
  engineLevel=.65; effectsLevel=.65; active=false
  async start() {
    try {
      if(!this.ctx) {
        const c=this.ctx=new AudioContext()
        this.fx=c.createGain();this.fx.connect(c.destination)
        this.volume=c.createGain();this.volume.gain.value=0;this.volume.connect(c.destination)
        this.motor=c.createOscillator();this.motor.type='sawtooth'
        const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500
        this.motor.connect(filter);filter.connect(this.volume);this.motor.start()
        this.harmonic=c.createOscillator();this.harmonic.type='triangle';this.harmonic.connect(this.volume);this.harmonic.start()
        this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
        const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
        this.tire=c.createBufferSource();this.tire.buffer=this.noise;this.tire.loop=true
        const high=c.createBiquadFilter();high.type='bandpass';high.frequency.value=1800;high.Q.value=1.3
        this.tireGain=c.createGain();this.tireGain.gain.value=0;this.tire.connect(high);high.connect(this.tireGain);this.tireGain.connect(this.fx);this.tire.start()
      }
      if(this.ctx.state==='suspended') await this.ctx.resume()
    } catch { /* Audio is optional when the browser blocks it. */ }
  }
  update(speed:number,gear:number,throttle:number,slide:number,boost:boolean,car:number,active:boolean) {
    if(!this.ctx||!this.motor||!this.volume||!this.harmonic||!this.tireGain||!this.fx)return
    const t=this.ctx.currentTime,p=CARS[car].pitch
    const rpm=48+p*25+Math.max(0,speed-(gear-1)*11)*6+speed*1.3+(boost?22:0)
    this.motor.frequency.setTargetAtTime(rpm,t,.055);this.harmonic.frequency.setTargetAtTime(rpm*2.01,t,.06)
    this.volume.gain.setTargetAtTime(active?(.018+.042*Math.abs(throttle))*this.engineLevel:0,t,.08)
    this.fx.gain.value=this.effectsLevel
    this.tireGain.gain.setTargetAtTime(active?Math.min(.13,Math.max(0,slide-.08)*.35):0,t,.05)
  }
  beep(kind:'menu'|'count'|'go'|'hit'|'win'|'start') {
    if(!this.ctx||!this.fx)return
    const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain()
    const freq={menu:460,count:440,go:880,hit:90,win:740,start:140}[kind]
    o.type=kind==='hit'?'sawtooth':'sine';o.frequency.setValueAtTime(freq,t)
    o.frequency.exponentialRampToValueAtTime(kind==='hit'?45:freq*1.35,t+.17)
    g.gain.setValueAtTime(.10,t);g.gain.exponentialRampToValueAtTime(.001,t+.25)
    o.connect(g);g.connect(this.fx);o.start(t);o.stop(t+.26)
  }
}
