
const API_BASE_URL = 'http://127.0.0.1:5000'

export async function analyseRequest(request) {
  if (!request || request.trim().length < 20) {
    throw new Error('Please enter a project request with more detail.')
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}/api/analyse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        request: request.trim()
      })
    })
  } catch {
    throw new Error(
      'Cannot connect to the server. Please check whether the backend is running.'
    )
  }

  if (!response.ok) {
    throw new Error(`Server returned an error: ${response.status}`)
  }

  const data = await response.json()

  // Check that the response follows our agreed API structure.
  const requiredArrays = [
    'confirmed',
    'unclear',
    'missing',
    'checklist',
    'questions'
  ]

  for (const field of requiredArrays) {
    if (!Array.isArray(data[field])) {
      throw new Error(`Invalid API response: ${field} must be an array.`)
    }
  }

  if (!data.brief || typeof data.brief !== 'object') {
    throw new Error('Invalid API response: project brief is missing.')
  }

  return data
}

export async function checkBackendStatus() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`)
    return response.ok
  } catch {
    return false
  }
}
