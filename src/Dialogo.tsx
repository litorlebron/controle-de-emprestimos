/** Janela de confirmação do próprio site. Devolve null se cancelar; se "valor" for informado, devolve o texto digitado. */
export function dialogo(mensagem: string, botao = 'Confirmar', valor?: string, tipo = 'text'): Promise<string | null> {
  const d = document.createElement('dialog')
  d.className = 'entrar m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-blue-100 bg-white p-6 text-slate-700 shadow-2xl backdrop:bg-blue-950/60'
  d.innerHTML = `<form method="dialog"><h2 class="!text-lg">Controle de Empréstimos</h2><p class="break-words"></p><input class="input mt-3" aria-label="Novo valor"><div class="mt-6 flex flex-row-reverse gap-3"><button class="btn" value="ok"></button><button class="rounded-lg border border-slate-300 px-4 py-2" value="nao" formnovalidate>Cancelar</button></div></form>`
  d.querySelector('p')!.textContent = mensagem
  d.querySelector('button')!.textContent = botao
  const campo = d.querySelector('input')!
  if (valor === undefined) campo.remove(); else { campo.type = tipo; if (tipo === 'date') campo.max = new Date().toLocaleDateString('sv-SE'); campo.required = true; campo.value = valor }
  document.body.append(d)
  d.showModal()
  return new Promise(resolve => d.addEventListener('close', () => { d.remove(); resolve(d.returnValue === 'ok' ? campo.value : null) }))
}
