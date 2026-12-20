import { Link } from 'react-router-dom'
import {
  Map,
  LayoutDashboard,
  TrendingUp,
  Bell,
  FileText,
  Users,
  ArrowLeftRight,
  Home,
  Sprout,
  LogIn,
  PlusCircle,
  Receipt,
  ShieldCheck,
} from 'lucide-react'
import type { ReactNode } from 'react'

type TabRole = 'public' | 'farmer' | 'buyer' | 'admin'

interface TabItem {
  label: string
  icon: ReactNode
  href: string
  badge?: number
  highlight?: boolean
}

interface BottomTabBarProps {
  role?: TabRole
  fixed?: boolean
}

function getTabItems(role: TabRole): TabItem[] {
  switch (role) {
    case 'public':
      return [
        { label: 'Home', icon: <Home className="w-5 h-5" />, href: '/' },
        { label: 'Market', icon: <Map className="w-5 h-5" />, href: '/market-map' },
        { label: 'How it Works', icon: <Sprout className="w-5 h-5" />, href: '/#how-it-works' },
        { label: 'Login', icon: <LogIn className="w-5 h-5" />, href: '/login' },
      ]
    case 'farmer':
      return [
        { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, href: '/farmer' },
        { label: 'Add Crop', icon: <PlusCircle className="w-5 h-5" />, href: '/farmer/add-crop' },
        { label: 'Best Place', icon: <TrendingUp className="w-5 h-5" />, href: '/farmer/best-place-to-sell', highlight: true },
        { label: 'Offers', icon: <Bell className="w-5 h-5" />, href: '/farmer/offers' },
        { label: 'Orders', icon: <Receipt className="w-5 h-5" />, href: '/farmer/transaction' },
      ]
    case 'buyer':
      return [
        { label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, href: '/buyer' },
        { label: 'Post', icon: <FileText className="w-5 h-5" />, href: '/buyer/requirement' },
        { label: 'Farmers', icon: <Users className="w-5 h-5" />, href: '/buyer/matching-farmers' },
        { label: 'Offers', icon: <ArrowLeftRight className="w-5 h-5" />, href: '/buyer/offers' },
        { label: 'Orders', icon: <Receipt className="w-5 h-5" />, href: '/buyer/transactions' },
      ]
    case 'admin':
      return [
        { label: 'Admin', icon: <ShieldCheck className="w-5 h-5" />, href: '/admin' },
        { label: 'Market', icon: <Map className="w-5 h-5" />, href: '/market-map' },
      ]
  }
}

export default function BottomTabBar({ role = 'public', fixed = true }: BottomTabBarProps) {
  const items = getTabItems(role)

  return (
    <nav
      className={`bg-white border-t border-neutral-200 ${
        fixed ? 'fixed bottom-0 left-0 right-0 z-40 md:hidden' : 'w-full'
      }`}
    >
      <div className="flex items-center justify-around px-2 py-2">
        {items.map((item) => (
          <Link
            key={`${item.label}-${item.href}`}
            to={item.href}
            className={`relative flex flex-col items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors min-w-0 no-underline
              ${item.highlight
                ? 'text-agri-600'
                : 'text-neutral-500 hover:text-neutral-700'
              }`}
          >
            <div className="relative">
              {item.icon}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent-500 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="truncate w-full text-center">{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
