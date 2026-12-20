import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { User, Phone, MapPin, Wheat, Building } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { signup as apiSignup } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

type UserRole = 'farmer' | 'buyer'

interface FormErrors {
  name?: string
  phone?: string
  password?: string
  location?: string
  crop?: string
  businessName?: string
  submit?: string
}

const CROP_OPTIONS = [
  'Wheat',
  'Rice',
  'Soybean',
  'Corn (Maize)',
  'Cotton',
  'Sugarcane',
  'Pulses (Dal)',
  'Mustard',
  'Other',
]

function validateName(name: string): string | undefined {
  if (!name.trim()) return 'Name is required'
  if (name.trim().length < 2) return 'Name must be at least 2 characters'
  return undefined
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

function validateLocation(location: string): string | undefined {
  if (!location.trim()) return 'Location is required'
  return undefined
}

function validateCrop(crop: string): string | undefined {
  if (!crop) return 'Please select a primary crop'
  return undefined
}

function validateBusinessName(name: string): string | undefined {
  if (!name.trim()) return 'Business name is required'
  return undefined
}

export default function SignupPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const role: UserRole = searchParams.get('role') === 'buyer' ? 'buyer' : 'farmer'

  const { login: authLogin } = useAuth()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [location, setLocation] = useState('')
  const [crop, setCrop] = useState('')
  const [customCrop, setCustomCrop] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const newErrors: FormErrors = {
      name: validateName(name),
      phone: validatePhone(phone),
      password: validatePassword(password),
      location: validateLocation(location),
    }

    if (role === 'farmer') {
      newErrors.crop = validateCrop(crop)
      if (crop === 'Other' && !customCrop.trim()) {
        newErrors.crop = 'Please enter your crop name'
      }
    } else {
      newErrors.businessName = validateBusinessName(businessName)
    }

    const hasErrors = Object.values(newErrors).some(Boolean)
    if (hasErrors) {
      setErrors(newErrors)
      return
    }

    setErrors({})
    setSubmitting(true)

    const payload = {
      name: name.trim(),
      phone: phone.replace(/[\s\-()]/g, ''),
      password: password,
      location: location.trim(),
      role,
    }

    try {
      const res = await apiSignup(payload)
      authLogin(res.token, res.user)
      navigate(role === 'farmer' ? '/farmer' : '/buyer')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Signup failed. Please try again.'
      setErrors({ submit: msg })
      setSubmitting(false)
    }
  }

  return (
    <AppLayout role="public">
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 bg-agri-50 text-agri-700 border border-agri-200">
              {role === 'farmer' ? 'Farmer' : 'Buyer'} Account
            </span>
            <h1 className="text-2xl font-bold text-neutral-900 mb-2">
              Create Your Account
            </h1>
            <p className="text-sm text-neutral-500">
              {role === 'farmer'
                ? 'Tell us about yourself and your farm to get started.'
                : 'Tell us about your business to start sourcing crops.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-xl p-6 md:p-8 space-y-5">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="name"
                  type="text"
                  placeholder={role === 'farmer' ? 'e.g. Ramesh Kumar' : 'e.g. Priya Traders'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                    errors.name ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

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
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full px-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                    errors.password ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Location / State
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="location"
                  type="text"
                  placeholder="e.g. Sehore, Madhya Pradesh"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                    errors.location ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {errors.location && <p className="text-xs text-red-500 mt-1">{errors.location}</p>}
            </div>

            {role === 'farmer' ? (
              <div>
                <label htmlFor="crop" className="block text-sm font-medium text-neutral-700 mb-1.5">
                  Primary Crop
                </label>
                <div className="relative">
                  <Wheat className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <select
                    id="crop"
                    value={crop}
                    onChange={(e) => setCrop(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors appearance-none ${
                      errors.crop ? 'border-red-400' : 'border-neutral-300'
                    } ${!crop ? 'text-neutral-400' : ''}`}
                  >
                    <option value="" disabled>
                      Select your main crop
                    </option>
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {crop === 'Other' && (
                  <div className="relative mt-3">
                    <Wheat className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      id="customCrop"
                      type="text"
                      placeholder="Enter your crop name"
                      value={customCrop}
                      onChange={(e) => setCustomCrop(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                        errors.crop ? 'border-red-400' : 'border-neutral-300'
                      }`}
                    />
                  </div>
                )}
                {errors.crop && <p className="text-xs text-red-500 mt-1">{errors.crop}</p>}
              </div>
            ) : (
              <div>
                <label htmlFor="businessName" className="block text-sm font-medium text-neutral-700 mb-1.5">
                  Business / Trader Name
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <input
                    id="businessName"
                    type="text"
                    placeholder="e.g. Sharma & Sons Traders"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
                      errors.businessName ? 'border-red-400' : 'border-neutral-300'
                    }`}
                  />
                </div>
                {errors.businessName && <p className="text-xs text-red-500 mt-1">{errors.businessName}</p>}
              </div>
            )}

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
              Create Account
            </Button>
          </form>

          <p className="text-sm text-neutral-500 text-center mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-agri-600 font-medium hover:text-agri-700">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </AppLayout>
  )
}
