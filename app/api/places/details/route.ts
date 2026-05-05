import { NextResponse } from 'next/server'

interface GooglePlaceDetails {
  id?: string
  displayName?: { text?: string }
  formattedAddress?: string
  location?: {
    latitude?: number
    longitude?: number
  }
}

export async function GET(request: Request) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Google Places is not configured.' }, { status: 500 })
  }

  const { searchParams } = new URL(request.url)
  const placeId = searchParams.get('placeId')?.trim()
  const sessionToken = searchParams.get('sessionToken')?.trim()

  if (!placeId) {
    return NextResponse.json({ error: 'Place ID is required.' }, { status: 400 })
  }

  const detailsUrl = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`)
  if (sessionToken) detailsUrl.searchParams.set('sessionToken', sessionToken)

  const response = await fetch(detailsUrl, {
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'id,displayName,formattedAddress,location',
    },
  })

  if (!response.ok) {
    return NextResponse.json({ error: 'Could not load place details.' }, { status: response.status })
  }

  const place = (await response.json()) as GooglePlaceDetails

  return NextResponse.json({
    place: {
      placeId: place.id ?? placeId,
      name: place.displayName?.text ?? '',
      formattedAddress: place.formattedAddress ?? '',
      latitude: place.location?.latitude ?? null,
      longitude: place.location?.longitude ?? null,
    },
  })
}
