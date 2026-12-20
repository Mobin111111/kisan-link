import { Link } from 'react-router-dom'
import Button from './Button'

export interface HeroProps {
  headline?: string
  subheadline?: string
  ctaText?: string
  ctaHref?: string
  secondaryText?: string
  secondaryHref?: string
}

export default function Hero({
  headline = 'Sell Your Crops at the Best Price, Directly to Buyers',
  subheadline = 'Kisan Link connects farmers with verified buyers — compare prices, choose the best place to sell, and maximize your revenue.',
  ctaText = 'Get Started Free',
  ctaHref = '/get-started',
  secondaryText,
  secondaryHref,
}: HeroProps) {
  return (
    <section className="relative w-full h-[420px] md:h-[520px] lg:h-[600px] overflow-hidden bg-agri-900">
      <img
        src="/assets/hero-farmer.jpg"
        alt="Farmer standing in a green field"
        className="absolute inset-0 w-full h-full object-cover object-center"
        onError={(e) => {
          ;(e.target as HTMLImageElement).style.display = 'none'
        }}
      />

      <div className="absolute inset-0 bg-gradient-to-t from-agri-950/90 via-agri-950/40 to-agri-950/10" />

      <div className="relative z-10 flex flex-col items-start justify-end h-full px-6 pb-14 md:px-16 lg:px-24 max-w-4xl">
        <p className="text-agri-300 text-xs md:text-sm font-semibold uppercase tracking-widest mb-3">
          Kisan Link
        </p>
        <h1 className="text-3xl md:text-5xl lg:text-[3.5rem] font-bold text-white leading-tight tracking-tight mb-4">
          {headline}
        </h1>
        <p className="text-base md:text-lg text-white/75 mb-8 max-w-xl leading-relaxed">
          {subheadline}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={ctaHref}>
            <Button variant="primary" size="lg">
              {ctaText}
            </Button>
          </Link>
          {secondaryText && secondaryHref && (
            <Link to={secondaryHref}>
              <Button variant="secondary" size="lg" className="border-white/30 text-white hover:bg-white/10">
                {secondaryText}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
