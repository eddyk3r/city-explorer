import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'

const router = Router()

// Un hash calculat o singură dată, folosit când emailul nu există.
// Așa ruta rulează bcrypt.compare în ambele situații de eșec și durează la fel
// (secțiunea 6: mesajul identic nu ajunge dacă durata diferă).
const HASH_FALS = bcrypt.hashSync('parola-care-nu-exista', 10)

const MESAJ_ESEC = 'Email sau parolă greșite.'

// ---------- Exercițiul 1b: înregistrarea ----------
router.post('/inregistrare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ eroare: 'Emailul lipsește sau nu conține @.' })
  }
  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }

  const emailCurat = email.trim().toLowerCase()
  // Costul 10 = 2^10 treceri. Fișa, punctul 2, rândul 3: se pune temporar 12, apoi înapoi 10.
  const hash = await bcrypt.hash(parola, 10)

  try {
    const [rezultat] = await pool.query(
      'INSERT INTO utilizatori (email, parola_hash) VALUES (?, ?)',
      [emailCurat, hash],
    )
    res.status(201).json({ id: String(rezultat.insertId), email: emailCurat })
  } catch (error) {
    // Constrângerea UNIQUE pe email: al doilea cont cu aceeași adresă.
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' })
    }
    throw error // Express 5 o transformă în 500
  }
})

// ---------- Exercițiul 1c: autentificarea ----------
router.post('/autentificare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || typeof parola !== 'string') {
    return res.status(400).json({ eroare: 'Emailul și parola sunt obligatorii.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash FROM utilizatori WHERE email = ?',
    [email.trim().toLowerCase()],
  )
  const utilizator = randuri[0]

  // O singură condiție pentru ambele eșecuri: același cod, același mesaj.
  const corecta = await bcrypt.compare(parola, utilizator ? utilizator.parola_hash : HASH_FALS)
  if (!utilizator || !corecta) {
    return res.status(401).json({ eroare: MESAJ_ESEC })
  }

  const token = jwt.sign(
    { sub: String(utilizator.id), email: utilizator.email },
    process.env.JWT_SECRET,
    { expiresIn: '2h' },
  )
  res.json({ token, email: utilizator.email })
})

export default router
