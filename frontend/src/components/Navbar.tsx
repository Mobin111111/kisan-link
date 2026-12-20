import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Map,
  Sprout,
  LayoutDashboard,
  Wheat,
  TrendingUp,
  Bell,
  FileText,
  Users,
  ArrowLeftRight,
  Receipt,
  ShieldCheck,
  Menu,
  X,
  Globe,
} from 'lucide-react'
import type { ReactNode } from 'react'
import Button from './Button'

type NavRole = 'public' | 'farmer' | 'buyer' | 'admin'

interface NavItem {
  label: string
  icon: ReactNode
  href: string
  cta?: boolean
  badge?: number
  highlight?: boolean
}

interface NavbarProps {
  role?: NavRole
}

function getNavItems(role: NavRole): NavItem[] {
  switch (role) {
    case 'public':
      return [
        { label: 'Market Map', icon: <Map className="w-4 h-4" />, href: '/market-map' },
        { label: 'How it Works', icon: <Sprout className="w-4 h-4" />, href: '/#how-it-works' },
      ]
    case 'farmer':
      return [
        { label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, href: '/farmer' },
        { label: 'Add Crop', icon: <Wheat className="w-4 h-4" />, href: '/farmer/add-crop' },
        { label: 'Best Place to Sell', icon: <TrendingUp className="w-4 h-4" />, href: '/farmer/best-place-to-sell', highlight: true },
        { label: 'Offers', icon: <Bell className="w-4 h-4" />, href: '/farmer/offers' },
        { label: 'Transactions', icon: <Receipt className="w-4 h-4" />, href: '/farmer/transaction' },
      ]
    case 'buyer':
      return [
        { label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, href: '/buyer' },
        { label: 'Post Requirement', icon: <FileText className="w-4 h-4" />, href: '/buyer/requirement' },
        { label: 'Matched', icon: <Users className="w-4 h-4" />, href: '/buyer/matching-farmers' },
        { label: 'Offers', icon: <ArrowLeftRight className="w-4 h-4" />, href: '/buyer/offers' },
        { label: 'Transactions', icon: <Receipt className="w-4 h-4" />, href: '/buyer/transactions' },
      ]
    case 'admin':
      return [
        { label: 'Admin Panel', icon: <ShieldCheck className="w-4 h-4" />, href: '/admin' },
        { label: 'Market Map', icon: <Map className="w-4 h-4" />, href: '/market-map' },
      ]
  }
}

export default function Navbar({ role = 'public' }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const items = getNavItems(role)
  const profileHref = role === 'farmer' ? '/farmer/profile' : '/buyer/profile'

  return (
    <nav className="hidden md:flex items-center justify-between px-6 py-3 bg-white border-b border-neutral-200">
      <div className="flex items-center gap-8">
        <Link to="/" className="flex items-center gap-2 text-agri-700 font-bold text-lg tracking-tight no-underline">
          <Sprout className="w-6 h-6" />
          <span>Kisan Link</span>
        </Link>

        <div className="flex items-center gap-1">
          {items.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors no-underline
                ${item.highlight
                  ? 'bg-agri-600 text-white hover:bg-agri-700'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                }`}
            >
              {item.icon}
              {item.label}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent-500 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 transition-colors cursor-pointer bg-transparent border-none">
          <Globe className="w-4 h-4" />
          EN
        </button>

        {role === 'public' && (
          <>
            <Link to="/login" className="text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors px-3 py-2 no-underline">
              Log in
            </Link>
            <Link to="/get-started" className="no-underline">
              <Button variant="primary" size="sm">
                Sign up
              </Button>
            </Link>
          </>
        )}

        {(role === 'farmer' || role === 'buyer') && (
          <Link to={profileHref} className="flex items-center gap-2 no-underline">
            <div className="w-8 h-8 rounded-full bg-agri-200 text-agri-700 flex items-center justify-center text-sm font-semibold">
            <Sprout className="w-5 h-5" />
            </div>
          </Link>
        )}
      </div>

      {mobileOpen && (
        <div className="hidden md:hidden fixed inset-0 z-50 bg-black/20" onClick={() => setMobileOpen(false)} />
      )}

      <button
        className="md:hidden fixed top-3 right-4 z-50 p-2 rounded-lg bg-white shadow-sm border border-neutral-200 cursor-pointer"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </nav>
  )
}
