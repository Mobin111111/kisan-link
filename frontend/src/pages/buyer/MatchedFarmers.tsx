import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Users,
  MapPin,
  Star,
  Check,
  Loader2,
  Send,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { useBuyer } from '../../context/BuyerContext'

export default function MatchedFarmers() {
  const [searchParams] = useSearchParams()
  const reqId = searchParams.get('req') ?? ''
  const {
    requirements,
    matchedFarmers,
    isLoadingMatches,
    loadMatchedFarmers,
    compareList,
    toggleCompare,
    sendOffer,
  } = useBuyer()

  const selectedReqId = reqId || requirements[0]?.id || ''
  const requirement = requirements.find((r) => r.id === selectedReqId)

  const [offerListingId, setOfferListingId] = useState<string | null>(null)
  const [offerFarmerName, setOfferFarmerName] = useState('')
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [sendingOffer, setSendingOffer] = useState(false)
  const [offerFeedback, setOfferFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    if (selectedReqId) {
      loadMatchedFarmers(selectedReqId)
    }
  }, [selectedReqId, loadMatchedFarmers])

  const handleSendOffer = async () => {
    if (!requirement || !offerListingId || !offerPrice || !offerQty) return
    try {
      setSendingOffer(true)
      setOfferFeedback(null)
      await sendOffer(
        requirement.id,
        offerListingId,
        Number(offerPrice),
        Number(offerQty)
      )
      setOfferListingId(null)
      setOfferFeedback({
        type: 'success',
        text: `Offer sent to ${offerFarmerName}! View it in Offers Sent.`,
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

  if (!requirement) {
    return (
      <AppLayout role="buyer">
        <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6">
          <Link
            to="/buyer"
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
          >
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </Link>
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Users className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm mb-3">
              No requirement selected. Post a requirement to see matched farmers.
            </p>
            <Link to="/buyer/requirement" className="no-underline">
              <Button variant="primary" size="sm">
                Post Requirement
              </Button>
            </Link>
          </div>
        </div>
      </AppLayout>
    )
  }

  const scores = matchedFarmers.map((m) => ({
    listingId: m.listingId,
    farmerName: m.farmerName,
    farmerRating: m.farmerRating,
    farmerLocation: m.farmerLocation || m.location,
    crop: m.crop,
    grade: m.grade,
    quantityAvailable: m.quantityAvailable,
    askingPricePerQ: m.askingPricePerQ,
    distanceKm: m.distanceKm,
    totalScore: Math.round(m.matchScore * 100),
    scoreFactors: m.scoreFactors,
  }))

  return (
    <AppLayout role="buyer">
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/buyer"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              Matched Farmers
            </h1>
            <p className="text-sm text-neutral-500 mt-0.5">
              {requirement.cropName} &middot; {requirement.minQuantity}Q min
              &middot; Grade {requirement.targetGrade} &middot; Max ₹
              {requirement.maxBudgetPerQ.toLocaleString()}/Q
            </p>
          </div>
          {compareList.length >= 2 && (
            <Link to="/buyer/compare" className="no-underline">
              <Button variant="primary" size="sm">
                Compare ({compareList.length})
              </Button>
            </Link>
          )}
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

        {isLoadingMatches ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-neutral-500 text-sm">
              Finding best matching farmers...
            </p>
          </div>
        ) : scores.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Users className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm">
              No farmers match this requirement right now. Try adjusting your
              criteria.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {scores.map((score, idx: number) => {
              const isTop = idx === 0
              const isSelected = compareList.includes(score.listingId)

              return (
                <div
                  key={score.listingId}
                  className={`bg-white border rounded-xl p-4 transition-colors ${
                    isTop
                      ? 'border-accent-300 bg-accent-50/30'
                      : isSelected
                        ? 'border-agri-300 bg-agri-50/30'
                        : 'border-neutral-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isTop && <Badge variant="bestMatch" />}
                      <Link
                        to={`/buyer/farmer/${score.listingId}?req=${requirement.id}`}
                        className="font-semibold text-neutral-900 hover:text-agri-600 no-underline"
                      >
                        {score.farmerName}
                      </Link>
                      <span className="text-sm font-bold text-agri-700">
                        {score.totalScore}% match
                      </span>
                    </div>
                    <span className="text-xs text-neutral-400">#{idx + 1}</span>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-neutral-500 mb-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {score.distanceKm}km away
                      {score.farmerLocation ? ` · ${score.farmerLocation}` : ''}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" />
                      {score.farmerRating}
                    </span>
                  </div>

                  {/* Score breakdown */}
                  {score.scoreFactors && (
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-center mb-3">
                      {[
                        {
                          label: 'Price',
                          value: Math.round(score.scoreFactors.price * 100),
                        },
                        {
                          label: 'Distance',
                          value: Math.round(score.scoreFactors.distance * 100),
                        },
                        {
                          label: 'Quantity',
                          value: Math.round(score.scoreFactors.quantity * 100),
                        },
                        {
                          label: 'Grade',
                          value: Math.round(score.scoreFactors.quality * 100),
                        },
                        {
                          label: 'Logistics',
                          value: Math.round(score.scoreFactors.logistics * 100),
                        },
                        {
                          label: 'Reliability',
                          value: Math.round(
                            score.scoreFactors.reliability * 100
                          ),
                        },
                      ].map((item) => (
                        <div key={item.label}>
                          <p className="text-[10px] text-neutral-400 mb-0.5">
                            {item.label}
                          </p>
                          <p
                            className={`text-xs font-semibold ${
                              item.value >= 80
                                ? 'text-agri-600'
                                : item.value >= 50
                                  ? 'text-neutral-700'
                                  : 'text-red-500'
                            }`}
                          >
                            {item.value}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-3 text-sm text-neutral-600">
                      <span>₹{score.askingPricePerQ.toLocaleString()}/Q</span>
                      <span>{score.quantityAvailable}Q</span>
                      <span>Grade {score.grade}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleCompare(score.listingId)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-agri-600 text-white border-agri-600'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        {isSelected ? (
                          <span className="flex items-center gap-1">
                            <Check className="w-3 h-3" /> Selected
                          </span>
                        ) : (
                          'Compare'
                        )}
                      </button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setOfferListingId(score.listingId)
                          setOfferFarmerName(score.farmerName)
                          setOfferPrice(String(score.askingPricePerQ))
                          setOfferQty(
                            String(
                              Math.min(
                                score.quantityAvailable,
                                requirement.minQuantity
                              )
                            )
                          )
                          setOfferFeedback(null)
                        }}
                      >
                        <Send className="w-3.5 h-3.5 mr-1" /> Send Offer
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Send Offer Modal */}
        {offerListingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-xl p-5 w-full max-w-sm shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <Send className="w-5 h-5 text-agri-600" />
                <h3 className="text-lg font-semibold text-neutral-900">
                  Send Offer to {offerFarmerName}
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
                  onClick={() => setOfferListingId(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={sendingOffer}
                  onClick={handleSendOffer}
                  disabled={!offerPrice || !offerQty || Number(offerPrice) <= 0 || Number(offerQty) <= 0}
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
