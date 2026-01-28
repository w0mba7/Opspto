// Retro 8-bit Sound Effects Generator
// Creates authentic NES-style sounds using Web Audio API

class RetroSoundFX {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
    this.initialized = false;
    this.bgMusicPlaying = false;
    this.bgMusicNodes = [];
    this.masterVolume = 0.5; // 50% volume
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

  unlock() {
    const ctx = this.init();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        console.log('RetroSound: Audio unlocked');
      });
    }
  }

  // NES-style "Start" sound - like pressing START on title screen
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

  // Background music - Punch-Out!! training style loop
  startBgMusic() {
    if (!this.enabled || this.bgMusicPlaying) return;
    const ctx = this.init();
    if (!ctx) return;
    
    this.bgMusicPlaying = true;
    
    // Punch-Out!! inspired training theme pattern
    // Upbeat, motivational 8-bit melody
    const bpm = 140;
    const beatDuration = 60 / bpm;
    
    const playLoop = () => {
      if (!this.bgMusicPlaying || !this.enabled) return;
      
      const now = ctx.currentTime;
      
      // Bass line (pulse channel style)
      const bassPattern = [
        { note: 110, duration: 0.5 },  // A2
        { note: 110, duration: 0.5 },
        { note: 130.81, duration: 0.5 }, // C3
        { note: 130.81, duration: 0.5 },
        { note: 146.83, duration: 0.5 }, // D3
        { note: 146.83, duration: 0.5 },
        { note: 130.81, duration: 0.5 }, // C3
        { note: 123.47, duration: 0.5 }, // B2
      ];
      
      // Melody line (lead)
      const melodyPattern = [
        { note: 440, duration: 0.25 },    // A4
        { note: 523.25, duration: 0.25 }, // C5
        { note: 587.33, duration: 0.5 },  // D5
        { note: 659.25, duration: 0.25 }, // E5
        { note: 587.33, duration: 0.25 }, // D5
        { note: 523.25, duration: 0.5 },  // C5
        { note: 440, duration: 0.25 },    // A4
        { note: 392, duration: 0.25 },    // G4
        { note: 440, duration: 0.5 },     // A4
        { note: 523.25, duration: 0.25 }, // C5
        { note: 587.33, duration: 0.25 }, // D5
        { note: 659.25, duration: 0.5 },  // E5
        { note: 698.46, duration: 0.25 }, // F5
        { note: 659.25, duration: 0.25 }, // E5
        { note: 587.33, duration: 0.5 },  // D5
      ];
      
      let bassTime = now;
      bassPattern.forEach(note => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(note.note, bassTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.08 * this.masterVolume, bassTime);
        gain.gain.setValueAtTime(0.08 * this.masterVolume, bassTime + note.duration * beatDuration - 0.02);
        gain.gain.linearRampToValueAtTime(0, bassTime + note.duration * beatDuration);
        osc.start(bassTime);
        osc.stop(bassTime + note.duration * beatDuration);
        this.bgMusicNodes.push({ osc, gain });
        bassTime += note.duration * beatDuration;
      });
      
      let melodyTime = now;
      melodyPattern.forEach(note => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(note.note, melodyTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.06 * this.masterVolume, melodyTime);
        gain.gain.setValueAtTime(0.06 * this.masterVolume, melodyTime + note.duration * beatDuration - 0.02);
        gain.gain.linearRampToValueAtTime(0, melodyTime + note.duration * beatDuration);
        osc.start(melodyTime);
        osc.stop(melodyTime + note.duration * beatDuration);
        this.bgMusicNodes.push({ osc, gain });
        melodyTime += note.duration * beatDuration;
      });
      
      // Schedule next loop
      const loopDuration = bassPattern.reduce((sum, n) => sum + n.duration, 0) * beatDuration;
      this.bgMusicTimeout = setTimeout(() => playLoop(), loopDuration * 1000 - 50);
    };
    
    playLoop();
  }

  stopBgMusic() {
    this.bgMusicPlaying = false;
    if (this.bgMusicTimeout) {
      clearTimeout(this.bgMusicTimeout);
    }
    // Stop any playing nodes
    this.bgMusicNodes.forEach(node => {
      try {
        node.gain.gain.setValueAtTime(0, this.audioContext.currentTime);
        node.osc.stop();
      } catch (e) {}
    });
    this.bgMusicNodes = [];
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

