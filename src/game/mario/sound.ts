import type { LevelTheme } from './types';

interface NoteStep {
  freq: number;
  dur: number;
  vol?: number;
}

const NOTE: Record<string, number> = {
  R: 0,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Gs3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0
};

function makeMelody(tokens: Array<[keyof typeof NOTE, number]>): NoteStep[] {
  return tokens.map(([k, dur]) => ({ freq: NOTE[k], dur }));
}

const OVERWORLD_MELODY: NoteStep[] = makeMelody([
  ['E5', 0.14], ['E5', 0.14], ['R', 0.14], ['E5', 0.14], ['R', 0.14], ['C5', 0.14], ['E5', 0.28],
  ['G5', 0.28], ['R', 0.28], ['G4', 0.28], ['R', 0.28],
  ['C5', 0.21], ['R', 0.21], ['G4', 0.21], ['R', 0.21], ['E4', 0.21], ['R', 0.21],
  ['A4', 0.21], ['B4', 0.21], ['Bb4', 0.14], ['A4', 0.28],
  ['G4', 0.19], ['E5', 0.19], ['G5', 0.19], ['A5', 0.26], ['F5', 0.14], ['G5', 0.28],
  ['R', 0.14], ['E5', 0.26], ['C5', 0.14], ['D5', 0.14], ['B4', 0.28], ['R', 0.14]
]);

const UNDERGROUND_MELODY: NoteStep[] = makeMelody([
  ['C4', 0.15], ['C5', 0.15], ['A3', 0.15], ['A4', 0.15], ['Bb3', 0.15], ['Bb4', 0.15], ['R', 0.3],
  ['C4', 0.15], ['C5', 0.15], ['A3', 0.15], ['A4', 0.15], ['Bb3', 0.15], ['Bb4', 0.15], ['R', 0.3],
  ['F3', 0.15], ['F4', 0.15], ['D3', 0.15], ['D4', 0.15], ['Eb3', 0.15], ['Eb4', 0.15], ['R', 0.3],
  ['F3', 0.15], ['F4', 0.15], ['D3', 0.15], ['D4', 0.15], ['Eb3', 0.15], ['Eb4', 0.15], ['R', 0.3]
]);

const SKY_MELODY: NoteStep[] = makeMelody([
  ['G4', 0.16], ['B4', 0.16], ['D5', 0.16], ['G5', 0.24], ['F5', 0.16], ['E5', 0.24], ['D5', 0.24],
  ['C5', 0.16], ['E5', 0.16], ['G5', 0.24], ['A5', 0.24], ['G5', 0.24], ['R', 0.16],
  ['F5', 0.16], ['D5', 0.16], ['B4', 0.16], ['G4', 0.24], ['A4', 0.16], ['B4', 0.24], ['C5', 0.32]
]);

const CASTLE_MELODY: NoteStep[] = makeMelody([
  ['G3', 0.13], ['D4', 0.13], ['Gs3', 0.13], ['D4', 0.13], ['G3', 0.13], ['C4', 0.13], ['Fs3', 0.13], ['C4', 0.13],
  ['G3', 0.13], ['D4', 0.13], ['A3', 0.13], ['Eb4', 0.13], ['Gs3', 0.13], ['D4', 0.13], ['G3', 0.26]
]);

const STAR_MELODY: NoteStep[] = makeMelody([
  ['C5', 0.1], ['C5', 0.1], ['C5', 0.1], ['D4', 0.1], ['C5', 0.1], ['C5', 0.1], ['D4', 0.1], ['C5', 0.1],
  ['B4', 0.1], ['B4', 0.1], ['B4', 0.1], ['C4', 0.1], ['B4', 0.1], ['B4', 0.1], ['C4', 0.1], ['B4', 0.1]
]);

export class ChiptuneAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicIndex = 0;
  private currentTheme: LevelTheme | 'star' = 'overworld';
  private musicPlaying = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusicTimer();
    } else if (this.musicPlaying) {
      this.scheduleNextNote();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0
  ) {
    if (this.muted || !this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, volume: number, delay = 0) {
    if (this.muted || !this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(now);
  }

  startMusic(theme: LevelTheme | 'star') {
    if (this.currentTheme !== theme) {
      this.currentTheme = theme;
      this.musicIndex = 0;
    }
    this.musicPlaying = true;
    this.stopMusicTimer();
    if (!this.muted) {
      this.scheduleNextNote();
    }
  }

  stopMusic() {
    this.musicPlaying = false;
    this.stopMusicTimer();
  }

  private stopMusicTimer() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private getMelody(): NoteStep[] {
    switch (this.currentTheme) {
      case 'star':
        return STAR_MELODY;
      case 'underground':
        return UNDERGROUND_MELODY;
      case 'sky':
        return SKY_MELODY;
      case 'castle':
        return CASTLE_MELODY;
      default:
        return OVERWORLD_MELODY;
    }
  }

  private scheduleNextNote() {
    if (!this.musicPlaying || this.muted) return;
    const melody = this.getMelody();
    const step = melody[this.musicIndex % melody.length];
    this.musicIndex = (this.musicIndex + 1) % melody.length;

    if (this.ctx && this.ctx.state === 'running' && step.freq > 0) {
      const wave: OscillatorType =
        this.currentTheme === 'underground'
          ? 'triangle'
          : this.currentTheme === 'castle'
            ? 'sawtooth'
            : 'square';
      const vol = this.currentTheme === 'castle' ? 0.025 : 0.032;
      this.playTone(step.freq, step.dur * 0.86, wave, vol);
      // Soft bass pulse every 2nd note
      if (this.musicIndex % 2 === 0) {
        this.playTone(step.freq * 0.5, step.dur * 0.7, 'triangle', 0.024);
      }
    }

    this.musicTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, Math.max(85, Math.round(step.dur * 1000)));
  }

  sfxJump(big: boolean) {
    this.unlock();
    if (big) {
      this.playTone(210, 0.19, 'square', 0.08, 620);
    } else {
      this.playTone(300, 0.16, 'square', 0.08, 760);
    }
  }

  sfxCoin() {
    this.unlock();
    this.playTone(988, 0.08, 'square', 0.08, undefined, 0);
    this.playTone(1319, 0.24, 'square', 0.08, undefined, 0.07);
  }

  sfxBump() {
    this.unlock();
    this.playTone(150, 0.09, 'triangle', 0.12, 82);
  }

  sfxBrickBreak() {
    this.unlock();
    this.playNoise(0.16, 0.13);
    this.playTone(240, 0.08, 'square', 0.08, 120);
    this.playTone(180, 0.11, 'square', 0.07, 90, 0.06);
  }

  sfxPowerUpAppear() {
    this.unlock();
    const notes = [330, 392, 440, 523, 659];
    notes.forEach((f, idx) => this.playTone(f, 0.08, 'square', 0.06, undefined, idx * 0.055));
  }

  sfxPowerUp() {
    this.unlock();
    const notes = [392, 523, 659, 784, 659, 784, 1046];
    notes.forEach((f, idx) => this.playTone(f, 0.09, 'square', 0.07, undefined, idx * 0.055));
  }

  sfxOneUp() {
    this.unlock();
    const notes = [659, 784, 1319, 1046, 1175, 1568];
    notes.forEach((f, idx) => this.playTone(f, 0.09, 'square', 0.07, undefined, idx * 0.065));
  }

  sfxStomp() {
    this.unlock();
    this.playTone(420, 0.09, 'square', 0.09, 140);
  }

  sfxKick() {
    this.unlock();
    this.playTone(260, 0.1, 'triangle', 0.12, 520);
  }

  sfxFireball() {
    this.unlock();
    this.playTone(720, 0.08, 'sawtooth', 0.06, 260);
  }

  sfxPipe() {
    this.unlock();
    for (let i = 0; i < 4; i++) {
      this.playTone(320 - i * 45, 0.07, 'square', 0.07, 150, i * 0.085);
    }
  }

  sfxHurt() {
    this.unlock();
    this.playTone(460, 0.12, 'sawtooth', 0.09, 190);
    this.playTone(280, 0.16, 'square', 0.08, 120, 0.1);
  }

  sfxDie() {
    this.unlock();
    this.stopMusicTimer();
    const seq = [494, 698, 698, 659, 587, 523, 392, 330, 262];
    seq.forEach((f, idx) => this.playTone(f, 0.11, 'square', 0.08, undefined, idx * 0.085));
  }

  sfxFlagpole() {
    this.unlock();
    this.playTone(784, 0.5, 'triangle', 0.09, 262);
  }

  sfxStageClear() {
    this.unlock();
    this.stopMusicTimer();
    const seq = [392, 523, 659, 784, 659, 784, 1046];
    seq.forEach((f, idx) => this.playTone(f, idx === 6 ? 0.42 : 0.12, 'square', 0.08, undefined, idx * 0.11));
  }

  sfxBossDefeat() {
    this.unlock();
    this.playNoise(0.35, 0.14);
    const seq = [262, 330, 392, 523, 659, 784];
    seq.forEach((f, idx) => this.playTone(f, 0.16, 'square', 0.08, undefined, idx * 0.09));
  }
}
