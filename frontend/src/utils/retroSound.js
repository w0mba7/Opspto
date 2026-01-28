// Retro 8-bit Sound Effects Generator
// Creates authentic NES-style sounds using Web Audio API

class RetroSoundFX {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
    this.initialized = false;
  }

  init() {
    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        // Resume audio context if suspended (browser autoplay policy)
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

  // Call this on first user interaction to unlock audio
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
    
    // Create oscillators for the classic "bwoop" start sound
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc1.type = 'square';
    osc2.type = 'square';
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    // Sweep up sound
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.linearRampToValueAtTime(600, now + 0.1);
    osc1.frequency.linearRampToValueAtTime(800, now + 0.15);
    
    osc2.frequency.setValueAtTime(250, now);
    osc2.frequency.linearRampToValueAtTime(700, now + 0.1);
    osc2.frequency.linearRampToValueAtTime(900, now + 0.15);
    
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.linearRampToValueAtTime(0.4, now + 0.1);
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
    
    // White noise burst for impact
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    // Low frequency thump
    const osc = ctx.createOscillator();
    osc.type = 'square';
    
    const noiseGain = ctx.createGain();
    const oscGain = ctx.createGain();
    
    noise.connect(noiseGain);
    osc.connect(oscGain);
    noiseGain.connect(ctx.destination);
    oscGain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    // Noise envelope
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.linearRampToValueAtTime(0, now + 0.08);
    
    // Thump
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.1);
    oscGain.gain.setValueAtTime(0.4, now);
    oscGain.gain.linearRampToValueAtTime(0, now + 0.15);
    
    noise.start(now);
    osc.start(now);
    noise.stop(now + 0.1);
    osc.stop(now + 0.15);
  }

  // "FIGHT!" announcement sound
  playFight() {
    if (!this.enabled) return;
    const ctx = this.init();
    
    // Dramatic chord
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 major chord
    const now = ctx.currentTime;
    
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
      gain.gain.setValueAtTime(0.2, now + 0.3);
      gain.gain.linearRampToValueAtTime(0, now + 0.5);
      
      osc.start(now);
      osc.stop(now + 0.5);
    });
    
    // Add a rising sweep
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    
    sweep.frequency.setValueAtTime(200, now);
    sweep.frequency.linearRampToValueAtTime(1200, now + 0.2);
    sweepGain.gain.setValueAtTime(0.15, now);
    sweepGain.gain.linearRampToValueAtTime(0, now + 0.25);
    
    sweep.start(now);
    sweep.stop(now + 0.25);
  }

  // Victory fanfare
  playVictory() {
    if (!this.enabled) return;
    const ctx = this.init();
    const now = ctx.currentTime;
    
    const notes = [
      { freq: 523.25, start: 0, duration: 0.15 },     // C5
      { freq: 659.25, start: 0.15, duration: 0.15 },  // E5
      { freq: 783.99, start: 0.3, duration: 0.15 },   // G5
      { freq: 1046.50, start: 0.45, duration: 0.3 },  // C6
    ];
    
    notes.forEach(note => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      gain.gain.setValueAtTime(0.25, now + note.start);
      gain.gain.linearRampToValueAtTime(0, now + note.start + note.duration);
      
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration);
    });
  }

  // Error/TKO sound
  playError() {
    if (!this.enabled) return;
    const ctx = this.init();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Descending sad sound
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(200, now + 0.2);
    osc.frequency.linearRampToValueAtTime(100, now + 0.4);
    
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.5);
    
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Bell ring (round start)
  playBell() {
    if (!this.enabled) return;
    const ctx = this.init();
    const now = ctx.currentTime;
    
    // High frequency bell
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
    
    osc.start(now);
    osc.stop(now + 0.8);
    
    // Second hit
    setTimeout(() => {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1200, ctx.currentTime);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      gain2.gain.setValueAtTime(0.3, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc2.start(ctx.currentTime);
      osc2.stop(ctx.currentTime + 0.8);
    }, 200);
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

// Export singleton instance
export const retroSound = new RetroSoundFX();
