const NOTES = [146.83, 174.61, 220, 196, 146.83, 130.81, 174.61, 164.81, 146.83, 220, 261.63, 196, 174.61, 164.81, 130.81, 146.83];
const VOICES = {
  needle: [960, 180, 'sawtooth', 0.09],
  cinder: [110, 35, 'triangle', 0.3],
  wisp: [1100, 500, 'sine', 0.22],
  stormglass: [340, 90, 'sawtooth', 0.14],
  lichen: [180, 240, 'sine', 0.2],
  beacon: [294, 440, 'sine', 0.3],
};

export class AudioMixer {
  constructor(settings, createContext = () => new window.AudioContext()) {
    this.settings = settings; this.createContext = createContext;
    this.context = null; this.timer = null; this.mode = 'build'; this.paused = false;
    this.step = 0; this.nextNote = 0; this.activeVoices = 0; this.lastSounds = new Map();
  }
  async activate() {
    if (!this.context) {
      this.context = this.createContext();
      this.music = this.context.createGain();
      this.effects = this.context.createGain();
      this.master = this.context.createGain();
      const limiter = this.context.createDynamicsCompressor();
      this.music.connect(this.master); this.effects.connect(this.master);
      this.master.connect(limiter); limiter.connect(this.context.destination);
      this.applySettings(this.settings);
    }
    if (this.context.state === 'suspended') await this.context.resume();
    if (!this.timer) {
      this.nextNote = this.context.currentTime;
      this.timer = setInterval(() => this.scheduleMusic(), 100);
    }
  }
  applySettings(settings) {
    this.settings = settings;
    if (!this.context) return;
    const time = this.context.currentTime;
    this.master.gain.setTargetAtTime(settings.mute ? 0 : 0.55, time, 0.025);
    this.music.gain.setTargetAtTime(settings.musicMute ? 0 : settings.music, time, 0.025);
    this.effects.gain.setTargetAtTime(settings.effectsMute ? 0 : settings.effects, time, 0.025);
  }
  setState(mode, paused) {
    this.mode = mode; this.paused = paused;
  }
  async setHidden(hidden) {
    if (!this.context) return;
    if (hidden) await this.context.suspend();
    else {
      await this.context.resume();
      this.nextNote = this.context.currentTime;
    }
  }
  tone(bus, frequency, endFrequency, type, duration, volume, when = this.context.currentTime) {
    if (this.activeVoices >= 32) return;
    this.activeVoices++;
    const oscillator = this.context.createOscillator(), envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, when);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), when + duration);
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(volume, when + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.001, when + duration);
    oscillator.connect(envelope); envelope.connect(bus);
    oscillator.onended = () => { this.activeVoices--; oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(when); oscillator.stop(when + duration + 0.02);
  }
  scheduleMusic() {
    if (!this.context || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (this.nextNote < now - 0.2) this.nextNote = now;
    if (this.settings.mute || this.settings.musicMute || !this.settings.music) {
      this.nextNote = now; return;
    }
    const battle = this.mode === 'wave' && !this.paused, finale = this.mode === 'boss' && !this.paused;
    const beat = finale ? 0.32 : battle ? 0.42 : 0.65;
    while (this.nextNote < now + 0.15) {
      const note = NOTES[this.step++ % NOTES.length];
      this.tone(this.music, note, note, 'sine', beat * 1.7, 0.12, this.nextNote);
      this.tone(this.music, note / 2, note / 2, 'triangle', beat * 1.9, 0.045, this.nextNote);
      if (battle || finale) this.tone(this.music, 85, 38, 'triangle', 0.1, 0.09, this.nextNote);
      if (finale) this.tone(this.music, note * 2, note * 2, 'sine', beat, 0.05, this.nextNote);
      this.nextNote += beat;
    }
  }
  play(event) {
    if (!this.context || this.context.state !== 'running' || this.settings.mute || this.settings.effectsMute || !this.settings.effects) return;
    const now = this.context.currentTime;
    const key = `${event.kind}/${event.type || ''}`;
    const cooldown = ['kill', 'impact'].includes(event.kind) ? 0.12 : event.kind === 'attack' ? 0.065 : 0.03;
    if (now - (this.lastSounds.get(key) ?? -Infinity) < cooldown) return;
    this.lastSounds.set(key, now);
    if (event.kind === 'attack') {
      const voice = VOICES[event.type];
      if (voice) this.tone(this.effects, ...voice, 0.12);
    } else if (event.kind === 'impact') {
      if (event.type === 'cinder') this.tone(this.effects, 90, 24, 'sawtooth', 0.24, 0.13);
      else if (event.type === 'wisp') this.tone(this.effects, 660, 440, 'sine', 0.18, 0.08);
    } else {
      const cues = {
        build: [330, 660, 'triangle', 0.16], upgrade: [440, 880, 'sine', 0.3], sell: [330, 165, 'triangle', 0.16],
        'wave-start': [180, 360, 'triangle', 0.4], 'wave-clear': [440, 660, 'sine', 0.4],
        victory: [440, 880, 'sine', 0.8], defeat: [220, 55, 'triangle', 0.8],
        leak: [130, 60, 'sawtooth', 0.25], kill: [180, 70, 'triangle', 0.07],
        'shield-break': [1200, 180, 'sawtooth', 0.15],
        'boss-warning': [98, 73, 'sawtooth', 0.6], 'boss-summon': [146, 98, 'triangle', 0.4],
        'boss-defeated': [294, 588, 'sine', 0.5], achievement: [660, 1320, 'sine', 0.4],
      };
      if (cues[event.kind]) this.tone(this.effects, ...cues[event.kind], 0.12);
    }
  }
  dispose() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    return this.context?.close();
  }
}
