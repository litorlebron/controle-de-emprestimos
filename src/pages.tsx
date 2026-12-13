import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loan, LOANS, stats, addDays } from './finance'
import { dialogo } from './Dialogo'
import Money from './Money'
import { brl, data, db, hoje } from './lib'

type Client = { id: string; name: string }
const clean = (s: string) => s.trim().replace(/\s+/g, ' ')

function useClients() {
  const [list, setList] = useState<Client[]>([]), [error, setError] = useState('')
  const load = useCallback(async () => {
    const r = await db.from('clients').select('id,name').order('name')
    if (r.error) setError('Não foi possível carregar os clientes.'); else setList(r.data)
  }, [])
  useEffect(() => { load() }, [load])
  return { list, load, error }
}

export function Clientes() {
  const { list, load, error } = useClients()
  const [name, setName] = useState(''), [q, setQ] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [loans, setLoans] = useState<Loan[]>()
  useEffect(() => { db.from('loans').select(LOANS).then(r => r.error ? setMsg('Não foi possível carregar os valores.') : setLoans(r.data as Loan[])) }, [])
  async function run(op: PromiseLike<{ error: { code: string } | null }>, ok: string) {
    setBusy(true)
    const { error } = await op
    setMsg(!error ? ok : error.code === '23505' ? 'Já existe um cliente com esse nome.' : error.code === '23503' ? 'Cliente com histórico financeiro não pode ser excluído.' : 'Não foi possível concluir.')
    setBusy(false); load()
    return !error
  }
  async function add(e: FormEvent) {
    e.preventDefault()
    if (clean(name) && await run(db.from('clients').insert({ name: clean(name) }), 'Cliente cadastrado.')) setName('')
  }
  return (<>
    <h1>Clientes</h1>
    <form onSubmit={add} className="mb-3 flex gap-2">
      <input className="input" placeholder="Nome do cliente" required value={name} onChange={e => setName(e.target.value)} />
      <button className="btn shrink-0" disabled={busy}>Cadastrar cliente</button>
    </form>
    <p role="status" className="mb-2 text-sm">{msg || error}</p>
    <input className="input mb-3" placeholder="Pesquisar" value={q} onChange={e => setQ(e.target.value)} />
    {!loans ? <p className="animate-pulse">Carregando…</p> : (
      <div className="card overflow-x-auto !p-0"><table className="w-full whitespace-nowrap text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr>{['Cliente', 'Situação', 'Empréstimos', 'Emprestado', 'Recebido', 'Pendente', 'Lucro', 'Ações'].map((h, i) => <th key={h} className={`p-3 ${i > 1 && i < 7 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
        <tbody>{list.filter(c => c.name.toLowerCase().includes(q.toLowerCase())).map(c => {
          const ls = loans.filter(l => l.client_id === c.id), t = stats(ls)
          const cor = { 'Em atraso': 'bg-red-100 text-red-800', 'Em aberto': 'bg-orange-100 text-orange-800', Quitado: 'bg-green-100 text-green-800' }[t.situacao] ?? 'bg-slate-100'
          return (<tr key={c.id} className="border-t border-slate-100 hover:bg-blue-50">
            <td className="p-3"><Link className="font-semibold text-blue-800 hover:underline" to={`/clientes/${c.id}`}>{c.name}</Link></td>
            <td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${cor}`}>{t.situacao}</span></td>
            {[ls.length, brl(t.emprestado), brl(t.recebido), brl(t.pendente), `${brl(t.lucro)} (${t.pct})`].map((x, i) => <td key={i} className="p-3 text-right tabular-nums">{x}</td>)}
            <td className="p-3"><button className="link mr-3" onClick={async () => { const n = clean(await dialogo('Novo nome do cliente', 'Salvar', c.name) ?? ''); if (n) run(db.from('clients').update({ name: n }).eq('id', c.id), 'Nome atualizado.') }}>Editar</button>
              <button className="link !text-red-700" onClick={async () => await dialogo(`Excluir ${c.name}?`, 'Excluir') !== null && run(db.from('clients').delete().eq('id', c.id), 'Cliente excluído.')}>Excluir</button></td>
          </tr>)
        })}</tbody>
      </table></div>)}
  </>)
}

export function NovoEmprestimo() {
  const { list, error } = useClients()
  const [cents, setCents] = useState(0), [custom, setCustom] = useState(0), [client, setClient] = useState(''), [date, setDate] = useState(hoje())
  const [week, setWeek] = useState(0), [type, setType] = useState('avista'), [n, setN] = useState(1)
  const [due, setDue] = useState<string[]>([]), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [id, setId] = useState(() => crypto.randomUUID())
  const interest = (w: number) => Math.round(cents * w / 10)
  const total = custom || (week && cents ? cents + interest(week) : 0)
  const juros = total ? total - cents : 0
  const count = type === 'avista' ? 1 : n
  const base = Math.floor(total / count)
  async function save(e: FormEvent) {
    e.preventDefault()
    if (cents <= 0) return setMsg('Informe o valor emprestado.')
    if (!total || total < cents) return setMsg('Escolha uma semana ou informe um valor final igual ou maior que o emprestado.')
    const dates = Array.from({ length: count }, (_, i) => due[i])
    if (dates.some(d => !d || d < date)) return setMsg('Preencha os vencimentos com datas a partir do empréstimo.')
    if (await dialogo(`Salvar empréstimo de ${brl(cents / 100)} com valor final de ${brl(total / 100)}?`, 'Salvar') === null) return
    setBusy(true); setMsg('')
    const { error } = await db.rpc('create_loan_total', { p_total: total / 100, p_id: id, p_client: client, p_principal: cents / 100, p_week: week || 1, p_type: type, p_date: date, p_due: dates })
    setBusy(false)
    if (error && error.code !== '23505') return setMsg('Não foi possível salvar. Tente novamente.')
    setMsg('Empréstimo salvo.'); setCents(0); setCustom(0); setWeek(0); setDue([]); setId(crypto.randomUUID())
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <h1>Novo empréstimo</h1>
      <Money label="Valor emprestado" cents={cents} onChange={c => { setCents(c); setCustom(0) }} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map(w => (
          <button type="button" key={w} aria-pressed={!custom && week === w} onClick={() => { setWeek(w); setCustom(0) }} className={`card text-left ${!custom && week === w ? 'ring-2 ring-blue-700 !bg-blue-50' : ''}`}>
            <b className="text-blue-950">{w}ª semana</b>
            <p>Valor: {brl(cents / 100)}</p><p>Juros: {brl(interest(w) / 100)}</p>
            <p className="font-bold">Total: {brl((cents + interest(w)) / 100)}</p>
          </button>
        ))}
      </div>
      <Money label="Ou informe um valor final personalizado" cents={custom} onChange={setCustom} />
      <div className="card grid grid-cols-2 gap-3 bg-blue-50 md:grid-cols-4">
        {[['Emprestado', brl(cents / 100)], ['Valor final', brl(total / 100)], ['Juros', brl(juros / 100)], ['Percentual', `${cents && total ? (juros * 100 / cents).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : 0}%`]].map(([k, v]) => <p key={k}>{k}<b className="block text-lg text-blue-950">{v}</b></p>)}
      </div>
      <select className="input" required value={client} onChange={e => setClient(e.target.value)}>
        <option value="">Selecione o cliente</option>
        {list.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <label className="block">Data do empréstimo<input className="input" type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
      <select className="input" value={type} onChange={e => setType(e.target.value)}>
        <option value="avista">À vista</option><option value="parcelado">Parcelado</option>
      </select>
      {type === 'parcelado' && (
        <select className="input" value={n} onChange={e => setN(Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x} parcela(s)</option>)}
        </select>
      )}
      {Array.from({ length: count }, (_, i) => (
        <label key={i} className="card block">
          Parcela {i + 1}: {brl((i === count - 1 ? total - base * (count - 1) : base) / 100)}
          <input className="input mt-1" type="date" required min={date} value={due[i] ?? ''} onChange={e => { const d = [...due]; d[i] = e.target.value; setDue(d) }} />
        </label>
      ))}
      <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar empréstimo'}</button>
      <p role="status">{msg || error}</p>
    </form>
  )
}

type Row = { id: string; loan_id: string; installment_number: number; amount: number; due_date: string; loans: { loan_date: string; status: string; clients: { name: string } } }

export function Pendentes() {
  const [rows, setRows] = useState<Row[]>(), [msg, setMsg] = useState(''), [sel, setSel] = useState(''), [date, setDate] = useState(hoje()), [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const r = await db.from('installments').select('id,loan_id,installment_number,amount,due_date,loans(loan_date,status,clients(name))').neq('status', 'pago').order('due_date')
    if (r.error) setMsg('Não foi possível carregar as parcelas.'); else setRows(r.data as unknown as Row[])
  }, [])
  useEffect(() => { load() }, [load])
  async function pay(id: string) {
    setBusy(true)
    const { error } = await db.rpc('pay_installment', { p_id: id, p_date: date })
    setBusy(false); setSel(''); setMsg(error ? 'Não foi possível registrar o pagamento.' : 'Pagamento registrado.'); load()
  }
  const [cat, setCat] = useState('Todos'), [busca, setBusca] = useState('')
  const cats: Record<string, (r: Row) => boolean> = { Todos: () => true, Vencidos: r => r.due_date < hoje(), 'Vencem hoje': r => r.due_date === hoje(), 'Próximos 7 dias': r => r.due_date > hoje() && r.due_date <= addDays(7), 'Parcialmente pagos': r => r.loans.status === 'parcial' }
  const name = (r: Row) => r.loans.clients.name
  return (<>
    <h1>Pagamentos pendentes</h1>
    <p role="status" className="mb-2">{msg}</p>
    <input className="input mb-2" placeholder="Pesquisar cliente" value={busca} onChange={e => setBusca(e.target.value)} />
    <div className="mb-3 flex flex-wrap gap-2">{Object.keys(cats).map(k => <button key={k} aria-pressed={cat === k} onClick={() => setCat(k)} className={`rounded-full border px-3 py-1 text-sm ${cat === k ? 'bg-blue-700 text-white' : 'bg-white'}`}>{k} ({rows?.filter(cats[k]).length ?? 0})</button>)}</div>
    {!rows ? <p>Carregando…</p> : rows.length === 0 ? <p>Nenhuma parcela em aberto.</p> :
      rows.filter(r => cats[cat](r) && name(r).toLowerCase().includes(busca.toLowerCase())).sort((a, b) => name(a).localeCompare(name(b))).map(r => {
        const late = Math.max(0, Math.round((Date.parse(hoje()) - Date.parse(r.due_date)) / 864e5))
        return (
          <div key={r.id} className={`card mb-2 ${late ? 'border-l-4 !border-l-red-600' : ''}`}>
            <b className="text-blue-950">{name(r)}</b>
            <p>Empréstimo de {data(r.loans.loan_date)} (#{r.loan_id.slice(0, 8)}), parcela {r.installment_number}: {brl(r.amount)}</p>
            <p className={late ? 'text-red-700' : 'text-orange-700'}>Vence em {data(r.due_date)}. {late ? `Atrasado há ${late} dia(s).` : 'Pendente.'}</p>
            {sel === r.id ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label>Recebido em <input className="input" type="date" max={hoje()} value={date} onChange={e => setDate(e.target.value)} /></label>
                <button className="btn" disabled={busy || !date} onClick={() => pay(r.id)}>Confirmar</button>
                <button className="link" onClick={() => setSel('')}>Cancelar</button>
              </div>
            ) : <button className="btn mt-2" onClick={() => { setSel(r.id); setDate(hoje()) }}>Marcar como pago</button>}
          </div>
        )
      })}
  </>)
}
