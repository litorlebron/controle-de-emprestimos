import { useState } from 'react'
import { brl } from './lib'
import Money from './Money'
export default function Juros() {
  const [v, setV] = useState(0), [dias, setDias] = useState(''), [taxa, setTaxa] = useState('')
  const juros = Math.round(v * Number(taxa) / 100 * Number(dias))
  return (<>
    <h1>Calcular juros</h1>
    <div className="card grid gap-4 md:grid-cols-3">
      <Money label="Valor original" cents={v} onChange={setV} />
      <label className="text-sm font-medium">Dias de atraso<input className="input mt-1" type="number" min="0" value={dias} onChange={e => setDias(e.target.value)} /></label>
      <label className="text-sm font-medium">Juros ao dia (%)<input className="input mt-1" type="number" min="0" step="0.01" value={taxa} onChange={e => setTaxa(e.target.value)} /></label>
    </div>
    <div className="card mt-4">Juros: <b>{brl(juros / 100)}</b><p className="text-2xl font-bold text-blue-950">Total atualizado: {brl((v + juros) / 100)}</p><p className="text-sm">Simulação: não altera a dívida salva.</p></div>
  </>)
}
