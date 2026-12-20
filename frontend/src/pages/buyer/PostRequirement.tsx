import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useBuyer } from '../../context/BuyerContext'
import type { CropGrade, PickupTerms } from '../../lib/types'

const CROP_OPTIONS = ['Wheat', 'Soybean', 'Chickpea', 'Rice', 'Cotton', 'Maize']
const GRADE_OPTIONS: CropGrade[] = ['A', 'B', 'C']

interface FormErrors {
  cropName?: string
  minQuantity?: string
  targetGrade?: string
  maxBudgetPerQ?: string
  maxDistanceKm?: string
  preferredLogistics?: string
  validTill?: string
}

export default function PostRequirement() {
  const navigate = useNavigate()
  const { addRequirement } = useBuyer()

  const [cropName, setCropName] = useState('')
  const [minQuantity, setMinQuantity] = useState('')
  const [targetGrade, setTargetGrade] = useState<CropGrade | ''>('')
  const [maxBudgetPerQ, setMaxBudgetPerQ] = useState('')
  const [maxDistanceKm, setMaxDistanceKm] = useState('')
  const [preferredLogistics, setPreferredLogistics] = useState<PickupTerms | ''>('')
  const [validTill, setValidTill] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validate = (): FormErrors => {
    const e: FormErrors = {}
    if (!cropName) e.cropName = 'Select a crop'
    if (!minQuantity || Number(minQuantity) <= 0)
      e.minQuantity = 'Enter a valid quantity'
    if (!targetGrade) e.targetGrade = 'Select a target grade'
    if (!maxBudgetPerQ || Number(maxBudgetPerQ) <= 0)
      e.maxBudgetPerQ = 'Enter a valid budget'
    if (!maxDistanceKm || Number(maxDistanceKm) <= 0)
      e.maxDistanceKm = 'Enter a valid distance'
    if (!preferredLogistics) e.preferredLogistics = 'Select logistics preference'
    if (!validTill) e.validTill = 'Select a valid till date'
    return e
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length > 0) {
      setErrors(e)
      return
    }
    setErrors({})
    setSubmitting(true)
    setSubmitError(null)

    try {
      const reqId = await addRequirement({
        cropName,
        minQuantity: Number(minQuantity),
        targetGrade: targetGrade as CropGrade,
        maxBudgetPerQ: Number(maxBudgetPerQ),
        maxDistanceKm: Number(maxDistanceKm),
        preferredLogistics: preferredLogistics as PickupTerms,
        validTill,
      })
      navigate(`/buyer/matching-farmers?req=${reqId}`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to post requirement'
      setSubmitError(msg)
      setSubmitting(false)
    }
  }

  const fieldClass = (hasError: boolean) =>
    `w-full px-3 py-2.5 text-sm border rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
      hasError ? 'border-red-400' : 'border-neutral-300'
    }`

  return (
    <AppLayout role="buyer">
      <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 bg-transparent border-none cursor-pointer p-0"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-agri-50 flex items-center justify-center">
            <FileText className="w-5 h-5 text-agri-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              Post Requirement
            </h1>
            <p className="text-xs text-neutral-500">
              Tell farmers what you need — we'll find the best matches
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
        >
          {/* Crop Name */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Crop Name *
            </label>
            <select
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className={fieldClass(!!errors.cropName)}
            >
              <option value="">Select crop</option>
              {CROP_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.cropName && (
              <p className="text-xs text-red-500 mt-1">{errors.cropName}</p>
            )}
          </div>

          {/* Min Quantity + Target Grade */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Min Quantity (Q) *
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 30"
                value={minQuantity}
                onChange={(e) => setMinQuantity(e.target.value)}
                className={fieldClass(!!errors.minQuantity)}
              />
              {errors.minQuantity && (
                <p className="text-xs text-red-500 mt-1">{errors.minQuantity}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Target Grade *
              </label>
              <div className="flex gap-2">
                {GRADE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTargetGrade(g)}
                    className={`flex-1 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      targetGrade === g
                        ? 'bg-agri-600 text-white border-agri-600'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:border-agri-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              {errors.targetGrade && (
                <p className="text-xs text-red-500 mt-1">{errors.targetGrade}</p>
              )}
            </div>
          </div>

          {/* Max Budget */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Max Budget (₹ per quintal) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 2500"
              value={maxBudgetPerQ}
              onChange={(e) => setMaxBudgetPerQ(e.target.value)}
              className={fieldClass(!!errors.maxBudgetPerQ)}
            />
            {errors.maxBudgetPerQ && (
              <p className="text-xs text-red-500 mt-1">{errors.maxBudgetPerQ}</p>
            )}
          </div>

          {/* Max Distance */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Max Distance (km) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 100"
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(e.target.value)}
              className={fieldClass(!!errors.maxDistanceKm)}
            />
            {errors.maxDistanceKm && (
              <p className="text-xs text-red-500 mt-1">{errors.maxDistanceKm}</p>
            )}
          </div>

          {/* Preferred Logistics */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Preferred Logistics *
            </label>
            <select
              value={preferredLogistics}
              onChange={(e) =>
                setPreferredLogistics(e.target.value as PickupTerms)
              }
              className={fieldClass(!!errors.preferredLogistics)}
            >
              <option value="">Select preference</option>
              <option value="buyer_pickup">I'll pick up (buyer pickup)</option>
              <option value="farmer_delivery">Farmer delivers to me</option>
            </select>
            {errors.preferredLogistics && (
              <p className="text-xs text-red-500 mt-1">
                {errors.preferredLogistics}
              </p>
            )}
          </div>

          {/* Valid Till */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Valid Till *
            </label>
            <input
              type="date"
              value={validTill}
              onChange={(e) => setValidTill(e.target.value)}
              className={fieldClass(!!errors.validTill)}
            />
            {errors.validTill && (
              <p className="text-xs text-red-500 mt-1">{errors.validTill}</p>
            )}
          </div>

          {submitError && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
              {submitError}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full mt-2"
          >
            Post Requirement
          </Button>
        </form>
      </div>
    </AppLayout>
  )
}
