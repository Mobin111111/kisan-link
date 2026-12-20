import { Link } from 'react-router-dom'
import { Wheat, ShoppingBag } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'

const roles = [
  {
    value: 'farmer' as const,
    label: "I'm a Farmer",
    description: 'List your crops, compare buyer prices, and find the best place to sell.',
    icon: Wheat,
    color: 'bg-agri-50 border-agri-200 hover:border-agri-400 hover:bg-agri-100',
    iconColor: 'text-agri-600',
  },
  {
    value: 'buyer' as const,
    label: "I'm a Buyer",
    description: 'Post requirements, get matched with farmers, and source quality crops.',
    icon: ShoppingBag,
    color: 'bg-accent-50 border-accent-200 hover:border-accent-400 hover:bg-accent-100',
    iconColor: 'text-accent-600',
  },
]

export default function RoleSelection() {
  return (
    <AppLayout role="public">
      <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-6 py-16">
        <div className="text-center mb-10">
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-3">
            Welcome to Kisan Link
          </h1>
          <p className="text-neutral-500 max-w-md mx-auto">
            Choose how you want to use the platform. This helps us tailor your experience.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl">
          {roles.map((role) => (
            <Link
              key={role.value}
              to={`/signup?role=${role.value}`}
              className="no-underline"
            >
              <div
                className={`border-2 rounded-xl p-8 flex flex-col items-center text-center transition-all cursor-pointer ${role.color}`}
              >
                <div className="w-16 h-16 rounded-full bg-white border border-neutral-100 flex items-center justify-center mb-5">
                  <role.icon className={`w-8 h-8 ${role.iconColor}`} />
                </div>
                <h2 className="text-xl font-semibold text-neutral-900 mb-2">
                  {role.label}
                </h2>
                <p className="text-sm text-neutral-500 mb-6 leading-relaxed">
                  {role.description}
                </p>
                <Button variant="primary" size="md" className="w-full">
                  Continue as {role.value === 'farmer' ? 'Farmer' : 'Buyer'}
                </Button>
              </div>
            </Link>
          ))}
        </div>

        <p className="text-sm text-neutral-400 mt-8">
          Already have an account?{' '}
          <Link to="/login" className="text-agri-600 font-medium hover:text-agri-700">
            Log in
          </Link>
        </p>
      </div>
    </AppLayout>
  )
}
