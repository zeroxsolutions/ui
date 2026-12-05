'use client';

import { useState, type ReactNode } from 'react';

import { Calendar } from '@/registry/bases/base-ui/ui/calendar';

/** The dates a range selects: its first day, and the last where one is chosen. */
interface CalendarDemoRange {
  from: Date | undefined;
  to?: Date | undefined;
}

/** A day picked in a month with month and year dropdowns, and a 30-day range that leaves future days disabled. */
function CalendarDemo(): ReactNode {
  const today = new Date();
  const thisYear = today.getFullYear();
  const [date, setDate] = useState<Date | undefined>(new Date(thisYear, today.getMonth(), 12));
  const [range, setRange] = useState<CalendarDemoRange | undefined>({
    from: new Date(thisYear, 0, 12),
    to: new Date(thisYear, 0, 12 + 30),
  });

  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <Calendar mode="single" selected={date} onSelect={setDate} captionLayout="dropdown" />
      <Calendar
        mode="range"
        defaultMonth={range?.from}
        selected={range}
        onSelect={setRange}
        disabled={(day) => day > new Date() || day < new Date('1900-01-01')}
      />
    </div>
  );
}

export { CalendarDemo };
