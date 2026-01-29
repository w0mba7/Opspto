// Retro 8-bit Sound Effects Generator
// Creates authentic NES-style sounds using Web Audio API

class RetroSoundFX {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
    this.initialized = false;
    this.bgMusicPlaying = false;
    this.masterVolume = 0.5;
    this.bgAudio = null;
    this.currentTrack = null;
  }

  init() {
    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume();
        }
        this.initialized = true;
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
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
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

  // Hit sound - for selecting dates (can overlap)
  playHit() {
    if (!this.enabled) return;
    const audio = new Audio('/hit.mp3');
    audio.volume = this.masterVolume;
    audio.play().catch(e => console.log('Hit sound failed:', e));
  }

  // Miss sound - for deselecting dates
  playMiss() {
    if (!this.enabled) return;
    const audio = new Audio('/miss.mp3');
    audio.volume = this.masterVolume;
    audio.play().catch(e => console.log('Miss sound failed:', e));
  }

  // Big hit sound - for submitting time off
  playBigHit() {
    if (!this.enabled) return;
    const audio = new Audio('/bighit.mp3');
    audio.volume = this.masterVolume;
    audio.play().catch(e => console.log('Big hit sound failed:', e));
  }

  // Play MP3 background music
  startBgMusic(track = 'intro', loop = false) {
    if (!this.enabled) return;
    
    // If same track is already playing, don't restart
    if (this.bgAudio && this.currentTrack === track && !this.bgAudio.paused) {
      return;
    }
    
    // Stop any existing music first
    if (this.bgAudio) {
      this.bgAudio.pause();
      this.bgAudio = null;
    }
    
    try {
      const src = track === 'fight' ? '/fight.mp3' : '/intro.mp3';
      this.bgAudio = new Audio(src);
      this.bgAudio.volume = this.masterVolume;
      this.bgAudio.loop = loop;
      this.currentTrack = track;
      
      this.bgAudio.play().then(() => {
        this.bgMusicPlaying = true;
        console.log('Background music started:', track, 'loop:', loop);
      }).catch(err => {
        console.error('Failed to play music:', err);
      });
      
      this.bgAudio.onended = () => {
        if (!loop) {
          this.bgMusicPlaying = false;
          this.currentTrack = null;
        }
      };
      
    } catch (error) {
      console.error('Failed to load music:', error);
    }
  }

  stopBgMusic() {
    if (this.bgAudio) {
      this.bgAudio.pause();
      this.bgAudio.currentTime = 0;
      this.bgAudio = null;
    }
    this.bgMusicPlaying = false;
    this.currentTrack = null;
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

