import type { ReactNode } from 'react'
import Navbar from './Navbar'
import BottomTabBar from './BottomTabBar'

type AppRole = 'public' | 'farmer' | 'buyer' | 'admin'

interface AppLayoutProps {
  role?: AppRole
  children: ReactNode
}

export default function AppLayout({ role = 'public', children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="md:block hidden">
        <Navbar role={role} />
      </div>

      <main className="pb-16 md:pb-0">
        {children}
      </main>

      <div className="md:hidden">
        <BottomTabBar role={role} />
      </div>
    </div>
  )
}
