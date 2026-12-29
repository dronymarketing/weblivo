-- ============================================================
-- LA CUCHA — datos de EJEMPLO (opcional)
--
-- 81 productos con sus fotos, 3 proveedores, 9 categorías, 10 zonas de envío y
-- 5 banners. Precios, stock, zonas y costos son inventados.
-- Sirve para probar el sistema recién conectado. Se corre después de esquema.sql
-- y se puede repetir sin duplicar ni pisar lo que ya esté cargado.
-- ============================================================

insert into public.categorias (nombre, orden) values
  ('Alimento para perros', 0),
  ('Alimento para gatos', 1),
  ('Snacks y premios', 2),
  ('Higiene y baño', 3),
  ('Arena sanitaria', 4),
  ('Juguetes', 5),
  ('Paseo y transporte', 6),
  ('Camas y comederos', 7),
  ('Otras mascotas', 8)
on conflict (nombre) do nothing;

insert into public.proveedores (id, nombre, contacto, rubro) values
  ('426019b6-e231-4d1f-8852-25c0d0ae6929', 'Distribuidora Mascotas del Este', '', 'Alimento y snacks'),
  ('fbdbe5dd-7711-4740-885a-a776564fb6dd', 'Higiene Animal Sur', '', 'Higiene, arena y accesorios de baño'),
  ('3aaf5259-99af-4db3-8b2a-e01809aebfb9', 'Importadora Patitas', '', 'Juguetes, camas y paseo')
on conflict (id) do nothing;

insert into public.productos (id, codigo, plu, nombre, cat, unidad, costo, precio, iva, minimo, prov, stock, foto, oferta, mascota, destacado) values
  ('9a570b1f-158c-4c10-8101-b596082516dd', '3010470154490', '', 'Friskies Active perro 4 kg', 'Alimento para perros', 'u', 72000, 109000, 22, 6, '426019b6-e231-4d1f-8852-25c0d0ae6929', 12, 'img/productos/p001.webp', 94900, 'perro', true),
  ('e7ce3e30-d944-4c7d-8a80-5d2cee3b16d6', '7613033772627', '', 'Friskies Light perro 3 kg', 'Alimento para perros', 'u', 61000, 93000, 22, 5, '426019b6-e231-4d1f-8852-25c0d0ae6929', 11, 'img/productos/p002.webp', 0, 'perro', false),
  ('a589695d-41dc-4a56-8162-27898190e477', '7613034146656', '', 'Purina One perro mini 1,5 kg', 'Alimento para perros', 'u', 48000, 74000, 22, 6, '426019b6-e231-4d1f-8852-25c0d0ae6929', 14, 'img/productos/p003.webp', 0, 'perro', true),
  ('0d7f3072-37d2-4c6e-874a-cc5c113f62f7', '0038100175649', '', 'Pro Plan piel sensible perro', 'Alimento para perros', 'u', 145000, 219000, 22, 4, '426019b6-e231-4d1f-8852-25c0d0ae6929', 11, 'img/productos/p004.webp', 189000, 'perro', true),
  ('6a2637b7-8d97-4d81-8f73-43aad15b209f', '3182550725484', '', 'Royal Canin Labrador Junior', 'Alimento para perros', 'u', 168000, 249000, 22, 3, '426019b6-e231-4d1f-8852-25c0d0ae6929', 10, 'img/productos/p005.webp', 0, 'perro', true),
  ('1a585a0e-694f-478b-8f32-41c77b8e31e3', '5013919005856', '', 'Harringtons perro con pavo', 'Alimento para perros', 'u', 69000, 105000, 22, 4, '426019b6-e231-4d1f-8852-25c0d0ae6929', 8, 'img/productos/p006.webp', 0, 'perro', false),
  ('e449b0a3-ea1c-4fbf-8da6-3fa17d43676e', '9345740102265', '', 'Leaps & Bounds piel sensible', 'Alimento para perros', 'u', 98000, 149000, 22, 3, '426019b6-e231-4d1f-8852-25c0d0ae6929', 7, 'img/productos/p007.webp', 0, 'perro', false),
  ('8c8e8f86-9341-4dae-86d6-4bcc5f396297', '8850477013339', '', 'SmartHeart perro chico 1 kg', 'Alimento para perros', 'u', 27000, 42000, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 18, 'img/productos/p008.webp', 0, 'perro', false),
  ('c2065259-f0c7-4c82-80d0-02d99a79aa01', '', '00101', 'Alimento perro suelto', 'Alimento para perros', 'kg', 9200, 14900, 22, 15, '426019b6-e231-4d1f-8852-25c0d0ae6929', 33, 'img/productos/p009.webp', 0, 'perro', true),
  ('d359bdc2-aa84-4b1f-8894-7b85377c2e11', '3065890135222', '', 'Cesar paté de pollo', 'Alimento para perros', 'u', 5800, 9500, 22, 18, '426019b6-e231-4d1f-8852-25c0d0ae6929', 40, 'img/productos/p010.webp', 0, 'perro', true),
  ('fcc44bc9-0605-410e-8d12-6c604cb160c6', '4260109625436', '', 'Terra Canis lata 400 g', 'Alimento para perros', 'u', 19000, 29500, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 16, 'img/productos/p011.webp', 0, 'perro', false),
  ('b6f731b7-4c88-4dba-8979-b167eed4c605', '5023833038090', '', 'Forthglade pato 395 g', 'Alimento para perros', 'u', 15000, 23500, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 17, 'img/productos/p012.webp', 0, 'perro', false),
  ('b080d153-35ea-469b-8747-e0ffdc4da42a', '7891000257944', '', 'Friskies Megamix gato', 'Alimento para gatos', 'u', 29000, 45000, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 18, 'img/productos/p013.webp', 38900, 'gato', true),
  ('ef528da8-1bda-4a19-8b3e-e780e4d4206d', '8445290109583', '', 'Purina One gato 1,5 kg', 'Alimento para gatos', 'u', 56000, 86000, 22, 6, '426019b6-e231-4d1f-8852-25c0d0ae6929', 15, 'img/productos/p014.webp', 0, 'gato', true),
  ('405ff800-7fc9-4b25-88ed-244eaa1d399f', '7613031306480', '', 'Purina One gato carne 1,5 kg', 'Alimento para gatos', 'u', 56000, 86000, 22, 5, '426019b6-e231-4d1f-8852-25c0d0ae6929', 14, 'img/productos/p015.webp', 0, 'gato', false),
  ('11d0cdab-7787-4d35-8797-b9d771395d6e', '3700260217176', '', 'Ultima gato esterilizado', 'Alimento para gatos', 'u', 52000, 79000, 22, 5, '426019b6-e231-4d1f-8852-25c0d0ae6929', 10, 'img/productos/p016.webp', 0, 'gato', false),
  ('dd939ac5-d272-4687-805a-ee12ed1fe318', '5900951296499', '', 'Whiskas gato adulto 800 g', 'Alimento para gatos', 'u', 24000, 37500, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 21, 'img/productos/p017.webp', 0, 'gato', true),
  ('b0450c49-db18-445d-8ead-30b13fddea1d', '5900951014079', '', 'Whiskas Junior 300 g', 'Alimento para gatos', 'u', 11500, 18500, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 22, 'img/productos/p018.webp', 0, 'gato', false),
  ('87c84a57-69e5-40f4-8dce-75de470d1eb6', '0052742035963', '', 'Hill''s gato esterilizado', 'Alimento para gatos', 'u', 139000, 209000, 22, 3, '426019b6-e231-4d1f-8852-25c0d0ae6929', 9, 'img/productos/p019.webp', 0, 'gato', false),
  ('567178dc-90b6-4bc8-88a7-2f892a95de2f', '', '00102', 'Alimento gato suelto', 'Alimento para gatos', 'kg', 12800, 19900, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 24, 'img/productos/p020.webp', 0, 'gato', true),
  ('32ef480d-fb2c-4e51-835a-cc7c61000e24', '9003579000410', '', 'Royal Canin Hairball 85 g', 'Alimento para gatos', 'u', 6800, 11000, 22, 18, '426019b6-e231-4d1f-8852-25c0d0ae6929', 36, 'img/productos/p021.webp', 0, 'gato', false),
  ('f6740dbb-a819-4716-8d32-d143a75dca49', '9003579311660', '', 'Royal Canin Babycat 195 g', 'Alimento para gatos', 'u', 16500, 25500, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 17, 'img/productos/p022.webp', 0, 'gato', false),
  ('d8f7ce06-9c41-4316-8988-4a7c4c61632c', '4008429069734', '', 'Sheba Classics 85 g', 'Alimento para gatos', 'u', 6200, 9900, 22, 18, '426019b6-e231-4d1f-8852-25c0d0ae6929', 38, 'img/productos/p023.webp', 7900, 'gato', false),
  ('a3b3a2f7-f3c3-424f-8be0-502ef11c9973', '5060122490047', '', 'Applaws pescado 70 g', 'Alimento para gatos', 'u', 8800, 13900, 22, 12, '426019b6-e231-4d1f-8852-25c0d0ae6929', 27, 'img/productos/p024.webp', 0, 'gato', false),
  ('e726f3a0-c1d7-47cd-81f3-1032f6bc8810', '8714265071362', '', 'Yarrah pollo lata 405 g', 'Alimento para gatos', 'u', 17000, 26500, 22, 6, '426019b6-e231-4d1f-8852-25c0d0ae6929', 16, 'img/productos/p025.webp', 0, 'gato', false),
  ('a07d028f-5732-43b8-8417-50c0c459ffe6', '5998749108093', '', 'Dentastix x28', 'Snacks y premios', 'u', 39000, 59000, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 16, 'img/productos/p026.webp', 49900, 'perro', true),
  ('f400aa5b-c8fa-462d-8dbc-9f79f4a35fce', '5998749125649', '', 'Pedigree Tasty Minis 140 g', 'Snacks y premios', 'u', 11800, 18500, 22, 12, '426019b6-e231-4d1f-8852-25c0d0ae6929', 25, 'img/productos/p027.webp', 0, 'perro', true),
  ('46968232-b185-4bba-8fb9-cbc9cef7d4fd', '4008429116360', '', 'Pedigree Ranchos 70 g', 'Snacks y premios', 'u', 9800, 15500, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 22, 'img/productos/p028.webp', 0, 'perro', false),
  ('2adb3546-e690-4cdb-8dd1-3ba511e285fd', '5998749139974', '', 'Pedigree Jumbone', 'Snacks y premios', 'u', 10500, 16500, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 23, 'img/productos/p029.webp', 0, 'perro', false),
  ('9bfc8f06-7f97-4806-8ca0-bdfab3163d2e', '5010394133852', '', 'Galletas Biscrok 500 g', 'Snacks y premios', 'u', 16000, 24900, 22, 8, '426019b6-e231-4d1f-8852-25c0d0ae6929', 20, 'img/productos/p030.webp', 0, 'perro', true),
  ('58ac31f6-63e5-4ed4-8249-e092cc27697e', '7613033444852', '', 'Friskies tiras de bacon', 'Snacks y premios', 'u', 11000, 17500, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 20, 'img/productos/p031.webp', 0, 'perro', false),
  ('9666a566-3b32-4634-84b6-4d34629d120f', '4008429037962', '', 'Dreamies salmón 60 g', 'Snacks y premios', 'u', 7800, 12500, 22, 14, '426019b6-e231-4d1f-8852-25c0d0ae6929', 29, 'img/productos/p032.webp', 0, 'gato', true),
  ('170dc17d-04d4-4a79-8c02-9ef6056ca265', '5998749108536', '', 'Whiskas Temptations 60 g', 'Snacks y premios', 'u', 8200, 12900, 22, 14, '426019b6-e231-4d1f-8852-25c0d0ae6929', 30, 'img/productos/p033.webp', 0, 'gato', false),
  ('8303e39d-dccb-4a25-80f4-5a38579f22b7', '5998749146712', '', 'Whiskas pollo y queso 60 g', 'Snacks y premios', 'u', 8200, 12900, 22, 12, '426019b6-e231-4d1f-8852-25c0d0ae6929', 27, 'img/productos/p034.webp', 9900, 'gato', false),
  ('fe1d1f37-a3cf-49e7-8082-db264eca7973', '0055800333780', '', 'Friskies Party Mix 454 g', 'Snacks y premios', 'u', 33000, 51000, 22, 5, '426019b6-e231-4d1f-8852-25c0d0ae6929', 14, 'img/productos/p035.webp', 0, 'gato', false),
  ('31a31cf4-23c1-481a-8787-f18e2bff1456', '', '', 'Whiskas Catmilk 200 ml', 'Snacks y premios', 'u', 9500, 14900, 22, 10, '426019b6-e231-4d1f-8852-25c0d0ae6929', 20, 'img/productos/p036.webp', 0, 'gato', false),
  ('168c8662-04f4-43b8-8f00-688fbc3d477b', '', '00103', 'Galletitas pescadito sueltas', 'Snacks y premios', 'kg', 29000, 45000, 22, 3, '426019b6-e231-4d1f-8852-25c0d0ae6929', 7, 'img/productos/p037.webp', 0, 'gato', false),
  ('05690f4d-d2c8-4d7a-8b7a-9f77476be8f5', '5000476070311', '', 'Shampoo Tea Tree 200 ml', 'Higiene y baño', 'u', 19000, 29500, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 14, 'img/productos/p038.webp', 0, 'perro', true),
  ('a05e858a-7cf1-40c8-8d16-a8f81f93b09f', '0032700950682', '', 'Shampoo Hartz perro', 'Higiene y baño', 'u', 21000, 32900, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 15, 'img/productos/p039.webp', 27900, 'perro', false),
  ('8be14f52-3292-4271-8aff-21c610496866', '9300807258095', '', 'Shampoo Paw cachorro 300 ml', 'Higiene y baño', 'u', 34000, 52000, 22, 4, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 12, 'img/productos/p040.webp', 0, 'perro', false),
  ('bf41820c-27ba-40f9-8548-34e07d54c0f2', '7898574024538', '', 'Shampoo Beeps gato 500 ml', 'Higiene y baño', 'u', 22000, 34500, 22, 5, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 10, 'img/productos/p041.webp', 0, 'gato', true),
  ('727ab289-f457-43dc-88ce-3bcefdf3fbe1', '7896183305048', '', 'Shampoo Sanol gato 500 ml', 'Higiene y baño', 'u', 17500, 27500, 22, 5, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 11, 'img/productos/p042.webp', 0, 'gato', false),
  ('1c2a47e0-37c1-4256-8291-7dab66eb53df', '7898285573356', '', 'Baño en seco gato 250 ml', 'Higiene y baño', 'u', 19500, 30500, 22, 5, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 12, 'img/productos/p043.webp', 0, 'gato', false),
  ('9ef1ffff-82e6-45c1-8e3d-2b4e6415fe37', '0048155932364', '', 'Toallitas húmedas x60', 'Higiene y baño', 'u', 15500, 24500, 22, 8, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 19, 'img/productos/p044.webp', 0, 'perro', true),
  ('ec7403ad-41ec-4a82-8595-e543276fea11', '4022551307922', '', 'Cepillo de dientes', 'Higiene y baño', 'u', 9500, 15500, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 16, 'img/productos/p045.webp', 0, 'perro', false),
  ('9308356b-240e-436e-801a-796787b8bae6', '7898641570753', '', 'Quita olores Enzimac', 'Higiene y baño', 'u', 23000, 36000, 22, 5, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 10, 'img/productos/p046.webp', 0, 'gato', false),
  ('5755dd45-66f9-4ff0-836f-e59c69fe415a', '4008429117114', '', 'Catsan Natural 5 L', 'Arena sanitaria', 'u', 31000, 48000, 22, 10, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 21, 'img/productos/p047.webp', 42900, 'gato', true),
  ('7242e823-5542-457e-8700-0a1e11a44abc', '4335619127418', '', 'Coshida aglomerante 8 L', 'Arena sanitaria', 'u', 28000, 43500, 22, 8, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 18, 'img/productos/p048.webp', 0, 'gato', true),
  ('f49e51c7-1725-46e7-805b-81e99c08c0b5', '4008239140296', '', 'Vitakraft Compact 4 kg', 'Arena sanitaria', 'u', 30000, 46500, 22, 8, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 19, 'img/productos/p049.webp', 0, 'gato', false),
  ('3a5425cb-0cd3-4c40-8ea8-fd82cb87e783', '4002064613840', '', 'Biokat''s Micro 14 L', 'Arena sanitaria', 'u', 62000, 95000, 22, 4, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 12, 'img/productos/p050.webp', 0, 'gato', false),
  ('cc215a45-0577-4417-8647-7aa2e2941fa6', '3760060015945', '', 'Arena de sílice Tranquille', 'Arena sanitaria', 'u', 39000, 59500, 22, 5, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 10, 'img/productos/p051.webp', 0, 'gato', false),
  ('531b3456-807c-4fc3-8c30-6bba2802b7e6', '', '', 'Desodorante para arena', 'Arena sanitaria', 'u', 17000, 26500, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 13, 'img/productos/p052.webp', 0, 'gato', false),
  ('a41f22c8-8478-4b92-8278-5fe9978d4a50', '3250391428946', '', 'Bolsas para bandeja x10', 'Arena sanitaria', 'u', 12000, 18900, 22, 8, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 18, 'img/productos/p053.webp', 0, 'gato', false),
  ('046a1b42-10aa-4043-80aa-73c43e2b8a05', '', '', 'Bandeja sanitaria', 'Arena sanitaria', 'u', 29000, 45000, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 11, 'img/productos/p054.webp', 0, 'gato', false),
  ('abda789e-d8e8-4ab0-86cf-104cd72d9cf1', '5700551151323', '', 'Peluches con cuerda', 'Juguetes', 'u', 19000, 29500, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 20, 'img/productos/p055.webp', 0, 'perro', true),
  ('9887bdfc-984d-4764-8a26-6fb0357a2ce5', '5414365066321', '', 'Cuerda con pelota', 'Juguetes', 'u', 16500, 25900, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 16, 'img/productos/p056.webp', 0, 'perro', true),
  ('be408e17-aa41-4ed8-822c-17e462f3d28a', '5700551151552', '', 'Nudos y aros de cuerda', 'Juguetes', 'u', 14500, 22900, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 17, 'img/productos/p057.webp', 18900, 'perro', false),
  ('b4991626-0eca-4719-8885-d44524bd82eb', '5700551151521', '', 'Pelota de goma', 'Juguetes', 'u', 8500, 13900, 22, 12, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 26, 'img/productos/p058.webp', 0, 'perro', true),
  ('8d9d136a-90fb-43fb-8488-9d6b72c5556b', '5700551151590', '', 'Frisbee flexible', 'Juguetes', 'u', 17500, 27500, 22, 6, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 15, 'img/productos/p059.webp', 0, 'perro', false),
  ('113b27c3-204a-47c5-8857-d2a136fe95ec', '5700551151750', '', 'Chanchito con chifle', 'Juguetes', 'u', 13000, 20500, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 20, 'img/productos/p060.webp', 0, 'perro', false),
  ('ee40f3c3-21ef-4abe-8c56-e1cdbb63fd89', '', '', 'Hueso de goma', 'Juguetes', 'u', 15000, 23500, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 16, 'img/productos/p061.webp', 0, 'perro', false),
  ('022f2743-44f8-40c6-8251-cb590a5ae3ff', '2893700056495', '', 'Pelota con chifle', 'Juguetes', 'u', 11000, 17500, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 17, 'img/productos/p062.webp', 0, 'perro', false),
  ('80ad6254-16cd-4016-8c2c-31e5d2a6e96e', '3575070015201', '', 'Pajarito para gato', 'Juguetes', 'u', 9500, 15500, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 18, 'img/productos/p063.webp', 0, 'gato', false),
  ('7406896a-daf4-4b05-83c1-2de49f49678d', '0700603900454', '', 'Rascador Scratch & Groom', 'Juguetes', 'u', 52000, 79000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 9, 'img/productos/p064.webp', 0, 'gato', false),
  ('678d2836-d9b1-43c6-844e-0fe3ea35142e', '', '', 'Rascador torre', 'Juguetes', 'u', 165000, 249000, 22, 2, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 8, 'img/productos/p065.webp', 0, 'gato', true),
  ('d10a68dc-6650-41eb-8199-4e68a4483957', '0886284471176', '', 'Arnés Halti para perro', 'Paseo y transporte', 'u', 69000, 105000, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 8, 'img/productos/p066.webp', 0, 'perro', true),
  ('3177d92f-774b-42f5-8f0b-0f657e6692e2', '4008239313942', '', 'Arnés con correa para gato', 'Paseo y transporte', 'u', 39000, 59500, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 9, 'img/productos/p067.webp', 0, 'gato', true),
  ('7155a5fd-78d9-4202-824e-ecfbe2286846', '4011905041797', '', 'Collar para cachorro', 'Paseo y transporte', 'u', 21000, 32500, 22, 6, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 14, 'img/productos/p068.webp', 0, 'perro', false),
  ('da74421d-6c2d-4d01-8f25-b3f9909b93c0', '4014100559241', '', 'Bolsitas para paseo x80', 'Paseo y transporte', 'u', 12000, 18900, 22, 15, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 33, 'img/productos/p069.webp', 0, 'perro', true),
  ('40e29a84-ac1d-4856-85b4-aeefe6323cb9', '', '', 'Bozal de nailon', 'Paseo y transporte', 'u', 26000, 39900, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 12, 'img/productos/p070.webp', 0, 'perro', false),
  ('2a858c4b-0a60-4be2-88be-8f31addac206', '', '', 'Transportadora', 'Paseo y transporte', 'u', 139000, 209000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 6, 'img/productos/p071.webp', 0, 'gato', true),
  ('b0ed3c19-0f2b-459c-85b4-6251705105c8', '', '', 'Cama redonda rosa', 'Camas y comederos', 'u', 98000, 149000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 7, 'img/productos/p072.webp', 129000, 'perro', true),
  ('0a68f6ee-326d-4420-86ce-6ce6015a30ec', '', '', 'Colchoneta impermeable', 'Camas y comederos', 'u', 76000, 115000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 8, 'img/productos/p073.webp', 0, 'perro', false),
  ('fa9fa2be-7ceb-4fe7-8823-45d259cc7122', '', '', 'Cucha iglú para gato', 'Camas y comederos', 'u', 89000, 135000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 9, 'img/productos/p074.webp', 0, 'gato', true),
  ('1344026f-1b4e-4c1b-8cd9-cfdd450ebb75', '', '', 'Cama nido de peluche', 'Camas y comederos', 'u', 82000, 125000, 22, 3, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 10, 'img/productos/p075.webp', 0, 'gato', false),
  ('93b64750-374e-4bc7-8118-9fe432267f55', '4620005088399', '', 'Comedero plástico chico', 'Camas y comederos', 'u', 7500, 12500, 22, 10, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 20, 'img/productos/p076.webp', 0, 'perro', false),
  ('b06131a2-b711-4780-8f65-9675cbe8565d', '', '', 'Comedero antideslizante', 'Camas y comederos', 'u', 16000, 24900, 22, 8, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 17, 'img/productos/p077.webp', 0, 'gato', true),
  ('60cbe28a-7eeb-442f-82cb-08cdbaf07eea', '3250391748396', '', 'Escamas para peces rojos', 'Otras mascotas', 'u', 13000, 20500, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 14, 'img/productos/p078.webp', 0, 'otras', true),
  ('65b3de3a-2c60-4f55-8a88-6b43c701993a', '3596710543182', '', 'Viruta para jaula 1 kg', 'Otras mascotas', 'u', 11000, 17500, 22, 6, 'fbdbe5dd-7711-4740-885a-a776564fb6dd', 15, 'img/productos/p079.webp', 0, 'otras', true),
  ('7b194718-0f24-4925-8803-867ad934eba2', '4047777249214', '', 'Percha con comedero aves', 'Otras mascotas', 'u', 23000, 35500, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 12, 'img/productos/p080.webp', 0, 'otras', false),
  ('2347c2bc-91e6-49e5-8442-288cb26f778d', '', '', 'Comedero de semillas', 'Otras mascotas', 'u', 28000, 43500, 22, 4, '3aaf5259-99af-4db3-8b2a-e01809aebfb9', 8, 'img/productos/p081.webp', 0, 'otras', false)
on conflict do nothing;

insert into public.zonas (id, nombre, costo, minimo, gratis_desde, lat, lng) values
  ('0cd25e00-0041-4533-8743-42c77fecfe0f', 'Parque Carrasco', 6000, 30000, 150000, -34.8600, -56.0060),
  ('57fd0df5-70d3-4467-85ab-09a36f340c23', 'Shangrilá', 8000, 40000, 180000, -34.8560, -55.9850),
  ('1cf35d4d-4676-4566-8580-580a106a1b7e', 'San José de Carrasco', 9000, 40000, 180000, -34.8480, -55.9720),
  ('0832c354-4dbe-400c-8d8a-5f99bc7f38c5', 'Barra de Carrasco', 9000, 40000, 180000, -34.8720, -56.0270),
  ('c0127068-28bc-472c-8576-5ab1db85f7df', 'Paso Carrasco', 9000, 40000, 180000, -34.8600, -56.0480),
  ('65e88ee5-f2e1-422f-885f-1a5be208b90c', 'Lagomar', 11000, 50000, 220000, -34.8390, -55.9600),
  ('449103a4-4f0f-4e35-8d97-79cb7eb7a8a0', 'Solymar', 13000, 50000, 250000, -34.8280, -55.9430),
  ('e4ffa9a8-c2ff-42b8-8667-b64863b5dfaa', 'Carrasco', 13000, 60000, 250000, -34.8800, -56.0560),
  ('e3aef5c7-083b-46ab-82ac-9e444494d09f', 'Punta Gorda', 15000, 70000, 300000, -34.8900, -56.0780),
  ('540baef1-223a-471a-8c9a-e266ad65a2d1', 'Malvín', 17000, 80000, 300000, -34.8900, -56.1010)
on conflict (id) do nothing;

insert into public.banners (id, titulo, texto, boton, cat, href, tono) values
  ('520a7cc1-a959-4b0c-81c8-7b63e618e147', 'Todo para tu mascota, en tu puerta', 'Alimento, juguetes y accesorios con envío a tu barrio.', 'Hacer mi pedido', '', 'tienda.html', 'perro'),
  ('f046fab2-f7e1-4dca-8dc0-d4b062db1024', 'Snacks y premios', 'Para el que se portó bien. Y para el otro también.', 'Ver snacks', 'Snacks y premios', '', 'snacks'),
  ('d69c80f1-01c7-4645-85dc-9cc647e369d8', 'Juguetes que aguantan', 'Cuerdas, pelotas y peluches con chifle.', 'Ver juguetes', 'Juguetes', '', 'productos'),
  ('79051853-5c19-4a7d-82bc-359575ed2e97', 'El rincón del gato', 'Alimento, arena sanitaria, rascadores y camas.', 'Ver para gatos', '', 'tienda.html?m=gato', 'gato'),
  ('b220c566-d93b-4c95-8a29-52b4aeb4e0f0', 'Hora de dormir', 'Camas, colchonetas y cuchas para todos los tamaños.', 'Ver camas', 'Camas y comederos', '', 'productos')
on conflict (id) do nothing;

update public.tienda_config set cadetes = '["Reparto 1", "Reparto 2"]' where id = 1 and cadetes = '[]';
