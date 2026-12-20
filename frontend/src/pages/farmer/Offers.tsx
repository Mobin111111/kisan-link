import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Check,
  X,
  Send,
  Clock,
  MessageSquare,
  Loader2,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { useFarmer } from '../../context/FarmerContext'
import type { OfferStatus } from '../../lib/types'

const STATUS_CONFIG: Record<
  OfferStatus,
  { label: string; color: string; bg: string }
> = {
  pending: { label: 'Pending', color: 'text-accent-700', bg: 'bg-accent-50' },
  countered: {
    label: 'Countered',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
  },
  accepted: {
    label: 'Accepted',
    color: 'text-agri-700',
    bg: 'bg-agri-50',
  },
  rejected: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-50' },
}

export default function Offers() {
  const { offers, isLoadingOffers, updateOfferStatus, getTransactionByOfferId } =
    useFarmer()
  const [counterModalOfferId, setCounterModalOfferId] = useState<string | null>(
    null
  )
  const [counterPrice, setCounterPrice] = useState('')
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const handleAccept = async (offerId: string) => {
    try {
      setActionError(null)
      setBusyOfferId(offerId)
      await updateOfferStatus(offerId, 'accepted')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to accept offer')
    } finally {
      setBusyOfferId(null)
    }
  }

  const handleReject = async (offerId: string) => {
    try {
      setActionError(null)
      setBusyOfferId(offerId)
      await updateOfferStatus(offerId, 'rejected')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reject offer')
    } finally {
      setBusyOfferId(null)
    }
  }

  const handleCounter = async (offerId: string) => {
    const price = Number(counterPrice)
    if (price > 0) {
      try {
        setActionError(null)
        setBusyOfferId(offerId)
        await updateOfferStatus(offerId, 'countered', price)
        setCounterModalOfferId(null)
        setCounterPrice('')
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Failed to counter offer')
      } finally {
        setBusyOfferId(null)
      }
    }
  }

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
            <Bell className="w-5 h-5 text-accent-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">Offers</h1>
            <p className="text-xs text-neutral-500">
              {offers.filter((o) => o.waitingFor === 'farmer').length} awaiting
              your response
            </p>
          </div>
        </div>

        {actionError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {actionError}
          </div>
        )}

        {isLoadingOffers ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-neutral-500 text-sm">Loading offers...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Bell className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm">
              No offers yet. Buyers will send offers on your crop listings.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {offers.map((offer) => {
              const statusCfg = STATUS_CONFIG[offer.status]
              const canNegotiate = offer.negotiationRound < 3
              const isFarmerTurn =
                offer.waitingFor === 'farmer' ||
                (offer.waitingFor === undefined &&
                  (offer.status === 'pending' || offer.status === 'countered'))
              const isBusy = busyOfferId === offer.id
              const tx = getTransactionByOfferId(offer.id)

              return (
                <div
                  key={offer.id}
                  className="bg-white border border-neutral-200 rounded-xl p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/farmer/buyer/${offer.buyerId}`}
                        className="font-semibold text-neutral-900 hover:text-agri-600 no-underline"
                      >
                        {offer.buyerName}
                      </Link>
                      {offer.isVerified && <Badge variant="verified" />}
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusCfg.bg} ${statusCfg.color}`}
                    >
                      {statusCfg.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center mb-3">
                    <div>
                      <p className="text-xs text-neutral-400">Crop</p>
                      <p className="text-sm font-medium text-neutral-900">
                        {offer.cropName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-400">Quantity</p>
                      <p className="text-sm font-medium text-neutral-900">
                        {offer.quantityQuintals}Q
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-400">Price/Q</p>
                      <p className="text-sm font-medium text-neutral-900">
                        ₹{offer.offeredPricePerQ.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="bg-neutral-50 rounded-lg px-3 py-2 mb-3 flex items-center justify-between">
                    <span className="text-xs text-neutral-500">
                      Net Total (after transport & handling)
                    </span>
                    <span className="text-sm font-bold text-agri-700">
                      ₹{offer.netTotal.toLocaleString()}
                    </span>
                  </div>

                  {offer.counterPrice && (
                    <div className="bg-blue-50 rounded-lg px-3 py-2 mb-3 flex items-center justify-between">
                      <span className="text-xs text-blue-600">
                        {offer.waitingFor === 'buyer'
                          ? `Your counter (Round ${offer.negotiationRound})`
                          : `Buyer's counter (Round ${offer.negotiationRound})`}
                      </span>
                      <span className="text-sm font-bold text-blue-700">
                        ₹{offer.counterPrice.toLocaleString()}/Q
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-neutral-400 mb-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {offer.createdAt}
                    </span>
                    <span>Round {offer.negotiationRound}/3</span>
                  </div>

                  {/* Actions */}
                  {(offer.status === 'pending' || offer.status === 'countered') &&
                    (isFarmerTurn ? (
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleAccept(offer.id)}
                          className="flex-1"
                        >
                          <Check className="w-4 h-4 mr-1" /> Accept
                        </Button>
                        {canNegotiate ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setCounterModalOfferId(offer.id)}
                            className="flex-1"
                          >
                            <Send className="w-4 h-4 mr-1" /> Counter
                          </Button>
                        ) : (
                          <span className="text-xs text-neutral-400 self-center px-2">
                            Max rounds
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleReject(offer.id)}
                          className="flex-1 text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4 mr-1" /> Reject
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-blue-600 text-center bg-blue-50 py-2 rounded-lg">
                        Waiting for buyer response...
                      </p>
                    ))}

                  {offer.status === 'accepted' && (
                    <Link to="/farmer/transaction" className="no-underline">
                      <Button variant="primary" size="sm" className="w-full">
                        {tx ? 'View Transaction' : 'Go to Transactions'}
                      </Button>
                    </Link>
                  )}

                  {offer.status === 'rejected' && (
                    <p className="text-xs text-neutral-400 text-center">
                      Offer rejected
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Counter Modal */}
        {counterModalOfferId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-xl p-5 w-full max-w-sm shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-5 h-5 text-agri-600" />
                <h3 className="text-lg font-semibold text-neutral-900">
                  Counter Offer
                </h3>
              </div>
              <label className="block text-sm text-neutral-600 mb-1.5">
                Your price per quintal (₹)
              </label>
              <input
                type="number"
                value={counterPrice}
                onChange={(e) => setCounterPrice(e.target.value)}
                placeholder="Enter counter price"
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 mb-4"
              />
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCounterModalOfferId(null)
                    setCounterPrice('')
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleCounter(counterModalOfferId)}
                  disabled={
                    !counterPrice ||
                    Number(counterPrice) <= 0 ||
                    busyOfferId === counterModalOfferId
                  }
                  className="flex-1"
                >
                  Send Counter
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
