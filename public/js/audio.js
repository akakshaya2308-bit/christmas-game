// Procedural Web Audio Christmas Music & Interactive Game SFX

const NOTE_FREQ = {
  R: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77
};

export const CHRISTMAS_TRACKS = [
  {
    name: 'We Wish You a Merry Christmas',
    bpm: 132,
    melody: [
      ['G4',1],['C5',1],['C5',.5],['D5',.5],['C5',.5],['B4',.5],['A4',1],['A4',1],
      ['A4',1],['D5',1],['D5',.5],['E5',.5],['D5',.5],['C5',.5],['B4',1],['G4',1],
      ['G4',1],['E5',1],['E5',.5],['F5',.5],['E5',.5],['D5',.5],['C5',1],['A4',1],
      ['G4',.5],['G4',.5],['A4',1],['D5',1],['B4',1],['C5',2]
    ],
    bass: [
      ['C3',2],['A3',2],['F3',2],['G3',2],['G3',2],['C3',2],['F3',2],['G3',2],
      ['C3',2],['A3',2],['D3',2],['G3',2],['C3',4]
    ]
  },
  {
    name: 'Jingle Bells',
    bpm: 148,
    melody: [
      ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],
      ['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],
      ['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],
      ['E5',1],['D5',1],['D5',1],['E5',1],['D5',2],['G5',2],
      ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],
      ['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],
      ['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],
      ['G5',1],['G5',1],['F5',1],['D5',1],['C5',4]
    ],
    bass: [
      ['C3',4],['C3',4],['C3',4],['C3',4],['F3',4],['C3',4],['G3',4],['G3',4],
      ['C3',4],['C3',4],['C3',4],['C3',4],['F3',4],['C3',4],['G3',4],['C3',4]
    ]
  },
  {
    name: 'Deck the Halls',
    bpm: 128,
    melody: [
      ['G5',1.5],['F5',.5],['E5',1],['D5',1],['C5',1],['D5',1],['E5',1],['C5',1],
      ['D5',.5],['E5',.5],['F5',.5],['D5',.5],['E5',1.5],['D5',.5],['C5',1],['B4',1],['C5',2],
      ['G5',1.5],['F5',.5],['E5',1],['D5',1],['C5',1],['D5',1],['E5',1],['C5',1],
      ['D5',.5],['E5',.5],['F5',.5],['D5',.5],['E5',1.5],['D5',.5],['C5',1],['B4',1],['C5',2]
    ],
    bass: [
      ['C3',4],['F3',2],['G3',2],['C3',4],['G3',2],['C3',2],
      ['C3',4],['F3',2],['G3',2],['C3',4],['G3',2],['C3',2]
    ]
  }
];

class HolidayAudio {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.volume = 0.48;
    this.trackIdx = 0;
    this.melIdx = 0;
    this.bassIdx = 0;
    this.timer = null;
    this.started = false;
    this.noiseBuf = null;
  }

  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  playTone(freq, start, dur, vol = 0.08, wave = 'triangle') {
    const ctx = this.ensure();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.0005, now + start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + start + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now + start); osc.stop(now + start + dur + 0.03);
  }

  playNoise(dur = 0.14, freq = 2600, vol = 0.04) {
    const ctx = this.ensure();
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass'; filt.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filt); filt.connect(g); g.connect(ctx.destination);
    src.start();
  }

  sfx(type) {
    if (!this.sfxEnabled) return;
    try {
      if (type === 'pickup') { this.playTone(280, 0, 0.1, 0.08, 'sine'); this.playTone(420, 0.05, 0.12, 0.06); }
      else if (type === 'drop') { this.playTone(190, 0, 0.12, 0.07, 'sine'); this.playTone(120, 0.05, 0.14, 0.05, 'sine'); }
      else if (type === 'wrap') {
        this.playNoise(0.28, 3400, 0.045);
        this.playTone(523.25, 0.02, 0.18, 0.07);
        this.playTone(659.25, 0.09, 0.2, 0.07);
        this.playTone(783.99, 0.16, 0.24, 0.08);
        this.playTone(1046.5, 0.24, 0.36, 0.07, 'sine');
      } else if (type === 'dispatch') {
        this.playTone(880, 0, 0.24, 0.07, 'sine');
        this.playTone(1174.66, 0.08, 0.3, 0.07, 'sine');
        this.playTone(1567.98, 0.17, 0.42, 0.06, 'sine');
        this.playNoise(0.22, 6200, 0.03);
      } else if (type === 'open') {
        this.playNoise(0.24, 4200, 0.05);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.playTone(f, i * 0.07, 0.38, 0.08, 'sine')
        );
      } else if (type === 'notify') {
        this.playTone(784, 0, 0.16, 0.06, 'sine');
        this.playTone(1046.5, 0.09, 0.24, 0.06, 'sine');
      } else if (type === 'step') {
        this.playNoise(0.05, 620, 0.022);
      } else if (type === 'warp') {
        this.playTone(392, 0, 0.18, 0.06, 'sine');
        this.playTone(587.33, 0.08, 0.26, 0.06, 'sine');
      }
    } catch {}
  }

  playBellNote(freq, dur, vol, isBass = false) {
    if (!freq || !this.musicEnabled) return;
    try {
      const ctx = this.ensure();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const over = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();
      osc.type = isBass ? 'sine' : 'triangle';
      over.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      over.frequency.setValueAtTime(freq * (isBass ? 2 : 3), now);
      overGain.gain.setValueAtTime(isBass ? 0.09 : 0.14, now);
      const peak = vol * this.volume * (isBass ? 0.065 : 0.075);
      gain.gain.setValueAtTime(0.0004, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + Math.max(0.2, dur * 1.1));
      osc.connect(gain); over.connect(overGain); overGain.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now); over.start(now);
      const stopT = now + Math.max(0.22, dur * 1.15);
      osc.stop(stopT); over.stop(stopT);
    } catch {}
  }

  playShaker() {
    if (!this.musicEnabled || this.volume <= 0.01) return;
    try { this.playNoise(0.08, 5600, 0.016 * this.volume); } catch {}
  }

  step() {
    clearTimeout(this.timer);
    if (!this.musicEnabled) return;
    const track = CHRISTMAS_TRACKS[this.trackIdx % CHRISTMAS_TRACKS.length];
    const beatSec = 60 / track.bpm;
    const [mNote, mBeats] = track.melody[this.melIdx % track.melody.length];
    this.playBellNote(NOTE_FREQ[mNote] || 0, mBeats * beatSec, 1.0, false);
    if (this.melIdx % 2 === 0) {
      const [bNote] = track.bass[this.bassIdx % track.bass.length];
      this.playBellNote(NOTE_FREQ[bNote] || 0, beatSec * 1.8, 0.85, true);
      this.bassIdx++;
      this.playShaker();
    }
    this.melIdx++;
    this.timer = setTimeout(() => this.step(), mBeats * beatSec * 1000);
  }

  startMusic() {
    if (!this.musicEnabled) return;
    this.ensure();
    this.started = true;
    clearTimeout(this.timer);
    this.step();
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) this.startMusic();
    else clearTimeout(this.timer);
    return this.musicEnabled;
  }

  setTrack(idx) {
    this.trackIdx = idx % CHRISTMAS_TRACKS.length;
    this.melIdx = 0; this.bassIdx = 0;
    if (this.musicEnabled && this.started) this.startMusic();
  }
}

export const audio = new HolidayAudio();
