import { hoje } from './lib'
export type Parcela = { id: string; installment_number: number; amount: number; due_date: string; status: string; paid_at: string | null; payments: { amount_paid: number; payment_date: string }[] }
export type Loan = { id: string; client_id: string; principal_amount: number; interest_amount: number; total_amount: number; loan_date: string; status: string; installments: Parcela[] }
export const LOANS = '*,installments(id,installment_number,amount,due_date,status,paid_at,payments(amount_paid,payment_date))'
export const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0)
export const paid = (l: Loan, from = '', to = '9999') => sum(l.installments, i => sum(i.payments.filter(p => p.payment_date >= from && p.payment_date <= to), p => Number(p.amount_paid)))
export const open = (ls: Loan[]) => ls.flatMap(l => l.installments.filter(i => i.status !== 'pago').map(i => ({ ...i, client_id: l.client_id })))
export const late = (ls: Loan[]) => open(ls).filter(i => i.due_date < hoje())
export const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE') }
export const stats = (ls: Loan[]) => {
  const emprestado = sum(ls, l => Number(l.principal_amount)), recebido = sum(ls, l => paid(l))
  const pendente = sum(ls, l => Number(l.total_amount)) - recebido
  const situacao = !ls.length ? 'Sem empréstimos' : late(ls).length ? 'Em atraso' : pendente > 0.004 ? 'Em aberto' : 'Quitado'
  const lucro = sum(ls, l => paid(l) * l.interest_amount / l.total_amount), lucroTotal = sum(ls, l => Number(l.interest_amount))
  const pct = emprestado ? (lucro * 100 / emprestado).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '0%'
  return { emprestado, recebido, pendente, situacao, lucro, lucroTotal, pct }
}
