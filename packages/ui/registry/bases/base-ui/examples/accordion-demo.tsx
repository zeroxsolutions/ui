import type { ReactNode } from 'react';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/registry/bases/base-ui/ui/accordion';

const ITEMS = [
  {
    value: 'item-1',
    trigger: 'Product Information',
    content: [
      'Our flagship product combines cutting-edge technology with sleek design. Built with premium materials, it offers unparalleled performance and reliability.',
      'Key features include advanced processing capabilities, and an intuitive user interface designed for both beginners and experts.',
    ],
  },
  {
    value: 'item-2',
    trigger: 'Shipping Details',
    content: [
      'We offer worldwide shipping through trusted courier partners. Standard delivery takes 3-5 business days, while express shipping ensures delivery within 1-2 business days.',
      'All orders are carefully packaged and fully insured. Track your shipment in real-time through our dedicated tracking portal.',
    ],
  },
  {
    value: 'item-3',
    trigger: 'Return Policy',
    content: [
      "We stand behind our products with a comprehensive 30-day return policy. If you're not completely satisfied, simply return the item in its original condition.",
      'Our hassle-free return process includes free return shipping and full refunds processed within 48 hours of receiving the returned item.',
    ],
  },
];

/** Three questions about a product, the first one open. */
function AccordionDemo(): ReactNode {
  return (
    <Accordion defaultValue={['item-1']} className="w-full max-w-md">
      {ITEMS.map((item) => (
        <AccordionItem key={item.value} value={item.value}>
          <AccordionTrigger>{item.trigger}</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-4">
              {item.content.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export { AccordionDemo };
