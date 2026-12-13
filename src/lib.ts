import { createClient } from '@supabase/supabase-js'
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { storage: sessionStorage } })
// remove sessões antigas, que ficavam salvas de forma permanente
Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k))
export const brl = (v: number) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const data = (d: string) => d.split('-').reverse().join('/')
export const hoje = () => new Date().toLocaleDateString('sv-SE')
