# Inicio de sesión del administrador con Google

El panel `/admin` usa Auth.js v5 (`next-auth`) con Google. Entra solo quien inicia sesión con una cuenta de Google cuyo correo está verificado y figura en la variable `ADMIN_EMAILS`.

Necesitas cuatro variables de entorno:

| Variable | Qué es |
| --- | --- |
| `AUTH_SECRET` | Clave que firma las sesiones. La generas tú. |
| `AUTH_GOOGLE_ID` | ID de cliente de OAuth de Google Cloud. |
| `AUTH_GOOGLE_SECRET` | Secreto de cliente de OAuth de Google Cloud. |
| `ADMIN_EMAILS` | Correos autorizados, separados por coma. |

Auth.js lee `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` por su cuenta (formato `AUTH_{PROVEEDOR}_ID` y `AUTH_{PROVEEDOR}_SECRET`), no hay que pasarlos en el código.

## 1. Configurar Google Cloud Console

### 1.1 Crear el proyecto

1. Entra a <https://console.cloud.google.com> con una cuenta de Google.
2. Arriba, abre el selector de proyectos y pulsa **Proyecto nuevo**.
3. Nombre: por ejemplo `Dulce Crocs`. Pulsa **Crear** y selecciona el proyecto.

### 1.2 Pantalla de consentimiento de OAuth

1. Menú **APIs y servicios** → **Pantalla de consentimiento de OAuth** (en consolas nuevas aparece como **Google Auth Platform**).
2. Si pide configurar, pulsa **Comenzar**.
3. Nombre de la aplicación: `Dulce Crocs Admin`. Correo de asistencia: el tuyo.
4. Público: **Externo**. Cualquier cuenta de Gmail puede intentar entrar, pero la lista `ADMIN_EMAILS` decide quién pasa.
5. Correo de contacto del desarrollador: el tuyo. Acepta las políticas y crea.

Mientras la aplicación esté en modo **Pruebas**, solo entran las cuentas que añadas como usuarios de prueba:

1. En **Público** (o **Usuarios de prueba**) pulsa **Add users** / **Agregar usuarios**.
2. Añade cada correo administrador, por ejemplo `tu-correo@gmail.com`.
3. Guarda.

Límites del modo Pruebas: máximo 100 usuarios de prueba y la autorización caduca a los 7 días, así que Google puede pedir volver a iniciar sesión con más frecuencia.

Para dejar de depender de la lista de usuarios de prueba, pulsa **Publicar aplicación** (pasar a **En producción**). Con los datos que usa este proyecto (correo y perfil básico) no hace falta verificación de Google. Aun publicada, solo entran los correos de `ADMIN_EMAILS`.

### 1.3 Crear el ID de cliente de OAuth

1. Menú **APIs y servicios** → **Credenciales** → **Crear credenciales** → **ID de cliente de OAuth**.
2. Tipo de aplicación: **Aplicación web**. Nombre: `Dulce Crocs web`.
3. En **URI de redireccionamiento autorizados** pulsa **Agregar URI** y añade estos dos, exactos:

   ```
   http://localhost:3000/api/auth/callback/google
   https://dulcescrocs.vercel.app/api/auth/callback/google
   ```

4. Pulsa **Crear**. Google muestra el **ID de cliente** y el **Secreto de cliente**. Cópialos: son `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET`.

La ruta `/api/auth/callback/google` es la que usa Auth.js con este proyecto (`app/api/auth/[...nextauth]/route.ts`). Sin barra final, con `http` en local y `https` en producción.

Si usas otro dominio (uno propio, o las URLs de vista previa de Vercel), añade también su `https://<dominio>/api/auth/callback/google`. Google no acepta comodines.

## 2. Variables de entorno

### 2.1 Generar `AUTH_SECRET`

En la carpeta del proyecto:

```bash
npx auth secret
```

El comando genera un valor aleatorio y lo escribe en `.env.local`. Usa un valor distinto en producción: genera otro con el mismo comando y cópialo a Vercel. Cualquier cadena aleatoria larga también sirve, por ejemplo `openssl rand -base64 33`.

### 2.2 En local (`.env.local`)

Copia `.env.example` a `.env.local` y completa:

```
AUTH_SECRET=<valor generado>
AUTH_GOOGLE_ID=<ID de cliente>.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=<secreto de cliente>
ADMIN_EMAILS=tu-correo@gmail.com
```

Varios administradores: `ADMIN_EMAILS=tu-correo@gmail.com,otra-persona@gmail.com`. Se ignoran los espacios y las mayúsculas. `.env.local` no se sube a git; no lo compartas.

Reinicia `npm run dev` después de cambiar variables.

### 2.3 En Vercel

Desde el panel:

1. Proyecto → **Settings** → **Environment Variables**.
2. Añade las cuatro variables, marcando al menos **Production**.
3. **Redespliega**: **Deployments** → los tres puntos del último despliegue → **Redeploy**. Las variables nuevas solo se aplican a despliegues creados después de añadirlas.

Desde la terminal:

```bash
vercel env add AUTH_SECRET production
vercel env add AUTH_GOOGLE_ID production
vercel env add AUTH_GOOGLE_SECRET production
vercel env add ADMIN_EMAILS production
vercel --prod
```

Cada `vercel env add` pide el valor por consola.

En Vercel no hace falta definir `AUTH_URL`: Auth.js confía en el host de la petición cuando corre en Vercel (variable `VERCEL`). Fuera de Vercel y en producción, define `AUTH_TRUST_HOST=true` o `AUTH_URL`.

## 3. Agregar o quitar administradores

1. Edita `ADMIN_EMAILS` (en `.env.local` y en Vercel).
2. Si la aplicación de Google sigue en modo Pruebas, añade también el correo nuevo como usuario de prueba.
3. Redespliega en Vercel.

Quien se quita deja de tener acceso en su siguiente petición: la sesión se revalida contra la lista actual, aunque su cookie siga vigente. Las sesiones duran 7 días como máximo.

Con `ADMIN_EMAILS` vacía o ausente nadie entra.

## 4. Qué protege el sistema

Protegido (requiere sesión de administrador):

- Todas las páginas bajo `/admin`, salvo `/admin/login`.
- Todas las rutas `/api/admin/*`.
- `/api/upload`.

Sin sesión, las páginas redirigen a `/admin/login` y las APIs responden `401`.

Público:

- La tienda y sus páginas.
- `/api/events` (estadísticas de visitas).
- `/api/auth/*` (rutas internas de Auth.js).

La protección tiene dos capas: `proxy.ts` filtra por ruta y cada handler de `/api/admin/*` y `/api/upload` llama `requireAdmin`. Una ruta nueva debe cumplir ambas (ver `DESIGN.md`, sección 13).

## 5. Solución de problemas

**`AccessDenied` (o «Acceso denegado» en la pantalla de login)**
Google autenticó, pero el sistema rechazó la cuenta. Causas:
- El correo no está en `ADMIN_EMAILS`, o la variable está vacía.
- Hay un error de escritura en la lista. Se comparan sin distinguir mayúsculas.
- El correo no está verificado por Google (ver más abajo).
- Editaste `ADMIN_EMAILS` y no redesplegaste.

**`redirect_uri_mismatch` (error de Google, antes de volver al sitio)**
El URI de callback que envía la app no está en la lista de Google. Compara con el que muestra el error. Debe coincidir carácter por carácter con uno de los registrados: protocolo (`http`/`https`), dominio, puerto y la ruta `/api/auth/callback/google`. Tras guardar en Google Cloud puede tardar unos minutos en aplicarse.

**`MissingSecret` o `Configuration`**
Falta `AUTH_SECRET`, `AUTH_GOOGLE_ID` o `AUTH_GOOGLE_SECRET`, o el valor está mal copiado. Revisa los nombres exactos, añade las variables en el entorno donde corre la app (local o Vercel) y reinicia o redespliega. `Configuration` es un error genérico de servidor: mira los registros (terminal local o **Logs** en Vercel) para ver la causa.

**Correo no verificado**
El inicio de sesión exige `email_verified` en el perfil de Google. Las cuentas de Gmail y de Google Workspace lo tienen verificado. Una cuenta de Google creada con un correo ajeno no verificado queda rechazada con `AccessDenied`. Verifica el correo en la cuenta de Google o usa otra.

**Error 403 `access_denied` de Google («la app no completó la verificación»)**
La aplicación está en modo Pruebas y el correo no está entre los usuarios de prueba. Añádelo en la pantalla de consentimiento o publica la aplicación.

**La sesión no persiste (vuelve al login al entrar)**
- `AUTH_SECRET` distinto entre despliegues o cambiado: las cookies firmadas con el anterior dejan de valer. Mantén el mismo valor.
- Entras por `http` en producción o por un dominio distinto al registrado: la cookie segura solo se guarda sobre `https`.
- El navegador bloquea cookies del sitio.
- En local, borra las cookies de `localhost` si cambiaste `AUTH_SECRET`.
- Pasaron 7 días: la sesión caduca y hay que volver a entrar.

**Funciona en local y falla en Vercel**
Casi siempre es una variable sin definir en **Production**, falta de redespliegue, o falta el URI de producción en Google Cloud.
