import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { brl, data, db, hoje } from './lib'
import { addDays, late, Loan, LOANS, open, paid, sum } from './finance'

type Client = { id: string; name: string }
const PERIODOS = ['Todo o período', 'Hoje', 'Últimos 7 dias', 'Últimos 30 dias', 'Este mês', 'Mês anterior', 'Este ano']
function range(p: string): [string, string] {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), iso = (x: Date) => x.toLocaleDateString('sv-SE'), t = hoje()
  if (p === 'Hoje') return [t, t]
  if (p === 'Últimos 7 dias') return [addDays(-6), t]
  if (p === 'Últimos 30 dias') return [addDays(-29), t]
  if (p === 'Este mês') return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))]
  if (p === 'Mês anterior') return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))]
  if (p === 'Este ano') return [`${y}-01-01`, `${y}-12-31`]
  return ['', '9999']
}
const status = (l: Loan) => l.status === 'pago' ? 'Pago' : l.installments.some(i => i.status !== 'pago' && i.due_date < hoje()) ? 'Atrasado' : l.status === 'parcial' ? 'Parcialmente pago' : 'Pendente'
const due = (l: Loan) => { const open = l.installments.filter(i => i.status !== 'pago'); const d = (open.length ? open : l.installments).map(i => i.due_date).sort(); return open.length ? d[0] : d[d.length - 1] }
const color: Record<string, string> = { Pago: 'bg-green-100 text-green-800', Atrasado: 'bg-red-100 text-red-800', Pendente: 'bg-orange-100 text-orange-800', 'Parcialmente pago': 'bg-blue-100 text-blue-800' }
const money = (v: number) => brl(v)

function Chart({ title, rows }: { title: string; rows: { name: string; v: number }[] }) {
  return (
    <div className="card"><h2>{title}</h2>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={rows}><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={50} /><Tooltip formatter={money} /><Bar dataKey="v" name="Valor" fill="#1d4ed8" radius={[6, 6, 0, 0]} /></BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Dashboard() {
  const [loans, setLoans] = useState<Loan[]>(), [clients, setClients] = useState<Client[]>([]), [qtd, setQtd] = useState(5), [error, setError] = useState(false), [periodo, setPeriodo] = useState(PERIODOS[0])
  useEffect(() => {
    Promise.all([
      db.from('loans').select(LOANS).order('created_at', { ascending: false }),
      db.from('clients').select('id,name').order('name'),
    ]).then(([l, c]) => { if (l.error || c.error) return setError(true); setLoans(l.data as Loan[]); setClients(c.data) })
  }, [])
  if (error) return <p role="alert">Não foi possível carregar o Dashboard. Atualize a página.</p>
  if (!loans) return <p className="animate-pulse">Carregando…</p>
  const [from, to] = range(periodo), dentro = loans.filter(l => l.loan_date >= from && l.loan_date <= to)
  const totals = (all: Loan[]) => {
    const ls = all.filter(l => dentro.includes(l))
    return { total: sum(ls, l => Number(l.total_amount)), lucroTotal: sum(ls, l => Number(l.interest_amount)), falta: sum(ls, l => (l.total_amount - paid(l)) * l.interest_amount / l.total_amount),
      emprestado: sum(ls, l => Number(l.principal_amount)), recebido: sum(all, l => paid(l, from, to)),
      lucro: sum(all, l => paid(l, from, to) * l.interest_amount / l.total_amount), pendente: sum(ls, l => l.total_amount - paid(l)) }
  }
  const t = totals(loans), pagos = dentro.filter(l => l.status === 'pago').length, abertos = dentro.length - pagos
  const name = (id: string) => clients.find(c => c.id === id)?.name ?? ''
  const people = clients.map(c => { const all = loans.filter(l => l.client_id === c.id); return { ...c, ls: all.filter(l => dentro.includes(l)), ...totals(all) } })
  const pct = (n: number) => dentro.length ? Math.round(n * 100 / dentro.length) : 0
  const atrasadas = late(loans), deHoje = open(loans).filter(i => i.due_date === hoje()), proximas = open(loans).filter(i => i.due_date > hoje() && i.due_date <= addDays(7))
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="!mb-0">Dashboard</h1>
      <select aria-label="Período" className="input !w-auto" value={periodo} onChange={e => setPeriodo(e.target.value)}>{PERIODOS.map(p => <option key={p}>{p}</option>)}</select></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {[['Total emprestado', brl(t.emprestado)], ['Total com juros (pago + a pagar)', brl(t.total)], ['Já recebido', brl(t.recebido)], ['Lucro total', brl(t.lucroTotal)], ['Lucro já recebido', brl(t.lucro)], ['Lucro a receber', brl(t.falta)], ['Clientes', clients.length], ['Empréstimos pendentes', abertos], ['Empréstimos pagos', pagos]].map(([k, v]) => (
        <div key={k} className="card border-t-4 border-t-blue-700"><p className="text-sm text-slate-500">{k}</p><p className="text-xl font-bold text-blue-950">{v}</p></div>
      ))}
    </div>
    <h2>Vencimentos hoje em diante e atrasos (não mudam com o período)</h2>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[['Parcelas vencidas', atrasadas.length, 'text-red-700'], ['Vencem hoje', deHoje.length, 'text-orange-600'], ['Próximos 7 dias', proximas.length, 'text-orange-600'], ['Valor em atraso', brl(sum(atrasadas, i => Number(i.amount))), 'text-red-700']].map(([k, v, c]) => <p key={k} className="card">{k}<b className={`block text-xl ${c}`}>{v}</b></p>)}
    </div>
    <div className="card"><h2>Atenção aos vencimentos</h2>
      {!atrasadas.length && <p className="text-sm text-green-700">Nenhum pagamento atrasado.</p>}
      {clients.map(c => { const a = atrasadas.filter(i => i.client_id === c.id); return a.length ? <Link key={c.id} to={`/clientes/${c.id}`} className="flex justify-between border-t py-2 text-red-700"><span>{c.name} ({a.length} parcela(s))</span><b>{brl(sum(a, i => Number(i.amount)))}</b></Link> : null })}
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <Chart title="Emprestado por cliente" rows={people.filter(p => p.emprestado).sort((a, b) => b.emprestado - a.emprestado).map(p => ({ name: p.name, v: p.emprestado }))} />
      <div className="card"><h2>Status geral</h2>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart><Pie data={[{ name: 'Pagos', v: pagos }, { name: 'Pendentes', v: abertos }]} dataKey="v" innerRadius={55} outerRadius={85}><Cell fill="#16a34a" /><Cell fill="#ea580c" /></Pie><Tooltip /></PieChart>
        </ResponsiveContainer>
        <p className="text-center text-sm"><span className="text-green-700">Pagos: {pagos} ({pct(pagos)}%)</span> · <span className="text-orange-700">Pendentes: {abertos} ({pct(abertos)}%)</span></p>
      </div>
      <Chart title="Recebido e pendente" rows={[{ name: 'Recebido', v: t.recebido }, { name: 'Pendente', v: t.pendente }]} />
    </div>
    <div className="card">
      <div className="mb-3 flex justify-between gap-2"><h2>Empréstimos recentes</h2>
        <select aria-label="Quantidade" className="input !w-auto" value={qtd} onChange={e => setQtd(Number(e.target.value))}>{[5, 10, 15, 20, 0].map(n => <option key={n} value={n}>{n ? `Últimos ${n}` : 'Todos'}</option>)}</select>
      </div>
      <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm">
        <thead><tr className="border-b text-slate-500">{['Cliente', 'Data', 'Emprestado', 'A pagar', 'Vencimento', 'Status'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{dentro.slice(0, qtd || dentro.length).map(l => (
          <tr key={l.id} className="border-b border-slate-100">
            {[name(l.client_id), data(l.loan_date), brl(l.principal_amount), brl(l.total_amount), data(due(l))].map((v, i) => <td key={i} className="p-2">{v}</td>)}
            <td className="p-2"><span className={`rounded-full px-2 py-1 ${color[status(l)]}`}>{status(l)}</span></td>
          </tr>))}</tbody>
      </table></div>
    </div>
    <h2>Relatório por pessoa</h2>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{people.map(p => {
      const parcelas = sum(p.ls, l => l.installments.filter(i => i.status !== 'pago').length)
      return (<div key={p.id} className={`card ${parcelas ? 'border-l-4 border-l-orange-500' : ''}`}>
        <Link to={`/clientes/${p.id}`} className="font-bold text-blue-800 underline">{p.name}</Link>
        <p>Emprestado: {brl(p.emprestado)}</p><p>Recebido: {brl(p.recebido)}</p><p>Lucro recebido: {brl(p.lucro)}</p>
        <p>Empréstimos: {p.ls.length}</p><p>Parcelas pendentes: {parcelas}</p><p className="font-bold">Pendente: {brl(p.pendente)}</p>
      </div>)
    })}</div>
  </div>)
}
