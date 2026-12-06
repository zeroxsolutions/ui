'use client';

import { useState, type MouseEvent, type ReactNode } from 'react';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/registry/bases/base-ui/ui/pagination';

const PAGE_COUNT = 10;

/** Ten pages, the first three and the last shown, that Previous, Next and each number move between. */
function PaginationDemo(): ReactNode {
  const [page, setPage] = useState(2);

  // The links stand for pages of a list, not addresses, so following one moves the demo's page and nothing else.
  function goTo(target: number) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      if (target >= 1 && target <= PAGE_COUNT) setPage(target);
    };
  }

  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#" aria-disabled={page === 1} onClick={goTo(page - 1)} />
        </PaginationItem>
        {[1, 2, 3].map((number) => (
          <PaginationItem key={number}>
            <PaginationLink href="#" isActive={number === page} onClick={goTo(number)}>
              {number}
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#" isActive={page === PAGE_COUNT} onClick={goTo(PAGE_COUNT)}>
            {PAGE_COUNT}
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#" aria-disabled={page === PAGE_COUNT} onClick={goTo(page + 1)} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export { PaginationDemo };
