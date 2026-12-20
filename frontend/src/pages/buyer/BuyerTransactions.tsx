import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Package,
  Truck,
  Search,
  CheckCircle,
  Star,
  Loader2,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import ChatWindow from '../../components/ChatWindow'
import { useBuyer } from '../../context/BuyerContext'
import type { TransactionStage } from '../../lib/types'

const STAGES: { key: TransactionStage; label: string; icon: typeof Package }[] =
  [
    { key: 'contracted', label: 'Contracted', icon: Package },
    { key: 'in_transit', label: 'In Transit', icon: Truck },
    { key: 'inspected', label: 'Inspected', icon: Search },
    { key: 'completed', label: 'Completed', icon: CheckCircle },
  ]

const STAGE_INDEX: Record<TransactionStage, number> = {
  contracted: 0,
  in_transit: 1,
  inspected: 2,
  completed: 3,
}

export default function BuyerTransactions() {
  const {
    transactions,
    isLoadingTransactions,
    advanceTransactionStage,
    submitRating,
    ratings,
  } = useBuyer()
  const [ratingScore, setRatingScore] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [ratingTxId, setRatingTxId] = useState<string | null>(null)
  const [busyTxId, setBusyTxId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [activeChatId, setActiveChatId] = useState<string | null>(null)

  const handleAdvanceStage = async (txId: string) => {
    try {
      setActionError(null)
      setBusyTxId(txId)
      await advanceTransactionStage(txId)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update transaction stage'
      )
    } finally {
      setBusyTxId(null)
    }
  }

  const handleSubmitRating = (txId: string) => {
    if (ratingScore > 0) {
      submitRating(txId, ratingScore, ratingComment)
      setRatingTxId(null)
      setRatingScore(0)
      setRatingComment('')
    }
  }

  return (
    <AppLayout role="buyer">
      <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Link
          to="/buyer"
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 no-underline"
        >
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>

        <h1 className="text-xl font-bold text-neutral-900 mb-6">Transactions</h1>

        {actionError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {actionError}
          </div>
        )}

        {isLoadingTransactions ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-neutral-500 text-sm">Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <Package className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 text-sm">
              No transactions yet. Accept an offer to start a transaction.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((tx) => {
              const currentStageIdx = STAGE_INDEX[tx.stage]
              const isComplete = tx.stage === 'completed'
              const existingRating = ratings.find(
                (r) => r.transactionId === tx.id
              )

              return (
                <div
                  key={tx.id}
                  className="bg-white border border-neutral-200 rounded-xl p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="font-semibold text-neutral-900">
                        {tx.cropName} — {tx.quantityQuintals} Quintals
                      </p>
                      <p className="text-sm text-neutral-500 mt-0.5">
                        {tx.farmerName ? `Farmer: ${tx.farmerName} · ` : ''}
                        Total: ₹{tx.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        isComplete
                          ? 'bg-agri-50 text-agri-700'
                          : 'bg-accent-50 text-accent-700'
                      }`}
                    >
                      {tx.stage.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Stage Progress — same as farmer flow */}
                  <div className="mb-5">
                    <div className="flex items-center justify-between relative">
                      <div className="absolute top-4 left-0 right-0 h-0.5 bg-neutral-200 z-0" />
                      <div
                        className="absolute top-4 left-0 h-0.5 bg-agri-500 z-0 transition-all duration-500"
                        style={{
                          width: `${(currentStageIdx / (STAGES.length - 1)) * 100}%`,
                        }}
                      />

                      {STAGES.map((stage, idx) => {
                        const isDone = idx <= currentStageIdx
                        const isCurrent = idx === currentStageIdx
                        return (
                          <div
                            key={stage.key}
                            className="relative z-10 flex flex-col items-center"
                          >
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                                isDone
                                  ? 'bg-agri-500 border-agri-500 text-white'
                                  : 'bg-white border-neutral-300 text-neutral-400'
                              } ${isCurrent ? 'ring-2 ring-agri-200' : ''}`}
                            >
                              <stage.icon className="w-4 h-4" />
                            </div>
                            <span
                              className={`text-[10px] mt-1.5 font-medium ${
                                isDone ? 'text-agri-700' : 'text-neutral-400'
                              }`}
                            >
                              {stage.label}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {!isComplete && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyTxId === tx.id}
                        onClick={() => handleAdvanceStage(tx.id)}
                        className="flex-1"
                      >
                        Mark as{' '}
                        {
                          STAGES[
                            Math.min(currentStageIdx + 1, STAGES.length - 1)
                          ].label
                        }
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveChatId(activeChatId === tx.id ? null : tx.id)}
                      className="flex-1"
                    >
                      {activeChatId === tx.id ? 'Close Chat' : 'Chat with Farmer'}
                    </Button>
                  </div>

                  {activeChatId === tx.id && (
                    <div className="mt-4 border-t border-neutral-100 pt-4">
                      <ChatWindow transactionId={tx.id} />
                    </div>
                  )}

                  {isComplete && !existingRating && (
                    <div className="border-t border-neutral-100 pt-4 mt-2">
                      {ratingTxId === tx.id ? (
                        <div className="space-y-3">
                          <p className="text-sm font-medium text-neutral-700">
                            Rate this farmer
                          </p>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                onClick={() => setRatingScore(s)}
                                className="bg-transparent border-none cursor-pointer p-0"
                              >
                                <Star
                                  className={`w-6 h-6 ${
                                    s <= ratingScore
                                      ? 'text-accent-400 fill-accent-400'
                                      : 'text-neutral-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <textarea
                            placeholder="Optional comment..."
                            value={ratingComment}
                            onChange={(e) => setRatingComment(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 resize-none"
                            rows={2}
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRatingTxId(null)}
                              className="flex-1"
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleSubmitRating(tx.id)}
                              disabled={ratingScore === 0}
                              className="flex-1"
                            >
                              Submit Rating
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setRatingTxId(tx.id)}
                          className="w-full"
                        >
                          <Star className="w-4 h-4 mr-1" /> Rate Farmer
                        </Button>
                      )}
                    </div>
                  )}

                  {isComplete && existingRating && (
                    <div className="border-t border-neutral-100 pt-3 mt-2">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= existingRating.score
                                ? 'text-accent-400 fill-accent-400'
                                : 'text-neutral-300'
                            }`}
                          />
                        ))}
                        <span className="text-xs text-neutral-500 ml-1">
                          Your rating
                        </span>
                      </div>
                      {existingRating.comment && (
                        <p className="text-xs text-neutral-500">
                          "{existingRating.comment}"
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
