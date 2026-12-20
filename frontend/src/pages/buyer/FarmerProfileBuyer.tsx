import { useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  Star,
  Send,
  Wheat,
  ShieldCheck,
  Truck,
  Check,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useBuyer } from '../../context/BuyerContext'

export default function FarmerProfileBuyer() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const reqId = searchParams.get('req') ?? ''
  const { requirements, matchedFarmers, sendOffer } = useBuyer()

  const farmer = matchedFarmers.find((f) => f.listingId === id)

  const [showOfferForm, setShowOfferForm] = useState(false)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [offerError, setOfferError] = useState<string | null>(null)

  if (!farmer) {
    return (
      <AppLayout role="buyer">
        <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
          <Link
            to="/buyer/matching-farmers"
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <ShieldCheck className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm">Farmer not found.</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  const handleSendOffer = async () => {
    if (!offerPrice || !offerQty) return
    const req = requirements.find((r) => r.id === reqId) ?? requirements[0]
    if (!req) {
      setOfferError('Please post a requirement first before sending an offer.')
      return
    }
    try {
      setSending(true)
      setOfferError(null)
      await sendOffer(req.id, farmer.listingId, Number(offerPrice), Number(offerQty))
      setSubmitted(true)
      setShowOfferForm(false)
    } catch (err) {
      setOfferError(err instanceof Error ? err.message : 'Failed to send offer')
    } finally {
      setSending(false)
    }
  }

  const matchScore = Math.round((farmer.matchScore || 0) * 100)

  return (
    <AppLayout role="buyer">
      <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to={
            reqId
              ? `/buyer/matching-farmers?req=${reqId}`
              : '/buyer/matching-farmers'
          }
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        {/* Profile Header */}
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden mb-4">
          <div className="bg-agri-50 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-agri-200 flex items-center justify-center">
                <span className="text-xl font-bold text-agri-700">
                  {(farmer.farmerName || 'F').charAt(0)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-neutral-900">
                    {farmer.farmerName}
                  </h1>
                </div>
                <p className="text-sm text-neutral-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {farmer.distanceKm} km away
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-4 space-y-3">
            <div className="bg-agri-50 rounded-lg px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-agri-700 font-medium">
                Match Score
              </span>
              <span className="text-lg font-bold text-agri-700">
                {matchScore}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-accent-400" />
                <span className="text-neutral-600">Rating:</span>
                <span className="font-medium text-neutral-900">
                  {farmer.farmerRating}★
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-neutral-400" />
                <span className="text-neutral-600">Distance:</span>
                <span className="font-medium text-neutral-900">
                  {farmer.distanceKm} km
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Listing Card */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Wheat className="w-5 h-5 text-agri-600" />
            <h2 className="font-semibold text-neutral-900">
              {farmer.crop} — Grade {farmer.grade}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-neutral-400">Quantity</p>
              <p className="font-medium text-neutral-900">
                {farmer.quantityAvailable} Quintals
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Grade</p>
              <p className="font-medium text-neutral-900">{farmer.grade}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Asking Price</p>
              <p className="font-medium text-neutral-900">
                ₹{farmer.askingPricePerQ.toLocaleString()}/Q
              </p>
            </div>
          </div>
        </div>

        {/* Send Offer */}
        {submitted ? (
          <div className="bg-agri-50 border border-agri-200 rounded-xl p-4 text-center">
            <Check className="w-8 h-8 text-agri-600 mx-auto mb-2" />
            <p className="font-medium text-agri-700">
              Offer sent successfully!
            </p>
            <p className="text-sm text-neutral-500 mt-1">
              Check your offers for updates.
            </p>
            <Link to="/buyer/offers" className="no-underline mt-3 inline-block">
              <Button variant="primary" size="sm">
                View Offers
              </Button>
            </Link>
          </div>
        ) : showOfferForm ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
            <h3 className="font-semibold text-neutral-900">Send Offer</h3>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Price per quintal (₹)
              </label>
              <input
                type="number"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder={String(farmer.askingPricePerQ)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Quantity (quintals)
              </label>
              <input
                type="number"
                value={offerQty}
                onChange={(e) => setOfferQty(e.target.value)}
                placeholder={String(
                  Math.min(farmer.quantityAvailable, 30)
                )}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
              />
            </div>
            {offerError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {offerError}
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOfferForm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={sending}
                onClick={handleSendOffer}
                disabled={!offerPrice || !offerQty}
                className="flex-1"
              >
                <Send className="w-3.5 h-3.5 mr-1" /> Send Offer
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="primary"
            size="lg"
            onClick={() => setShowOfferForm(true)}
            className="w-full"
          >
            <Send className="w-4 h-4 mr-1.5" /> Send Offer
          </Button>
        )}
      </div>
    </AppLayout>
  )
}
