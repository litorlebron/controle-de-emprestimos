import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { brl, data, db, hoje } from './lib'
import { Loan, LOANS, stats } from './finance'

export default function Cliente() {
  const { id } = useParams()
  const [v, setV] = useState<{ name: string; loans: Loan[] }>(), [error, setError] = useState(false)
  useEffect(() => {
    Promise.all([db.from('clients').select('name').eq('id', id!).single(), db.from('loans').select(LOANS).eq('client_id', id!).order('loan_date', { ascending: false })])
      .then(([c, l]) => c.error || l.error ? setError(true) : setV({ name: c.data.name, loans: l.data as Loan[] }))
  }, [id])
  if (error) return <p role="alert">Não foi possível carregar o cliente.</p>
  if (!v) return <p className="animate-pulse">Carregando…</p>
  const t = stats(v.loans)
  return (<div className="space-y-4">
    <Link className="link" to="/clientes">Voltar para clientes</Link>
    <h1>{v.name}</h1>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Emprestado', brl(t.emprestado)], ['Recebido', brl(t.recebido)], ['Pendente', brl(t.pendente)], ['Situação', t.situacao]].map(([k, x]) => <p key={k} className="card">{k}<b className="block text-lg text-blue-950">{x}</b></p>)}</div>
    {v.loans.map(l => (
      <div key={l.id} className="card">
        <h2>Empréstimo de {data(l.loan_date)}: {brl(l.principal_amount)} (a pagar {brl(l.total_amount)})</h2>
        {[...l.installments].sort((a, b) => a.installment_number - b.installment_number).map(i => (
          <p key={i.installment_number} className={`border-t py-2 text-sm ${i.status === 'pago' ? 'text-green-700' : i.due_date < hoje() ? 'text-red-700' : ''}`}>
            Parcela {i.installment_number}: {brl(i.amount)}, vence {data(i.due_date)}. {i.paid_at ? `Paga em ${data(i.paid_at)}.` : i.due_date < hoje() ? 'Atrasada.' : 'Pendente.'}
          </p>))}
      </div>))}
  </div>)
}
