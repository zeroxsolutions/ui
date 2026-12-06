'use client';

import { Minus, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/registry/bases/base-ui/ui/drawer';

/** The goals of the last thirteen days, drawn as bars. */
const GOALS = [400, 300, 200, 300, 200, 278, 189, 239, 300, 200, 278, 189, 349];

/** A drawer that sets a daily calorie goal between 200 and 400 in steps of ten, over a chart of past goals. */
function DrawerDemo(): ReactNode {
  const [goal, setGoal] = useState(350);
  const adjust = (adjustment: number): void => setGoal(Math.max(200, Math.min(400, goal + adjustment)));

  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={<Button variant="outline" />}>Open Drawer</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Move Goal</DrawerTitle>
          <DrawerDescription>Set your daily activity goal.</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Decrease"
              onClick={() => adjust(-10)}
              disabled={goal <= 200}
            >
              <Minus />
            </Button>
            <div className="flex flex-1 flex-col items-center">
              <span className="text-7xl font-bold tracking-tighter">{goal}</span>
              <span className="text-muted-foreground text-[0.70rem] uppercase">Calories/day</span>
            </div>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Increase"
              onClick={() => adjust(10)}
              disabled={goal >= 400}
            >
              <Plus />
            </Button>
          </div>
          <div aria-hidden className="flex h-[120px] items-end gap-1">
            {GOALS.map((day, index) => (
              <div
                key={index}
                className="bg-foreground flex-1 opacity-90"
                style={{ height: `${(day / 400) * 100}%` }}
              />
            ))}
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose render={<Button />}>Submit</DrawerClose>
          <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

export { DrawerDemo };
