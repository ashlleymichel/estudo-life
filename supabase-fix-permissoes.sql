-- Folha de Estudo: permissões + exclusão só pelo dono do arquivo.
-- Rodar no Supabase: SQL Editor > New query > colar > Run.
-- Arquivos antigos sem dono (user_id vazio) continuam podendo ser excluídos por qualquer pessoa logada.

grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select on public.saved_files to anon, authenticated;
grant insert, update, delete on public.saved_files to authenticated;

drop policy if exists "saved_files_delete_own" on public.saved_files;
create policy "saved_files_delete_own"
on public.saved_files for delete
to authenticated
using (auth.uid() = user_id or user_id is null);

drop policy if exists "study_pdfs_delete_own_folder" on storage.objects;
create policy "study_pdfs_delete_own_folder"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'study-pdfs'
  and (
    split_part(name, '/', 1) = auth.uid()::text
    or split_part(name, '/', 1) = 'public'
  )
);
