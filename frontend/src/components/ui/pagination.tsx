'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';
import { MoreHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button-1';

const Pagination = ({ className, ...props }: React.ComponentProps<'nav'>) => (
  <nav
    data-slot="pagination"
    role="navigation"
    aria-label="pagination"
    className={cn('mx-auto flex w-full justify-center', className)}
    {...props}
  />
);

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="pagination-content" className={cn('flex flex-row items-center gap-1', className)} {...props} />;
}

function PaginationItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="pagination-item" className={cn('', className)} {...props} />;
}

const PaginationEllipsis = ({ className, ...props }: React.ComponentProps<'span'>) => (
  <span
    data-slot="pagination-ellipsis"
    aria-hidden
    className={cn('flex h-9 w-9 items-center justify-center', className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
);

const baseLinkClass =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-white/10 px-3 text-sm font-medium transition-colors hover:bg-white/5';

const PaginationLink = ({
  className,
  isActive = false,
  ...props
}: React.ComponentProps<'button'> & { isActive?: boolean }) => (
  <button
    data-slot="pagination-link"
    className={cn(
      baseLinkClass,
      isActive ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : 'text-gray-200 hover:text-yellow-500 hover:border-yellow-500/20',
      className
    )}
    {...props}
  />
);

const PaginationPrevious = ({
  className,
  ...props
}: React.ComponentProps<'button'>) => (
  <Button
    variant="outline"
    size="sm"
    className={cn('h-9 px-2 gap-1 border-white/10 text-yellow-500 hover:border-yellow-500/40 hover:bg-yellow-500/5 hover:text-yellow-500', className)}
    {...props}
  >
    <ChevronLeft className="w-4 h-4" />
    <span className="sr-only">Previous page</span>
  </Button>
);

const PaginationNext = ({
  className,
  ...props
}: React.ComponentProps<'button'>) => (
  <Button
    variant="outline"
    size="sm"
    className={cn('h-9 px-2 gap-1 border-white/10 text-yellow-500 hover:border-yellow-500/40 hover:bg-yellow-500/5 hover:text-yellow-500', className)}
    {...props}
  >
    <span className="sr-only">Next page</span>
    <ChevronRight className="w-4 h-4" />
  </Button>
);

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious
};

