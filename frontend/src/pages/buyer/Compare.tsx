import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRightLeft, Send, X } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useBuyer } from '../../context/BuyerContext'

export default function Compare() {
  const {
    compareList,
    toggleCompare,
    sendOffer,
    requirements,
    matchedFarmers,
    activeRequirementId,
  } = useBuyer()
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [sendingOffer, setSendingOffer] = useState(false)
  const [offerFeedback, setOfferFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const farmers = compareList
    .map((id) => matchedFarmers.find((m) => m.listingId === id))
    .filter(Boolean) as NonNullable<(typeof matchedFarmers)[number]>[]

  const handleSendOffer = async () => {
    if (!selectedFarmerId || !offerPrice || !offerQty) return
    const req =
      requirements.find((r) => r.id === activeRequirementId) ?? requirements[0]
    if (!req) {
      setOfferFeedback({ type: 'error', text: 'No active requirement found.' })
      return
    }
    try {
      setSendingOffer(true)
      setOfferFeedback(null)
      await sendOffer(
        req.id,
        selectedFarmerId,
        Number(offerPrice),
        Number(offerQty)
      )
      setShowOfferModal(false)
      setSelectedFarmerId(null)
      setOfferPrice('')
      setOfferQty('')
      setOfferFeedback({
        type: 'success',
        text: 'Offer sent! Track it under Offers Sent.',
      })
    } catch (err) {
      setOfferFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to send offer',
      })
    } finally {
      setSendingOffer(false)
    }
  }

  return (
    <AppLayout role="buyer">
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/buyer/matching-farmers"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Matches
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <ArrowRightLeft className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">Compare</h1>
            <p className="text-xs text-neutral-500">
              Side-by-side comparison of up to 3 farmers
            </p>
          </div>
        </div>

        {offerFeedback && (
          <div
            className={`mb-4 p-3 rounded-lg border text-sm flex items-center justify-between ${
              offerFeedback.type === 'success'
                ? 'bg-agri-50 border-agri-200 text-agri-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{offerFeedback.text}</span>
            {offerFeedback.type === 'success' && (
              <Link
                to="/buyer/offers"
                className="font-semibold text-agri-700 underline ml-3 shrink-0"
              >
                View Offers
              </Link>
            )}
          </div>
        )}

        {farmers.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <ArrowRightLeft className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm mb-3">
              No farmers selected for comparison. Go to Matched Farmers and
              select up to 3 farmers to compare.
            </p>
            <Link to="/buyer/matching-farmers" className="no-underline">
              <Button variant="primary" size="sm">
                Find Farmers
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Comparison Table */}
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              {/* Header row */}
              <div
                className={`grid gap-px bg-neutral-200 ${
                  farmers.length === 1
                    ? 'grid-cols-2'
                    : farmers.length === 2
                      ? 'grid-cols-3'
                      : 'grid-cols-4'
                }`}
              >
                <div className="bg-neutral-50 p-3 text-xs font-medium text-neutral-500">
                  Attribute
                </div>
                {farmers.map((f) => (
                  <div key={f.listingId} className="bg-neutral-50 p-3 relative">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-neutral-900 text-sm">
                          {f.farmerName}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleCompare(f.listingId)}
                        className="text-neutral-400 hover:text-red-500 bg-transparent border-none cursor-pointer p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Data rows */}
              {[
                {
                  label: 'Price/Q',
                  render: (f: typeof farmers[number]) => `₹${f.askingPricePerQ.toLocaleString()}`,
                },
                {
                  label: 'Quantity',
                  render: (f: typeof farmers[number]) => `${f.quantityAvailable} Quintals`,
                },
                { label: 'Grade', render: (f: typeof farmers[number]) => f.grade },
                {
                  label: 'Distance',
                  render: (f: typeof farmers[number]) => `${f.distanceKm} km`,
                },
                {
                  label: 'Reliability',
                  render: (f: typeof farmers[number]) => `${f.farmerRating}★`,
                },
                {
                  label: 'Match Score',
                  render: (f: typeof farmers[number]) => `${Math.round(f.matchScore * 100)}%`,
                },
              ].map((row, i) => (
                <div
                  key={row.label}
                  className={`grid gap-px bg-neutral-200 ${
                    farmers.length === 1
                      ? 'grid-cols-2'
                      : farmers.length === 2
                        ? 'grid-cols-3'
                        : 'grid-cols-4'
                  }`}
                >
                  <div
                    className={`p-3 text-xs font-medium text-neutral-500 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-neutral-50/50'
                    }`}
                  >
                    {row.label}
                  </div>
                  {farmers.map((f) => (
                    <div
                      key={f.listingId}
                      className={`p-3 text-sm text-neutral-900 ${
                        i % 2 === 0 ? 'bg-white' : 'bg-neutral-50/50'
                      }`}
                    >
                      {row.render(f)}
                    </div>
                  ))}
                </div>
              ))}

              {/* Action row */}
              <div
                className={`grid gap-px bg-neutral-200 ${
                  farmers.length === 1
                    ? 'grid-cols-2'
                    : farmers.length === 2
                      ? 'grid-cols-3'
                      : 'grid-cols-4'
                }`}
              >
                <div className="bg-neutral-50 p-3 text-xs font-medium text-neutral-500">
                  Action
                </div>
                {farmers.map((f) => (
                  <div key={f.listingId} className="bg-white p-3">
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setSelectedFarmerId(f.listingId)
                        setOfferPrice(String(f.askingPricePerQ))
                        setOfferQty(String(Math.min(f.quantityAvailable, 30)))
                        setShowOfferModal(true)
                      }}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" /> Send Offer
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-neutral-400 mt-3 text-center">
              {farmers.length}/3 farmers selected &middot; Select up to 3 from{' '}
              <Link
                to="/buyer/matching-farmers"
                className="text-agri-600 no-underline"
              >
                Matched Farmers
              </Link>
            </p>
          </>
        )}

        {/* Offer Modal */}
        {showOfferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-xl p-5 w-full max-w-sm shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <Send className="w-5 h-5 text-agri-600" />
                <h3 className="text-lg font-semibold text-neutral-900">
                  Send Offer
                </h3>
              </div>
              <label className="block text-sm text-neutral-600 mb-1.5">
                Price per quintal (₹)
              </label>
              <input
                type="number"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 mb-3"
              />
              <label className="block text-sm text-neutral-600 mb-1.5">
                Quantity (quintals)
              </label>
              <input
                type="number"
                value={offerQty}
                onChange={(e) => setOfferQty(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 mb-4"
              />
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={sendingOffer}
                  onClick={handleSendOffer}
                  disabled={!offerPrice || !offerQty}
                  className="flex-1"
                >
                  Send Offer
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
