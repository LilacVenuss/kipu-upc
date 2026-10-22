-- Una sola moneda: todo en soles. Sin la fila USD, la llave foránea rechaza cualquier otra moneda.
update cliente set moneda = 'PEN' where moneda <> 'PEN';
update compra set moneda = 'PEN' where moneda <> 'PEN';
update pago set moneda = 'PEN' where moneda <> 'PEN';
delete from moneda where codigo <> 'PEN';
