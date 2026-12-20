import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  Users,
  Wheat,
  Receipt,
  CheckCircle2,
  XCircle,
  Loader2,
  LogOut,
  TrendingUp,
} from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { useAuth } from '../../context/AuthContext'
import {
  fetchAdminOverview,
  verifyUserAdmin,
  updateListingStatusAdminApi,
  type AdminOverviewDto,
} from '../../lib/api'

type AdminTab = 'users' | 'listings' | 'transactions'

export default function AdminDashboard() {
  const { user, token, logout } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<AdminOverviewDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<AdminTab>('users')
  const [busyId, setBusyId] = useState<string | null>(null)

  const loadOverview = async () => {
    if (!token) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetchAdminOverview(token)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOverview()
  }, [token])

  const handleToggleVerify = async (userId: string, current: boolean) => {
    if (!token) return
    try {
      setBusyId(userId)
      await verifyUserAdmin(token, userId, !current)
      await loadOverview()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update verification')
    } finally {
      setBusyId(null)
    }
  }

  const handleListingStatus = async (
    listingId: string,
    nextStatus: 'active' | 'expired'
  ) => {
    if (!token) return
    try {
      setBusyId(listingId)
      await updateListingStatusAdminApi(token, listingId, nextStatus)
      await loadOverview()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update listing')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppLayout role="admin">
      <div className="max-w-6xl mx-auto px-4 py-6 pb-24 md:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-agri-100 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-agri-700" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-neutral-900">
                Admin Dashboard
              </h1>
              <p className="text-xs text-neutral-500">
                Signed in as {user?.name ?? 'Admin'} &middot; User verification & marketplace monitoring
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              logout()
              navigate('/')
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center">
            <Loader2 className="w-8 h-8 text-agri-500 mx-auto mb-3 animate-spin" />
            <p className="text-sm text-neutral-500">Loading platform overview...</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <div className="w-8 h-8 rounded-lg bg-agri-50 text-agri-600 flex items-center justify-center mb-2">
                  <Users className="w-4 h-4" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">
                  {data.summary.totalFarmers} / {data.summary.totalBuyers}
                </p>
                <p className="text-xs text-neutral-500">
                  Farmers / Buyers ({data.summary.verifiedUsers} verified)
                </p>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <div className="w-8 h-8 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center mb-2">
                  <Wheat className="w-4 h-4" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">
                  {data.summary.activeListings} / {data.summary.activeRequirements}
                </p>
                <p className="text-xs text-neutral-500">
                  Active Listings / Requirements
                </p>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                  <Receipt className="w-4 h-4" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">
                  {data.summary.completedTransactions} / {data.summary.totalTransactions}
                </p>
                <p className="text-xs text-neutral-500">
                  Completed / Total Transactions
                </p>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <div className="w-8 h-8 rounded-lg bg-agri-50 text-agri-700 flex items-center justify-center mb-2">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">
                  ₹{Math.round(data.summary.totalTransactionVolume).toLocaleString()}
                </p>
                <p className="text-xs text-neutral-500">
                  Total Transaction Volume ({data.summary.totalOffers} offers)
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-4">
              {(
                [
                  { key: 'users', label: `Users (${data.users.length})` },
                  { key: 'listings', label: `Listings (${data.listings.length})` },
                  { key: 'transactions', label: `Transactions (${data.transactions.length})` },
                ] as { key: AdminTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors ${
                    tab === item.key
                      ? 'bg-agri-600 text-white border-agri-600'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Users Table */}
            {tab === 'users' && (
              <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
                {data.users
                  .filter((u) => u.role !== 'admin')
                  .map((u) => (
                    <div
                      key={u.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-neutral-900 text-sm">
                            {u.name}
                          </span>
                          <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 font-medium">
                            {u.role}
                          </span>
                          {u.isVerified && <Badge variant="verified" />}
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {u.phone} &middot; {u.location} &middot; {u.rating}★ &middot;{' '}
                          {u.totalTransactions} txns
                        </p>
                      </div>

                      <Button
                        variant={u.isVerified ? 'ghost' : 'primary'}
                        size="sm"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleVerify(u.id, u.isVerified)}
                      >
                        {u.isVerified ? (
                          <>
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Unverify
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Verify User
                          </>
                        )}
                      </Button>
                    </div>
                  ))}
              </div>
            )}

            {/* Listings Table */}
            {tab === 'listings' && (
              <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
                {data.listings.map((l) => (
                  <div
                    key={l.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-900 text-sm">
                          {l.cropName} — {l.variety} (Grade {l.grade})
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-medium capitalize ${
                            l.status === 'active'
                              ? 'bg-agri-50 text-agri-700'
                              : l.status === 'sold'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-neutral-100 text-neutral-500'
                          }`}
                        >
                          {l.status}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {l.farmerName} ({l.location}) &middot; {l.quantityQuintals}Q @ ₹
                        {l.askingPricePerQ.toLocaleString()}/Q
                      </p>
                    </div>

                    {l.status !== 'sold' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyId === l.id}
                        onClick={() =>
                          handleListingStatus(
                            l.id,
                            l.status === 'active' ? 'expired' : 'active'
                          )
                        }
                      >
                        {l.status === 'active' ? 'Mark Expired' : 'Re-activate'}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Transactions Monitoring */}
            {tab === 'transactions' && (
              <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
                {data.transactions.length === 0 ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    No transactions recorded yet.
                  </div>
                ) : (
                  data.transactions.map((t) => (
                    <div
                      key={t.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-neutral-900 text-sm">
                          {t.cropName} — {t.quantityQuintals}Q
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Farmer: {t.farmerName} &rarr; Buyer: {t.buyerName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm text-agri-700">
                          ₹{t.totalAmount.toLocaleString()}
                        </p>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 font-medium">
                          {t.stage.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}
