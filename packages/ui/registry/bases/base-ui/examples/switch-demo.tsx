'use client';

import { useState, type ReactNode } from 'react';

import { Label } from '@/registry/bases/base-ui/ui/label';
import { Switch } from '@/registry/bases/base-ui/ui/switch';

/** An off switch, an on switch and a disabled one, each beside its label. */
function SwitchDemo(): ReactNode {
  const [airplane, setAirplane] = useState(false);
  const [wifi, setWifi] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Switch id="switch-demo-airplane" checked={airplane} onCheckedChange={setAirplane} />
        <Label htmlFor="switch-demo-airplane">Airplane mode</Label>
      </div>
      <div className="flex items-center gap-3">
        <Switch id="switch-demo-wifi" checked={wifi} onCheckedChange={setWifi} />
        <Label htmlFor="switch-demo-wifi">Wi-Fi</Label>
      </div>
      <div className="flex items-center gap-3">
        <Switch id="switch-demo-bluetooth" disabled />
        <Label htmlFor="switch-demo-bluetooth">Bluetooth</Label>
      </div>
    </div>
  );
}

export { SwitchDemo };
