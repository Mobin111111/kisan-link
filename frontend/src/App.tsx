import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FarmerProvider } from './context/FarmerContext'
import { BuyerProvider } from './context/BuyerContext'
import type { ReactNode } from 'react'
import LandingPage from './pages/public/LandingPage'
import RoleSelection from './pages/public/RoleSelection'
import LoginPage from './pages/public/LoginPage'
import SignupPage from './pages/public/SignupPage'
import MarketMapPage from './pages/public/MarketMapPage'
import FarmerDashboard from './pages/farmer/FarmerDashboard'
import AddCrop from './pages/farmer/AddCrop'
import BestPlaceToSell from './pages/farmer/BestPlaceToSell'
import FarmerOffers from './pages/farmer/Offers'
import BuyerProfileFarmer from './pages/farmer/BuyerProfile'
import FarmerTransaction from './pages/farmer/Transaction'
import FarmerProfile from './pages/farmer/FarmerProfile'
import BuyerDashboard from './pages/buyer/BuyerDashboard'
import PostRequirement from './pages/buyer/PostRequirement'
import MatchedFarmers from './pages/buyer/MatchedFarmers'
import Compare from './pages/buyer/Compare'
import FarmerProfileBuyer from './pages/buyer/FarmerProfileBuyer'
import OffersSent from './pages/buyer/OffersSent'
import BuyerTransactions from './pages/buyer/BuyerTransactions'
import BuyerProfile from './pages/buyer/BuyerProfile'
import AdminDashboard from './pages/admin/AdminDashboard'
import DesignPreview from './pages/DesignPreview'

function getHomePath(role: 'farmer' | 'buyer' | 'admin') {
  if (role === 'farmer') return '/farmer'
  if (role === 'admin') return '/admin'
  return '/buyer'
}

function RequireAuth({ children, role }: { children: ReactNode; role?: 'farmer' | 'buyer' | 'admin' }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return <div>Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={getHomePath(user.role)} replace />
  }
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return null
  if (user) return <Navigate to={getHomePath(user.role)} replace />
  return <>{children}</>
}

function FarmerRoutes() {
  return (
    <FarmerProvider>
      <Routes>
        <Route index element={<FarmerDashboard />} />
        <Route path="crops" element={<AddCrop />} />
        <Route path="add-crop" element={<AddCrop />} />
        <Route path="best-place-to-sell" element={<BestPlaceToSell />} />
        <Route path="offers" element={<FarmerOffers />} />
        <Route path="buyer/:id" element={<BuyerProfileFarmer />} />
        <Route path="transaction" element={<FarmerTransaction />} />
        <Route path="profile" element={<FarmerProfile />} />
      </Routes>
    </FarmerProvider>
  )
}

function BuyerRoutes() {
  return (
    <BuyerProvider>
      <Routes>
        <Route index element={<BuyerDashboard />} />
        <Route path="requirement" element={<PostRequirement />} />
        <Route path="matching-farmers" element={<MatchedFarmers />} />
        <Route path="compare" element={<Compare />} />
        <Route path="farmer/:id" element={<FarmerProfileBuyer />} />
        <Route path="offers" element={<OffersSent />} />
        <Route path="transactions" element={<BuyerTransactions />} />
        <Route path="profile" element={<BuyerProfile />} />
      </Routes>
    </BuyerProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/market-map" element={<MarketMapPage />} />
          <Route path="/get-started" element={<PublicOnly><RoleSelection /></PublicOnly>} />
          <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><SignupPage /></PublicOnly>} />

          {/* Farmer - wrapped with RequireAuth */}
          <Route path="/farmer/*" element={
            <RequireAuth role="farmer"><FarmerRoutes /></RequireAuth>
          } />

          {/* Buyer - wrapped with RequireAuth */}
          <Route path="/buyer/*" element={
            <RequireAuth role="buyer"><BuyerRoutes /></RequireAuth>
          } />

          {/* Admin - wrapped with RequireAuth */}
          <Route path="/admin" element={
            <RequireAuth role="admin"><AdminDashboard /></RequireAuth>
          } />

          {/* Design */}
          <Route path="/design-preview" element={<DesignPreview />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
