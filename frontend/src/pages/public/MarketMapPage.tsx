import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin, Wheat, Building2, Loader2 } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useAuth } from '../../context/AuthContext'
import { fetchMarketOverview, type MarketOverviewResponse } from '../../lib/api'

type LayerFilter = 'all' | 'farmers' | 'buyers'

export default function MarketMapPage() {
  const { user } = useAuth()
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const layerGroupRef = useRef<L.LayerGroup | null>(null)

  const [data, setData] = useState<MarketOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCrop, setSelectedCrop] = useState('All')
  const [layerFilter, setLayerFilter] = useState<LayerFilter>('all')

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setError(null)
        const res = await fetchMarketOverview()
        setData(res)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load market map')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const crops = useMemo(() => {
    if (!data) return ['All']
    const set = new Set<string>()
    data.listings.forEach((l) => set.add(l.cropName))
    data.requirements.forEach((r) => set.add(r.cropName))
    return ['All', ...Array.from(set).sort()]
  }, [data])

  const filteredListings = useMemo(() => {
    if (!data || layerFilter === 'buyers') return []
    return data.listings.filter(
      (l) => selectedCrop === 'All' || l.cropName === selectedCrop
    )
  }, [data, layerFilter, selectedCrop])

  const filteredRequirements = useMemo(() => {
    if (!data || layerFilter === 'farmers') return []
    return data.requirements.filter(
      (r) => selectedCrop === 'All' || r.cropName === selectedCrop
    )
  }, [data, layerFilter, selectedCrop])

  // Initialize Leaflet map centered on Madhya Pradesh
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [23.15, 76.8],
      zoom: 7,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const group = L.layerGroup().addTo(map)
    mapInstanceRef.current = map
    layerGroupRef.current = group

    return () => {
      map.remove()
      mapInstanceRef.current = null
      layerGroupRef.current = null
    }
  }, [loading])

  // Render markers whenever filters or data update
  useEffect(() => {
    const group = layerGroupRef.current
    if (!group || !data) return
    group.clearLayers()

    // Offset overlapping coordinates deterministically so markers at same mandi hub stay clickable
    const seenCoords = new Map<string, number>()
    const jitter = (lat: number, lng: number) => {
      const key = `${lat.toFixed(3)},${lng.toFixed(3)}`
      const count = seenCoords.get(key) ?? 0
      seenCoords.set(key, count + 1)
      if (count === 0) return [lat, lng] as [number, number]
      const angle = count * 1.4
      return [lat + Math.sin(angle) * 0.025, lng + Math.cos(angle) * 0.025] as [number, number]
    }

    filteredListings.forEach((l) => {
      const [lat, lng] = jitter(l.lat, l.lng)
      L.circleMarker([lat, lng], {
        radius: 8,
        color: '#166534',
        weight: 2,
        fillColor: '#22c55e',
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<div style="min-width:160px">
            <strong>Farmer: ${l.farmerName}</strong><br/>
            <span>${l.cropName} (${l.variety}) &middot; Grade ${l.grade}</span><br/>
            <span>Qty: ${l.quantityQuintals}Q &middot; ₹${l.askingPricePerQ.toLocaleString()}/Q</span><br/>
            <small>${l.location}</small>
          </div>`
        )
        .addTo(group)
    })

    filteredRequirements.forEach((r) => {
      const [lat, lng] = jitter(r.lat, r.lng)
      L.circleMarker([lat, lng], {
        radius: 8,
        color: '#9a3412',
        weight: 2,
        fillColor: '#f59e0b',
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<div style="min-width:160px">
            <strong>Buyer: ${r.buyerName}</strong><br/>
            <span>Needs ${r.cropName} (Grade ${r.targetGrade})</span><br/>
            <span>Min ${r.minQuantity}Q &middot; Max ₹${r.maxBudgetPerQ.toLocaleString()}/Q</span><br/>
            <small>${r.location}</small>
          </div>`
        )
        .addTo(group)
    })
  }, [data, filteredListings, filteredRequirements])

  const navRole = user ? user.role : 'public'

  return (
    <AppLayout role={navRole}>
      <div className="max-w-6xl mx-auto px-4 py-6 pb-24 md:pb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-agri-600" />
              <h1 className="text-2xl font-bold text-neutral-900">
                MP Live Market Map
              </h1>
            </div>
            <p className="text-sm text-neutral-500 mt-1">
              Active farmer crop listings and buyer demand across Madhya Pradesh mandis
            </p>
          </div>

          {!user && (
            <Link to="/get-started" className="no-underline">
              <Button variant="primary" size="sm">
                Join Kisan Link
              </Button>
            </Link>
          )}
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {(['all', 'farmers', 'buyers'] as LayerFilter[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setLayerFilter(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  layerFilter === mode
                    ? 'bg-agri-600 text-white border-agri-600'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {mode === 'all'
                  ? 'All Market'
                  : mode === 'farmers'
                    ? 'Farmers (Supply)'
                    : 'Buyers (Demand)'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-agri-500"
            >
              {crops.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Crops' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Legend & Stats */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-agri-50 flex items-center justify-center">
              <Wheat className="w-4 h-4 text-agri-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-neutral-900">
                {filteredListings.length}
              </p>
              <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 border border-green-800" />
                Farmer Supply Listings
              </p>
            </div>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-50 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-accent-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-neutral-900">
                {filteredRequirements.length}
              </p>
              <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 border border-amber-800" />
                Buyer Demand Posts
              </p>
            </div>
          </div>
        </div>

        {/* Map Container */}
        {loading ? (
          <div className="bg-white border border-neutral-200 rounded-xl h-[420px] flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-agri-500 animate-spin mb-2" />
            <p className="text-sm text-neutral-500">Loading OpenStreetMap...</p>
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        ) : (
          <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div ref={mapContainerRef} className="w-full h-[440px] z-0" />
          </div>
        )}
      </div>
    </AppLayout>
  )
}
