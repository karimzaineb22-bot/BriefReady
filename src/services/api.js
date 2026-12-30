const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000'
).replace(/\/+$/, '')

export async function analyseRequest(request) {
  if (!request || request.trim().length < 20) {
    throw new Error('Please enter a project request with at least 20 characters.')
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}/api/analyse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        request: request.trim(),
      }),
    })
  } catch {
    throw new Error(
      'Cannot connect to the BriefReady backend. Make sure the Flask server is running on port 5000 and try again.'
    )
  }

  if (!response.ok) {
    let errorMessage = `Server returned an error (${response.status}).`
    try {
      const errData = await response.json()
      if (errData?.error) {
        errorMessage = errData.error
      }
    } catch {
      // Keep fallback status error message if response body is not JSON
    }
    throw new Error(errorMessage)
  }

  const data = await response.json()

  // Validate agreed API response structure
  const requiredArrays = [
    'confirmed',
    'unclear',
    'missing',
    'checklist',
    'questions',
  ]

  for (const field of requiredArrays) {
    if (!Array.isArray(data[field])) {
      throw new Error(`Invalid API response: "${field}" must be an array.`)
    }
  }

  if (!data.brief || typeof data.brief !== 'object') {
    throw new Error('Invalid API response: project brief is missing.')
  }

  return data
}

export async function checkBackendStatus() {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 3500)

  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    })
    return response.ok
  } catch {
    return false
  } finally {
    clearTimeout(timeoutId)
  }
}

export { API_BASE_URL }
