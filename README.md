# Controle de Empréstimos

## Instalação
1. Crie um projeto no Supabase e rode `supabase/schema.sql` no SQL Editor.
2. Em Authentication, crie seu usuário (e desative o cadastro público).
3. Em Authentication > URL Configuration, informe a URL do app (local: http://localhost:5173).
4. Copie `.env.example` para `.env` e preencha a URL e a chave **anon** (nunca a `service_role`).
5. `npm install` e depois `npm run dev`.

## Publicação
Envie ao GitHub, importe o repositório no Vercel, cadastre as duas variáveis e publique.

## Próximas etapas
Dashboard e gráficos (Recharts), relatório por cliente, calculadora de atraso e PDF.
