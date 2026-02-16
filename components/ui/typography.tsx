import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface TypographyProps {
  children: ReactNode;
  className?: string;
}

/**
 * PageTitle - Main page heading (h1)
 * Uses Playfair Display serif font
 */
export function PageTitle({ children, className }: TypographyProps) {
  return (
    <h1 className={cn('font-serif text-2xl font-semibold tracking-tight text-foreground', className)}>
      {children}
    </h1>
  );
}

/**
 * SectionTitle - Major section heading with serif font (h2)
 * Used for "Extract", "Review & Edit" - slightly smaller than PageTitle
 */
export function SectionTitle({ children, className }: TypographyProps) {
  return (
    <h2 className={cn('font-serif text-xl font-semibold tracking-tight text-foreground', className)}>
      {children}
    </h2>
  );
}

/**
 * SectionHeader - Major section divider (h2)
 * Used for top-level sections like "Order Information"
 */
export function SectionHeader({ children, className }: TypographyProps) {
  return (
    <h2 className={cn('font-sans text-lg font-semibold text-foreground', className)}>
      {children}
    </h2>
  );
}

/**
 * CardTitle - Card or panel title (h3)
 * Used inside cards, modals, panels
 */
export function CardTitle({ children, className }: TypographyProps) {
  return (
    <h3 className={cn('font-sans text-base font-semibold text-foreground', className)}>
      {children}
    </h3>
  );
}

/**
 * SubSection - Small section label (h4)
 * Used for grouping form fields like "Input Method", "Document Type"
 */
export function SubSection({ children, className }: TypographyProps) {
  return (
    <h4 className={cn('font-sans text-xs font-medium text-muted-foreground uppercase tracking-wide', className)}>
      {children}
    </h4>
  );
}

/**
 * FieldLabel - Form field label
 * Consistent styling for all form labels
 */
export function FieldLabel({ children, className }: TypographyProps) {
  return (
    <span className={cn('text-sm font-medium text-muted-foreground', className)}>
      {children}
    </span>
  );
}
