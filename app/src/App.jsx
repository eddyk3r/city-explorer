import { useState, useEffect } from 'react'
import { getDestinatii, patchVizitat, postDestinatie } from './api/destinatii.js'
import { getNevizitate, totalZile, stergeDestinatie } from './utils/destinatii.js'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
// import ListaOrase from './components/ListaOrase.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import './App.css'

export default function App() {
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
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

  const numarTotal = destinatii.length
  const nevizitate = getNevizitate(destinatii)
  const numarNevizitate = nevizitate.length
  const numarZile = totalZile(nevizitate)

  async function handleToggle(id) {
    const dest = destinatii.find(d => d.id === id)
    if (!dest) return
    
    try {
      const salvata = await patchVizitat(id, !dest.vizitat)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
    } catch (err) {
      console.error("Eroare la marcare:", err)
    }
  }

  async function handleAdd(nouaDestinatie) {
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(nouaDestinatie)
      setDestinatii((curent) => [...curent, salvata])
    } catch (err) {
      console.error("Eroare la adăugare:", err)
    } finally {
      setSeTrimite(false)
    }
  }

  function handleDelete(id) {
    setDestinatii((curent) => stergeDestinatie(curent, id))
  }

  if (incarcare) {
    return <p className="stare">Se încarcă destinațiile...</p>
  }

  if (eroare) {
    return <p className="stare eroare">A apărut o eroare: {eroare}</p>
  }

  return (
    <main>
      <h1>City Explorer</h1>
      <PanouStatistici />
      {/* <ListaOrase /> scoasă la lab 5: pagina cere doar /api/destinatii și /api/statistici, ca în lucrare */}
      <Rezumat total={numarTotal} nevizitate={numarNevizitate} zile={numarZile} />
      <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      <ListaDestinatii destinatii={destinatii} onToggle={handleToggle} onDelete={handleDelete} />

    </main>
  )
}