import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, TrendingUp, MapPin, Truck, ArrowUpDown, Loader2 } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { useFarmer } from '../../context/FarmerContext'
import { useAuth } from '../../context/AuthContext'
import { fetchBestPlacesToSell, type BestPlaceResult } from '../../lib/api'

export default function BestPlaceToSell() {
  const { listings, isLoadingListings } = useFarmer()
  const { token } = useAuth()
  const [searchParams] = useSearchParams()
  const [selectedListingId, setSelectedListingId] = useState(
    searchParams.get('listing') || ''
  )
  const [results, setResults] = useState<BestPlaceResult[]>([])
  const [isLoadingResults, setIsLoadingResults] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedListing = listings.find((l) => l.id === selectedListingId)

  useEffect(() => {
    async function loadResults() {
      if (!selectedListingId || !token) {
        setResults([])
        return
      }
      try {
        setIsLoadingResults(true)
        setError(null)
        const res = await fetchBestPlacesToSell(token, selectedListingId)
        setResults(res.results)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load selling options'
        // 401/403 -> clear token hint, but BestPlace is already guarded; show friendly
        if ((err as { status?: number }).status === 401) {
          setError('Session expired. Please login again.')
        } else {
          setError(msg)
        }
        setResults([])
      } finally {
        setIsLoadingResults(false)
      }
    }
    loadResults()
  }, [selectedListingId, token])

  return (
    <AppLayout role="farmer">
      <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/farmer"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-accent-50 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-accent-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              Best Place to Sell
            </h1>
            <p className="text-xs text-neutral-500">
              Compare net revenue after transport costs
            </p>
          </div>
        </div>

        {/* Listing Selector */}
        {isLoadingListings ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-neutral-500 text-sm">Loading your crops...</p>
          </div>
        ) : listings.filter((l) => l.status === 'active').length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <TrendingUp className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm mb-3">
              No active listings to compare. Add a crop first.
            </p>
            <Link to="/farmer/add-crop" className="no-underline">
              <Button variant="primary" size="sm">
                Add Crop
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Select a listing to compare
              </label>
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
              >
                <option value="">Choose a crop listing</option>
                {listings
                  .filter((l) => l.status === 'active')
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.cropName} — {l.variety} ({l.quantityQuintals}Q, Grade{' '}
                      {l.grade})
                    </option>
                  ))}
              </select>
            </div>

            {selectedListing && (
              <>
                {/* Listing Summary */}
                <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-neutral-900">
                        {selectedListing.cropName} — {selectedListing.variety}
                      </p>
                      <p className="text-sm text-neutral-500 mt-0.5">
                        {selectedListing.quantityQuintals} Quintals &middot; Grade{' '}
                        {selectedListing.grade} &middot; Asking ₹
                        {selectedListing.askingPricePerQ.toLocaleString()}/Q
                      </p>
                    </div>
                    <Badge variant="bestMatch">Active</Badge>
                  </div>
                </div>

                {/* Sort Controls - Results already sorted by backend */}
                <div className="flex items-center gap-2 mb-4">
                  <ArrowUpDown className="w-4 h-4 text-neutral-400" />
                  <span className="text-xs text-neutral-500">Ranked by Net Revenue (highest first)</span>
                </div>

                {/* Options List */}
                {isLoadingResults ? (
                  <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
                    <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
                    <p className="text-neutral-500 text-sm">Calculating net revenue for each buyer...</p>
                  </div>
                ) : error ? (
                  <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
                    <p className="text-red-500 text-sm">{error}</p>
                  </div>
                ) : results.length === 0 ? (
                  <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
                    <p className="text-neutral-500 text-sm">
                      No buyer options available for this listing.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {results.map((opt, idx) => {
                      const isTop = idx === 0
                      return (
                        <div
                          key={opt.opportunityId}
                          className={`bg-white border rounded-xl p-4 transition-colors ${
                            isTop
                              ? 'border-accent-400 bg-accent-50/30'
                              : 'border-neutral-200'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              {isTop && (
                                <span className="text-xs font-bold text-accent-600 bg-accent-100 px-2 py-0.5 rounded-full">
                                  #1 Best
                                </span>
                              )}
                              <span className="text-xs text-neutral-400">
                                #{idx + 1}
                              </span>
                            </div>
                          </div>

                          <p className="font-semibold text-neutral-900 mb-1">
                            {opt.buyerId ? (
                              <Link
                                to={`/farmer/buyer/${opt.buyerId}`}
                                className="text-neutral-900 hover:text-agri-600 no-underline"
                              >
                                {opt.buyerName}
                              </Link>
                            ) : (
                              opt.buyerName
                            )}
                          </p>

                          <div className="flex items-center gap-4 text-sm text-neutral-500 mb-3">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {opt.distanceKm} km &middot; {opt.location || opt.buyerLocation || 'MP'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Truck className="w-3.5 h-3.5" />
                              {opt.deliveryMode === 'buyer_pickup'
                                ? 'Buyer Pickup'
                                : 'Farmer Delivery'}
                            </span>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-center">
                            <div>
                              <p className="text-xs text-neutral-400 mb-0.5">
                                Price/Q
                              </p>
                              <p className="text-sm font-semibold text-neutral-900">
                                ₹{opt.offeredPricePerQ.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-neutral-400 mb-0.5">
                                Qty
                              </p>
                              <p className="text-sm font-semibold text-neutral-900">
                                {opt.quantityToSell}Q
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-neutral-400 mb-0.5">
                                Transport
                              </p>
                              <p
                                className={`text-sm font-semibold ${
                                  opt.transportCost === 0
                                    ? 'text-agri-600'
                                    : 'text-red-600'
                                }`}
                              >
                                {opt.transportCost === 0
                                  ? 'Free'
                                  : `-₹${Math.round(opt.transportCost).toLocaleString()}`}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-neutral-400 mb-0.5">
                                Net Revenue
                              </p>
                              <p
                                className={`text-sm font-bold ${
                                  isTop ? 'text-agri-700' : 'text-neutral-900'
                                }`}
                              >
                                ₹{Math.round(opt.netRevenue).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-neutral-400">
                                Rating:
                              </span>
                              <span className="text-xs font-medium text-neutral-700">
                                {opt.buyerRating}★
                              </span>
                            </div>
                            <span className="text-xs text-neutral-400 capitalize">
                              {opt.deliveryMode.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}
