import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { fetchMyAnalytics, type AnalyticsDto } from '../lib/api'

export default function AnalyticsSection() {
  const { token, user } = useAuth()
  const [analytics, setAnalytics] = useState<AnalyticsDto | null>(null)

  useEffect(() => {
    async function load() {
      if (!token || !user || user.role === 'admin') return
      try {
        const res = await fetchMyAnalytics(token)
        setAnalytics(res.analytics)
      } catch (err) {
        console.error('Failed to load analytics', err)
      }
    }
    load()
  }, [token, user])

  if (!analytics) return null

  const isFarmer = analytics.role === 'farmer'
  const primaryMoney = isFarmer
    ? analytics.totalNetRevenue ?? 0
    : analytics.totalSpend ?? 0

  return (
    <section className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="w-4 h-4 text-agri-600" />
        <h2 className="text-lg font-semibold text-neutral-900">
          Performance Analytics
        </h2>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-4">
        <div className="grid grid-cols-3 gap-3 text-center mb-4 pb-4 border-b border-neutral-100">
          <div>
            <p className="text-xs text-neutral-400">
              {isFarmer ? 'Net Revenue' : 'Total Spend'}
            </p>
            <p className="text-base font-bold text-agri-700 mt-0.5">
              ₹{Math.round(primaryMoney).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-400">Offer Accept Rate</p>
            <p className="text-base font-bold text-neutral-900 mt-0.5">
              {analytics.offerAcceptanceRate}%
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-400">Avg Deal Price/Q</p>
            <p className="text-base font-bold text-neutral-900 mt-0.5">
              {analytics.avgPricePerQ > 0
                ? `₹${analytics.avgPricePerQ.toLocaleString()}`
                : '—'}
            </p>
          </div>
        </div>

        {analytics.cropBreakdown.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center">
            No crop activity yet to break down.
          </p>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-neutral-500">
              Crop-wise Summary
            </p>
            {analytics.cropBreakdown.map((item) => (
              <div
                key={item.cropName}
                className="flex items-center justify-between text-xs bg-neutral-50 rounded-lg px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-neutral-900">
                    {item.cropName}
                  </span>
                  <span className="text-neutral-500 ml-2">
                    {item.totalQuantityQ}Q &middot; {item.count}{' '}
                    {isFarmer ? 'listing(s)' : 'req(s)'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-medium text-neutral-700">
                    Avg ₹{item.avgPricePerQ.toLocaleString()}/Q
                  </span>
                  {item.realizedValue > 0 && (
                    <span className="ml-2 font-bold text-agri-700">
                      (₹{Math.round(item.realizedValue).toLocaleString()})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
