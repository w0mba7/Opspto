// Retro 8-bit Sound Effects Generator
// Creates authentic NES-style sounds using Web Audio API

import * as Tone from 'tone';
import { Midi } from '@tonejs/midi';

class RetroSoundFX {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
    this.initialized = false;
    this.bgMusicPlaying = false;
    this.masterVolume = 0.5; // 50% volume
    this.midiSynths = [];
    this.midiParts = [];
  }

  init() {
    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume();
        }
        this.initialized = true;
        console.log('RetroSound: Audio context initialized');
      } catch (e) {
        console.error('RetroSound: Failed to create audio context', e);
        return null;
      }
    } else if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  async unlock() {
    this.init();
    await Tone.start();
    console.log('RetroSound: Tone.js started');
  }

  // NES-style "Start" sound
  playStart() {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx) return;
    
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc1.type = 'square';
    osc2.type = 'square';
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.linearRampToValueAtTime(600, now + 0.1);
    osc1.frequency.linearRampToValueAtTime(800, now + 0.15);
    
    osc2.frequency.setValueAtTime(250, now);
    osc2.frequency.linearRampToValueAtTime(700, now + 0.1);
    osc2.frequency.linearRampToValueAtTime(900, now + 0.15);
    
    gainNode.gain.setValueAtTime(0.15 * this.masterVolume, now);
    gainNode.gain.linearRampToValueAtTime(0.2 * this.masterVolume, now + 0.1);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.2);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }

  // Punch sound effect
  playPunch() {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx) return;
    
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const osc = ctx.createOscillator();
    osc.type = 'square';
    
    const noiseGain = ctx.createGain();
    const oscGain = ctx.createGain();
    
    noise.connect(noiseGain);
    osc.connect(oscGain);
    noiseGain.connect(ctx.destination);
    oscGain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    noiseGain.gain.setValueAtTime(0.15 * this.masterVolume, now);
    noiseGain.gain.linearRampToValueAtTime(0, now + 0.08);
    
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.1);
    oscGain.gain.setValueAtTime(0.2 * this.masterVolume, now);
    oscGain.gain.linearRampToValueAtTime(0, now + 0.15);
    
    noise.start(now);
    osc.start(now);
    noise.stop(now + 0.1);
    osc.stop(now + 0.15);
  }

  // Victory fanfare
  playVictory() {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime;
    
    const notes = [
      { freq: 523.25, start: 0, duration: 0.15 },
      { freq: 659.25, start: 0.15, duration: 0.15 },
      { freq: 783.99, start: 0.3, duration: 0.15 },
      { freq: 1046.50, start: 0.45, duration: 0.3 },
    ];
    
    notes.forEach(note => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      gain.gain.setValueAtTime(0.12 * this.masterVolume, now + note.start);
      gain.gain.linearRampToValueAtTime(0, now + note.start + note.duration);
      
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration);
    });
  }

  // Error/TKO sound
  playError() {
    if (!this.enabled) return;
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(200, now + 0.2);
    osc.frequency.linearRampToValueAtTime(100, now + 0.4);
    
    gain.gain.setValueAtTime(0.12 * this.masterVolume, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.5);
    
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Play MIDI file as background music (no loop)
  async startBgMusic() {
    if (!this.enabled || this.bgMusicPlaying) return;
    
    try {
      await Tone.start();
      
      // Fetch and parse MIDI file
      const midiUrl = 'https://customer-assets.emergentagent.com/job_pto-calendar-1/artifacts/4l6d6sap_introduction.mid';
      const midi = await Midi.fromUrl(midiUrl);
      
      console.log('MIDI loaded:', midi.name, 'Tracks:', midi.tracks.length);
      
      this.bgMusicPlaying = true;
      
      // Create NES-style square wave synths for each track
      midi.tracks.forEach((track, index) => {
        if (track.notes.length === 0) return;
        
        // Use square wave for authentic NES sound
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'square' },
          envelope: {
            attack: 0.01,
            decay: 0.1,
            sustain: 0.3,
            release: 0.1
          }
        }).toDestination();
        
        synth.volume.value = -12 + (this.masterVolume * 6); // Adjust volume
        
        this.midiSynths.push(synth);
        
        // Schedule notes
        const part = new Tone.Part((time, note) => {
          synth.triggerAttackRelease(note.name, note.duration, time, note.velocity);
        }, track.notes.map(note => ({
          time: note.time,
          name: note.name,
          duration: note.duration,
          velocity: note.velocity
        }))).start(0);
        
        this.midiParts.push(part);
      });
      
      // Start playback
      Tone.Transport.start();
      
    } catch (error) {
      console.error('Failed to load MIDI:', error);
      this.bgMusicPlaying = false;
    }
  }

  stopBgMusic() {
    this.bgMusicPlaying = false;
    
    // Stop transport
    Tone.Transport.stop();
    Tone.Transport.position = 0;
    
    // Dispose synths and parts
    this.midiSynths.forEach(synth => {
      try { synth.dispose(); } catch (e) {}
    });
    this.midiParts.forEach(part => {
      try { part.dispose(); } catch (e) {}
    });
    
    this.midiSynths = [];
    this.midiParts = [];
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBgMusic();
    }
    return this.enabled;
  }
}

// Export singleton instance
export const retroSound = new RetroSoundFX();

