'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { CalendarDays, Clock3, MapPin } from 'lucide-react'
import { updateSpecificsAction } from '@/app/actions'
import { DateTimeInput } from '@/components/date-time-input'

interface Props {
  planId: string
  initialVenue: string | null
  initialAddress: string | null
  initialPlaceId: string | null
  initialLatitude: number | null
  initialLongitude: number | null
  initialDate: string | null
  initialTime: string | null
  onSaved?: (specifics: SavedSpecifics) => void
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

interface PlacePrediction {
  placeId: string
  name: string
  address: string
}

interface SelectedPlace {
  name: string
  formattedAddress: string
  placeId: string
  latitude: number
  longitude: number
}

interface SavedSpecifics {
  venue: string
  address: string | null
  placeId: string | null
  latitude: number | null
  longitude: number | null
  date: string
  time: string
}

function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function defaultDate() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return toDateValue(date)
}

function fromDateValue(value: string | null) {
  if (!value) return undefined
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function toTimeInputValue(value: string | null) {
  if (!value) return '19:00'

  const twentyFourHour = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (twentyFourHour) {
    return `${twentyFourHour[1].padStart(2, '0')}:${twentyFourHour[2]}`
  }

  const twelveHour = value.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i)
  if (!twelveHour) return '19:00'

  let hour = Number(twelveHour[1])
  const minute = twelveHour[2] ?? '00'
  const period = twelveHour[3].toUpperCase()
  if (period === 'PM' && hour < 12) hour += 12
  if (period === 'AM' && hour === 12) hour = 0
  return `${String(hour).padStart(2, '0')}:${minute}`
}

function formatFullDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  const parsed = new Date(year, month - 1, day)
  return `${WEEKDAYS[parsed.getDay()]}, ${MONTHS[month - 1]} ${day}`
}

function formatTime(value: string) {
  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return value
  const hour = Number(match[1])
  const minute = match[2]
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${String(displayHour).padStart(2, '0')}:${minute} ${period}`
}

function formatSavedAddress(value: string | null | undefined) {
  if (!value) return ''
  return value
    .replace(/,\s*(Canada|United States|USA)$/i, '')
    .trim()
}

function createSessionToken() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)
}

export default function SpecificsCard({
  planId,
  initialVenue,
  initialAddress,
  initialPlaceId,
  initialLatitude,
  initialLongitude,
  initialDate,
  initialTime,
  onSaved,
}: Props) {
  const hasSavedSpecifics = Boolean(initialVenue && initialDate && initialTime)
  const [saved, setSaved] = useState(hasSavedSpecifics)
  const [editing, setEditing] = useState(!hasSavedSpecifics)
  const [venue, setVenue] = useState(initialVenue ?? '')
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlace | null>(() => {
    if (!initialVenue || !initialAddress || !initialPlaceId || initialLatitude == null || initialLongitude == null) {
      return null
    }
    return {
      name: initialVenue,
      formattedAddress: initialAddress,
      placeId: initialPlaceId,
      latitude: initialLatitude,
      longitude: initialLongitude,
    }
  })
  const [predictions, setPredictions] = useState<PlacePrediction[]>([])
  const [placesLoading, setPlacesLoading] = useState(false)
  const [placesError, setPlacesError] = useState<string | null>(null)
  const [date, setDate] = useState(initialDate ?? '')
  const [time, setTime] = useState(toTimeInputValue(initialTime))
  const [minDate, setMinDate] = useState<Date | undefined>(undefined)
  const [venueOpen, setVenueOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const sessionTokenRef = useRef<string>(createSessionToken())

  const selectedDate = fromDateValue(date)
  const savedAddress = formatSavedAddress(selectedPlace?.formattedAddress ?? initialAddress)

  useEffect(() => {
    setMinDate(fromDateValue(toDateValue(new Date())))
    if (!initialDate) setDate(defaultDate())
  }, [initialDate])

  useEffect(() => {
    const query = venue.trim()
    if (!venueOpen || query.length < 2 || selectedPlace?.name === query) {
      setPredictions([])
      setPlacesLoading(false)
      setPlacesError(null)
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setPlacesLoading(true)
      setPlacesError(null)
      try {
        const params = new URLSearchParams({
          input: query,
          sessionToken: sessionTokenRef.current,
        })
        const response = await fetch(`/api/places/autocomplete?${params}`, { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error ?? 'Could not load places.')
        setPredictions(data.predictions ?? [])
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setPredictions([])
          setPlacesError((err as Error).message)
        }
      } finally {
        if (!controller.signal.aborted) setPlacesLoading(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [selectedPlace?.name, venue, venueOpen])

  async function handleSelectPlace(prediction: PlacePrediction) {
    setVenue(prediction.name)
    setVenueOpen(false)
    setPlacesLoading(true)
    setPlacesError(null)
    setError(null)

    try {
      const params = new URLSearchParams({
        placeId: prediction.placeId,
        sessionToken: sessionTokenRef.current,
      })
      const response = await fetch(`/api/places/details?${params}`)
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not load place details.')
      const place = data.place as SelectedPlace
      if (!place.name || !place.formattedAddress || !place.placeId) {
        throw new Error('This place is missing address details.')
      }
      if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
        throw new Error('This place is missing location details.')
      }
      setSelectedPlace(place)
      setVenue(place.name || prediction.name)
      sessionTokenRef.current = createSessionToken()
    } catch (err) {
      setSelectedPlace(null)
      setPlacesError((err as Error).message)
      setVenueOpen(true)
    } finally {
      setPlacesLoading(false)
    }
  }

  function handleSave() {
    setError(null)
    if (!selectedPlace) {
      setError('Choose a venue from the place results.')
      return
    }
    startTransition(async () => {
      const result = await updateSpecificsAction(planId, selectedPlace, date, time)
      if (result?.error) {
        setError(result.error)
        return
      }
      onSaved?.({
        venue: selectedPlace.name,
        address: selectedPlace.formattedAddress,
        placeId: selectedPlace.placeId,
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        date,
        time,
      })
      setSaved(true)
      setEditing(false)
    })
  }

  if (!editing) {
    return (
      <div className="specifics-card specifics-card-saved">
        <div className="specifics-header">
          <div className="specifics-title">
            <span className="specifics-dot" />
            <span className="t-micro">Set the specifics</span>
          </div>
          <button type="button" className="btn btn-quiet specifics-edit" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
        <div className="specifics-saved-body">
          <div className="specifics-saved-title">{venue}</div>
          <div className="specifics-saved-when">
            {date && (
              <span className="specifics-saved-item">
                <CalendarDays aria-hidden="true" className="specifics-saved-icon" />
                {formatFullDate(date)}
              </span>
            )}
            {time && (
              <span className="specifics-saved-item">
                <Clock3 aria-hidden="true" className="specifics-saved-icon" />
                {formatTime(time)}
              </span>
            )}
          </div>
          {savedAddress && (
            <div className="specifics-saved-address">
              <MapPin aria-hidden="true" className="specifics-saved-icon" />
              <span>{savedAddress}</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="specifics-card specifics-card-editing">
      <div className="specifics-header">
        <div className="specifics-title">
          <span className="specifics-dot" />
          <span className="t-micro">Set the specifics</span>
        </div>
        {saved && (
          <button type="button" className="specifics-dismiss" onClick={() => setEditing(false)}>
            Done
          </button>
        )}
      </div>

      <div className="specifics-fields">
        <div className="specifics-combobox">
          <label className="field-label" htmlFor="specifics-venue">Exact venue</label>
          <input
            id="specifics-venue"
            className="field field-sunk specifics-field"
            type="text"
            placeholder="Search a venue"
            value={venue}
            onFocus={() => setVenueOpen(true)}
            onChange={event => {
              setVenue(event.target.value)
              setSelectedPlace(null)
              setVenueOpen(true)
            }}
            autoComplete="off"
          />
          {venueOpen && venue.trim().length >= 2 && (
            <div className="specifics-menu" role="listbox">
              {placesLoading && <div className="specifics-status">Searching places...</div>}
              {!placesLoading && placesError && <div className="specifics-status">{placesError}</div>}
              {!placesLoading && !placesError && predictions.length === 0 && (
                <div className="specifics-status">No places found.</div>
              )}
              {!placesLoading && !placesError && predictions.map(option => (
                <button
                  key={option.placeId}
                  type="button"
                  className="specifics-option"
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => handleSelectPlace(option)}
                >
                  <span className="specifics-option-main">{option.name}</span>
                  <span className="specifics-option-address">{option.address}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <DateTimeInput
          date={selectedDate}
          time={time}
          minDate={minDate}
          onDateChange={value => {
            if (value) setDate(toDateValue(value))
          }}
          onTimeChange={setTime}
        />
      </div>

      {error && <div className="error-banner" style={{ marginTop: 12 }}>{error}</div>}

      <div className="specifics-footer">
        <span className="t-meta" style={{ fontSize: 12 }}>Only the two of you can see this.</span>
        <button
          className="btn btn-primary specifics-save"
          onClick={handleSave}
          disabled={isPending || !selectedPlace || !date || !time}
        >
          {isPending ? 'Saving...' : 'Save'}
        </button>
      </div>
    </div>
  )
}
