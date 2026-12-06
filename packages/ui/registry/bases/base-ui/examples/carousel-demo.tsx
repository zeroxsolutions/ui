import type { ReactNode } from 'react';

import { Card, CardContent } from '@/registry/bases/base-ui/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/registry/bases/base-ui/ui/carousel';

const SLIDES = [1, 2, 3, 4, 5];

/** Five numbered cards one at a time, and the same five two at a time from the start. */
function CarouselDemo(): ReactNode {
  return (
    <div className="flex w-full flex-col items-center gap-10 px-12">
      <Carousel className="w-full max-w-xs">
        <CarouselContent>
          {SLIDES.map((slide) => (
            <CarouselItem key={slide}>
              <Card>
                <CardContent className="flex aspect-square items-center justify-center">
                  <span className="text-4xl font-semibold">{slide}</span>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
      <Carousel opts={{ align: 'start' }} className="w-full max-w-xs">
        <CarouselContent>
          {SLIDES.map((slide) => (
            <CarouselItem key={slide} className="basis-1/2">
              <Card>
                <CardContent className="flex aspect-square items-center justify-center">
                  <span className="text-3xl font-semibold">{slide}</span>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

export { CarouselDemo };
