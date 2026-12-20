import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Phone, Lock } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { login as apiLogin } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

interface FormErrors {
  phone?: string
  password?: string
  submit?: string
}

function validatePhone(phone: string): string | undefined {
  if (!phone.trim()) return 'Phone number is required'
  const cleaned = phone.replace(/[\s\-()]/g, '')
  if (!/^\d{10,13}$/.test(cleaned)) return 'Enter a valid phone number (10-13 digits)'
  return undefined
}

function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required'
  if (password.length < 6) return 'Password must be at least 6 characters'
  return undefined
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const { login: authLogin } = useAuth()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const phoneError = validatePhone(phone)
    const passwordError = validatePassword(password)

    if (phoneError || passwordError) {
      setErrors({ phone: phoneError, password: passwordError })
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      const res = await apiLogin({ phone, password })
      authLogin(res.token, res.user)
      if (res.user.role === 'farmer') {
        navigate('/farmer')
      } else if (res.user.role === 'admin') {
        navigate('/admin')
      } else {
        navigate('/buyer')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please try again.'
      setErrors({ submit: msg })
      setSubmitting(false)
    }
  }

  return (
    <AppLayout role="public">
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-neutral-900 mb-2">
              Log In to Kisan Link
            </h1>
            <p className="text-sm text-neutral-500">
              Enter your phone number and password to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-xl p-6 md:p-8 space-y-5">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                    errors.phone ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                    errors.password ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password}</p>
              )}
            </div>

            {errors.submit && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                {errors.submit}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              Log In
            </Button>
          </form>

          <p className="text-sm text-neutral-500 text-center mt-6">
            Don&apos;t have an account?{' '}
            <Link to="/get-started" className="text-agri-600 font-medium hover:text-agri-700">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </AppLayout>
  )
}
