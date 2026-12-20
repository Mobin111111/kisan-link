import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Star, LogOut, Wheat } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useFarmer } from '../../context/FarmerContext'
import { useAuth } from '../../context/AuthContext'
import { updateProfileApi } from '../../lib/api'

export default function FarmerProfile() {
  const { user, token, logout, refreshUser } = useAuth()
  const { transactions } = useFarmer()
  const navigate = useNavigate()

  const [name, setName] = useState(user?.name ?? '')
  const [phone] = useState(user?.phone ?? '')
  const [location, setLocation] = useState(user?.location ?? '')
  const [primaryCrop, setPrimaryCrop] = useState('Soybean')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const completedTransactions = transactions.filter(
    (t) => t.stage === 'completed'
  ).length

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      setSaving(true)
      setFeedback(null)
      await updateProfileApi(token, { name: name.trim(), location: location.trim() })
      await refreshUser()
      setFeedback({ type: 'success', text: 'Profile saved!' })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update profile',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <AppLayout role="farmer">
      <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/farmer"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-agri-100 flex items-center justify-center">
            <Wheat className="w-6 h-6 text-agri-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              {user?.name ?? 'Farmer Profile'}
            </h1>
            <p className="text-xs text-neutral-500">
              Manage your account details
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-white border border-neutral-200 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Star className="w-4 h-4 text-accent-400 fill-accent-400" />
              <span className="text-xl font-bold text-neutral-900">
                {user?.rating ?? 0}
              </span>
            </div>
            <p className="text-xs text-neutral-500">Your Rating</p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-4 text-center">
            <p className="text-xl font-bold text-neutral-900">
              {completedTransactions}
            </p>
            <p className="text-xs text-neutral-500">Completed Sales</p>
          </div>
        </div>

        {/* Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-neutral-900">
            Edit Information
          </h2>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Phone (login ID)
            </label>
            <input
              type="tel"
              value={phone}
              disabled
              className="w-full px-3 py-2.5 text-sm border border-neutral-200 rounded-lg bg-neutral-100 text-neutral-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Primary Crop
            </label>
            <select
              value={primaryCrop}
              onChange={(e) => setPrimaryCrop(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
            >
              {['Soybean', 'Wheat', 'Chickpea', 'Corn', 'Cotton', 'Mustard'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-sm border ${
                feedback.type === 'success'
                  ? 'bg-agri-50 border-agri-200 text-agri-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            className="w-full"
          >
            Save Changes
          </Button>
        </form>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full mt-6 flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </AppLayout>
  )
}
