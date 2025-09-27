export type Instrument = string;
export const SAMPLE_INSTRUMENTS: Instrument[] = ['kick', 'snare', 'clap', 'tom-low', 'hihat-closed', 'hihat-open', 'custom-1', 'custom-2', 'custom-3'];
export const SYNTH_INSTRUMENTS: Instrument[] = ['synth', 'ambient'];
export const ALL_INSTRUMENTS: Instrument[] = [...SAMPLE_INSTRUMENTS, ...SYNTH_INSTRUMENTS];
// Final fix: Using jsDelivr CDN for reliable, fast delivery of audio assets.
const SAMPLE_URLS: Record<string, string> = {
  'kick': 'https://tonejs.github.io/audio/drum-samples/808-Kicks/kick-808.mp3',
  'snare': 'https://tonejs.github.io/audio/drum-samples/808-Snare/snare-808.mp3',
  'clap': 'https://tonejs.github.io/audio/drum-samples/808-Clap/clap-808.mp3',
  'tom-low': 'https://tonejs.github.io/audio/drum-samples/808-Toms/tom-low-808.mp3',
  'hihat-closed': 'https://tonejs.github.io/audio/drum-samples/808-HiHats/hihat-808.mp3',
  'hihat-open': 'https://tonejs.github.io/audio/drum-samples/808-HiHats/ohat-808.mp3',
  'ambient': 'https://tonejs.github.io/audio/casio/C2.mp3',
};
const REVERB_IR_URL = 'https://tonejs.github.io/audio/impulses/hall.wav';
export interface FxParams {
  volume: number;
  distortion: number;
  reverb: number;
  filter: number;
  delayTime: number;
  delayFeedback: number;
  delayMix: number;
}
export interface AdsrParams {
  a: number; // Attack time in seconds
  d: number; // Decay time in seconds
  s: number; // Sustain level (0-1)
  r: number; // Release time in seconds
}
class AudioEngine {
  private audioContext: AudioContext | null = null;
  private audioBuffers: Map<Instrument, AudioBuffer> = new Map();
  private reverbBuffer: AudioBuffer | null = null;
  private isInitialized = false;
  private async initAudioContext() {
    if (this.isInitialized) return;
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    await this.loadSamples();
    this.isInitialized = true;
  }
  public async initialize() {
    if (typeof window !== 'undefined') {
      await this.initAudioContext();
    }
  }
  private async loadResource(url: string): Promise<AudioBuffer> {
    if (!this.audioContext) throw new Error('AudioContext not initialized');
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load resource from ${url} (${response.status} ${response.statusText})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return this.audioContext.decodeAudioData(arrayBuffer);
  }
  public async loadCustomSample(instrumentId: Instrument, file: File): Promise<AudioBuffer> {
    if (!this.audioContext) throw new Error('AudioContext not initialized');
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    this.audioBuffers.set(instrumentId, audioBuffer);
    return audioBuffer;
  }
  private async loadSamples() {
    try {
      const instrumentsToLoad = Object.keys(SAMPLE_URLS);
      const loadPromises = instrumentsToLoad.map(async (instrument) => {
        try {
          const buffer = await this.loadResource(SAMPLE_URLS[instrument]);
          this.audioBuffers.set(instrument, buffer);
        } catch (error) {
          console.error(`Failed to load or decode sample for instrument: ${instrument}`, error);
          throw error;
        }
      });
      const reverbPromise = this.loadResource(REVERB_IR_URL).then(buffer => {
        this.reverbBuffer = buffer;
      }).catch(error => {
        console.error('Failed to load reverb impulse response', error);
        throw error;
      });
      await Promise.all([...loadPromises, reverbPromise]);
      console.log('All base audio samples and impulse response loaded successfully.');
    } catch (error) {
      console.error('Error loading audio resources. One or more files failed to load.', error);
    }
  }
  private makeDistortionCurve(amount: number): Float32Array {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = i * 2 / n_samples - 1;
      curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }
  private _applyFxChain(startNode: AudioNode, masterGain: GainNode, fx: FxParams) {
    if (!this.audioContext) return;
    // FX Chain
    const distortion = this.audioContext.createWaveShaper();
    distortion.curve = this.makeDistortionCurve(fx.distortion * 2);
    distortion.oversample = '4x';
    startNode.connect(distortion);
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    const maxFreq = this.audioContext.sampleRate / 2;
    filter.frequency.value = maxFreq * (fx.filter / 100);
    distortion.connect(filter);
    let lastNode: AudioNode = filter;
    if (fx.delayTime > 0 && fx.delayMix > 0) {
      const delay = this.audioContext.createDelay();
      delay.delayTime.value = fx.delayTime;
      const feedback = this.audioContext.createGain();
      feedback.gain.value = fx.delayFeedback;
      const wetGain = this.audioContext.createGain();
      wetGain.gain.value = fx.delayMix;
      const dryGain = this.audioContext.createGain();
      dryGain.gain.value = 1 - fx.delayMix;
      lastNode.connect(dryGain);
      dryGain.connect(masterGain);
      lastNode.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(masterGain);
    } else {
      lastNode.connect(masterGain);
    }
    if (this.reverbBuffer && fx.reverb > 0) {
      const reverb = this.audioContext.createConvolver();
      reverb.buffer = this.reverbBuffer;
      const reverbGain = this.audioContext.createGain();
      reverbGain.gain.value = fx.reverb / 50;
      filter.connect(reverbGain);
      reverbGain.connect(reverb);
      reverb.connect(masterGain);
    }
  }
  public play(instrument: Instrument, fx: FxParams, pitch: number, adsr: AdsrParams) {
    if (!this.audioContext || !this.isInitialized || fx.volume === 0) return;
    const buffer = this.audioBuffers.get(instrument);
    if (!buffer) return;
    const now = this.audioContext.currentTime;
    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    // Pitch control via playback rate. MIDI note 60 (C4) is the baseline (rate = 1.0)
    source.playbackRate.value = Math.pow(2, (pitch - 60) / 12);
    const envelope = this.audioContext.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(1, now + adsr.a);
    envelope.gain.linearRampToValueAtTime(adsr.s, now + adsr.a + adsr.d);
    const noteDuration = adsr.a + adsr.d + adsr.r;
    envelope.gain.setValueAtTime(adsr.s, now + noteDuration - adsr.r);
    envelope.gain.linearRampToValueAtTime(0, now + noteDuration);
    source.connect(envelope);
    const masterGain = this.audioContext.createGain();
    masterGain.gain.setValueAtTime(fx.volume, now);
    masterGain.connect(this.audioContext.destination);
    this._applyFxChain(envelope, masterGain, fx);
    source.start(now);
    // Automatically stop the source after the envelope finishes to clean up resources
    source.stop(now + noteDuration + 0.1);
  }
  public playSynth(pitch: number, adsr: AdsrParams, fx: FxParams) {
    if (!this.audioContext || !this.isInitialized || fx.volume === 0) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    osc.type = 'sawtooth';
    const midiNoteToFreq = (note: number) => Math.pow(2, (note - 69) / 12) * 440;
    osc.frequency.setValueAtTime(midiNoteToFreq(pitch), now);
    const envelope = this.audioContext.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(1, now + adsr.a);
    envelope.gain.linearRampToValueAtTime(adsr.s, now + adsr.a + adsr.d);
    osc.connect(envelope);
    const masterGain = this.audioContext.createGain();
    masterGain.gain.setValueAtTime(fx.volume, this.audioContext.currentTime);
    masterGain.connect(this.audioContext.destination);
    this._applyFxChain(envelope, masterGain, fx);
    const noteDuration = adsr.a + adsr.d + adsr.r;
    envelope.gain.setValueAtTime(adsr.s, now + noteDuration - adsr.r);
    envelope.gain.linearRampToValueAtTime(0, now + noteDuration);
    osc.start(now);
    osc.stop(now + noteDuration);
  }
  public getIsInitialized(): boolean {
    return this.isInitialized;
  }
  public resumeContext(): void {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }
}
export const audioEngine = new AudioEngine();