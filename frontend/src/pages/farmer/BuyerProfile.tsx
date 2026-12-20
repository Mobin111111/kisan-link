import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, MapPin, Star, Clock, Shield, Loader2 } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { useAuth } from '../../context/AuthContext'
import {
  fetchPublicUserProfile,
  type PublicUserProfileResponse,
} from '../../lib/api'

export default function BuyerProfile() {
  const { id } = useParams<{ id: string }>()
  const { token } = useAuth()
  const [buyer, setBuyer] = useState<PublicUserProfileResponse['user'] | null>(
    null
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      if (!id || !token) {
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        setError(null)
        const res = await fetchPublicUserProfile(token, id)
        setBuyer(res.user)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Buyer not found')
        setBuyer(null)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, token])

  if (loading) {
    return (
      <AppLayout role="farmer">
        <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-neutral-500 text-sm">Loading buyer profile...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  if (!buyer) {
    return (
      <AppLayout role="farmer">
        <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
          <Link
            to="/farmer/offers"
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Offers
          </Link>
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Shield className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm">
              {error ?? 'Buyer not found.'}
            </p>
          </div>
        </div>
      </AppLayout>
    )
  }

  const reliability = Math.min(100, Math.round(buyer.rating * 20))

  return (
    <AppLayout role="farmer">
      <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/farmer/offers"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Offers
        </Link>

        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="bg-agri-50 px-5 py-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-agri-200 flex items-center justify-center">
                <span className="text-lg font-bold text-agri-700">
                  {buyer.name.charAt(0)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-neutral-900">
                    {buyer.name}
                  </h1>
                  {buyer.isVerified && <Badge variant="verified" />}
                </div>
                <p className="text-sm text-neutral-500 capitalize">
                  {buyer.role}
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-neutral-400" />
                <div>
                  <p className="text-xs text-neutral-400">Location</p>
                  <p className="text-sm font-medium text-neutral-900">
                    {buyer.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-neutral-400" />
                <div>
                  <p className="text-xs text-neutral-400">Rating</p>
                  <p className="text-sm font-medium text-neutral-900">
                    {buyer.rating} / 5.0
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-neutral-400" />
                <div>
                  <p className="text-xs text-neutral-400">Reliability</p>
                  <p className="text-sm font-medium text-neutral-900">
                    {reliability}%
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-neutral-400" />
                <div>
                  <p className="text-xs text-neutral-400">Past Transactions</p>
                  <p className="text-sm font-medium text-neutral-900">
                    {buyer.totalTransactions}
                  </p>
                </div>
              </div>
            </div>

            {buyer.requirements.length > 0 && (
              <div className="border-t border-neutral-100 pt-4">
                <p className="text-xs text-neutral-400 mb-2">
                  Active Requirements
                </p>
                <div className="space-y-2">
                  {buyer.requirements.map((req) => (
                    <div
                      key={req.id}
                      className="bg-neutral-50 rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-neutral-800">
                        {req.cropName} (Grade {req.targetGrade}) · {req.minQuantity}Q+
                      </span>
                      <span className="font-semibold text-agri-700">
                        Max ₹{req.maxBudgetPerQ.toLocaleString()}/Q
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Link to="/farmer/offers" className="no-underline block mt-4">
              <Button variant="primary" size="md" className="w-full">
                Back to Offers
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
