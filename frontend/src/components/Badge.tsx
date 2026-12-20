import type { ReactNode } from 'react'
import { Check, Trophy } from 'lucide-react'

type BadgeVariant = 'verified' | 'bestMatch'

interface BadgeProps {
  variant: BadgeVariant
  children?: ReactNode
}

const variantConfig: Record<
  BadgeVariant,
  { bg: string; text: string; icon: ReactNode; label: string }
> = {
  verified: {
    bg: 'bg-agri-100',
    text: 'text-agri-700',
    icon: <Check className="w-3 h-3" strokeWidth={3} />,
    label: 'Verified',
  },
  bestMatch: {
    bg: 'bg-accent-100',
    text: 'text-accent-700',
    icon: <Trophy className="w-3 h-3" />,
    label: 'Best Match',
  },
}

export default function Badge({ variant, children }: BadgeProps) {
  const config = variantConfig[variant]

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}
    >
      {config.icon}
      {children ?? config.label}
    </span>
  )
}
