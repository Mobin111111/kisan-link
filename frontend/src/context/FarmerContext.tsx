import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type {
  CropListing,
  Offer,
  Transaction,
  Rating,
  OfferStatus,
} from '../lib/types'
import { INITIAL_RATINGS } from '../lib/mockData'
import { useAuth } from './AuthContext'
import {
  fetchFarmerListings,
  createListing,
  fetchOffers,
  respondToOffer,
  fetchTransactions,
  advanceTransactionStageApi,
  type CropListingDto,
  type OfferDto,
  type TransactionDto,
} from '../lib/api'

interface FarmerContextValue {
  listings: CropListing[]
  offers: Offer[]
  transactions: Transaction[]
  ratings: Rating[]
  isLoadingListings: boolean
  isLoadingOffers: boolean
  isLoadingTransactions: boolean
  refreshListings: () => Promise<void>
  refreshOffers: () => Promise<void>
  refreshTransactions: () => Promise<void>
  addListing: (listing: Omit<CropListing, 'id' | 'farmerId' | 'status' | 'createdAt'>) => Promise<void>
  updateOfferStatus: (offerId: string, status: OfferStatus, counterPrice?: number) => Promise<void>
  advanceTransactionStage: (transactionId: string) => Promise<void>
  submitRating: (transactionId: string, score: number, comment: string) => void
  getListingById: (id: string) => CropListing | undefined
  getOfferById: (id: string) => Offer | undefined
  getTransactionByOfferId: (offerId: string) => Transaction | undefined
}

const FarmerContext = createContext<FarmerContextValue | null>(null)

let nextRatingId = 100

function mapOfferDto(dto: OfferDto): Offer {
  return {
    id: dto.id,
    listingId: dto.listingId,
    requirementId: dto.requirementId,
    buyerId: dto.buyerId,
    buyerName: dto.buyerName,
    isVerified: dto.buyerVerified,
    cropName: dto.cropName,
    quantityQuintals: Number(dto.quantity),
    offeredPricePerQ: Number(dto.offeredPricePerQ),
    transportCost: Number(dto.transportCost),
    netTotal: Number(dto.netTotal),
    status: dto.status,
    counterPrice: dto.counterPrice ?? undefined,
    negotiationRound: dto.negotiationRound,
    waitingFor: dto.waitingFor,
    transactionId: dto.transactionId,
    createdAt: dto.createdAt ? String(dto.createdAt).slice(0, 10) : '',
  }
}

function mapTransactionDto(dto: TransactionDto): Transaction {
  return {
    id: dto.id,
    offerId: dto.offerId,
    buyerId: dto.buyerId,
    buyerName: dto.buyerName,
    farmerId: dto.farmerId,
    farmerName: dto.farmerName,
    cropName: dto.cropName,
    quantityQuintals: Number(dto.quantityQuintals),
    totalAmount: Number(dto.totalAmount),
    netTotal: Number(dto.netTotal),
    transportCost: Number(dto.transportCost),
    stage: dto.stage,
    deliveryMode: dto.deliveryMode,
    createdAt: dto.createdAt ? String(dto.createdAt).slice(0, 10) : '',
  }
}

export function FarmerProvider({ children }: { children: ReactNode }) {
  const { token, user, refreshUser } = useAuth()
  const [listings, setListings] = useState<CropListing[]>([])
  const [isLoadingListings, setIsLoadingListings] = useState(true)

  const [offers, setOffers] = useState<Offer[]>([])
  const [isLoadingOffers, setIsLoadingOffers] = useState(true)

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true)

  const [ratings, setRatings] = useState<Rating[]>(INITIAL_RATINGS)

  const refreshListings = useCallback(async () => {
    if (!token || user?.role !== 'farmer') {
      setListings([])
      setIsLoadingListings(false)
      return
    }
    try {
      setIsLoadingListings(true)
      const res = await fetchFarmerListings(token)
      const mapped: CropListing[] = res.listings.map((dto: CropListingDto) => ({
        id: dto.id,
        farmerId: dto.farmerId,
        cropName: dto.cropName,
        variety: dto.variety,
        quantityQuintals: Number(dto.quantityQuintals),
        grade: dto.grade as CropListing['grade'],
        askingPricePerQ: Number(dto.askingPricePerQ),
        harvestDate: dto.harvestDate ? String(dto.harvestDate).slice(0, 10) : '',
        pickupTerms: dto.pickupTerms as CropListing['pickupTerms'],
        status: dto.status as CropListing['status'],
        createdAt: dto.createdAt ? String(dto.createdAt).slice(0, 10) : '',
      }))
      setListings(mapped)
    } catch (err) {
      console.error('Failed to load listings', err)
    } finally {
      setIsLoadingListings(false)
    }
  }, [token, user?.role])

  const refreshOffers = useCallback(async () => {
    if (!token || user?.role !== 'farmer') {
      setOffers([])
      setIsLoadingOffers(false)
      return
    }
    try {
      setIsLoadingOffers(true)
      const res = await fetchOffers(token)
      setOffers(res.offers.map(mapOfferDto))
    } catch (err) {
      console.error('Failed to load offers', err)
    } finally {
      setIsLoadingOffers(false)
    }
  }, [token, user?.role])

  const refreshTransactions = useCallback(async () => {
    if (!token || user?.role !== 'farmer') {
      setTransactions([])
      setIsLoadingTransactions(false)
      return
    }
    try {
      setIsLoadingTransactions(true)
      const res = await fetchTransactions(token)
      setTransactions(res.transactions.map(mapTransactionDto))
    } catch (err) {
      console.error('Failed to load transactions', err)
    } finally {
      setIsLoadingTransactions(false)
    }
  }, [token, user?.role])

  useEffect(() => {
    refreshListings()
    refreshOffers()
    refreshTransactions()
  }, [refreshListings, refreshOffers, refreshTransactions])

  const addListing = async (
    data: Omit<CropListing, 'id' | 'farmerId' | 'status' | 'createdAt'>
  ) => {
    if (!token) throw new Error('Unauthenticated')
    await createListing(token, data as unknown as Record<string, unknown>)
    await refreshListings()
  }

  const updateOfferStatus = async (
    offerId: string,
    status: OfferStatus,
    counterPrice?: number
  ) => {
    if (!token) throw new Error('Unauthenticated')
    const actionMap: Record<Exclude<OfferStatus, 'pending'>, 'accept' | 'reject' | 'counter'> = {
      accepted: 'accept',
      rejected: 'reject',
      countered: 'counter',
    }
    if (status === 'pending') return
    await respondToOffer(token, offerId, {
      action: actionMap[status],
      counterPrice,
    })
    await Promise.all([refreshOffers(), refreshTransactions(), refreshListings()])
  }

  const advanceTransactionStage = async (transactionId: string) => {
    if (!token) throw new Error('Unauthenticated')
    const res = await advanceTransactionStageApi(token, transactionId)
    await refreshTransactions()
    if (res.transaction.stage === 'completed') {
      await refreshUser()
    }
  }

  const submitRating = (
    transactionId: string,
    score: number,
    comment: string
  ) => {
    const tx = transactions.find((t) => t.id === transactionId)
    if (!tx) return
    const newRating: Rating = {
      id: `r${++nextRatingId}`,
      transactionId,
      fromUserId: user?.id || 'unknown',
      toUserId: tx.buyerId,
      score,
      comment,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setRatings((prev) => [...prev, newRating])
  }

  const getListingById = (id: string) => listings.find((l) => l.id === id)
  const getOfferById = (id: string) => offers.find((o) => o.id === id)
  const getTransactionByOfferId = (offerId: string) =>
    transactions.find((t) => t.offerId === offerId)

  return (
    <FarmerContext.Provider
      value={{
        listings,
        offers,
        transactions,
        ratings,
        isLoadingListings,
        isLoadingOffers,
        isLoadingTransactions,
        refreshListings,
        refreshOffers,
        refreshTransactions,
        addListing,
        updateOfferStatus,
        advanceTransactionStage,
        submitRating,
        getListingById,
        getOfferById,
        getTransactionByOfferId,
      }}
    >
      {children}
    </FarmerContext.Provider>
  )
}

export function useFarmer() {
  const ctx = useContext(FarmerContext)
  if (!ctx) throw new Error('useFarmer must be used within FarmerProvider')
  return ctx
}
