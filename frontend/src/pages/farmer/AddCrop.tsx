import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Wheat } from 'lucide-react'
import AppLayout from '../../components/AppLayout'
import Button from '../../components/Button'
import { useFarmer } from '../../context/FarmerContext'
import type { CropGrade, PickupTerms } from '../../lib/types'

const CROP_OPTIONS = [
  'Soybean',
  'Wheat',
  'Chickpea',
  'Corn',
  'Cotton',
  'Mustard',
  'Pigeon Pea',
  'Other',
]

const GRADE_OPTIONS: CropGrade[] = ['A', 'B', 'C']

interface FormErrors {
  cropName?: string
  variety?: string
  quantity?: string
  grade?: string
  askingPrice?: string
  harvestDate?: string
  pickupTerms?: string
}

export default function AddCrop() {
  const navigate = useNavigate()
  const { addListing } = useFarmer()

  const [cropName, setCropName] = useState('')
  const [variety, setVariety] = useState('')
  const [quantity, setQuantity] = useState('')
  const [grade, setGrade] = useState<CropGrade | ''>('')
  const [askingPrice, setAskingPrice] = useState('')
  const [harvestDate, setHarvestDate] = useState('')
  const [pickupTerms, setPickupTerms] = useState<PickupTerms | ''>('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validate = (): FormErrors => {
    const e: FormErrors = {}
    if (!cropName) e.cropName = 'Select a crop'
    if (!variety.trim()) e.variety = 'Enter a variety'
    if (!quantity || Number(quantity) <= 0) e.quantity = 'Enter a valid quantity'
    if (!grade) e.grade = 'Select a grade'
    if (!askingPrice || Number(askingPrice) <= 0)
      e.askingPrice = 'Enter a valid price'
    if (!harvestDate) e.harvestDate = 'Select harvest date'
    if (!pickupTerms) e.pickupTerms = 'Select pickup terms'
    return e
  }

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const formErrors = validate()
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors)
      return
    }
    setErrors({})
    setSubmitting(true)
    setSubmitError(null)

    try {
      await addListing({
        cropName,
        variety: variety.trim(),
        quantityQuintals: Number(quantity),
        grade: grade as CropGrade,
        askingPricePerQ: Number(askingPrice),
        harvestDate,
        pickupTerms: pickupTerms as PickupTerms,
      })
      navigate('/farmer')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create listing'
      setSubmitError(msg)
      setSubmitting(false)
    }
  }

  const fieldClass = (hasError: boolean) =>
    `w-full px-3 py-2.5 text-sm border rounded-lg bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-agri-500 transition-colors ${
      hasError ? 'border-red-400' : 'border-neutral-300'
    }`

  return (
    <AppLayout role="farmer">
      <div className="max-w-lg mx-auto px-4 py-6 pb-24 md:pb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-4 bg-transparent border-none cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-agri-50 flex items-center justify-center">
            <Wheat className="w-5 h-5 text-agri-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">Add New Crop</h1>
            <p className="text-xs text-neutral-500">
              List your crop for buyers to discover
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

          {/* Variety */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Variety *
            </label>
            <input
              type="text"
              placeholder="e.g. JS 9560, HD 3226"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              className={fieldClass(!!errors.variety)}
            />
            {errors.variety && (
              <p className="text-xs text-red-500 mt-1">{errors.variety}</p>
            )}
          </div>

          {/* Quantity + Grade row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Quantity (quintals) *
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 25"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={fieldClass(!!errors.quantity)}
              />
              {errors.quantity && (
                <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Grade *
              </label>
              <div className="flex gap-2">
                {GRADE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`flex-1 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      grade === g
                        ? 'bg-agri-600 text-white border-agri-600'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:border-agri-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              {errors.grade && (
                <p className="text-xs text-red-500 mt-1">{errors.grade}</p>
              )}
            </div>
          </div>

          {/* Asking Price */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Floor Price (₹ per quintal) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 4200"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              className={fieldClass(!!errors.askingPrice)}
            />
            {errors.askingPrice && (
              <p className="text-xs text-red-500 mt-1">{errors.askingPrice}</p>
            )}
          </div>

          {/* Harvest Date */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Harvest Date *
            </label>
            <input
              type="date"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className={fieldClass(!!errors.harvestDate)}
            />
            {errors.harvestDate && (
              <p className="text-xs text-red-500 mt-1">{errors.harvestDate}</p>
            )}
          </div>

          {/* Pickup Terms */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Pickup Terms *
            </label>
            <select
              value={pickupTerms}
              onChange={(e) => setPickupTerms(e.target.value as PickupTerms)}
              className={fieldClass(!!errors.pickupTerms)}
            >
              <option value="">Select terms</option>
              <option value="buyer_pickup">Buyer Pickup (no transport cost)</option>
              <option value="farmer_delivery">Farmer Delivery</option>
            </select>
            {errors.pickupTerms && (
              <p className="text-xs text-red-500 mt-1">{errors.pickupTerms}</p>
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
            List Crop
          </Button>
        </form>
      </div>
    </AppLayout>
  )
}
