/* =================== AUDIO =================== */
let muted = false, actx = null;
function beep(freq, dur=0.08, type="square", vol=0.05, when=0){
  if(muted) return;
  try{
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+when+dur);
    o.connect(g); g.connect(actx.destination);
    o.start(actx.currentTime+when); o.stop(actx.currentTime+when+dur);
  }catch(e){}
}
const sfx = {
  hit:()=>{beep(180,.1,"sawtooth",.06); beep(120,.12,"square",.05,.05);},
  atk:()=>{beep(520,.06); beep(700,.06,"square",.05,.06);},
  heal:()=>{beep(660,.08); beep(880,.1,"square",.05,.09);},
  throw:()=>{beep(700,.05,"square",.04); beep(900,.05,"square",.04,.06); beep(1100,.06,"square",.04,.12);},
  wob:()=>beep(220,.09,"square",.05),
  catch:()=>{[523,659,784].forEach((f,i)=>beep(f,.09,"square",.05,i*.1)); beep(1046,.2,"square",.06,.32);},
  fail:()=>{beep(300,.12,"sawtooth",.05); beep(200,.16,"sawtooth",.05,.1);},
  lvl:()=>{[523,659,784,1046].forEach((f,i)=>beep(f,.1,"square",.05,i*.09));},
  evo:()=>{[392,523,659,784,1046,1318].forEach((f,i)=>beep(f,.12,"square",.05,i*.12));},
  faint:()=>{beep(300,.12,"sawtooth",.06); beep(180,.2,"sawtooth",.06,.1);},
  click:()=>beep(880,.04,"square",.03),
  boss:()=>{[110,98,87,110,146].forEach((f,i)=>beep(f,.22,"sawtooth",.07,i*.16));},
};
