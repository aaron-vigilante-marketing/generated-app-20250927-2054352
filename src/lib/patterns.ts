import { ALL_INSTRUMENTS, Instrument } from './audio';
const STEPS = 16;
export type Pattern = Record<Instrument, boolean[]>;
const createEmptyPattern = (): Pattern => {
  return ALL_INSTRUMENTS.reduce((acc, instrument) => {
    acc[instrument] = Array(STEPS).fill(false);
    return acc;
  }, {} as Pattern);
};
const fourOnTheFloor = createEmptyPattern();
fourOnTheFloor['kick'] = [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false];
fourOnTheFloor['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
fourOnTheFloor['hihat-closed'] = [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false];
const classicFunk = createEmptyPattern();
classicFunk['kick'] = [true, false, false, false, false, false, true, false, false, true, false, false, false, false, true, false];
classicFunk['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
classicFunk['hihat-closed'] = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];
classicFunk['hihat-open'] = [false, false, false, false, false, false, false, true, false, false, false, false, false, false, false, true];
const electro = createEmptyPattern();
electro['kick'] = [true, false, false, false, true, false, false, true, false, false, true, false, false, false, false, false];
electro['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
electro['clap'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
electro['tom-low'] = [false, false, false, true, false, false, false, false, false, true, false, false, false, false, true, false];
const trap = createEmptyPattern();
trap['kick'] = [true, false, false, false, false, true, false, false, true, false, false, false, false, true, false, false];
trap['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
trap['hihat-closed'] = [false, false, true, false, true, true, false, true, false, false, true, false, true, true, false, true];
trap['hihat-open'] = [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, true];
const tripHopGroove = createEmptyPattern();
tripHopGroove['kick'] = [true, false, false, false, false, false, false, false, true, false, false, true, false, false, false, false];
tripHopGroove['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
tripHopGroove['hihat-closed'] = [true, false, true, false, true, false, false, false, true, false, true, false, true, false, false, false];
tripHopGroove['clap'] = [false, false, false, false, false, false, false, true, false, false, false, false, false, false, false, false];
const polyRockBeat = createEmptyPattern();
polyRockBeat['kick'] = [true, false, true, false, false, true, false, true, false, true, false, false, true, false, true, false];
polyRockBeat['snare'] = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false];
polyRockBeat['tom-low'] = [false, false, false, false, false, false, true, false, false, false, false, true, false, false, false, true];
polyRockBeat['hihat-closed'] = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];
export const PRESET_PATTERNS = [
  { name: 'Four on the Floor', pattern: fourOnTheFloor },
  { name: 'Classic Funk', pattern: classicFunk },
  { name: 'Electro', pattern: electro },
  { name: 'Trap Beat', pattern: trap },
  { name: 'Trip-Hop Groove', pattern: tripHopGroove },
  { name: 'Poly-Rock Beat', pattern: polyRockBeat },
];