import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type {
  Requirement,
  BuyerOffer,
  BuyerOfferStatus,
  Transaction,
  Rating,
} from '../lib/types'
import { useAuth } from './AuthContext'
import {
  fetchBuyerRequirements,
  createRequirement,
  fetchMatchingFarmers,
  createOffer,
  fetchOffers,
  respondToOffer,
  fetchTransactions,
  advanceTransactionStageApi,
  type RequirementDto,
  type MatchingFarmerResult,
  type OfferDto,
  type TransactionDto,
} from '../lib/api'

interface BuyerContextValue {
  requirements: Requirement[]
  buyerOffers: BuyerOffer[]
  transactions: Transaction[]
  ratings: Rating[]
  compareList: string[]
  matchedFarmers: MatchingFarmerResult[]
  activeRequirementId: string
  isLoadingRequirements: boolean
  isLoadingMatches: boolean
  isLoadingOffers: boolean
  isLoadingTransactions: boolean
  refreshRequirements: () => Promise<void>
  refreshOffers: () => Promise<void>
  refreshTransactions: () => Promise<void>
  addRequirement: (data: Omit<Requirement, 'id' | 'buyerId' | 'createdAt'>) => Promise<string>
  sendOffer: (requirementId: string, listingId: string, price: number, quantity: number) => Promise<void>
  updateBuyerOfferStatus: (offerId: string, status: BuyerOfferStatus, counterPrice?: number) => Promise<void>
  advanceTransactionStage: (transactionId: string) => Promise<void>
  submitRating: (transactionId: string, score: number, comment: string) => void
  toggleCompare: (farmerId: string) => void
  loadMatchedFarmers: (requirementId: string) => Promise<void>
  getRequirementById: (id: string) => Requirement | undefined
  getBuyerOfferById: (id: string) => BuyerOffer | undefined
  getTransactionByOfferId: (offerId: string) => Transaction | undefined
}

const BuyerContext = createContext<BuyerContextValue | null>(null)

let nextRatingId = 200

function mapBuyerOfferDto(dto: OfferDto): BuyerOffer {
  return {
    id: dto.id,
    listingId: dto.listingId,
    requirementId: dto.requirementId,
    farmerId: dto.farmerId,
    farmerName: dto.farmerName,
    isVerified: dto.farmerVerified,
    cropName: dto.cropName,
    quantityQuintals: Number(dto.quantity),
    offeredPricePerQ: Number(dto.offeredPricePerQ),
    transportCost: Number(dto.transportCost),
    netTotal: Number(dto.netTotal),
    status: dto.status,
    farmerCounterPrice: dto.counterPrice ?? undefined,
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

export function BuyerProvider({ children }: { children: ReactNode }) {
  const { token, user, refreshUser } = useAuth()
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [isLoadingRequirements, setIsLoadingRequirements] = useState(true)
  const [matchedFarmers, setMatchedFarmers] = useState<MatchingFarmerResult[]>([])
  const [activeRequirementId, setActiveRequirementId] = useState('')
  const [isLoadingMatches, setIsLoadingMatches] = useState(false)

  const [buyerOffers, setBuyerOffers] = useState<BuyerOffer[]>([])
  const [isLoadingOffers, setIsLoadingOffers] = useState(true)

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true)

  const [ratings, setRatings] = useState<Rating[]>([])
  const [compareList, setCompareList] = useState<string[]>([])

  const refreshRequirements = useCallback(async () => {
    if (!token || user?.role !== 'buyer') {
      setRequirements([])
      setIsLoadingRequirements(false)
      return
    }
    try {
      setIsLoadingRequirements(true)
      const res = await fetchBuyerRequirements(token)
      const mapped: Requirement[] = res.requirements.map((dto: RequirementDto) => ({
        id: dto.id,
        buyerId: dto.buyerId,
        cropName: dto.cropName,
        minQuantity: Number(dto.minQuantity),
        targetGrade: dto.targetGrade as Requirement['targetGrade'],
        maxBudgetPerQ: Number(dto.maxBudgetPerQ),
        maxDistanceKm: Number(dto.maxDistanceKm),
        preferredLogistics: dto.preferredLogistics as Requirement['preferredLogistics'],
        validTill: dto.validTill ? String(dto.validTill).slice(0, 10) : '',
        createdAt: dto.createdAt ? String(dto.createdAt).slice(0, 10) : '',
      }))
      setRequirements(mapped)
    } catch (err) {
      console.error('Failed to load requirements', err)
    } finally {
      setIsLoadingRequirements(false)
    }
  }, [token, user?.role])

  const refreshOffers = useCallback(async () => {
    if (!token || user?.role !== 'buyer') {
      setBuyerOffers([])
      setIsLoadingOffers(false)
      return
    }
    try {
      setIsLoadingOffers(true)
      const res = await fetchOffers(token)
      setBuyerOffers(res.offers.map(mapBuyerOfferDto))
    } catch (err) {
      console.error('Failed to load offers', err)
    } finally {
      setIsLoadingOffers(false)
    }
  }, [token, user?.role])

  const refreshTransactions = useCallback(async () => {
    if (!token || user?.role !== 'buyer') {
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
    refreshRequirements()
    refreshOffers()
    refreshTransactions()
  }, [refreshRequirements, refreshOffers, refreshTransactions])

  const addRequirement = async (
    data: Omit<Requirement, 'id' | 'buyerId' | 'createdAt'>
  ) => {
    if (!token) throw new Error('Unauthenticated')
    const res = await createRequirement(token, data as unknown as Record<string, unknown>)
    await refreshRequirements()
    return res.requirement.id
  }

  const loadMatchedFarmers = useCallback(async (requirementId: string) => {
    if (!token) return
    setActiveRequirementId(requirementId)
    try {
      setIsLoadingMatches(true)
      const res = await fetchMatchingFarmers(token, requirementId)
      setMatchedFarmers(res.results)
    } catch (err) {
      console.error('Failed to load matches', err)
      setMatchedFarmers([])
    } finally {
      setIsLoadingMatches(false)
    }
  }, [token])

  const sendOffer = async (
    requirementId: string,
    listingId: string,
    price: number,
    quantity: number
  ) => {
    if (!token) throw new Error('Unauthenticated')
    await createOffer(token, {
      requirementId,
      listingId,
      offeredPricePerQ: price,
      quantity,
    })
    await refreshOffers()
  }

  const updateBuyerOfferStatus = async (
    offerId: string,
    status: BuyerOfferStatus,
    counterPrice?: number
  ) => {
    if (!token) throw new Error('Unauthenticated')
    const actionMap: Record<Exclude<BuyerOfferStatus, 'pending'>, 'accept' | 'reject' | 'counter'> = {
      accepted: 'accept',
      rejected: 'reject',
      countered: 'counter',
    }
    if (status === 'pending') return
    await respondToOffer(token, offerId, {
      action: actionMap[status],
      counterPrice,
    })
    await Promise.all([refreshOffers(), refreshTransactions()])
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
      id: `br${++nextRatingId}`,
      transactionId,
      fromUserId: user?.id || 'unknown',
      toUserId: tx.farmerId || tx.buyerId,
      score,
      comment,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setRatings((prev) => [...prev, newRating])
  }

  const toggleCompare = (farmerId: string) => {
    setCompareList((prev) => {
      if (prev.includes(farmerId)) {
        return prev.filter((id) => id !== farmerId)
      }
      if (prev.length >= 3) return prev
      return [...prev, farmerId]
    })
  }

  const getRequirementById = (id: string) =>
    requirements.find((r) => r.id === id)

  const getBuyerOfferById = (id: string) =>
    buyerOffers.find((o) => o.id === id)

  const getTransactionByOfferId = (offerId: string) =>
    transactions.find((t) => t.offerId === offerId)

  return (
    <BuyerContext.Provider
      value={{
        requirements,
        buyerOffers,
        transactions,
        ratings,
        compareList,
        matchedFarmers,
        activeRequirementId,
        isLoadingRequirements,
        isLoadingMatches,
        isLoadingOffers,
        isLoadingTransactions,
        refreshRequirements,
        refreshOffers,
        refreshTransactions,
        addRequirement,
        sendOffer,
        updateBuyerOfferStatus,
        advanceTransactionStage,
        submitRating,
        toggleCompare,
        loadMatchedFarmers,
        getRequirementById,
        getBuyerOfferById,
        getTransactionByOfferId,
      }}
    >
      {children}
    </BuyerContext.Provider>
  )
}

export function useBuyer() {
  const ctx = useContext(BuyerContext)
  if (!ctx) throw new Error('useBuyer must be used within BuyerProvider')
  return ctx
}
