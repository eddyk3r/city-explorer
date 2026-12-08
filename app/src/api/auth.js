const API_URL = 'http://localhost:3000/api/auth'

// Trimite email + parola la una dintre rutele de autentificare.
// Corpul se citeste INAINTE de response.ok: mesajul de eroare e chiar in el.
async function trimite(cale, email, parola) {
  const response = await fetch(`${API_URL}/${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })
  const corp = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(corp.eroare ?? `Serverul a răspuns cu ${response.status}`)
  }
  return corp
}

export function inregistrare(email, parola) {
  return trimite('inregistrare', email, parola)
}

export function autentificare(email, parola) {
  return trimite('autentificare', email, parola)
}
