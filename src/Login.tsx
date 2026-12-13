import { FormEvent, useState } from 'react'
import { Eye, EyeOff, Landmark, Loader2, Lock, Mail } from 'lucide-react'
import { db } from './lib'

export default function Login({ recovery, done }: { recovery: boolean; done: () => void }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [show, setShow] = useState(false)
  const [msg, setMsg] = useState({ text: '', ok: false }), [busy, setBusy] = useState(false)
  const fail = (text: string) => setMsg({ text, ok: false })
  async function submit(e: FormEvent) {
    e.preventDefault(); fail('')
    if (!recovery && !/^\S+@\S+\.\S+$/.test(email)) return fail('Informe um e-mail válido.')
    if (password.length < 6) return fail('A senha precisa ter ao menos 6 caracteres.')
    setBusy(true)
    const { error } = recovery ? await db.auth.updateUser({ password }) : await db.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) fail(recovery ? 'Não foi possível alterar a senha.' : error.status === 400 ? 'E-mail ou senha incorretos.' : 'Falha na conexão. Tente novamente.')
    else if (recovery) done()
  }
  async function reset() {
    if (!email) return fail('Digite seu e-mail para recuperar a senha.')
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
    setMsg({ text: error ? 'Não foi possível enviar o e-mail.' : 'Confira seu e-mail para redefinir a senha.', ok: !error })
  }
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-blue-50 to-slate-100 p-4">
      <form noValidate onSubmit={submit} className="entrar w-full max-w-md space-y-4 rounded-2xl border border-blue-100 bg-white p-8 shadow-xl">
        <div className="text-center">
          <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-blue-950 text-white"><Landmark size={28} /></span>
          <h1 className="!mb-1">Controle de Empréstimos</h1>
          <p className="text-sm text-slate-500">Gestão financeira e controle de recebimentos</p>
        </div>
        {!recovery && <label className="block text-sm font-medium">E-mail
          <span className="relative mt-1 block"><Mail size={18} className="absolute left-3 top-3 text-slate-400" /><input className="input !pl-10" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></span></label>}
        <label className="block text-sm font-medium">{recovery ? 'Nova senha' : 'Senha'}
          <span className="relative mt-1 block"><Lock size={18} className="absolute left-3 top-3 text-slate-400" /><input className="input !px-10" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} className="absolute right-3 top-2.5 text-slate-500" onClick={() => setShow(!show)}>{show ? <EyeOff size={20} /> : <Eye size={20} />}</button></span></label>
        {msg.text && <p role="alert" className={`rounded-lg p-3 text-sm ${msg.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{msg.text}</p>}
        <button className="btn flex w-full justify-center gap-2" disabled={busy}>{busy && <Loader2 className="animate-spin" size={20} />}{busy ? 'Aguarde…' : recovery ? 'Salvar senha' : 'Entrar no sistema'}</button>
        {!recovery && <button type="button" className="link block w-full" onClick={reset}>Esqueci minha senha</button>}
      </form>
    </div>
  )
}
