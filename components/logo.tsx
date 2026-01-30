'use client'

import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showText?: boolean
}

const sizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-14 w-14'
}

const textSizeClasses = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl'
}

export function Logo({ className, size = 'md', showText = true }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {/* Dark logo for light mode, light logo for dark mode */}
      <img
        src="/logo-dark.png"
        alt="Orderly"
        className={cn(sizeClasses[size], 'dark:hidden')}
      />
      <img
        src="/logo-light.png"
        alt="Orderly"
        className={cn(sizeClasses[size], 'hidden dark:block')}
      />
      {showText && (
        <span className={cn('font-bold tracking-tight', textSizeClasses[size])}>
          ORDERLY
        </span>
      )}
    </div>
  )
}
