import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioMixer } from '../src/audio.js';
import { newProfile } from '../src/profile.js';

function context() {
  const tones = [], gains = [];
  const ctx = {
    state: 'suspended', currentTime: 0, destination: {},
    async resume() { this.state = 'running'; },
    async suspend() { this.state = 'suspended'; },
    async close() { this.state = 'closed'; },
    createGain() {
      const values = [];
      const node = {
        values, gain: { setTargetAtTime(value) { values.push(value); }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect(target) { this.target = target; }, disconnect() {},
      };
      gains.push(node); return node;
    },
    createDynamicsCompressor: () => ({ connect() {} }),
    createOscillator() {
      const tone = {
        frequency: { setValueAtTime(value) { tone.frequencyValue = value; }, exponentialRampToValueAtTime() {} },
        connect(target) { this.target = target; }, disconnect() {}, start() {}, stop() {},
      };
      tones.push(tone); return tone;
    },
  };
  return { ctx, tones, gains };
}

test('audio waits for activation, uses independent mixer buses and respects every mute control', async () => {
  const { ctx, tones } = context(), settings = newProfile().settings;
  const mixer = new AudioMixer(settings, () => ctx);
  assert.equal(mixer.context, null);
  await mixer.activate();
  try {
    assert.equal(ctx.state, 'running');
    assert.equal(mixer.music.target, mixer.master);
    assert.equal(mixer.effects.target, mixer.master);
    mixer.applySettings({ ...settings, music: 0.2, effects: 0.8 });
    assert.equal(mixer.music.values.at(-1), 0.2);
    assert.equal(mixer.effects.values.at(-1), 0.8);
    mixer.play({ kind: 'attack', type: 'needle' });
    assert.equal(tones.length, 1);
    mixer.applySettings({ ...settings, effectsMute: true });
    mixer.play({ kind: 'leak' });
    assert.equal(tones.length, 1);
    assert.equal(mixer.effects.values.at(-1), 0);
    mixer.applySettings({ ...settings, musicMute: true });
    mixer.scheduleMusic();
    assert.equal(tones.length, 1, 'music mute prevents scheduling');
    mixer.applySettings({ ...settings, mute: true });
    mixer.play({ kind: 'build' }); mixer.scheduleMusic();
    assert.equal(tones.length, 1);
    assert.equal(mixer.master.values.at(-1), 0);
  } finally { await mixer.dispose(); }
});

test('event throttling and voice budget bound busy battles; hidden tabs suspend scheduling', async () => {
  const { ctx, tones } = context(), mixer = new AudioMixer(newProfile().settings, () => ctx);
  await mixer.activate();
  try {
    for (let i = 0; i < 100; i++) mixer.play({ kind: 'attack', type: 'needle' });
    assert.equal(tones.length, 1, 'same tower voice is throttled within real time');
    for (let i = 0; i < 100; i++) {
      ctx.currentTime += 0.1;
      mixer.play({ kind: 'attack', type: 'needle' });
    }
    assert.equal(tones.length, 32, 'maximum simultaneous voice count');
    tones[0].onended();
    ctx.currentTime += 0.1;
    mixer.play({ kind: 'attack', type: 'cinder' });
    assert.equal(tones.length, 33, 'finished voices release their budget');
    await mixer.setHidden(true);
    mixer.play({ kind: 'build' }); mixer.scheduleMusic();
    assert.equal(tones.length, 33);
    await mixer.setHidden(false);
    assert.equal(ctx.state, 'running');
    assert.equal(mixer.nextNote, ctx.currentTime);
  } finally { await mixer.dispose(); }
});

test('battle and boss music use real-time tempo; pausing returns to the quiet arrangement', async () => {
  const { ctx, tones } = context(), mixer = new AudioMixer(newProfile().settings, () => ctx);
  await mixer.activate();
  try {
    mixer.setState('boss', false); mixer.scheduleMusic();
    assert.equal(mixer.nextNote, 0.32);
    assert.equal(tones.length, 4);
    for (const tone of tones) tone.onended();
    ctx.currentTime = 1; mixer.nextNote = 1;
    mixer.setState('wave', true); mixer.scheduleMusic();
    assert.equal(mixer.nextNote, 1.65);
    assert.equal(tones.length, 6, 'paused music omits battle percussion');
  } finally { await mixer.dispose(); }
});
