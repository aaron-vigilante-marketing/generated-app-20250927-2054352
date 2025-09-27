import { create } from 'zustand';
import { useEffect, useRef } from 'react';
import { audioEngine, Instrument, ALL_INSTRUMENTS, FxParams, AdsrParams, SAMPLE_INSTRUMENTS } from '@/lib/audio';
import { Pattern as PresetPattern } from '@/lib/patterns';
const STEPS = 16;
export type Pattern = Record<Instrument, boolean[]>;
type Volumes = Record<Instrument, number>;
type Muted = Record<Instrument, boolean>;
type InstrumentNames = Record<string, string>;
type FxValue = Record<Instrument, number>;
type Pitch = Record<Instrument, number>;
type Adsr = Record<Instrument, AdsrParams>;
interface SequencerState {
  pattern: Pattern;
  volumes: Volumes;
  muted: Muted;
  instrumentNames: InstrumentNames;
  distortion: FxValue;
  reverb: FxValue;
  filter: FxValue;
  delayTime: FxValue;
  delayFeedback: FxValue;
  delayMix: FxValue;
  pitch: Pitch;
  adsr: Adsr;
  tempo: number;
  isPlaying: boolean;
  currentStep: number;
  isInitialized: boolean;
  actions: {
    toggleStep: (instrument: Instrument, step: number) => void;
    setTempo: (tempo: number) => void;
    togglePlay: () => void;
    clearPattern: () => void;
    setCurrentStep: (step: number) => void;
    setInitialized: (isInitialized: boolean) => void;
    setVolume: (instrument: Instrument, volume: number) => void;
    toggleMute: (instrument: Instrument) => void;
    loadCustomSample: (instrumentId: string, file: File) => Promise<void>;
    setDistortion: (instrument: Instrument, value: number) => void;
    setReverb: (instrument: Instrument, value: number) => void;
    setFilter: (instrument: Instrument, value: number) => void;
    setDelayTime: (instrument: Instrument, value: number) => void;
    setDelayFeedback: (instrument: Instrument, value: number) => void;
    setDelayMix: (instrument: Instrument, value: number) => void;
    setPitch: (instrument: Instrument, value: number) => void;
    setAdsr: (instrument: Instrument, value: Partial<AdsrParams>) => void;
    loadPattern: (pattern: PresetPattern) => void;
  };
}
const createInitialStateFor = <T>(defaultValue: T, overrides: Record<Instrument, T> = {}): Record<Instrument, T> => {
  return ALL_INSTRUMENTS.reduce((acc, instrument) => {
    acc[instrument] = overrides[instrument] ?? defaultValue;
    return acc;
  }, {} as Record<Instrument, T>);
};
const createInitialPattern = (): Pattern => {
  return ALL_INSTRUMENTS.reduce((acc, instrument) => {
    acc[instrument] = Array(STEPS).fill(false);
    return acc;
  }, {} as Pattern);
};
const createInitialInstrumentNames = (): InstrumentNames => {
  return SAMPLE_INSTRUMENTS.reduce((acc, instrument) => {
    if (instrument.startsWith('custom-')) {
      const num = instrument.split('-')[1];
      acc[instrument] = `Upload Sample ${num}`;
    } else {
      acc[instrument] = instrument;
    }
    return acc;
  }, {} as InstrumentNames);
};
export const use808Store = create<SequencerState>((set, get) => ({
  pattern: createInitialPattern(),
  volumes: createInitialStateFor<number>(100),
  muted: createInitialStateFor<boolean>(false),
  instrumentNames: createInitialInstrumentNames(),
  distortion: createInitialStateFor<number>(0),
  reverb: createInitialStateFor<number>(0),
  filter: createInitialStateFor<number>(100),
  delayTime: createInitialStateFor<number>(0),
  delayFeedback: createInitialStateFor<number>(0),
  delayMix: createInitialStateFor<number>(0),
  pitch: createInitialStateFor<number>(60, { 'synth': 36 }), // Default to C4 for samples, C2 for synth
  adsr: createInitialStateFor<AdsrParams>({ a: 0.01, d: 0.2, s: 0.0, r: 0.2 }),
  tempo: 120,
  isPlaying: false,
  currentStep: -1,
  isInitialized: false,
  actions: {
    toggleStep: (instrument, step) =>
      set((state) => {
        const newPattern = { ...state.pattern };
        newPattern[instrument][step] = !newPattern[instrument][step];
        return { pattern: newPattern };
      }),
    setTempo: (tempo) => set({ tempo }),
    togglePlay: () => {
      const isPlaying = get().isPlaying;
      if (!isPlaying) {
        audioEngine.resumeContext();
        set({ isPlaying: true, currentStep: -1 });
      } else {
        set({ isPlaying: false, currentStep: -1 });
      }
    },
    clearPattern: () => set({ pattern: createInitialPattern() }),
    setCurrentStep: (step) => set({ currentStep: step }),
    setInitialized: (isInitialized) => set({ isInitialized }),
    setVolume: (instrument, volume) =>
      set((state) => ({
        volumes: { ...state.volumes, [instrument]: volume },
      })),
    toggleMute: (instrument) =>
      set((state) => ({
        muted: { ...state.muted, [instrument]: !state.muted[instrument] },
      })),
    loadCustomSample: async (instrumentId, file) => {
      try {
        await audioEngine.loadCustomSample(instrumentId, file);
        set((state) => ({
          instrumentNames: {
            ...state.instrumentNames,
            [instrumentId]: file.name,
          },
        }));
      } catch (error) {
        console.error(`Failed to load custom sample for ${instrumentId}:`, error);
      }
    },
    setDistortion: (instrument, value) => set(state => ({ distortion: { ...state.distortion, [instrument]: value } })),
    setReverb: (instrument, value) => set(state => ({ reverb: { ...state.reverb, [instrument]: value } })),
    setFilter: (instrument, value) => set(state => ({ filter: { ...state.filter, [instrument]: value } })),
    setDelayTime: (instrument, value) => set(state => ({ delayTime: { ...state.delayTime, [instrument]: value } })),
    setDelayFeedback: (instrument, value) => set(state => ({ delayFeedback: { ...state.delayFeedback, [instrument]: value } })),
    setDelayMix: (instrument, value) => set(state => ({ delayMix: { ...state.delayMix, [instrument]: value } })),
    setPitch: (instrument, value) => set(state => ({ pitch: { ...state.pitch, [instrument]: value } })),
    setAdsr: (instrument, value) => set(state => ({
      adsr: { ...state.adsr, [instrument]: { ...state.adsr[instrument], ...value } }
    })),
    loadPattern: (pattern) => set({ pattern }),
  },
}));
export const useSequencer = () => {
  const { isPlaying, tempo, pattern, volumes, muted, distortion, reverb, filter, delayTime, delayFeedback, delayMix, pitch, adsr } = use808Store();
  const { setCurrentStep } = use808Store((s) => s.actions);
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    if (isPlaying) {
      const interval = (60 / tempo) * 1000 / 4; // 16th notes
      let lastStep = -1;
      const tick = () => {
        const nextStep = (lastStep + 1) % STEPS;
        setCurrentStep(nextStep);
        ALL_INSTRUMENTS.forEach((instrument) => {
          if (pattern[instrument]?.[nextStep] && !muted[instrument]) {
            const fxParams: FxParams = {
              volume: volumes[instrument] / 100,
              distortion: distortion[instrument],
              reverb: reverb[instrument],
              filter: filter[instrument],
              delayTime: delayTime[instrument] / 100,
              delayFeedback: delayFeedback[instrument] / 100,
              delayMix: delayMix[instrument] / 100,
            };
            if (instrument === 'synth') {
              audioEngine.playSynth(pitch[instrument], adsr[instrument], fxParams);
            } else {
              audioEngine.play(instrument, fxParams, pitch[instrument], adsr[instrument]);
            }
          }
        });
        lastStep = nextStep;
        timerRef.current = window.setTimeout(tick, interval);
      };
      tick();
    } else {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setCurrentStep(-1);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isPlaying, tempo, pattern, volumes, muted, distortion, reverb, filter, delayTime, delayFeedback, delayMix, pitch, adsr, setCurrentStep]);
};
export const use808 = () => use808Store((s) => s);
export const use808Actions = () => use808Store((s) => s.actions);