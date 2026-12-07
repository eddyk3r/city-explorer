import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

// Pentru punctul 4 din fișă: true = filtrul LIPIT în textul interogării (vulnerabil),
// false = filtrul cu ? (varianta corectă, cea care se predă).
const VARIANTA_LIPITA = false

// GET /api/jurnal/raport?metoda=GET
router.get('/raport', async (req, res) => {
  const metoda = req.query.metoda ?? ''

  let sql = 'SELECT metoda, cale, COUNT(*) AS cereri, ROUND(AVG(durata_ms), 1) AS medie_ms FROM jurnal'
  const valori = []

  if (metoda !== '') {
    if (VARIANTA_LIPITA) {
      sql += ` WHERE metoda = '${metoda}'` // GREȘIT: valoarea intră în textul comenzii
    } else {
      sql += ' WHERE metoda = ?'
      valori.push(metoda)
    }
  }
  sql += ' GROUP BY metoda, cale ORDER BY cereri DESC LIMIT 10'

  console.log('SQL raport:', sql, valori)

  try {
    const [randuri] = await pool.query(sql, valori)
    // COUNT și AVG sosesc ca șiruri: se convertesc la număr
    res.json(randuri.map((r) => ({ ...r, cereri: Number(r.cereri), medie_ms: Number(r.medie_ms) })))
  } catch (err) {
    console.error('Raport:', err.message)
    res.status(500).json({ eroare: 'Interogarea a eșuat.' })
  }
})

export default router
