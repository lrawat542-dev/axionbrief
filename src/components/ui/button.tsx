import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:translate-y-[1px] active:scale-[0.98] motion-reduce:active:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ax-canvas)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-b from-indigo-500 via-indigo-600 to-indigo-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_2px_6px_rgba(79,70,229,0.32),0_10px_20px_-8px_rgba(79,70,229,0.45)] hover:brightness-105',
        dark:
          'bg-gradient-to-b from-slate-800 to-slate-950 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_2px_6px_rgba(15,23,42,0.28),0_8px_18px_-8px_rgba(15,23,42,0.45)] hover:from-slate-700 hover:to-slate-900 dark:from-white dark:to-slate-100 dark:text-slate-950 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_10px_rgba(0,0,0,0.45)] dark:hover:from-white dark:hover:to-slate-200',
        outline:
          'border border-[var(--ax-border)] bg-white/80 backdrop-blur-md text-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.05)] hover:bg-white hover:border-[var(--ax-border-strong)] dark:bg-zinc-900/75 dark:text-zinc-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:bg-zinc-800/90',
        subtle:
          'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25',
        ghost:
          'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
        player:
          'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white dark:border-slate-600 dark:bg-slate-700/80 dark:hover:bg-slate-600',
        link: 'text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-10 px-5',
        pill: 'h-9 rounded-full px-4',
        'pill-sm': 'h-8 rounded-full px-3.5 text-xs',
        icon: 'h-9 w-9 p-0',
        'icon-sm': 'h-8 w-8 p-0 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
