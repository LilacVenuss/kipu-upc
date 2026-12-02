-- Destino opcional del código de ingreso (doble factor). Si está vacío, el código va al correo de Auth de la persona
-- (el que usó al registrarse). Sin índice único: varias cuentas de prueba envían sus códigos a un mismo correo
-- (Auth y persona.correo sí exigen un correo distinto por persona).
alter table persona add column correo_codigos varchar(120);
