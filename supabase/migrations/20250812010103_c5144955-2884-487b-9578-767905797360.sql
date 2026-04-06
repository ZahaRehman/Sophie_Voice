-- Create a public storage bucket for claim uploads
insert into storage.buckets (id, name, public)
values ('claim-uploads', 'claim-uploads', true)
on conflict (id) do nothing;

-- Enable public read access for files in the claim-uploads bucket
create policy "Public read access for claim-uploads"
  on storage.objects
  for select
  using (bucket_id = 'claim-uploads');

-- Allow anyone to insert into claim-uploads (demo)
create policy "Public insert for claim-uploads (demo)"
  on storage.objects
  for insert
  with check (bucket_id = 'claim-uploads');

-- Allow anyone to update files in claim-uploads (demo)
create policy "Public update for claim-uploads (demo)"
  on storage.objects
  for update
  using (bucket_id = 'claim-uploads')
  with check (bucket_id = 'claim-uploads');

-- Allow anyone to delete files in claim-uploads (demo)
create policy "Public delete for claim-uploads (demo)"
  on storage.objects
  for delete
  using (bucket_id = 'claim-uploads');