# App móvil Fútbol Élite AQP: plan acordado

Documento para continuar el trabajo de la app desde la PC (Claude Code en la app de escritorio).

## Qué pidió el cliente

Una app para iPhone y Android con notificaciones. Propuesta aprobada: S/ 800 de pago único (50% al aprobar, 50% al publicar) y S/ 100 al mes. Las cuentas de Apple (US$ 99 al año) y Google Play (US$ 25 una vez) son de la academia.

**Fuera del alcance:** liga, tienda y la web pública (la web sigue publicada en Netlify, pero no es parte de esta propuesta).

### Vista de padres (menú: Inicio, Carnet, Pagos, Beneficios, Avisos)
- **Inicio:** hijos de la cuenta, clases restantes, vencimiento, botón "Pagar con Yape", "Hoy entrenas".
- **Carnet de socio:** QR (código `FE-XXXXXXXX` de `alumnos.codigo`), nombre, DNI, sede y estado (activo o vencido). Incluye las asistencias del mes (`asistencias_del_mes`) y "Mis datos": nombre, cumpleaños, DNI (`actualizar_dni_alumno`), WhatsApp, correo y sede.
- **Pagos:** `cotizar_pago`, QR y número de Yape o Plin (`ajustes.pago`), subida de la captura al bucket `capturas` (ruta `<uid>/<uuid>.jpg`), `enviar_pago` e historial.
- **Beneficios:** descuentos de empresas aliadas (tabla `beneficios`), que se usan mostrando el carnet activo.
- **Avisos:** bandeja (tabla `notificaciones`; se marca `leida`).

### Vista de la academia (rol `personal` o `admin`)
- Hoy: `resumen_panel`.
- Escanear asistencia con la cámara (`registrar_asistencia`).
- Pagos por revisar: `aprobar_pago` y `rechazar_pago`, con la captura a la vista.
- Alumnos: `v_alumnos`, con filtros.
- Mandar avisos a todos, a una sede o a una categoría (`enviar_aviso`).
- Beneficios: crear, editar y desactivar (solo admin).
- Descargar en Excel: alumnos, pagos, asistencia y "Descargar todo".

### Notificaciones
| Cuándo | Cómo se genera |
|---|---|
| Hoy entrenas | `generar_recordatorios()`, todos los días a las 7:00 a. m. con pg_cron |
| Vence en 7 días / vence hoy | `generar_recordatorios()` |
| Quedan 3 clases / queda 1 | trigger al marcar asistencia |
| Pago aprobado / rechazado | trigger en `pagos` |
| Nuevo beneficio | trigger en `beneficios` |
| Avisos del equipo | `enviar_aviso()` |

Cada aviso se guarda en `notificaciones`. La función de Supabase `enviar-notificaciones` (todavía por hacer) debe:
1. Leer las filas con `enviada = false`.
2. Buscar los tokens del usuario en `dispositivos`.
3. Enviarlas por Expo Push (`https://exp.host/--/api/v2/push/send`, en lotes de 100).
4. Marcar `enviada`, sumar a `intentos` y borrar los tokens que respondan `DeviceNotRegistered`.

Debe correr cada minuto con pg_cron, igual que las tareas de `supabase/cron.sql`.

## Hecho

- `supabase/migrations/20261215000000_app.sql`: tablas `beneficios`, `notificaciones`, `dispositivos` y `avisos`; columna `alumnos.dni`; funciones y triggers de arriba; RLS y permisos.
- `supabase/tests/20_app.sql`: pruebas de esos flujos (pasan en Postgres local).
- **Falta aplicar la migración en Supabase:** proyecto `cesbkkukaxyzwyiawlzu`, desde SQL Editor → New query → pegar el archivo → Run.

## Por hacer

1. Crear la app con `npx create-expo-app@latest movil` (Expo SDK 58, Expo Router, TypeScript) en esta carpeta del repo. Excluir `movil/` del `tsconfig.json` y del `eslint.config.mjs` de la raíz.
2. Usar la misma identidad que la web, el sistema "La camiseta" de `DESIGN.md`:
   - Colores: navy `#163a75`, noche `#0b1e44`, rojo `#d4243a`, malla `#eaeff6`.
   - Fuentes: Alfa Slab One y Barlow.
   - Escudo: `public/brand/`.
3. Configurar Supabase en la app:
   - URL `https://cesbkkukaxyzwyiawlzu.supabase.co`
   - Clave publicable `sb_publishable_w97Pe7T6csP5QYNwVh_8mA_SVPWvdEM`
   - Sesión guardada con `expo-secure-store` o AsyncStorage.
4. Instalar las librerías con `npx expo install`: `expo-notifications`, `expo-camera` (escáner), `expo-image-picker` (captura), `react-native-qrcode-svg` (carnet), `expo-sharing` y `expo-file-system` (Excel).
5. Probar en el celular con Expo Go (`npx expo start`). Las notificaciones push no funcionan en Expo Go: necesitan una build de desarrollo con EAS (cuenta gratis en expo.dev y, para Android, credenciales de Firebase FCM v1).
6. Hacer la función `enviar-notificaciones` y su tarea en pg_cron.
7. Publicar en las tiendas con EAS Build y EAS Submit, usando las cuentas de la academia.
