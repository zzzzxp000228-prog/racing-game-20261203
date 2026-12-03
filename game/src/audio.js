/** Procedural Web Audio synthesizer for engine harmonics, tire scrub and race signals. */
export function createAudio() {
  let ctx, master, engine, harmonic, engineGain, tireGain, tireFilter, noise;
  let muted = false;

  function unlock() {
    if (!ctx) {
      if (!window.AudioContext) return;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.34;
      master.connect(ctx.destination);
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 330;
      engineGain.connect(engineFilter).connect(master);
      engine = ctx.createOscillator();
      engine.type='sawtooth';
      engine.connect(engineGain);
      engine.start();
      harmonic=ctx.createOscillator();
      harmonic.type='triangle';
      harmonic.connect(engineGain);
      harmonic.start();
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const wave=noise.getChannelData(0);
      let last=0;
      for(let i=0;i<wave.length;i++){
        last=(last+Math.random()*.17-.085)*.965;
        wave[i]=last*3;
      }
      const source=ctx.createBufferSource();
      source.buffer=noise;source.loop=true;
      tireFilter=ctx.createBiquadFilter();
      tireFilter.type='bandpass';tireFilter.frequency.value=970;tireFilter.Q.value=.7;
      tireGain=ctx.createGain();tireGain.gain.value=0;
      source.connect(tireFilter).connect(tireGain).connect(master);
      source.start();
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }

  function tone(frequency,offset,duration,volume,type='sine',end=frequency) {
    const t=ctx.currentTime+offset;
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(frequency,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(master);osc.start(t);osc.stop(t+duration+.02);
  }

  return {
    unlock,
    toggle(){
      muted=!muted;
      if(ctx) master.gain.setTargetAtTime(muted?0:.34,ctx.currentTime,.04);
      return muted;
    },
    update(car,driving,throttle,gear,rpm){
      if(!ctx) return;
      const t=ctx.currentTime;
      const base=32+rpm*(car.spec.shape==='f1'?118:83)+gear*4;
      engine.frequency.setTargetAtTime(base,t,.06);
      harmonic.frequency.setTargetAtTime(base*.51,t,.07);
      engineGain.gain.setTargetAtTime(driving?.079+throttle*.080:0,t,.07);
      const slip=Math.min(1,Math.abs(car.slip)*2.8)*Math.min(1,car.speed/170);
      tireGain.gain.setTargetAtTime(driving?slip*.22+(car.onRoad===false?.08:0):0,t,.07);
      tireFilter.frequency.setTargetAtTime(car.onRoad===false?360:860+slip*790,t,.09);
      if(driving&&car.scrape>48) tone(94,0,.14,.17,'triangle',36);
    },
    cue(event){
      if(!ctx) return;
      if(event==='light') tone(440,0,.115,.21,'triangle');
      if(event==='go') tone(880,0,.30,.25,'triangle',990);
      if(event==='lap') [660,880,1100].forEach((f,i)=>tone(f,i*.08,.19,.17,'triangle'));
      if(event==='finish') [392,523,659,784,1046].forEach((f,i)=>tone(f,i*.095,.36,.22,'triangle'));
    },
  };
}
