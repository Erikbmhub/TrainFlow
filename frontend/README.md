# TrainFlow · Frontend

Cliente React con Vite, React Router y Axios. Consulta el [README principal](../README.md) para instalar el proyecto y configurar el backend.

## Desarrollo local

Ejecuta los comandos desde `frontend/` con las dependencias instaladas. Para probar los formularios, el backend debe estar disponible y `VITE_API_URL` debe incluir el prefijo `/api`. El valor local documentado es `http://localhost:3001/api`.

| Comando | Función |
| --- | --- |
| `npm run dev` | Arranca Vite para desarrollo. |
| `npm run lint` | Revisa JS, JSX, TS y TSX con ESLint. |
| `npm run typecheck` | Ejecuta `tsc --noEmit` para comprobar los tipos. |
| `npm run build` | Genera la aplicación en `dist/`. |
| `npm run preview` | Sirve localmente la compilación generada. |

El proyecto combina JavaScript y TypeScript. `tsconfig.json` incluye `src/`, permite JavaScript sin comprobarlo globalmente y activa el modo estricto para TypeScript. El lockfile de TF-015 contiene TypeScript 6.0.3, typescript-eslint 8.75.0 y ESLint 10.16.0. Mantén la adopción gradual y comprueba tipos por separado del build.

## Recorrido de autenticación

Las rutas de esta tabla son relativas a `src/`.

| Archivo | Responsabilidad |
| --- | --- |
| `components/Main/Main.jsx` | Protege las rutas deportivas y reserva `/register` y `/login` a invitados. |
| `components/Main/Register/Register.tsx` y `Register.css` | Registro, confirmación local y visibilidad de contraseñas. Los estilos organizan campos, errores y botón según el tema. |
| `components/Main/Login/Login.tsx` y `Login.css` | Identificador único para usuario o correo, contraseña con visibilidad conmutable y presentación de los estados de envío y error. |
| `utils/authValidation.ts` | Valida cada formulario y devuelve errores por campo antes de llamar a la API. |
| `types/auth.types.ts` | Define solicitudes, respuestas, identidad mínima, rol, suscripción y errores HTTP. |
| `services/auth.service.ts` | Encapsula `register`, `login`, `getCurrentUser`, `refreshSession` y `logout` con los clientes Axios de la aplicación. |
| `services/api.js` | Configura `api` y `authApi` con URL base, credenciales y CSRF compartidos. |
| `context/AuthProvider.tsx`, `hooks/useAuth.ts` y `components/SessionGate/SessionGate.tsx` | Mantienen la identidad en memoria, comprueban la sesión inicial y ofrecen recuperación ante errores. |
| `services/auth.interceptor.ts`, `services/session.service.ts` y `services/session.coordinator.ts` | Coordinan la renovación y los cambios de sesión entre pestañas. |
| `components/Main/Home/Home.jsx` y `Home.css` | Home consulta el plan activo y muestra el indicador deportivo mientras espera. |

### Validación y envío

- **Registro.** El usuario admite entre 3 y 12 caracteres ASCII, con al menos tres letras. También permite números, guion y guion bajo. El correo se recorta y se envía en minúsculas, con un máximo de 255 caracteres. La contraseña requiere entre 8 y 20 caracteres sin espacios en blanco. La confirmación debe coincidir y nunca se envía.
- **Login.** El identificador se recorta y se envía en minúsculas como `identifier`. La contraseña de acceso admite de 1 a 20 caracteres en la comprobación local.
- **Envío.** Una referencia bloquea envíos repetidos incluso antes del siguiente render. Durante la petición se deshabilitan campos y botón. Los errores HTTP se muestran como mensaje general y, cuando están disponibles, junto a los campos. El backend aplica la validación definitiva.
- **Éxito.** El registro crea la sesión automáticamente. Ambos formularios navegan a `/` con `replace: true`, sustituyendo la entrada del formulario en el historial del navegador.

### Cookies y sesión

Axios usa `withCredentials: true`, `xsrfCookieName: "trainflow_csrf"`, `xsrfHeaderName: "x-csrf-token"` y `withXSRFToken: true`. El navegador administra las cookies HttpOnly de acceso y renovación. Axios solo puede copiar la cookie CSRF si es legible desde el origen del frontend. La configuración entre dominios se revisará en TF-063.

No guardar contraseñas, JWT ni datos de autenticación en localStorage, sessionStorage o IndexedDB. TF-015 conecta los dos formularios. TF-016 incorporó la recuperación de identidad, renovación coordinada, protección de rutas, navegación condicional y logout. Consulta el [punto de continuidad del SDD](../docs/SDD.md#14-punto-de-continuidad-actualizar-por-hito).

## Indicador de carga

`src/components/LoadingIndicator/LoadingIndicator.tsx` muestra una mancuerna de Lucide dentro de un anillo animado en `LoadingIndicator.css`. Admite `message`, tamaños `sm`, `md` (predeterminado) y `lg`, y el modo `inline` para botones. El mensaje usa `role="status"` y la animación es decorativa.

Las variables CSS adaptan el aspecto al tema claro u oscuro. Con `prefers-reduced-motion: reduce` se desactiva la animación. El indicador sigue la petición real sin esperas artificiales. TF-067 lo reutiliza en SessionGate, formularios, cierre de sesión, planificación, entrenamientos, registro de series, historial e imágenes. La renovación automática es transparente. La revisión de `react-loader-spinner` corresponde a TF-066.

Los reintentos de consulta tras una escritura confirmada solo repiten lecturas. Una desconexión durante el envío puede dejar el resultado sin confirmar. Comprueba los datos del servidor antes de volver a enviar.

### Pruebas de interfaz

En TF-067 pasaron los 15/15 casos de indicadores con API simulada y los 9/9 de autenticación real en una única ejecución de 24,5 s. Junto con las 96/96 pruebas de backend suman **120/120 en tres suites independientes**. Erik completó satisfactoriamente la validación visual local. Queda por verificar la compatibilidad con otros navegadores y lectores de pantalla. El [SDD](../docs/SDD.md) recoge los límites de integración y el trabajo pendiente de resiliencia de red e idempotencia.

Desde `frontend/`, con Chrome y Vite local en el puerto 5173, usa `npm run test:e2e -- loading.spec.ts` para los 15 casos simulados. Consulta el [README principal](../README.md#testing-y-validaciones) antes de ejecutar la suite real de autenticación.

El `tsconfig.json` de la aplicación solo cubre `src/`. Para comprobar ambos archivos E2E sin ejecutarlos, desde Git Bash se pueden usar los tipos de Node ya instalados en el backend del repositorio.

```bash
./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --target es2022 \
  --moduleResolution bundler --module esnext \
  --typeRoots ../backend/node_modules/@types --types node \
  e2e/auth.spec.ts e2e/loading.spec.ts
```
