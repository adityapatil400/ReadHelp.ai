import { BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface BrandLogoProps {
  collapsed?: boolean
  className?: string
  size?: 'sm' | 'md' | 'lg'
  dark?: boolean
}

export function BrandLogo({
  collapsed = false,
  className,
  size = 'md',
  dark = false,
}: BrandLogoProps) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg'

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'flex items-center justify-center bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500/20',
          iconBox
        )}
      >
        <BookOpen className={iconSize} />
      </div>
      {!collapsed && (
        <span
          className={cn(
            'font-bold tracking-tight',
            dark ? 'text-white' : 'text-slate-900',
            textSize
          )}
        >
          ReadHelp<span className={dark ? 'text-indigo-400' : 'text-indigo-600'}>.ai</span>
        </span>
      )}
    </div>
  )
}
