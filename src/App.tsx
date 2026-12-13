import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { db } from './lib'
import { Calculator, Clock, LayoutDashboard, LogOut, PlusCircle, Users } from 'lucide-react'
import Dashboard from './Dashboard'
import { dialogo } from './Dialogo'
import Login from './Login'
import Cliente from './Cliente'
import Juros from './Juros'
import { Clientes, NovoEmprestimo, Pendentes } from './pages'

const menu = [['/', 'Dashboard', LayoutDashboard], ['/novo', 'Novo empréstimo', PlusCircle], ['/clientes', 'Clientes', Users], ['/pendentes', 'Pagamentos pendentes', Clock], ['/juros', 'Calcular juros', Calculator]] as const

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>()
  const [recovery, setRecovery] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    db.auth.getSession().then(r => setSession(r.data.session))
    const { data } = db.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <p className="p-8">Carregando…</p>
  if (!session || recovery) return <Login recovery={recovery} done={() => setRecovery(false)} />
  return (
    <div className="min-h-screen md:pl-64">
      <header className="flex justify-between bg-blue-950 p-3 text-white md:hidden">
        <b>Controle de Empréstimos</b>
        <button aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
      </header>
      <aside className={`${open ? 'flex' : 'hidden'} flex-col gap-1 bg-blue-950 p-3 text-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-64`}>
        {menu.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg p-3 ${isActive ? 'bg-blue-700' : 'hover:bg-blue-900'}`}><Icon size={20} />{label}</NavLink>
        ))}
        <div className="mt-auto border-t border-blue-800 pt-3 text-sm">
          <p className="font-semibold">Controle de Empréstimos</p>
          <button className="mt-2 flex items-center gap-2" onClick={async () => await dialogo('Deseja sair da conta?', 'Sair') !== null && db.auth.signOut()}><LogOut size={18} />Sair da conta</button>
        </div>
      </aside>
      <main className="mx-auto max-w-7xl p-4 md:p-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/juros" element={<Juros />} />
          <Route path="/novo" element={<NovoEmprestimo />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/clientes/:id" element={<Cliente />} />
          <Route path="/pendentes" element={<Pendentes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

