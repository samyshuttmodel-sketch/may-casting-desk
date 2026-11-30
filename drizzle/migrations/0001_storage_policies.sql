
create policy "media read" on storage.objects for select to authenticated
using (bucket_id = 'model-media' and ((select public.is_staff((select auth.uid()))) or (storage.foldername(name))[1] = (select public.my_model_id())::text));
create policy "media write" on storage.objects for insert to authenticated
with check (bucket_id = 'model-media' and ((select public.is_staff((select auth.uid()))) or (storage.foldername(name))[1] = (select public.my_model_id())::text));
create policy "media delete" on storage.objects for delete to authenticated
using (bucket_id = 'model-media' and ((select public.is_staff((select auth.uid()))) or (storage.foldername(name))[1] = (select public.my_model_id())::text));

create policy "docs read staff" on storage.objects for select to authenticated
using (bucket_id = 'model-documents' and (select public.is_staff((select auth.uid()))));
create policy "docs upload" on storage.objects for insert to authenticated
with check (bucket_id = 'model-documents' and ((select public.is_staff((select auth.uid()))) or (storage.foldername(name))[1] = (select public.my_model_id())::text));
create policy "docs delete staff" on storage.objects for delete to authenticated
using (bucket_id = 'model-documents' and (select public.is_staff((select auth.uid()))));

create policy "casting files staff read" on storage.objects for select to authenticated
using (bucket_id = 'casting-files' and (select public.is_staff((select auth.uid()))));
create policy "casting files staff write" on storage.objects for insert to authenticated
with check (bucket_id = 'casting-files' and (select public.is_staff((select auth.uid()))));
create policy "casting files staff delete" on storage.objects for delete to authenticated
using (bucket_id = 'casting-files' and (select public.is_staff((select auth.uid()))));
