import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
))
Input.displayName = 'Input'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'indigo' | 'purple' | 'amber' | 'emerald'
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const styles: Record<string, string> = {
    default: 'bg-slate-900 text-white',
    secondary: 'bg-slate-100 text-slate-700',
    outline: 'border border-slate-200 bg-white text-slate-700',
    indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-200/70',
    purple: 'bg-purple-50 text-purple-700 border border-purple-200/70',
    amber: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        styles[variant],
        className
      )}
      {...props}
    />
  )
}
