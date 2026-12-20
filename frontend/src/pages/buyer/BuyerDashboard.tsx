import { Link } from 'react-router-dom'
import {
  FileText,
  Users,
  ArrowLeftRight,
  Receipt,
  CheckCircle,
  Clock,
  AlertCircle,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import AnalyticsSection from '../../components/AnalyticsSection'
import { useBuyer } from '../../context/BuyerContext'
import { useAuth } from '../../context/AuthContext'

export default function BuyerDashboard() {
  const { user } = useAuth()
  const { requirements, buyerOffers, transactions } = useBuyer()

  const pendingOffers = buyerOffers.filter((o) => o.status === 'pending')
  const acceptedOffers = buyerOffers.filter((o) => o.status === 'accepted')
  const lastTx = transactions[transactions.length - 1]

  const stats = [
    {
      label: 'Active Requirements',
      value: requirements.length,
      icon: FileText,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Pending Offers',
      value: pendingOffers.length,
      icon: Clock,
      color: 'bg-accent-50 text-accent-600',
    },
    {
      label: 'Accepted',
      value: acceptedOffers.length,
      icon: CheckCircle,
      color: 'bg-agri-50 text-agri-600',
    },
    {
      label: 'Transactions',
      value: transactions.length,
      icon: Receipt,
      color: 'bg-neutral-100 text-neutral-600',
    },
  ]

  const recentActivity = [
    ...buyerOffers.slice(0, 5).map((o) => ({
      id: o.id,
      text:
        o.status === 'accepted'
          ? `Farmer ${o.farmerName} accepted your offer for ${o.cropName}`
          : o.status === 'countered'
            ? `Farmer ${o.farmerName} countered your offer on ${o.cropName}`
            : o.status === 'rejected'
              ? `Farmer ${o.farmerName} rejected your offer for ${o.cropName}`
              : `Offer sent to ${o.farmerName} for ${o.cropName}`,
      date: o.createdAt,
      type: o.status,
    })),
  ]

  return (
    <AppLayout role="buyer">
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6">
        {/* Header */}
        <div className="mb-6">
          <p className="text-sm text-neutral-500">Welcome back,</p>
          <h1 className="text-2xl font-bold text-neutral-900">{user?.name ?? 'Buyer'}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            {user?.location ?? 'MP'} &middot; {user?.rating ?? 0}★ &middot;{' '}
            {user?.totalTransactions ?? 0} transactions
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-white border border-neutral-200 rounded-xl p-4"
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${s.color}`}
              >
                <s.icon className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-neutral-900">{s.value}</p>
              <p className="text-xs text-neutral-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link
            to="/buyer/requirement"
            className="flex items-center gap-3 bg-agri-600 text-white rounded-xl p-4 hover:bg-agri-700 transition-colors no-underline"
          >
            <FileText className="w-5 h-5" />
            <span className="font-medium text-sm">Post Requirement</span>
          </Link>
          <Link
            to="/buyer/matching-farmers"
            className="flex items-center gap-3 bg-white border border-neutral-200 text-neutral-700 rounded-xl p-4 hover:bg-neutral-50 transition-colors no-underline"
          >
            <Users className="w-5 h-5" />
            <span className="font-medium text-sm">Matched Farmers</span>
          </Link>
        </div>

        {/* Last Transaction */}
        {lastTx && (
          <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-6">
            <p className="text-xs text-neutral-500 mb-1">Last Transaction</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-neutral-900">
                  {lastTx.cropName} — {lastTx.quantityQuintals} Quintals
                </p>
                <p className="text-sm text-neutral-500">
                  ₹{lastTx.totalAmount.toLocaleString()} &middot;{' '}
                  <span className="capitalize">
                    {lastTx.stage.replace('_', ' ')}
                  </span>
                </p>
              </div>
              <Badge
                variant={
                  lastTx.stage === 'completed' ? 'verified' : 'bestMatch'
                }
              >
                {lastTx.stage.replace('_', ' ')}
              </Badge>
            </div>
          </div>
        )}

        {/* Analytics */}
        <AnalyticsSection />

        {/* Recent Activity */}
        <section>
          <h2 className="text-lg font-semibold text-neutral-900 mb-3">
            Recent Activity
          </h2>
          {recentActivity.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
              <AlertCircle className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">
                No activity yet. Post a requirement to get started.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
              {recentActivity.map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      item.type === 'accepted'
                        ? 'bg-agri-500'
                        : item.type === 'countered'
                          ? 'bg-accent-500'
                          : item.type === 'rejected'
                            ? 'bg-red-400'
                            : 'bg-neutral-300'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-neutral-700 truncate">
                      {item.text}
                    </p>
                    <p className="text-xs text-neutral-400">{item.date}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick links to other pages */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          <Link to="/buyer/offers" className="no-underline">
            <Button variant="secondary" size="md" className="w-full">
              <Clock className="w-4 h-4 mr-1" /> Offers
            </Button>
          </Link>
          <Link to="/buyer/compare" className="no-underline">
            <Button variant="secondary" size="md" className="w-full">
              <ArrowLeftRight className="w-4 h-4 mr-1" /> Compare
            </Button>
          </Link>
          <Link to="/buyer/transactions" className="no-underline">
            <Button variant="secondary" size="md" className="w-full">
              <Receipt className="w-4 h-4 mr-1" /> Orders
            </Button>
          </Link>
        </div>
      </div>
    </AppLayout>
  )
}
