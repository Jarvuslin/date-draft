import { NextResponse } from 'next/server'

interface GoogleAutocompleteSuggestion {
  placePrediction?: {
    placeId?: string
    text?: { text?: string }
    structuredFormat?: {
      mainText?: { text?: string }
      secondaryText?: { text?: string }
    }
  }
}

export async function GET(request: Request) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Google Places is not configured.' }, { status: 500 })
  }

  const { searchParams } = new URL(request.url)
  const input = searchParams.get('input')?.trim()
  const sessionToken = searchParams.get('sessionToken')?.trim()

  if (!input) {
    return NextResponse.json({ predictions: [] })
  }

  const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': [
        'suggestions.placePrediction.placeId',
        'suggestions.placePrediction.text.text',
        'suggestions.placePrediction.structuredFormat.mainText.text',
        'suggestions.placePrediction.structuredFormat.secondaryText.text',
      ].join(','),
    },
    body: JSON.stringify({
      input,
      sessionToken: sessionToken || undefined,
      includedRegionCodes: ['ca'],
      locationBias: {
        circle: {
          center: { latitude: 43.6532, longitude: -79.3832 },
          radius: 50000,
        },
      },
    }),
  })

  if (!response.ok) {
    return NextResponse.json({ error: 'Could not load places.' }, { status: response.status })
  }

  const data = await response.json()
  const predictions = ((data.suggestions ?? []) as GoogleAutocompleteSuggestion[])
    .map(suggestion => suggestion.placePrediction)
    .filter(Boolean)
    .map(prediction => ({
      placeId: prediction?.placeId ?? '',
      name: prediction?.structuredFormat?.mainText?.text ?? prediction?.text?.text ?? '',
      address: prediction?.structuredFormat?.secondaryText?.text ?? '',
    }))
    .filter(prediction => prediction.placeId && prediction.name)

  return NextResponse.json({ predictions })
}
