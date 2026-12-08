import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { jurnal } from './jurnal.js'
import statistici from './rute/statistici.js'
import rutaJurnal from './rute/jurnal.js'
import auth from './rute/auth.js'
import { cereToken } from './autentificare.js'

const app = express()

// Secțiunea 3.1 / fișa: tipărește în terminal fiecare cerere primită
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl)
  next()
})

// Exercițiul 4d: jurnalul e scris DUPĂ cors(), deci cererile OPTIONS nu ajung la el
// (cors() răspunde singur la verificarea prealabilă și nu mai apelează next()).
// Pentru punctul 5.3 din fișă, mută linia app.use(jurnal) DEASUPRA lui app.use(cors()).
app.use(cors()) // permite paginii să folosească răspunsul
app.use(jurnal) // scrie fiecare cerere în tabela jurnal
app.use(express.json()) // citește corpul cererilor POST și PATCH

// Convertește un rând din MariaDB în forma așteptată de interfață
const inForma = (d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })

// ---------- exemplele din lucrare (tabela orase) ----------
app.get('/api/orase', async (req, res) => {
  const [randuri] = await pool.query('SELECT id, oras, tara, pret FROM orase')
  res.json(randuri)
})

app.get('/api/orase/ieftine', async (req, res) => {
  const maxim = Number(req.query.maxim)
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, pret FROM orase WHERE pret <= ? ORDER BY pret',
    [maxim],
  )
  res.json(randuri)
})

// ---------- Exercițiul 1b: toate destinațiile ----------
app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii ORDER BY id',
  )
  res.json(randuri.map(inForma))
})

// ---------- Exercițiul 5a: căutare după oraș (exact) ----------
app.get('/api/destinatii/caut', async (req, res) => {
  const oras = req.query.oras ?? ''
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE oras = ?',
    [oras],
  )
  res.json(randuri.map(inForma))
})

// ---------- Exercițiul 2: adăugare ----------
app.post('/api/destinatii', cereToken, async (req, res) => {
  const { oras, tara, zile } = req.body

  const textValid = (v) => typeof v === 'string' && v.trim() !== ''
  if (!textValid(oras) || !textValid(tara) || !Number.isInteger(zile) || zile < 1 || zile > 30) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)',
    [oras.trim(), tara.trim(), zile, false],
  )
  res.status(201).json({ id: String(rezultat.insertId), oras: oras.trim(), tara: tara.trim(), zile, vizitat: false })
})

// ---------- Exercițiul 3a: marcare vizitat ----------
app.patch('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const { vizitat } = req.body ?? {}

  if (typeof vizitat !== 'boolean') {
    return res.status(400).json({ eroare: 'Câmpul vizitat trebuie să fie true sau false.' })
  }

  const [rezultat] = await pool.query('UPDATE destinatii SET vizitat = ? WHERE id = ?', [vizitat, id])
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE id = ?',
    [id],
  )
  res.json(inForma(randuri[0]))
})

// ---------- Lab 6, exercițiul 2c: ștergere (cere token) ----------
app.delete('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const [rezultat] = await pool.query('DELETE FROM destinatii WHERE id = ?', [id])
  // DELETE pe un id inexistent nu e eroare pentru bază: șterge zero rânduri
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }
  res.status(204).end()
})

// ---------- Exercițiul 3c și 4b: routere ----------
app.use('/api/statistici', statistici)
app.use('/api/jurnal', rutaJurnal)
// Lab 6, exercițiul 1a: conturile și tokenul (montat după express.json())
app.use('/api/auth', auth)

// ---------- Exercițiul 1c: ruta de ecou (temporară, pentru fișă) ----------
app.all('/api/ecou/:id', (req, res) => {
  res.json({ params: req.params, query: req.query, body: req.body })
})

const PORT = Number(process.env.PORT) || 3000
app.listen(PORT, () => {
  console.log(`API pornit pe http://localhost:${PORT}`)
})
