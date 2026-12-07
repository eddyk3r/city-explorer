import { useEffect, useState } from 'react'
import { getStatistici } from '../api/statistici.js'

// Cifrele se calculează pe server, în SQL (COUNT și SUM), nu în interfață.
export default function PanouStatistici() {
  const [prag, setPrag] = useState('3')
  const [tara, setTara] = useState('')
  const [cifre, setCifre] = useState(null)
  const [eroare, setEroare] = useState(null)

  useEffect(() => {
    if (prag === '') return
    let anulat = false
    getStatistici(prag, tara.trim())
      .then((date) => {
        if (!anulat) {
          setCifre(date)
          setEroare(null)
        }
      })
      .catch((err) => {
        if (!anulat) setEroare(err.message)
      })
    return () => {
      anulat = true
    }
  }, [prag, tara])

  return (
    <section className="panou">
      <h2>Statistici</h2>
      <label>
        Cel puțin{' '}
        <input type="number" min="1" value={prag} onChange={(e) => setPrag(e.target.value)} /> zile
      </label>{' '}
      <label>
        Țara{' '}
        <input
          style={{ width: '140px' }}
          placeholder="toate"
          value={tara}
          onChange={(e) => setTara(e.target.value)}
        />
      </label>

      {eroare && <p className="stare eroare">Statistici indisponibile: {eroare}</p>}

      {!eroare && cifre && cifre.destinatii === 0 && (
        <p className="gol">Nicio destinație cu cel puțin {prag} zile.</p>
      )}

      {!eroare && cifre && cifre.destinatii > 0 && (
        <ul>
          <li>Destinații: {cifre.destinatii}</li>
          <li>Total zile: {cifre.zile}</li>
          <li>Media: {cifre.medie.toFixed(1)} zile</li>
        </ul>
      )}
    </section>
  )
}
