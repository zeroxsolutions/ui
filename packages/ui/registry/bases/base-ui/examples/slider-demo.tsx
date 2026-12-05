'use client';

import { useState, type ReactNode } from 'react';

import { Label } from '@/registry/bases/base-ui/ui/label';
import { Slider } from '@/registry/bases/base-ui/ui/slider';

/** One value, a range, three stops, a labelled range with its values, two vertical sliders and a disabled one. */
function SliderDemo(): ReactNode {
  const [temperature, setTemperature] = useState<readonly number[]>([0.3, 0.7]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Slider defaultValue={[50]} max={100} step={1} aria-label="Volume" />
      <Slider defaultValue={[25, 50]} max={100} step={5} aria-label="Price" />
      <Slider defaultValue={[10, 20, 70]} max={100} step={10} aria-label="Stops" />
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Label id="slider-demo-temperature">Temperature</Label>
          <span className="text-muted-foreground text-sm">{temperature.join(', ')}</span>
        </div>
        <Slider
          value={temperature}
          onValueChange={(value) => setTemperature(Array.isArray(value) ? value : [value])}
          min={0}
          max={1}
          step={0.1}
          aria-labelledby="slider-demo-temperature"
        />
      </div>
      <div className="flex h-40 items-center gap-6">
        <Slider defaultValue={[50]} max={100} step={1} orientation="vertical" aria-label="Bass" />
        <Slider defaultValue={[25]} max={100} step={1} orientation="vertical" aria-label="Treble" />
      </div>
      <Slider defaultValue={[50]} max={100} step={1} disabled aria-label="Balance" />
    </div>
  );
}

export { SliderDemo };
