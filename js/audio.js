// ══════════════════════════════════════════════════════════════════════════════
// AUDIO
// Todo se sintetiza aquí (sin archivos): percusión, campanas y graves con reverberación.
// ══════════════════════════════════════════════════════════════════════════════
let audioCtx = null, _dry = null, _wet = null, _noiseBuf = null;

function initAudio(){
  audioCtx = new (window.AudioContext||window.webkitAudioContext)();
  const ctx = audioCtx, rate = ctx.sampleRate;
  const out = ctx.createDynamicsCompressor();   // evita que varios sonidos juntos saturen
  out.connect(ctx.destination);
  _dry = ctx.createGain(); _dry.connect(out);

  _noiseBuf = ctx.createBuffer(1, rate, rate);
  const n = _noiseBuf.getChannelData(0);
  for(let i=0;i<n.length;i++) n[i] = Math.random()*2-1;

  // Eco de sala grande: ruido que se apaga en 2 segundos
  const room = ctx.createBuffer(2, rate*2, rate);
  for(let c=0;c<2;c++){
    const d = room.getChannelData(c);
    for(let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/d.length, 3);
  }
  const reverb = ctx.createConvolver(); reverb.buffer = room;
  _wet = ctx.createGain(); _wet.gain.value = .35;
  _wet.connect(reverb); reverb.connect(out);
}

// Conecta una fuente a la salida con volumen (ataque y caída), filtro y eco opcionales
function playSource(src, { at=0, dur, vol, attack=.004, echo=0, filter, from, to, q=1 }){
  const ctx = audioCtx, t0 = ctx.currentTime + at, end = t0 + dur;
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(.0001, end);
  let node = src;
  if(filter){
    const f = ctx.createBiquadFilter();
    f.type = filter; f.Q.value = q;
    f.frequency.setValueAtTime(from, t0);
    if(to) f.frequency.exponentialRampToValueAtTime(to, end);
    src.connect(f); node = f;
  }
  node.connect(g); g.connect(_dry);
  if(echo){ const e = ctx.createGain(); e.gain.value = echo; g.connect(e); e.connect(_wet); }
  src.start(t0); src.stop(end);
}
function tone(freq, o){
  const osc = audioCtx.createOscillator(), t0 = audioCtx.currentTime + (o.at||0);
  osc.type = o.type || 'sine';
  osc.detune.value = o.detune || 0;
  osc.frequency.setValueAtTime(freq, t0);
  if(o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + o.dur);
  playSource(osc, o);
}
function noise(o){
  const src = audioCtx.createBufferSource();
  src.buffer = _noiseBuf; src.loop = true;
  playSource(src, o);
}
// Campana metálica: parciales que no son múltiplos exactos, como el hierro golpeado
function bell(freq, at, vol, dur){
  [[1,1],[2.76,.5],[5.4,.25]].forEach(([k,v]) => tone(freq*k, { at, dur:dur/Math.sqrt(k), vol:vol*v, echo:.8 }));
}
function thump(at, vol){ tone(110, { at, slide:38, dur:.28, vol, echo:.3 }); }

function sound(play){
  if(!soundOn) return;
  try{ if(!audioCtx) initAudio(); play(); }catch(e){}
}

function soundRollTick(){
  sound(() => {
    noise({ dur:.035, vol:.3, filter:'bandpass', from:1700 + Math.random()*500, q:3 });
    tone(190, { slide:90, dur:.04, vol:.18, type:'triangle' });
  });
}
function soundSpinStart(){
  sound(() => {
    noise({ dur:.7, vol:.26, attack:.3, filter:'bandpass', from:250, to:2600, q:1.5, echo:.5 });
    thump(0, .35);
  });
}
function soundPerkLock(){
  sound(() => {
    thump(0, .45);
    noise({ dur:.07, vol:.2, filter:'highpass', from:2500, echo:.4 });
    bell(523, .01, .11, .7);
  });
}
function soundFinalFanfare(){
  sound(() => {
    thump(0, .5);
    [220, 261.6, 329.6, 440, 523.3].forEach((f,i) => bell(f, i*.085, .1, 1.5));
    tone(110, { type:'sawtooth', dur:1.5, vol:.09, attack:.25, filter:'lowpass', from:250, to:900, echo:.6 });
  });
}
// Dos latidos y un golpe grave que se abre
function soundKillerReveal(){
  sound(() => {
    thump(0, .55); thump(.17, .4);
    [-9, 0, 8].forEach(detune => tone(55, { type:'sawtooth', detune, at:.38, dur:1.7, vol:.16, attack:.03, filter:'lowpass', from:1400, to:120, q:2, echo:.6 }));
    noise({ at:.38, dur:.5, vol:.14, filter:'lowpass', from:3000, to:200, echo:.8 });
    bell(233, .38, .07, 1.8); bell(247, .42, .05, 1.8);
  });
}
