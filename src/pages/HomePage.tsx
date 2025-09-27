import { useEffect, useState, useRef, ChangeEvent } from 'react';
import { Play, StopCircle, Trash2, Loader, Volume2, VolumeX, Upload, Settings2, Waves, Music4 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { audioEngine, Instrument, SAMPLE_INSTRUMENTS, SYNTH_INSTRUMENTS } from '@/lib/audio';
import { use808, use808Actions, useSequencer } from '@/hooks/use808';
import { PRESET_PATTERNS } from '@/lib/patterns';
const FxControls = ({ instrument }: { instrument: Instrument }) => {
  const { distortion, reverb, filter, delayTime, delayFeedback, delayMix, pitch, adsr } = use808();
  const { setDistortion, setReverb, setFilter, setDelayTime, setDelayFeedback, setDelayMix, setPitch, setAdsr } = use808Actions();
  const currentAdsr = adsr[instrument];
  const isSynth = instrument === 'synth';
  return (
    <PopoverContent className="w-64 bg-black/80 border-neon-magenta/50 text-neon-cyan font-pixel backdrop-blur-sm">
      <div className="grid gap-4">
        <div className="space-y-2">
          <h4 className="font-medium leading-none text-neon-magenta">{isSynth ? 'Synth Engine' : 'FX & Shape'}</h4>
          <p className="text-sm text-muted-foreground text-neon-cyan/70">
            Adjust sound for this instrument.
          </p>
        </div>
        <div className="grid gap-2">
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`pitch-${instrument}`} className="text-neon-cyan">Pitch</Label>
            <Slider id={`pitch-${instrument}`} value={[pitch[instrument]]} onValueChange={(v) => setPitch(instrument, v[0])} min={24} max={84} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4 pt-2 mt-2 border-t border-neon-magenta/30">
            <Label htmlFor={`attack-${instrument}`} className="text-neon-cyan">Attack</Label>
            <Slider id={`attack-${instrument}`} value={[currentAdsr.a * 100]} onValueChange={(v) => setAdsr(instrument, { a: v[0] / 100 })} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`decay-${instrument}`} className="text-neon-cyan">Decay</Label>
            <Slider id={`decay-${instrument}`} value={[currentAdsr.d * 100]} onValueChange={(v) => setAdsr(instrument, { d: v[0] / 100 })} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`sustain-${instrument}`} className="text-neon-cyan">Sustain</Label>
            <Slider id={`sustain-${instrument}`} value={[currentAdsr.s * 100]} onValueChange={(v) => setAdsr(instrument, { s: v[0] / 100 })} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`release-${instrument}`} className="text-neon-cyan">Release</Label>
            <Slider id={`release-${instrument}`} value={[currentAdsr.r * 100]} onValueChange={(v) => setAdsr(instrument, { r: v[0] / 100 })} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4 pt-2 mt-2 border-t border-neon-magenta/30">
            <Label htmlFor={`distortion-${instrument}`} className="text-neon-cyan">Distort</Label>
            <Slider id={`distortion-${instrument}`} value={[distortion[instrument]]} onValueChange={(v) => setDistortion(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`reverb-${instrument}`} className="text-neon-cyan">Reverb</Label>
            <Slider id={`reverb-${instrument}`} value={[reverb[instrument]]} onValueChange={(v) => setReverb(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`filter-${instrument}`} className="text-neon-cyan">Filter</Label>
            <Slider id={`filter-${instrument}`} value={[filter[instrument]]} onValueChange={(v) => setFilter(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4 pt-2 mt-2 border-t border-neon-magenta/30">
            <Label htmlFor={`delay-time-${instrument}`} className="text-neon-cyan">Delay</Label>
            <Slider id={`delay-time-${instrument}`} value={[delayTime[instrument]]} onValueChange={(v) => setDelayTime(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`delay-feedback-${instrument}`} className="text-neon-cyan">Fdbk</Label>
            <Slider id={`delay-feedback-${instrument}`} value={[delayFeedback[instrument]]} onValueChange={(v) => setDelayFeedback(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor={`delay-mix-${instrument}`} className="text-neon-cyan">Mix</Label>
            <Slider id={`delay-mix-${instrument}`} value={[delayMix[instrument]]} onValueChange={(v) => setDelayMix(instrument, v[0])} max={100} step={1} className="col-span-2 h-full" />
          </div>
        </div>
      </div>
    </PopoverContent>
  );
};
const InstrumentRow = ({ instrument }: { instrument: Instrument }) => {
  const { pattern, volumes, muted, instrumentNames, currentStep, isPlaying } = use808();
  const { toggleStep, setVolume, toggleMute, loadCustomSample } = use808Actions();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSample = SAMPLE_INSTRUMENTS.includes(instrument);
  const isSynth = instrument === 'synth';
  const isAmbient = instrument === 'ambient';
  const displayName = isSample ? instrumentNames[instrument] : instrument.replace('-', ' ');
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'audio/wav') {
      loadCustomSample(instrument, file);
    } else if (file) {
      alert('Please upload a valid .wav file.');
    }
  };
  const handleUploadClick = () => fileInputRef.current?.click();
  return (
    <div className="grid grid-cols-[6rem_3rem_3rem_6rem_repeat(16,minmax(0,1fr))] items-center gap-x-2 md:gap-x-4">
      {isSample ? (
        <>
          <input type="file" accept=".wav" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
          <Button onClick={handleUploadClick} variant="outline" className="h-12 text-xs sm:text-sm text-neon-magenta capitalize rounded-md bg-black/50 border-neon-magenta/50 truncate px-1 hover:bg-neon-magenta/20 hover:text-white">
            <Upload className="w-4 h-4 mr-2 hidden sm:inline-block" />
            <span className="truncate">{displayName}</span>
          </Button>
        </>
      ) : (
        <div className={cn("h-12 flex items-center justify-center text-sm sm:text-base capitalize rounded-md bg-black/50 border truncate px-1", isSynth || isAmbient ? "text-neon-cyan border-neon-cyan/50" : "text-neon-magenta border-neon-magenta/50")}>
          {displayName}
        </div>
      )}
      <Button onClick={() => toggleMute(instrument)} variant="ghost" size="icon" className={cn("h-10 w-10", muted[instrument] ? "text-neon-magenta" : "text-neon-cyan")}>
        {muted[instrument] ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </Button>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 text-neon-cyan hover:bg-neon-cyan/20">
            {isSynth ? <Waves className="w-5 h-5" /> : <Settings2 className="w-5 h-5" />}
          </Button>
        </PopoverTrigger>
        <FxControls instrument={instrument} />
      </Popover>
      <Slider value={[volumes[instrument]]} onValueChange={(value) => setVolume(instrument, value[0])} min={0} max={100} step={1} className="w-full" aria-label={`${instrument} Volume`} disabled={muted[instrument]} />
      {pattern[instrument]?.map((isActive, stepIndex) => (
        <button
          key={stepIndex}
          onClick={() => toggleStep(instrument, stepIndex)}
          className={cn(
            "h-12 w-full rounded-md border-2 transition-all duration-150 relative",
            "border-neon-cyan/30 hover:border-neon-cyan",
            isActive ? "bg-neon-cyan shadow-glow-cyan" : "bg-gray-800/50",
            stepIndex === currentStep && isPlaying && "border-neon-magenta shadow-glow-magenta scale-105",
            stepIndex > 0 && stepIndex % 4 === 0 && "ml-1 md:ml-2"
          )}
          aria-label={`Instrument ${instrument} Step ${stepIndex + 1}`}
        />
      ))}
    </div>
  );
};
export function HomePage() {
  const { tempo, isPlaying, isInitialized } = use808();
  const { setTempo, togglePlay, clearPattern, setInitialized, loadPattern } = use808Actions();
  const [isLoading, setIsLoading] = useState(true);
  useSequencer();
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await audioEngine.initialize();
      setInitialized(true);
      setIsLoading(false);
    };
    init();
  }, [setInitialized]);
  const handleUserInteraction = () => {
    if (audioEngine.getIsInitialized()) {
      audioEngine.resumeContext();
    }
  };
  const handlePatternChange = (patternName: string) => {
    const selected = PRESET_PATTERNS.find(p => p.name === patternName);
    if (selected) {
      loadPattern(selected.pattern);
    }
  };
  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-dark-charcoal font-pixel text-neon-cyan p-4">
        <Loader className="w-16 h-16 animate-spin text-neon-cyan mb-4" />
        <p className="text-2xl" style={{ textShadow: '0 0 5px' }}>LOADING RHYTHM-808...</p>
      </div>
    );
  }
  if (!isInitialized) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-dark-charcoal font-pixel text-neon-cyan p-4">
        <h1 className="text-6xl mb-8 text-neon-magenta" style={{ textShadow: '0 0 8px' }}>Rhythm-808</h1>
        <Button onClick={handleUserInteraction} className="font-pixel text-2xl p-8 bg-neon-cyan text-dark-charcoal hover:bg-white hover:shadow-glow-cyan">
          CLICK TO START
        </Button>
        <p className="mt-4 text-lg">Please interact to enable audio</p>
      </div>
    );
  }
  return (
    <main onClick={handleUserInteraction} className="min-h-screen w-full flex items-center justify-center bg-dark-charcoal font-pixel p-2 sm:p-4 md:p-8 crt-container">
      <div className="w-full max-w-7xl border-2 border-neon-magenta/50 bg-black/30 p-4 md:p-8 rounded-md shadow-glow-magenta space-y-8 backdrop-blur-sm">
        <header>
          <h1 className="text-5xl md:text-6xl font-bold text-neon-magenta text-center" style={{ textShadow: '0 0 8px rgb(255,0,255)' }}>
            Rhythm-808
          </h1>
        </header>
        <section className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8 bg-black/50 p-4 rounded-md border border-neon-cyan/30">
          <div className="flex items-center gap-4">
            <Button onClick={togglePlay} variant="ghost" size="icon" className="w-16 h-16 text-neon-cyan hover:bg-neon-cyan/20 hover:text-white transition-all">
              {isPlaying ? <StopCircle className="w-10 h-10" /> : <Play className="w-10 h-10" />}
            </Button>
            <Button onClick={clearPattern} variant="ghost" size="icon" className="w-16 h-16 text-neon-magenta hover:bg-neon-magenta/20 hover:text-white transition-all">
              <Trash2 className="w-8 h-8" />
            </Button>
            <Select onValueChange={handlePatternChange}>
              <SelectTrigger className="w-[180px] h-16 font-pixel text-lg bg-black/50 border-neon-cyan/50 text-neon-cyan focus:ring-neon-cyan">
                <Music4 className="w-5 h-5 mr-2" />
                <SelectValue placeholder="Load Pattern" />
              </SelectTrigger>
              <SelectContent className="font-pixel bg-black/90 border-neon-cyan/50 text-neon-cyan backdrop-blur-sm">
                {PRESET_PATTERNS.map(p => (
                  <SelectItem key={p.name} value={p.name} className="focus:bg-neon-cyan/20 focus:text-white">
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <span className="text-2xl text-neon-cyan">BPM: <span className="font-mono">{tempo}</span></span>
            <Slider value={[tempo]} onValueChange={(value) => setTempo(value[0])} min={40} max={240} step={1} className="w-full md:w-64" aria-label="Tempo" />
          </div>
        </section>
        <section className="grid gap-y-2 bg-black/50 p-4 rounded-md border border-neon-cyan/30 overflow-x-auto">
          {SAMPLE_INSTRUMENTS.map((instrument) => <InstrumentRow key={instrument} instrument={instrument} />)}
          <div className="h-4"></div>
          {SYNTH_INSTRUMENTS.map((instrument) => <InstrumentRow key={instrument} instrument={instrument} />)}
        </section>
        <footer className="text-center text-neon-cyan/50 text-sm">
          Built with ❤️ at Cloudflare
        </footer>
      </div>
    </main>
  );
}