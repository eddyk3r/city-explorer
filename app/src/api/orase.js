const API_URL = 'http://localhost:3000/api'

export async function getOrase() {
  const response = await fetch(`${API_URL}/orase`)

  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }

  return response.json()
}