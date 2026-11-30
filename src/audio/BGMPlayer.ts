import { ZZFX } from 'zzfx';
import { loadAudioSettings, saveAudioSettings } from '../utils/audioSave';

interface TrackDef {
  bpm: number;
  groove: number;
  notes: number[];
  oscType: OscillatorType;
  bassFreq: number;
  bassGain: number;
  noteGain: number;
  noteDuration: number;
}

const TRACKS: Record<string, TrackDef> = {
  menu: {
    bpm: 100,
    groove: 8,
    notes: [262, 330, 392, 523, 0, 392, 330, 262, 0, 330, 392, 523, 392, 330, 262, 0],
    oscType: 'sine',
    bassFreq: 131,
    bassGain: 0.06,
    noteGain: 0.08,
    noteDuration: 0.8,
  },
  game: {
    bpm: 130,
    groove: 8,
    notes: [262, 294, 330, 392, 440, 392, 330, 294, 262, 294, 330, 392, 440, 523, 440, 392],
    oscType: 'triangle',
    bassFreq: 131,
    bassGain: 0.07,
    noteGain: 0.07,
    noteDuration: 0.7,
  },
  boss: {
    bpm: 150,
    groove: 8,
    notes: [311, 262, 311, 349, 392, 349, 311, 262, 311, 349, 392, 466, 392, 349, 311, 262],
    oscType: 'square',
    bassFreq: 65,
    bassGain: 0.10,
    noteGain: 0.06,
    noteDuration: 0.6,
  },
};

export class BGMPlayer {
  private ctx: AudioContext;
  private masterGain: GainNode;
  private bassOsc: OscillatorNode | null = null;
  private bassGain: GainNode | null = null;
  private schedulerId: number | null = null;
  /** Momento (no relógio do AudioContext) da próxima nota a agendar. */
  private nextNoteTime = 0;
  private stepIndex = 0;
  private active = false;
  private currentTrack: TrackDef | null = null;
  private _volume: number;
  private pausedStep = 0;

  constructor() {
    this._volume = loadAudioSettings().musicVolume;
    this.ctx = ZZFX.audioContext;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this._volume;
    this.masterGain.connect(this.ctx.destination);
  }

  get volume(): number {
    return this._volume;
  }

  set volume(v: number) {
    this._volume = Math.max(0, Math.min(1, v));
    this.masterGain.gain.value = this._volume;
    const s = loadAudioSettings();
    s.musicVolume = this._volume;
    saveAudioSettings(s);
  }

  play(which: string): void {
    this.stop();
    const track = TRACKS[which];
    if (!track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.active = true;
    this.startBass(track);
    this.scheduleNext(track);
  }

  stop(): void {
    this.active = false;
    this.currentTrack = null;
    this.stepIndex = 0;
    this.pausedStep = 0;
    this.stopScheduler();
    this.stopBass();
  }

  pause(): void {
    if (!this.active || !this.currentTrack) return;
    this.active = false;
    this.pausedStep = this.stepIndex;
    this.stopScheduler();
    this.stopBass();
  }

  resume(): void {
    if (this.pausedStep === 0 && this.currentTrack) {
      this.play(Object.keys(TRACKS).find(k => TRACKS[k] === this.currentTrack) || 'menu');
      return;
    }
    const track = this.currentTrack;
    if (!track) return;
    this.active = true;
    this.stepIndex = this.pausedStep;
    this.pausedStep = 0;
    this.startBass(track);
    this.scheduleNext(track);
  }

  private startBass(track: TrackDef): void {
    if (track.bassFreq <= 0) return;
    this.bassOsc = this.ctx.createOscillator();
    this.bassOsc.type = 'sine';
    this.bassOsc.frequency.value = track.bassFreq;
    this.bassGain = this.ctx.createGain();
    this.bassGain.gain.value = track.bassGain;
    this.bassOsc.connect(this.bassGain);
    this.bassGain.connect(this.masterGain);
    this.bassOsc.start();
  }

  private stopBass(): void {
    if (this.bassOsc) {
      try { this.bassOsc.stop(); } catch { }
      this.bassOsc.disconnect();
      this.bassOsc = null;
    }
    if (this.bassGain) {
      this.bassGain.disconnect();
      this.bassGain = null;
    }
  }

  /**
   * Agendamento com "lookahead": um timer leve acorda a cada 40 ms e agenda no
   * relógio do áudio todas as notas dos próximos 150 ms. O tempo musical passa a
   * depender do AudioContext (preciso), não da pontualidade do setTimeout.
   */
  private scheduleNext(track: TrackDef): void {
    this.stopScheduler();
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => this.tick(track), BGMPlayer.TICK_MS);
    this.tick(track);
  }

  private static readonly TICK_MS = 40;
  private static readonly LOOKAHEAD_S = 0.15;

  private tick(track: TrackDef): void {
    if (!this.active || this.currentTrack !== track) return;
    const stepDuration = 60 / track.bpm / (track.groove / 4);
    const now = this.ctx.currentTime;
    // Se a aba ficou em segundo plano, não despeja uma rajada de notas atrasadas.
    if (this.nextNoteTime < now - stepDuration) this.nextNoteTime = now + 0.02;
    while (this.nextNoteTime < now + BGMPlayer.LOOKAHEAD_S) {
      const freq = track.notes[this.stepIndex];
      this.stepIndex = (this.stepIndex + 1) % track.notes.length;
      if (freq > 0) {
        this.playNote(freq, track.oscType, track.noteGain, stepDuration * track.noteDuration, this.nextNoteTime);
      }
      this.nextNoteTime += stepDuration;
    }
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private playNote(freq: number, type: OscillatorType, gain: number, dur: number, when: number): void {
    const now = Math.max(when, this.ctx.currentTime);
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const noteGain = this.ctx.createGain();
    noteGain.gain.setValueAtTime(0, now);
    noteGain.gain.linearRampToValueAtTime(gain, now + 0.008);
    noteGain.gain.setValueAtTime(gain, now + dur - 0.008);
    noteGain.gain.linearRampToValueAtTime(0, now + dur);

    osc.connect(noteGain);
    noteGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}

export const bgm = new BGMPlayer();
