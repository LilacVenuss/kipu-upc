-- Bucket público "marca": imágenes de los correos (logo). Solo se sube con service_role; leerlo es público.
insert into storage.buckets (id, name, public) values ('marca', 'marca', true)
on conflict (id) do nothing;
