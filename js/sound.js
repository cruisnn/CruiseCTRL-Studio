"use strict";
/* Every sound on the site, synthesised on demand. Off until the visitor turns it on: before that there is
   no AudioContext, no node and no timer, and play() returns at its first line.
   play(name, opts): pluck {midi, gain, delay, string} · click · tick · static {dur} · chime · whoosh · sleeve · press · card · pack · deal · shut.
   All of them take an optional gain (0 to 1) and delay (seconds). Unknown names do nothing. */
(() => {
  const sound = CRUISE.sound;
  const MAX_VOICES = 28, MAX_NOTES = 32, CEILING = .89;
  const clamp = (v, lo, hi, other) => Number.isFinite(+v) && v !== null ? Math.max(lo, Math.min(hi, +v)) : other;

  let audio = null, bus = null, hiss = null;
  const voices = new Set();                       /* sounding or scheduled, oldest first */
  const held = new Map();                         /* string or note -> its latest voice */
  const notes = new Map();                        /* "rate:midi" -> rendered string, kept between switches */

  /* ---------- the plucked string ---------- */
  /* Karplus-Strong. One period of the string's starting shape goes round a delay line; each trip loses a
     little treble and a little level. A second line, a hair sharp and quick to die, gives the bright snap before the long ring. */
  function string(midi, rate) {
    const key = rate + ":" + midi, known = notes.get(key);
    if (known) {notes.delete(key); notes.set(key, known); return known;}
    const freq = 440 * 2 ** ((midi - 69) / 12), high = clamp((midi - 40) / 36, 0, 1, 0);
    const length = Math.round(rate * (3.1 - 1.1 * high)), out = new Float32Array(length);
    const ring = 5.2 - 2.8 * high, damp = .5 - .24 * high;      /* seconds to -60 dB, treble loss per trip */
    let seed = 7919 * midi + 1;
    const random = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;

    for (const [detune, level, life] of [[1, .62, 1], [1.0009, .38, .24]]) {
      const pitch = freq * detune, period = rate / pitch;
      /* The delay line is a whole number of samples; the treble filter and an all-pass make up the rest. */
      const size = Math.floor(period - damp - .2), rest = period - damp - size, tune = (1 - rest) / (1 + rest);
      const loss = 10 ** (-3 / (ring * life * pitch)), line = new Float32Array(size);
      /* Picked near the bridge pickup: the overtones with a node at either spot drop out. */
      const top = Math.min(48, Math.floor(7600 / pitch));
      for (let k = 1; k <= top; k++) {
        const amp = Math.sin(Math.PI * k * .137) * (.35 + .65 * Math.abs(Math.sin(Math.PI * k * .21))) / k ** .82 * Math.exp(-k * pitch / 5200);
        const turn = 2 * Math.PI * k / period;
        for (let i = 0; i < size; i++) line[i] += amp * Math.sin(turn * i);
      }
      let peak = 0;
      for (const v of line) peak = Math.max(peak, Math.abs(v));
      for (let i = 0; i < size; i++) line[i] = line[i] / peak + random() * .05;
      let at = 0, before = 0, passIn = 0, passOut = 0;
      for (let n = 0; n < length; n++) {
        const now = line[at];
        out[n] += now * level;
        const soft = loss * ((1 - damp) * now + damp * before);
        before = now;
        passOut = tune * (soft - passOut) + passIn;
        passIn = soft;
        line[at] = passOut;
        if (++at === size) at = 0;
      }
    }
    /* A flick of plectrum at the front, a clean end at the back, and every note at the same peak. */
    const flick = rate * .006, tail = Math.round(rate * .35);
    for (let i = 0; i < flick * 4; i++) out[i] += random() * .16 * Math.exp(-i / flick * 2.2);
    for (let i = 0; i < tail; i++) out[length - 1 - i] *= i / tail;
    let peak = 0, drift = 0;
    for (let i = 0; i < length; i++) {drift += (out[i] - drift) * .0015; out[i] -= drift; peak = Math.max(peak, Math.abs(out[i]));}
    for (let i = 0; i < length; i++) out[i] /= peak;

    const buffer = new AudioBuffer({length, sampleRate: rate, numberOfChannels: 1});
    buffer.copyToChannel(out, 0);
    notes.set(key, buffer);
    if (notes.size > MAX_NOTES) notes.delete(notes.keys().next().value);
    return buffer;
  }

  /* ---------- voices ---------- */
  /* Wires source -> ...nodes -> bus, starts it, and takes the whole chain apart when it ends. */
  function voice(source, start, stop, ...nodes) {
    let last = source;
    for (const node of nodes) {last.connect(node); last = node;}
    last.connect(bus);
    const v = {source, out: last};
    voices.add(v);
    source.onended = () => {
      source.disconnect();
      for (const node of nodes) node.disconnect();
      voices.delete(v);
      if (held.get(v.key) === v) held.delete(v.key);
    };
    source.start(start);
    if (stop) source.stop(stop);
    return v;
  }
  function choke(v, when) {
    v.out.gain.cancelScheduledValues(when);
    v.out.gain.setTargetAtTime(0, when, .012);
    v.source.stop(when + .09);
  }
  const level = (value = 0) => new GainNode(audio, {gain: value});
  const filter = (type, frequency, Q = .7) => new BiquadFilterNode(audio, {type, frequency, Q});
  function noise() {
    if (!hiss) {
      hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = new AudioBufferSourceNode(audio, {buffer: hiss, loop: true});
    return source;
  }
  /* A gain node that jumps up in `rise` seconds and dies away with time constant `fall`. */
  function blip(when, peak, rise, fall) {
    const g = level();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + rise);
    g.gain.setTargetAtTime(0, when + rise, fall);
    return g;
  }

  const SOUNDS = {
    // A vinyl sleeve slipping past the next cover.
    sleeve(when, gain, opts) {
      const band = filter("bandpass", 700, 1.35);
      band.frequency.setValueAtTime(650 + (opts.index||0)*170, when);
      band.frequency.exponentialRampToValueAtTime(3400, when+.086);
      voice(noise(),when,when+.15,band,blip(when,gain*.47,.028,.027));
      const pop = new OscillatorNode(audio,{type:"sine",frequency:345+(opts.index||0)*72});
      pop.frequency.setValueAtTime(345+(opts.index||0)*72,when+.049);
      pop.frequency.exponentialRampToValueAtTime(155,when+.11);
      voice(pop,when+.049,when+.15,blip(when+.049,gain*.24,.002,.021));
    },
    // A key travel, a spring return and a heavier stamp on Verify.
    press(when, gain, opts) {
      const stamp = opts.index === 2;
      const pitch = [910,1360,385][opts.index] || 910;
      voice(noise(),when,when+.1,filter("bandpass",pitch,1.2),blip(when,gain*.8,.001,stamp ? .021:.009));
      voice(noise(),when+.032,when+.105,filter("highpass",3600),blip(when+.032,gain*.17,.001,.006));
      const stop = new OscillatorNode(audio,{type:"triangle",frequency:stamp?154:265});
      voice(stop,when,when+.118,blip(when,gain*(stamp ? .52:.23),.002,.018));
    },
    // Short paper strokes. Schedule the deal and return on the audio clock.
    card(when, gain) {
      const brush = filter("bandpass",3700,.79);
      brush.frequency.setValueAtTime(3700,when);
      brush.frequency.exponentialRampToValueAtTime(850,when+.105);
      voice(noise(),when,when+.14,brush,blip(when,gain*.41,.013,.026));
      voice(noise(),when+.072,when+.14,filter("bandpass",1040,1.2),blip(when+.072,gain*.74,.001,.009));
    },
    pack(when,gain) {
      SOUNDS.click(when,gain*.64);
      SOUNDS.card(when+.11,gain);
    },
    deal(when,gain) {
      [0,.057,.123].forEach((delay,i)=>SOUNDS.card(when+delay,gain*(.6+.13*i)));
    },
    shut(when,gain) {
      SOUNDS.card(when,gain*.78);
      SOUNDS.click(when+.26,gain*.83);
    },
    pluck(when, gain, opts) {
      const midi = clamp(opts.midi, 28, 88, 52);
      const v = voice(new AudioBufferSourceNode(audio, {buffer: string(midi, audio.sampleRate)}), when, 0,
        filter("lowpass", 1500 + 5200 * gain * gain, .5), level(gain * .62));      /* a soft pluck is a darker one */
      /* One string sounds one note: plucking it again stops what it was doing. */
      v.key = opts.string === undefined ? "midi" + midi : "string" + opts.string;
      const old = held.get(v.key);
      if (old) choke(old, when);
      held.set(v.key, v);
    },
    click(when, gain) {
      voice(noise(), when, when + .06, filter("bandpass", 2300, 1.1), blip(when, gain * .55, .001, .007));
      const thump = new OscillatorNode(audio, {frequency: 210});
      thump.frequency.exponentialRampToValueAtTime(85, when + .05);
      voice(thump, when, when + .12, blip(when, gain * .36, .002, .016));
    },
    tick(when, gain) {
      voice(new OscillatorNode(audio, {type: "triangle", frequency: 2100}), when, when + .05, blip(when, gain * .4, .001, .009));
    },
    static(when, gain, opts) {
      const dur = clamp(opts.dur, .04, 3, .25), g = level(), peak = gain * .34, edge = Math.min(.05, dur * .4);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(peak, when + .006);
      /* An untuned set flutters: step the level a few times a second. */
      for (let t = .04; t < dur - edge; t += .045) g.gain.setValueAtTime(peak * (.62 + Math.random() * .42), when + t);
      g.gain.setTargetAtTime(0, when + dur - edge, edge / 4);
      voice(noise(), when, when + dur + .02, filter("highpass", 700), filter("lowpass", 7200), g);
    },
    chime(when, gain) {
      [[987.77, 0], [1318.51, .1]].forEach(([frequency, wait]) => {
        const t = when + wait;
        voice(new OscillatorNode(audio, {frequency}), t, t + .9, blip(t, gain * .26, .004, .16));
        voice(new OscillatorNode(audio, {frequency: frequency * 2.004}), t, t + .4, blip(t, gain * .07, .003, .06));
      });
    },
    whoosh(when, gain) {
      const band = filter("bandpass", 320, .9), g = level();
      band.frequency.setValueAtTime(320, when);
      band.frequency.exponentialRampToValueAtTime(1700, when + .2);
      band.frequency.exponentialRampToValueAtTime(420, when + .52);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(gain * .5, when + .18);
      g.gain.setTargetAtTime(0, when + .2, .09);
      voice(noise(), when, when + .62, band, g);
    }
  };

  function play(name, opts) {
    if (!sound.enabled || audio?.state !== "running" || !Object.hasOwn(SOUNDS, name)) return;
    const o = opts || {};
    while (voices.size >= MAX_VOICES) {
      const oldest = voices.values().next().value;
      voices.delete(oldest);
      choke(oldest, audio.currentTime);
    }
    SOUNDS[name](audio.currentTime + .004 + clamp(o.delay, 0, 6, 0), clamp(o.gain, 0, 1, .8), o);
  }

  /* ---------- on and off ---------- */
  /* bus -> compressor -> trim -> rounded ceiling -> speakers. The last stage cannot put out more than CEILING. */
  function open() {
    const made = new AudioContext({latencyHint: "interactive"});
    const squeeze = new DynamicsCompressorNode(made, {threshold: -9, knee: 9, ratio: 8, attack: .002, release: .2});
    const shape = new WaveShaperNode(made, {curve: Float32Array.from({length: 1025}, (_, i) => {
      const x = i / 512 - 1, a = Math.abs(x), bend = .55, room = CEILING - bend;
      return Math.sign(x) * (a < bend ? a : bend + room * Math.tanh((a - bend) / room));
    })});
    bus = new GainNode(made, {gain: .43});
    bus.connect(squeeze).connect(new GainNode(made, {gain: .9})).connect(shape).connect(made.destination);
    /* Chrome's compressor fades its first sound in over 60 ms. Give it an inaudible one to get past that. */
    const prime = new ConstantSourceNode(made, {offset: 1e-5});
    prime.connect(bus);
    prime.onended = () => prime.disconnect();
    prime.start();
    prime.stop(made.currentTime + .3);
    return made;
  }
  function setEnabled(on) {
    if (!on) {
      sound.enabled = false;
      const old = audio, tap = bus;
      audio = bus = hiss = null;
      voices.clear(); held.clear();
      if (!old) return;
      tap.gain.setTargetAtTime(0, old.currentTime, .012);
      setTimeout(() => old.close().catch(() => {}), 70);       /* long enough to fade, so it never clicks */
      return;
    }
    /* A browser logs a warning when audio starts before any click or key press, so wait for one. */
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {audio ||= open();} catch {audio = bus = null; return;}
    sound.enabled = true;
    if (audio.state !== "running") audio.resume().catch(() => {});
  }

  Object.assign(sound, {play, setEnabled});
})();
