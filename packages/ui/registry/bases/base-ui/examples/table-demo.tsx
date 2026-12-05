import type { ReactNode } from 'react';

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/registry/bases/base-ui/ui/table';

const INVOICES = [
  { invoice: 'INV001', status: 'Paid', amount: '250.00' },
  { invoice: 'INV002', status: 'Pending', amount: '150.00' },
  { invoice: 'INV003', status: 'Unpaid', amount: '350.00' },
  { invoice: 'INV004', status: 'Paid', amount: '450.00' },
];

/** Four invoices under a caption, the second one selected, closed by their total. */
function TableDemo(): ReactNode {
  return (
    <Table>
      <TableCaption>A list of your recent invoices.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {INVOICES.map(({ invoice, status, amount }) => (
          <TableRow key={invoice} data-state={invoice === 'INV002' ? 'selected' : undefined}>
            <TableCell>{invoice}</TableCell>
            <TableCell>{status}</TableCell>
            <TableCell className="text-right">{amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right">1,200.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

export { TableDemo };
