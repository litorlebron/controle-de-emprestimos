import { brl } from './lib'
/** Campo em reais; o valor é guardado em centavos. */
export default function Money({ label, cents, onChange }: { label: string; cents: number; onChange: (c: number) => void }) {
  return (
    <label className="block text-sm font-medium">{label}
      <input className="input mt-1 text-lg" inputMode="numeric" placeholder="R$ 0,00" value={cents ? brl(cents / 100) : ''}
        onChange={e => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 11)))} />
    </label>
  )
}
