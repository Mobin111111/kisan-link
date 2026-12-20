import { Link } from 'react-router-dom'
import {
  Wheat,
  Plus,
  TrendingUp,
  Bell,
  Package,
  Clock,
  CheckCircle,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import AnalyticsSection from '../../components/AnalyticsSection'
import { useFarmer } from '../../context/FarmerContext'
import { useAuth } from '../../context/AuthContext'

export default function FarmerDashboard() {
  const { user } = useAuth()
  const { listings, isLoadingListings, offers, transactions } = useFarmer()

  const activeListings = listings.filter((l) => l.status === 'active')
  const pendingOffers = offers.filter((o) => o.status === 'pending')
  const acceptedOffers = offers.filter((o) => o.status === 'accepted')

  const stats = [
    {
      label: 'Active Listings',
      value: activeListings.length,
      icon: Package,
      color: 'bg-agri-50 text-agri-600',
    },
    {
      label: 'Pending Offers',
      value: pendingOffers.length,
      icon: Bell,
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
      icon: Clock,
      color: 'bg-neutral-100 text-neutral-600',
    },
  ]

  const recentActivity = [
    ...pendingOffers.map((o) => ({
      id: o.id,
      text: `${o.buyerName} sent an offer for ${o.cropName}`,
      time: o.createdAt,
      type: 'offer' as const,
    })),
    ...offers
      .filter((o) => o.status === 'countered')
      .map((o) => ({
        id: o.id,
        text: `You countered ${o.buyerName}'s offer on ${o.cropName}`,
        time: o.createdAt,
        type: 'counter' as const,
      })),
    ...acceptedOffers.map((o) => ({
      id: o.id,
      text: `Offer accepted with ${o.buyerName} for ${o.cropName}`,
      time: o.createdAt,
      type: 'accepted' as const,
    })),
  ].sort((a, b) => b.time.localeCompare(a.time))

  return (
    <AppLayout role="farmer">
      <div className="max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-900">
            Welcome, {user?.name?.split(' ')[0] ?? 'Farmer'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            {user?.location ?? 'MP'} &middot; {user?.rating ?? 0}★ rating &middot;{' '}
            {user?.totalTransactions ?? 0} transactions
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-neutral-200 rounded-xl p-4"
            >
              <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                <stat.icon className="w-4.5 h-4.5" />
              </div>
              <p className="text-2xl font-bold text-neutral-900">{stat.value}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link
            to="/farmer/add-crop"
            className="flex items-center gap-3 bg-agri-600 text-white rounded-xl p-4 hover:bg-agri-700 transition-colors no-underline"
          >
            <Plus className="w-5 h-5" />
            <span className="font-semibold text-sm">Add Crop</span>
          </Link>
          <Link
            to="/farmer/best-place-to-sell"
            className="flex items-center gap-3 bg-white border border-agri-200 text-agri-700 rounded-xl p-4 hover:bg-agri-50 transition-colors no-underline"
          >
            <TrendingUp className="w-5 h-5" />
            <span className="font-semibold text-sm">Best Place to Sell</span>
          </Link>
        </div>

        {/* Active Listings */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-neutral-900">
              Active Listings
            </h2>
            <Link
              to="/farmer/add-crop"
              className="text-sm text-agri-600 hover:text-agri-700 font-medium no-underline"
            >
              View All
            </Link>
          </div>
          {isLoadingListings ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
              <div className="h-4 w-32 bg-neutral-100 animate-pulse rounded mx-auto mb-2" />
              <p className="text-sm text-neutral-400">Loading your listings...</p>
            </div>
          ) : activeListings.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
              <Wheat className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">
                No active listings yet. Add your first crop to get started.
              </p>
              <Link
                to="/farmer/add-crop"
                className="inline-block mt-3 text-sm font-medium text-agri-600 hover:text-agri-700 no-underline"
              >
                + Add Crop
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {activeListings.map((listing) => (
                <Link
                  key={listing.id}
                  to={`/farmer/best-place-to-sell?listing=${listing.id}`}
                  className="block bg-white border border-neutral-200 rounded-xl p-4 hover:border-agri-300 transition-colors no-underline"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-neutral-900">
                        {listing.cropName} — {listing.variety}
                      </p>
                      <p className="text-sm text-neutral-500 mt-0.5">
                        {listing.quantityQuintals}Q &middot; Grade {listing.grade}{' '}
                        &middot; ₹{listing.askingPricePerQ.toLocaleString()}/Q
                      </p>
                    </div>
                    <Badge variant="verified">{listing.grade}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Analytics */}
        <AnalyticsSection />

        {/* Recent Activity */}
        <section>
          <h2 className="text-lg font-semibold text-neutral-900 mb-3">
            Recent Activity
          </h2>
          {recentActivity.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
              <Clock className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">
                No activity yet. Your offers and updates will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
              {recentActivity.map((item) => (
                <div key={item.id} className="px-4 py-3">
                  <p className="text-sm text-neutral-700">{item.text}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">{item.time}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}
