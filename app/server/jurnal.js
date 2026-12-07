import { pool } from './db.js'

// Middleware: scrie în tabela jurnal câte un rând pentru fiecare cerere terminată.
export function jurnal(req, res, next) {
  const inceput = process.hrtime.bigint()
  // calea se reține ACUM: req.path se schimbă în interiorul unui router
  const cale = req.originalUrl

  res.on('finish', async () => {
    const durata = Number(process.hrtime.bigint() - inceput) / 1e6
    try {
      await pool.query(
        'INSERT INTO jurnal (metoda, cale, status, durata_ms) VALUES (?, ?, ?, ?)',
        [req.method, cale.slice(0, 255), res.statusCode, Math.round(durata)],
      )
    } catch (err) {
      // răspunsul a plecat deja; eroarea doar se afișează, altfel ar opri procesul
      console.error('Jurnal: nu s-a putut scrie rândul:', err.message)
    }
  })

  next()
}
