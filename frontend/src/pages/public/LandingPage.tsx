import { Link } from 'react-router-dom'
import AppLayout from '../../components/AppLayout'
import Hero from '../../components/Hero'
import HowItWorks from '../../components/HowItWorks'
import Button from '../../components/Button'

export default function LandingPage() {
  return (
    <AppLayout role="public">
      <Hero
        ctaText="Get Started Free"
        ctaHref="/get-started"
        secondaryText="See How It Works"
        secondaryHref="/#how-it-works"
      />

      <div id="how-it-works">
        <HowItWorks />
      </div>

      <section className="py-16 px-6 md:px-16 lg:px-24 bg-agri-50">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-4">
            Ready to Find the Best Deal?
          </h2>
          <p className="text-neutral-500 mb-8 max-w-lg mx-auto">
            Whether you are a farmer looking to sell or a buyer looking to source — Kisan Link puts you in control.
          </p>
          <Link to="/get-started">
            <Button variant="primary" size="lg">
              Choose Your Role
            </Button>
          </Link>
        </div>
      </section>
    </AppLayout>
  )
}
