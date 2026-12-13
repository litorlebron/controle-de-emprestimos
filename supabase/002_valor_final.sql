-- Migração segura: só cria uma função nova. Não altera tabelas nem dados.
create or replace function create_loan_total(p_id uuid,p_client uuid,p_principal numeric,p_total numeric,p_week int,p_type text,p_date date,p_due date[])
returns void language plpgsql security definer set search_path=public as $$
declare n int:=cardinality(p_due); base numeric;
begin
 p_principal:=round(p_principal,2); p_total:=round(p_total,2);
 if n is null or n<1 or n>6 or (p_type='avista' and n<>1) then raise exception 'Parcelas inválidas'; end if;
 if p_total is null or p_total<p_principal then raise exception 'Valor final menor que o emprestado'; end if;
 base:=trunc(p_total/n,2);
 insert into loans values(p_id,auth.uid(),p_client,p_principal,p_total-p_principal,p_total,p_week,p_type,p_date);
 for i in 1..n loop
  insert into installments(loan_id,user_id,installment_number,amount,due_date)
  values(p_id,auth.uid(),i,case when i=n then p_total-base*(n-1) else base end,p_due[i]);
 end loop;
end $$;
revoke execute on function create_loan_total from public, anon;
grant execute on function create_loan_total to authenticated;
