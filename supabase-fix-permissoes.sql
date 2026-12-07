-- Folha de Estudo: permissões. Qualquer pessoa logada da equipe pode editar e excluir arquivos salvos.
-- Rodar no Supabase: SQL Editor > New query > colar > Run.

grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select on public.saved_files to anon, authenticated;
grant insert, update, delete on public.saved_files to authenticated;

drop policy if exists "saved_files_delete_own" on public.saved_files;
drop policy if exists "saved_files_delete_team" on public.saved_files;
create policy "saved_files_delete_team"
on public.saved_files for delete
to authenticated
using (true);

drop policy if exists "study_pdfs_delete_own_folder" on storage.objects;
drop policy if exists "study_pdfs_delete_team" on storage.objects;
create policy "study_pdfs_delete_team"
on storage.objects for delete
to authenticated
using (bucket_id = 'study-pdfs');


-- ===== Edição compartilhada: salvar por cima do mesmo arquivo =====
-- Qualquer pessoa logada da equipe pode editar uma folha; o dono (quem criou) não muda
-- e quem salvou por último fica registrado em updated_by / updated_by_name.

alter table public.saved_files
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_by_name text,
  add column if not exists updated_by_avatar_url text;

drop policy if exists "saved_files_update_own" on public.saved_files;
drop policy if exists "saved_files_update_team" on public.saved_files;
create policy "saved_files_update_team"
on public.saved_files for update
to authenticated
using (true)
with check (true);

create or replace function public.saved_files_keep_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  if auth.uid() is distinct from old.user_id then
    new.created_by_name := old.created_by_name;
    new.created_by_avatar_url := old.created_by_avatar_url;
  end if;
  if new.data is distinct from old.data and auth.uid() is not null then
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists saved_files_keep_owner on public.saved_files;
create trigger saved_files_keep_owner
before update on public.saved_files
for each row execute function public.saved_files_keep_owner();
