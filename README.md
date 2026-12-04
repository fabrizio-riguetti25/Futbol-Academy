# Fútbol Élite AQP — sitio web, cuenta de padres y panel

Sitio de la academia **Fútbol Élite AQP** (Arequipa) hecho con Next.js 16, React 19, TypeScript, Tailwind CSS 4 y Supabase.

| Ruta | Qué es |
|---|---|
| `/` | Página pública: portada, “Así entrenamos”, horarios y sedes, categorías y mensualidad, formulario “Tu primera clase es gratis” |
| `/cuenta` | Cuenta de padres: ingreso, registro, recuperación de contraseña, alumnos, pago de mensualidad, historial, carnet con QR |
| `/panel` | Panel del personal (7 pestañas): Resumen, Pagos, Alumnos, Asistencia, Clases de prueba, Ventas, Precios |
| `/privacidad` | Política de privacidad (Ley N.º 29733) y condiciones |
| `/prueba-qr` | Página interna para probar el lector de QR |

Sin Supabase configurado, la página pública funciona con los datos base (`src/lib/catalogo.ts`) y el formulario de clase gratis sigue abriendo WhatsApp; la cuenta y el panel muestran un aviso.

---

## 1. Ejecutar en tu computadora

Requisitos: Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local   # y completa los valores
npm run dev                  # http://localhost:3000
```

Antes de publicar, comprueba:

```bash
npm run lint
npm run build && npm start
```

## 2. Configurar Supabase (una sola vez)

1. Crea un proyecto en [supabase.com](https://supabase.com) (región São Paulo es la más cercana).
2. **SQL Editor** → pega y ejecuta, en este orden:
   - `supabase/migrations/20261204000000_esquema.sql` (tablas, reglas RLS, funciones, almacenamiento privado)
   - `supabase/seed.sql` (sedes, horarios, planes, matrícula y datos de pago)
3. **Authentication → Sign In / Providers → Email**:
   - *Confirm email*: activado.
   - *Minimum password length*: **12**; *Password requirements*: minúsculas, mayúsculas, números y símbolos.
   - *Leaked password protection* (HaveIBeenPwned): activado. (El sitio también lo revisa antes de enviar.)
4. **Authentication → URL Configuration**:
   - *Site URL*: tu dominio (por ejemplo `https://futboleliteaqp.pe`).
   - *Redirect URLs*: `https://futboleliteaqp.pe/cuenta` (y `http://localhost:3000/cuenta` para pruebas).
5. **Authentication → Emails**: traduce las plantillas al español. Para correos propios configura SMTP (Resend, por ejemplo); el correo de prueba de Supabase tiene un límite bajo por hora.
6. **Project Settings → API**: copia *Project URL* y la clave *anon public* en `.env.local` y en el hosting.
7. Crea tu cuenta desde `/cuenta`, confirma el correo y conviértete en administrador:

   ```sql
   update public.perfiles set rol = 'admin' where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
   ```

   Para entrenadores o recepción usa `rol = 'personal'` (pueden aprobar pagos, tomar asistencia y vender, pero no cambiar precios).

### Recordatorios por correo y respaldo semanal (opcional)

Usan Supabase Edge Functions y pg_cron. Necesitas la [CLI de Supabase](https://supabase.com/docs/guides/cli) y una cuenta en [Resend](https://resend.com) con tu dominio verificado.

```bash
supabase link --project-ref TU-PROYECTO
supabase secrets set CRON_SECRET="una-clave-larga-aleatoria" RESEND_API_KEY="re_..." CORREO_REMITENTE="Fútbol Élite AQP <hola@tudominio.pe>" SITIO_URL="https://tudominio.pe"
supabase functions deploy recordatorio-prueba --no-verify-jwt
supabase functions deploy respaldo-semanal --no-verify-jwt
```

Después activa las extensiones **pg_cron** y **pg_net** (Database → Extensions) y ejecuta `supabase/cron.sql` reemplazando los valores marcados.

- `recordatorio-prueba`: todos los días a las 9:00 a. m. envía un correo a quien tiene su clase de prueba al día siguiente (si dejó correo).
- `respaldo-semanal`: los domingos guarda todas las tablas en JSON en el bucket privado `respaldos` y conserva las últimas 12 copias.

Además, el panel permite **descargar Excel** de alumnos, pagos revisados y clases de prueba.

## 3. Publicar

### Netlify (recomendado)

1. Sube el repositorio a GitHub y en Netlify elige *Add new site → Import from Git*.
2. Netlify detecta Next.js (`netlify.toml` ya está incluido).
3. En *Site configuration → Environment variables* agrega las variables de `.env.example`.
4. Despliega. Luego en *Domain management* conecta tu dominio y actualiza `NEXT_PUBLIC_SITE_URL` y la *Site URL* de Supabase.

### Vercel

Importa el repositorio, agrega las mismas variables y despliega. No requiere configuración extra.

Las cabeceras de seguridad (CSP, HSTS, `X-Frame-Options`, `Permissions-Policy` con cámara solo para el propio sitio) están en `next.config.ts` y se aplican en ambos.

## 4. Datos que debes reemplazar

Todo lo marcado como **referencial** se edita sin tocar código desde **Panel → Precios** (precios, clases por mes, matrícula, horarios, datos de pago, productos), salvo lo que indica la tabla.

| Dato | Dónde |
|---|---|
| Precios de Menores y Arqueros, matrícula | Panel → Precios |
| Horarios de Menores (4–8 y 9–12) y Arqueros | Panel → Precios → Horarios |
| QR de Yape/Plin | Sube la imagen a `public/pagos/qr-yape.png` y escribe `/pagos/qr-yape.png` en Panel → Precios → Datos de pago |
| Titular, números Yape/Plin, cuenta bancaria | Panel → Precios → Datos de pago |
| Razón social y RUC | Tabla `ajustes`, clave `empresa` (SQL Editor) |
| Dominio | Variable `NEXT_PUBLIC_SITE_URL` |
| Facebook | Variable `NEXT_PUBLIC_FACEBOOK_URL` |
| Fotos de “Así entrenamos” y portada | `public/img/entrenamiento-01.jpg` … `08.jpg` y `public/img/portada.jpg` (recortes temporales del Instagram; usa fotos originales de al menos 1600 px) |
| Coordenadas de las sedes | Tabla `sedes` (`lat`, `lng`, `maps_url`) y `src/lib/catalogo.ts` |

Si cambias fotos o el escudo, regenera los íconos y la imagen para redes:

```bash
NODE_PATH=$(npm root -g) node scripts/generar-recursos.mjs
```

## 5. Seguridad

- Todas las tablas tienen RLS. Los padres solo ven a sus hijos y sus pagos; las escrituras sensibles pasan por funciones `SECURITY DEFINER` que validan permisos.
- Las capturas de pago van a un bucket **privado** (`capturas`, máx. 2 MB, JPG/PNG/WEBP, carpeta por usuario). El personal las ve con enlaces firmados de 15 minutos.
- El sitio verifica el tipo real del archivo (bytes de cabecera) antes de subirlo.
- Nunca se inserta texto del usuario como HTML.
- La clave `anon` es pública por diseño; **nunca** pongas la clave `service_role` en variables `NEXT_PUBLIC_*`.

## 6. Pruebas de la base de datos

Con PostgreSQL 15+ local:

```bash
createdb elite
psql -d elite -f supabase/tests/00_stub_local.sql
psql -d elite -f supabase/migrations/20261204000000_esquema.sql
psql -d elite -f supabase/seed.sql
psql -d elite -f supabase/tests/10_flujos.sql
```

`00_stub_local.sql` simula `auth` y `storage` de Supabase; `10_flujos.sql` recorre clase de prueba, registro de alumno, pago, aprobación, asistencia, ventas y permisos. Los bloques “otro padre no ve nada” y “rol personal no edita precios” **deben** mostrar filas vacías o errores de permiso: así se comprueba que RLS funciona.

## Estructura

```
src/app/            rutas (App Router), metadatos, sitemap, robots, manifest
src/components/     inicio/, cuenta/, panel/ y piezas compartidas (Cabecera, Pie, Carnet, Escaner…)
src/lib/            catálogo, Supabase, validaciones, errores en español, SEO, calendario, Excel
supabase/           esquema, datos iniciales, funciones Edge, cron y pruebas
public/brand/       escudo vectorial e íconos de la app
PRODUCT.md          contexto del producto · DESIGN.md: sistema visual “La camiseta”
```
