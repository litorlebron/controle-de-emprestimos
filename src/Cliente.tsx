import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { brl, data, db, hoje } from './lib'
import { dialogo } from './Dialogo'
import { Loan, LOANS, stats } from './finance'

export default function Cliente() {
  const { id } = useParams()
  const [v, setV] = useState<{ name: string; loans: Loan[] }>(), [error, setError] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    Promise.all([db.from('clients').select('name').eq('id', id!).single(), db.from('loans').select(LOANS).eq('client_id', id!).order('loan_date', { ascending: false })])
      .then(([c, l]) => c.error || l.error ? setError(true) : setV({ name: c.data.name, loans: l.data as Loan[] }))
  }, [id])
  useEffect(() => { load() }, [load])
  async function agir(fn: string, args: object, ok: string) {
    setBusy(true)
    const { error } = await db.rpc(fn, args)
    setMsg(error ? 'Não foi possível concluir. Tente novamente.' : ok); setBusy(false); load()
  }
  async function alterar(p: string, atual: string) {
    const d = await dialogo('Data em que o pagamento foi recebido', 'Salvar', atual, 'date')
    if (d) agir('change_payment_date', { p_id: p, p_date: d }, 'Data atualizada.')
  }
  async function desfazer(p: string) {
    if (await dialogo('Desfazer este pagamento? A parcela volta a ficar pendente.', 'Desfazer') !== null) agir('undo_payment', { p_id: p }, 'Pagamento desfeito.')
  }
  async function excluir(l: Loan) {
    if (await dialogo(`Excluir o empréstimo de ${brl(l.principal_amount)} de ${data(l.loan_date)}, com parcelas e pagamentos? Não dá para recuperar.`, 'Excluir') !== null) agir('delete_loan', { p_id: l.id }, 'Empréstimo excluído.')
  }
  if (error) return <p role="alert">Não foi possível carregar o cliente.</p>
  if (!v) return <p className="animate-pulse">Carregando…</p>
  const t = stats(v.loans), real = (x: number) => brl(x)
  const meses: Record<string, number> = {}
  v.loans.forEach(l => l.installments.forEach(i => i.payments.forEach(p => { const m = p.payment_date.slice(0, 7); meses[m] = (meses[m] ?? 0) + p.amount_paid * l.interest_amount / l.total_amount })))
  const porMes = Object.keys(meses).sort().map(m => ({ name: `${m.slice(5)}/${m.slice(2, 4)}`, v: Math.round(meses[m] * 100) / 100 }))
  const geral = [{ name: 'Emprestado', v: t.emprestado, cor: '#172554' }, { name: 'Recebido', v: t.recebido, cor: '#16a34a' }, { name: 'Pendente', v: t.pendente, cor: '#ea580c' }]
  const falta = Math.max(0, t.lucroTotal - t.lucro)
  return (<div className="space-y-4">
    <Link className="link" to="/clientes">Voltar para clientes</Link>
    <h1>{v.name}</h1>
    {msg && <p role="status" className="card !bg-blue-50">{msg}</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Emprestado', brl(t.emprestado)], ['Recebido', brl(t.recebido)], ['Pendente', brl(t.pendente)], ['Situação', t.situacao], ['Lucro recebido', brl(t.lucro)], ['Lucro a receber', brl(falta)], ['Lucro total', brl(t.lucroTotal)], ['% já lucrado sobre o emprestado', t.pct]].map(([k, x]) => <p key={k} className="card">{k}<b className="block text-lg text-blue-950">{x}</b></p>)}</div>
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card"><h2>Resumo financeiro</h2><ResponsiveContainer width="100%" height={220}>
        <BarChart data={geral}><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={50} /><Tooltip formatter={real} /><Bar dataKey="v" name="Valor">{geral.map(g => <Cell key={g.name} fill={g.cor} />)}</Bar></BarChart>
      </ResponsiveContainer></div>
      <div className="card"><h2>Lucro</h2><ResponsiveContainer width="100%" height={190}>
        <PieChart><Pie data={[{ name: 'Recebido', v: t.lucro }, { name: 'A receber', v: falta }]} dataKey="v" innerRadius={50} outerRadius={80}><Cell fill="#16a34a" /><Cell fill="#ea580c" /></Pie><Tooltip formatter={real} /></PieChart>
      </ResponsiveContainer><p className="text-center text-sm"><span className="text-green-700">Recebido</span> · <span className="text-orange-700">A receber</span></p></div>
      <div className="card"><h2>Lucro recebido por mês</h2><ResponsiveContainer width="100%" height={220}>
        <BarChart data={porMes}><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={12} width={45} /><Tooltip formatter={real} /><Bar dataKey="v" name="Lucro" fill="#1d4ed8" /></BarChart>
      </ResponsiveContainer></div>
    </div>
    {v.loans.map(l => (
      <div key={l.id} className="card">
        <h2>Empréstimo de {data(l.loan_date)}: {brl(l.principal_amount)} (a pagar {brl(l.total_amount)})</h2>
        {[...l.installments].sort((a, b) => a.installment_number - b.installment_number).map(i => (
          <p key={i.installment_number} className={`border-t py-2 text-sm ${i.status === 'pago' ? 'text-green-700' : i.due_date < hoje() ? 'text-red-700' : ''}`}>
            Parcela {i.installment_number}: {brl(i.amount)}, vence {data(i.due_date)}. {i.paid_at ? `Paga em ${data(i.paid_at)}.` : i.due_date < hoje() ? 'Atrasada.' : 'Pendente.'}
            {i.status === 'pago' && <span className="ml-3 inline-flex gap-3">
              <button className="link" disabled={busy} onClick={() => alterar(i.id, i.paid_at ?? hoje())}>Alterar data</button>
              <button className="link !text-red-700" disabled={busy} onClick={() => desfazer(i.id)}>Desfazer pagamento</button></span>}
          </p>))}
        <button className="link mt-2 !text-red-700" disabled={busy} onClick={() => excluir(l)}>Excluir empréstimo</button>
      </div>))}
  </div>)
}
