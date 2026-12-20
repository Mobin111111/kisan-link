import { useState } from 'react'
import Button from '../components/Button'
import Badge from '../components/Badge'
import Navbar from '../components/Navbar'
import BottomTabBar from '../components/BottomTabBar'
import AppLayout from '../components/AppLayout'
import Hero from '../components/Hero'
import {
  Sprout,
  Wheat,
  TrendingUp,
  BarChart3,
  ShieldCheck,
  Trophy,
  Star,
  MapPin,
  Truck,
} from 'lucide-react'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="text-xl font-semibold text-neutral-900 mb-4 pb-2 border-b border-neutral-200">
        {title}
      </h2>
      {children}
    </section>
  )
}

function ColorSwatch({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="w-12 h-12 rounded-lg border border-neutral-200"
        style={{ backgroundColor: value }}
      />
      <span className="text-[10px] text-neutral-500 font-mono">{name}</span>
    </div>
  )
}

export default function DesignPreview() {
  const [loading, setLoading] = useState(false)

  const handleLoadingDemo = () => {
    setLoading(true)
    setTimeout(() => setLoading(false), 2000)
  }

  const agriScale = [
    { name: '50', value: '#f0f9f1' },
    { name: '100', value: '#dbf0dd' },
    { name: '200', value: '#b8e1be' },
    { name: '300', value: '#88cc91' },
    { name: '400', value: '#5ab066' },
    { name: '500', value: '#3a944b' },
    { name: '600', value: '#2a7738' },
    { name: '700', value: '#235e2e' },
    { name: '800', value: '#1f4b27' },
    { name: '900', value: '#1a3d22' },
    { name: '950', value: '#0d2212' },
  ]

  const neutralScale = [
    { name: '50', value: '#fafaf9' },
    { name: '100', value: '#f5f5f4' },
    { name: '200', value: '#e7e5e4' },
    { name: '300', value: '#d6d3d1' },
    { name: '400', value: '#a8a29e' },
    { name: '500', value: '#78716c' },
    { name: '600', value: '#57534e' },
    { name: '700', value: '#44403c' },
    { name: '800', value: '#292524' },
    { name: '900', value: '#1c1917' },
    { name: '950', value: '#0c0a09' },
  ]

  const accentScale = [
    { name: '50', value: '#fffbeb' },
    { name: '100', value: '#fef3c7' },
    { name: '200', value: '#fde68a' },
    { name: '300', value: '#fcd34d' },
    { name: '400', value: '#fbbf24' },
    { name: '500', value: '#f59e0b' },
    { name: '600', value: '#d97706' },
    { name: '700', value: '#b45309' },
    { name: '800', value: '#92400e' },
    { name: '900', value: '#78350f' },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <Sprout className="w-8 h-8 text-agri-600" />
          <h1 className="text-3xl font-bold text-neutral-900 tracking-tight">Kisan Link</h1>
        </div>
        <p className="text-neutral-500 text-sm">
          Design System Preview — all components, variants, and color tokens rendered in one view.
        </p>
      </header>

      <Section title="1. Color Tokens">
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Agri Green Scale</h3>
          <div className="flex flex-wrap gap-3">
            {agriScale.map((c) => (
              <ColorSwatch key={c.name} name={`agri-${c.name}`} value={c.value} />
            ))}
          </div>
        </div>
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Neutral Gray Scale</h3>
          <div className="flex flex-wrap gap-3">
            {neutralScale.map((c) => (
              <ColorSwatch key={c.name} name={c.name} value={c.value} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Accent (Amber)</h3>
          <div className="flex flex-wrap gap-3">
            {accentScale.map((c) => (
              <ColorSwatch key={c.name} name={c.name} value={c.value} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="2. Button Component">
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Variants</h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </div>
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Sizes</h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="sm">Small</Button>
            <Button variant="primary" size="md">Medium</Button>
            <Button variant="primary" size="lg">Large</Button>
          </div>
        </div>
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Disabled</h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled>Disabled</Button>
            <Button variant="secondary" disabled>Disabled</Button>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-neutral-700 mb-3">Loading (click to demo)</h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" loading={loading} onClick={handleLoadingDemo}>
              {loading ? 'Processing...' : 'Click to Load'}
            </Button>
          </div>
        </div>
      </Section>

      <Section title="3. Badge Components">
        <div className="flex flex-wrap items-center gap-4">
          <Badge variant="verified" />
          <Badge variant="bestMatch" />
          <Badge variant="verified">ID Verified</Badge>
          <Badge variant="bestMatch">Top Ranked</Badge>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-neutral-600">Inline with text:</span>
          <span className="text-sm text-neutral-800 font-medium">
            Ramesh Kumar <Badge variant="verified" />
          </span>
          <span className="text-sm text-neutral-800 font-medium">
            Rice 1121 Basmati <Badge variant="bestMatch" />
          </span>
        </div>
      </Section>

      <Section title="4. Navbar Variants (Desktop)">
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Public</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden">
              <Navbar role="public" />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Farmer</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden">
              <Navbar role="farmer" />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Buyer</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden">
              <Navbar role="buyer" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="5. Bottom Tab Bar Variants (Mobile)">
        <p className="text-xs text-neutral-400 mb-3">
          On real mobile screens these render as a fixed bottom bar. Below they are shown inline for preview.
        </p>
        <div className="space-y-4 max-w-sm mx-auto">
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Public</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
              <BottomTabBar role="public" fixed={false} />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Farmer</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
              <BottomTabBar role="farmer" fixed={false} />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Buyer</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
              <BottomTabBar role="buyer" fixed={false} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="6. Hero Section">
        <Hero />
      </Section>

      <Section title="7. AppLayout Preview">
        <p className="text-xs text-neutral-400 mb-3">Full layout shell with header + content + bottom tabs. Each role shown in a framed container:</p>
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Public Role</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden h-80 relative">
              <AppLayout role="public">
                <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
                  Page content area
                </div>
              </AppLayout>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Farmer Role</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden h-80 relative">
              <AppLayout role="farmer">
                <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
                  Page content area
                </div>
              </AppLayout>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-700 mb-2">Buyer Role</h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden h-80 relative">
              <AppLayout role="buyer">
                <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
                  Page content area
                </div>
              </AppLayout>
            </div>
          </div>
        </div>
      </Section>

      <Section title="8. Icon Reference (lucide-react)">
        <div className="flex flex-wrap items-center gap-4 text-neutral-600">
          {[
            { icon: <Sprout className="w-5 h-5" />, name: 'Sprout' },
            { icon: <Wheat className="w-5 h-5" />, name: 'Wheat' },
            { icon: <TrendingUp className="w-5 h-5" />, name: 'TrendingUp' },
            { icon: <BarChart3 className="w-5 h-5" />, name: 'BarChart3' },
            { icon: <ShieldCheck className="w-5 h-5" />, name: 'ShieldCheck' },
            { icon: <Trophy className="w-5 h-5" />, name: 'Trophy' },
            { icon: <Star className="w-5 h-5" />, name: 'Star' },
            { icon: <MapPin className="w-5 h-5" />, name: 'MapPin' },
            { icon: <Truck className="w-5 h-5" />, name: 'Truck' },
          ].map((item) => (
            <div key={item.name} className="flex flex-col items-center gap-1">
              {item.icon}
              <span className="text-[10px]">{item.name}</span>
            </div>
          ))}
        </div>
      </Section>

      <footer className="mt-16 pt-6 border-t border-neutral-200 text-center text-xs text-neutral-400">
        Kisan Link Design System v0.1 — Preview only, no real data or API calls.
      </footer>
    </div>
  )
}
