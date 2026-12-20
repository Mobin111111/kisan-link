import { Search, Handshake, Banknote, Truck } from 'lucide-react'

const steps = [
  {
    icon: Search,
    title: 'List or Post',
    description: 'Farmers list their crops. Buyers post what they need. Simple, fast, no middlemen.',
  },
  {
    icon: Handshake,
    title: 'Get Matched',
    description: 'Our engine finds the best matches based on price, distance, quantity, and grade.',
  },
  {
    icon: Banknote,
    title: 'Compare Net Revenue',
    description: 'See real earnings after transport costs — not just headline prices.',
  },
  {
    icon: Truck,
    title: 'Deal & Deliver',
    description: 'Send offers, negotiate, close the deal, and track the transaction.',
  },
]

export default function HowItWorks() {
  return (
    <section className="py-16 px-6 md:px-16 lg:px-24 bg-white">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 text-center mb-3">
          How It Works
        </h2>
        <p className="text-neutral-500 text-center mb-12 max-w-lg mx-auto">
          Four simple steps from listing to delivery — designed for farmers and buyers who want fair deals.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={step.title} className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-agri-50 border border-agri-200 flex items-center justify-center mb-4">
                <step.icon className="w-6 h-6 text-agri-600" />
              </div>
              <span className="text-xs font-semibold text-agri-500 uppercase tracking-wider mb-1">
                Step {index + 1}
              </span>
              <h3 className="text-base font-semibold text-neutral-900 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
