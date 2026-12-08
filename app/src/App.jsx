import { useState, useEffect } from 'react'
import { getDestinatii, patchVizitat, postDestinatie, stergeDestinatie } from './api/destinatii.js'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
// import ListaOrase from './components/ListaOrase.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import './App.css'

// Exercițiul 3f: transformă eroarea unei operații de scriere într-un rând de text
function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }
  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  // Exercițiul 3c: sesiunea, citită o singură dată la pornire din localStorage
  const [sesiune, setSesiune] = useState(citesteSesiune)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null) // eroarea de încărcare a listei
  const [eroareOperatie, setEroareOperatie] = useState(null) // 3f: erorile de scriere, separat
  const [seTrimite, setSeTrimite] = useState(false)

  useEffect(() => {
    async function incarca() {
      try {
        const date = await getDestinatii()
        setDestinatii(date)
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }
    incarca()
  }, [])

  // ---------- sesiunea ----------
  function handleIntrare(token, email) {
    const noua = { rol: 'utilizator', email, token }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareOperatie(null)
  }

  function handleVizitator() {
    const noua = { rol: 'vizitator' }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareOperatie(null)
  }

  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setEroareOperatie(null)
  }

  // ---------- operațiile de scriere (trimit tokenul) ----------
  async function handleToggle(id) {
    const dest = destinatii.find((d) => d.id === id)
    if (!dest) return

    try {
      const salvata = await patchVizitat(id, !dest.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setEroareOperatie(null)
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  async function handleAdd(nouaDestinatie) {
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(nouaDestinatie, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
      setEroareOperatie(null)
    } catch (err) {
      setEroareOperatie(explica(err))
    } finally {
      setSeTrimite(false)
    }
  }

  async function handleSterge(id) {
    try {
      await stergeDestinatie(id, sesiune.token)
      // se scoate din listă numai după ce serverul a confirmat (204)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setEroareOperatie(null)
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  // Întoarcerile devreme vin DUPĂ toate hook-urile (altfel: „Rendered fewer hooks than expected”)
  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  if (incarcare) {
    return <p className="stare">Se încarcă destinațiile...</p>
  }

  if (eroare) {
    return <p className="stare eroare">A apărut o eroare: {eroare}</p>
  }

  // Exercițiul 3e: calculat la fiecare randare
  const autentificat = sesiune.rol === 'utilizator'

  const numarTotal = destinatii.length
  const nevizitate = getNevizitate(destinatii)
  const numarNevizitate = nevizitate.length
  const numarZile = totalZile(nevizitate)

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      <PanouStatistici />
      {/* <ListaOrase /> scoasă la lab 5: pagina cere doar /api/destinatii și /api/statistici, ca în lucrare */}
      <Rezumat total={numarTotal} nevizitate={numarNevizitate} zile={numarZile} />

      {eroareOperatie && <p className="stare eroare">{eroareOperatie}</p>}

      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Formularul de adăugare apare numai după intrarea în cont. Ca vizitator, lista este doar de citit.
        </p>
      )}

      <ListaDestinatii
        destinatii={destinatii}
        onToggle={handleToggle}
        onSterge={handleSterge}
        autentificat={autentificat}
      />
    </main>
  )
}
