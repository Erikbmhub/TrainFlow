# TrainFlow — Especificación maestra de desarrollo (SDD)

**Versión:** 1.8.1 · **Fecha de corte:** 14/12/2026 · **Responsable:** Erik Buitrago Martín

> Documento vivo. Spec-Driven Development (SDD): especificar antes de implementar, comprobar mediante criterios de aceptación y mantener las decisiones versionadas. El código, las migraciones, los tests y el estado real de Git prevalecen sobre cualquier descripción desactualizada. Este documento no contiene credenciales.

## 1. Identidad, propósito y alcance

- Repositorio: https://github.com/Erikbmhub/TrainFlow
- Origen: prueba técnica individual Full Stack de The Bridge (25/11–09/12/2026). Evolución: proyecto personal con posible explotación comercial.
- Producto: planificación de fuerza y entrenamiento híbrido (fuerza y carrera), seguimiento del rendimiento, potencia, agilidad y evolución deportiva.
- Marca vigente en código: TrainFlow; lema actual: Your training. Your progress.
- Rebranding propuesto: Evorix, Beyond Your Limits; posicionamiento exclusivo, moderno y centrado en la evolución personal. No aprobado como marca disponible: revisar registros, dominios y licencias antes de cambiar nombre, repositorio o despliegues (TF-050).
- MVP original: demo monousuario compartida, sin registro; 3/4 días por ciclo, sesiones de 60/90 minutos, fuerza/híbrido, selección male/female. Prioridad inicial: registrar series y RPE, luego usuarios e historial.
- Objetivo posterior: perfiles individuales, aislamiento de datos, demo sin cuenta, suscripciones free/premium, catálogo ampliado, estadísticas y potencial distribución móvil. No equivale a funcionalidades ya disponibles.

La prioridad aprobada es completar TrainFlow como aplicación deportiva multiusuario, segura, funcional y potencialmente comercial. El bloque inmediato abarca registro, login, perfil, seguridad y aislamiento de datos. Después se priorizarán mejoras en el registro de pesos y repeticiones, historial, estadísticas, catálogo, diseño visual y funcionalidades comerciales.

## 2. Contrato de colaboración y aprendizaje

1. Trabajar en español, de forma secuencial. Una instrucción o bloque coherente cada vez; esperar la salida de terminal o confirmación antes de dar por superada una comprobación.
2. Explicar qué se va a hacer, por qué, dónde, cómo funciona y cómo verificarlo. Explicar comandos, opciones, sintaxis, funciones, librerías y términos nuevos, especialmente JavaScript, asincronía, SQL, ORM y TypeScript.
3. Priorizar la autonomía de Erik: no sustituir la comprensión por copiar y pegar. Mostrar ejemplos pequeños cuando ayuden; entregar archivos completos con ruta exacta si una modificación parcial puede generar confusión.
4. No asumir archivos, versiones, ramas, variables, resultados ni estado de Trello. Solicitar salidas concretas y leerlas antes de avanzar. Una confirmación genérica no demuestra el número de tests ni una configuración remota.
5. Diferenciar hechos observados, decisiones aceptadas, propuestas y pendientes. No declarar terminada una tarea sin criterios de aceptación verificados.
6. Usar explicaciones técnicas progresivas, diagramas cuando aporten claridad y checklists para tareas largas. Evitar repetir bloques extensos si solo se necesita el siguiente paso.
7. Mantener separación de responsabilidades, nombres coherentes con el código, principios DRY/KISS y cambios pequeños. No refactorizar fuera del objetivo sin justificación.
8. No introducir dependencias innecesarias. Explicar alternativas, impacto y riesgos antes de adoptar nuevas herramientas. TypeScript será incremental, no una reescritura total.
9. Preservar datos y trabajo existente; evitar comandos destructivos, force push, reset --hard o eliminación de stash sin comprobación y autorización. No pedir contraseñas, tokens ni URLs de conexión completas.
10. Actualizar README cuando cambie la instalación, uso, arquitectura o funcionalidades; actualizar este SDD al cerrar cada tarjeta y cuando cambie una decisión importante.

- Revisar todos los comentarios del código nuevo o modificado y actualizar los que queden obsoletos tras refactorizar. Comprobar que describen el comportamiento real.
- Explicar los comandos y conceptos técnicos de cada bloque. Validar su comportamiento antes de avanzar. La comprobación sintáctica por sí sola no acredita el cierre.
- Si Erik solicita un archivo completo, entregar la versión íntegra y coherente con su ruta, sin sustituciones manuales ambiguas.
- Redactar las descripciones de PR en español y de forma breve, con objetivo, cambios principales y validaciones realizadas. No ejecutar operaciones Git que alteren el estado local o remoto ni desplegar sin autorización expresa.
- Incorporar TypeScript progresivamente en funcionalidades nuevas, sin migrar JavaScript en bloque. Sincronizar la documentación afectada al completar cada tarea.
- Una tarea y una rama por objetivo. No crear worktrees adicionales. Mantener la rama permanente `maintenance/catalogo-ejercicios`. Exigir autorización expresa para commit, push, pull, merge y cambios en producción.

### Acuerdo permanente de aprendizaje a partir de la siguiente tarjeta

Erik prioriza su aprendizaje como desarrollador Full Stack por encima de la velocidad de implementación. TF-067 fue una excepción autorizada. Tras su cierre, Erik escribirá e incorporará el código mediante VS Code y Git Bash. ChatGPT entregará el código por bloques funcionales, explicará los archivos afectados, sus responsabilidades y relaciones, el funcionamiento de las funciones, hooks, tipos, consultas, endpoints y demás conceptos. Cada bloque se validará antes de avanzar.

Evitar delegar automáticamente el desarrollo completo en Codex. Su uso principal será la auditoría, la revisión de seguridad, las pruebas, la detección de errores y las tareas repetitivas. Toda implementación autónoma de Codex requerirá autorización expresa de Erik. Se mantienen Spec-Driven Development, TypeScript progresivo, Conventional Commits en español y las fuentes de continuidad `AGENTS.md` y `docs/SDD.md`.

## 3. Flujo de trabajo SDD, Trello y Git

Tablero histórico: Would Love to Do – Manifest. Identificadores TF-xxx. Una tarjeta y una rama por objetivo; separar mejoras independientes. Consultar el tablero real antes de cambiar estados o crear números nuevos.

### Plantilla de especificación por tarjeta

- ID y título; problema y objetivo observable.
- Alcance incluido y excluido; dependencias y reglas de negocio.
- Contrato de datos/API/UI y archivos afectados.
- Riesgos, seguridad, impacto en datos y estrategia de migración.
- Criterios de aceptación verificables y pruebas negativas.
- Checklist de implementación, comandos y resultados reales.
- Documentación, commit, PR, estado de integración y pendientes.

### Procedimiento Git

```bash
git status
git fetch origin
git switch develop
git pull --ff-only origin develop
git switch -c feature/TF-XXX-descripcion
```

Antes de cambiar de rama, comprobar cambios sin guardar; no descartar ni arrastrar trabajo ajeno. Si la rama ya existe, usar `git switch` sin `-c` y comprobar divergencias. Si existe un stash, identificarlo antes de aplicarlo y conservarlo hasta verificar que su contenido está recuperado y versionado.

- `main`: versión estable publicada; `develop`: integración; `feature/TF-XXX-*`: trabajo aislado.
- Commits en español, Conventional Commits con ID: `feat(TF-036): implementar modelo de usuarios, migración y pruebas de integración`.
- Antes del commit: `git status --short`, `git diff`, pruebas, añadir solo archivos previstos; después `git diff --cached --stat` y `git diff --cached --check`. Los archivos no rastreados no aparecen en `git diff` hasta añadirlos.
- Push de rama, PR a develop, revisión y merge. Actualizar develop local mediante pull fast-forward. Promover develop a main mediante PR cuando exista una versión lista para producción. No publicar cambios incompletos.
- Comprobar diferencias, estado de despliegue y funcionamiento de frontend/backend tras promover una versión. Cerrar Trello cuando se cumplan los criterios, no solo al escribir código.

### Mantenimiento documental y cierre de tarjeta

Aplicar la Definition of Done documental de `AGENTS.md`: actualizar SDD antes de PR, revisar README, AGENTS, OpenAPI y diagramas según impacto; tras integración, registrar evidencia real y siguiente tarea. Mantener un único punto de continuidad y evitar duplicar estados en AGENTS. No crear un ciclo de commits únicamente para registrar el hash de cada actualización documental. Para una tarea puramente documental, validar diff y coherencia; no repetir todos los tests si no cambió código ni configuración. Trello se actualiza al verificar el cierre; si no hay acceso, dejarlo indicado.

## 4. Arquitectura y tecnologías

Entorno de trabajo: Windows 11, VS Code, Git Bash; Node 24.21.0, npm 11.19.0 (versiones observadas, no requisitos permanentes). Backend Express 5, Sequelize 6.37.8, CLI 6.6.5, pg, PostgreSQL Neon, dotenv, Helmet, CORS, morgan, express-validator. Frontend React 19, Vite, Axios, React Router, Lucide React, CSS. Testing node:test, node:assert/strict y Supertest. API OpenAPI/Swagger. Render para frontend y backend.

```mermaid
flowchart LR
  A[Main y pantallas React] --> R[Register y Login]
  R --> V[Validación local]
  V -->|Datos válidos| S[auth.service.ts]
  S --> B[api.js / Axios]
  A --> P[Home y servicios deportivos]
  P --> B
  B -->|HTTP con cookies y CSRF cuando procede| C[Rutas Express y validadores]
  C --> D[Controladores]
  D --> E[Servicios de negocio]
  E --> F[Modelos Sequelize]
  F --> G[(PostgreSQL)]
```

- `backend/src/app.js`: configura middleware y rutas; `server.js`: arranque y conexión.
- `config/`: conexión y configuración CLI/Swagger; `routes/`: contratos HTTP; `validators/`: entradas; `controllers/`: orquestación HTTP; `services/`: negocio; `models/`: persistencia y asociaciones.
- `backend/migrations/`: esquema versionado; `seeders/`: datos de catálogo; `src/data/templates/`: plantillas; `src/data/catalog/`: datos normalizados; `src/data/raw/`: origen; `src/scripts/`: transformación; `src/docs/`: OpenAPI; `tests/`: pruebas.
- Frontend: Header/Main/Footer, Register/Login, Home/PlanForm, plan activo, Workout/ExerciseCard/SetForm, ExerciseDetail, History, NotFound; servicios HTTP y diccionario de etiquetas. Verificar nombres y ubicación exactos en el árbol actual.
- Frontend nunca conecta directamente con PostgreSQL. Reutilizar información ya recibida para el detalle de ejercicios, evitando peticiones redundantes.

## 5. Entornos y despliegue (TF-053)

| Entorno | Código | Datos | Configuración |
|---|---|---|---|
| Local | rama de trabajo | Neon development | backend/.env y frontend/.env |
| Integración | develop | Neon development | pruebas controladas |
| Producción | main | Neon production (objetivo, host de Render pendiente de reconfirmar) | variables de Render |

- Git y Neon son independientes. Cambiar de rama Git no cambia DATABASE_URL. No fusionar datos de desarrollo con producción.
- `backend/src/config/sequelize-cli.cjs`: solo entorno development y host autorizado; bloquea otras conexiones. Scripts `db:status`, `db:migrate`, `db:rollback` y seed usan esta configuración. Prueba negativa CLI realizada en TF-053.
- `DATABASE_URL` local: TLS explícito `sslmode=verify-full`, comprobado con CLI y `sequelize.authenticate()`. `.env` ignorado por Git; ejemplos sin secretos. `PORT=3001`, `NODE_ENV=development`, `FRONTEND_URL=http://localhost:5173`, `VITE_API_URL=http://localhost:3001/api` (frontend).
- Verificación segura del host/SSL (desde backend):

```bash
node --input-type=module -e 'import "dotenv/config"; const u = new URL(process.env.DATABASE_URL); console.log(u.hostname, u.searchParams.get("sslmode"));'
```

- Render frontend: https://trainflow-vs1r.onrender.com ; backend: https://trainflow-backend-piu9.onrender.com ; Swagger `/api-docs`; health `/api/health`. Backend `npm ci` / `npm start`; frontend `npm ci && npm run build`, directorio `dist`, rewrite SPA `/*` a `/index.html`.
- TF-053: commit `4e2d607`, PR #20 a develop (`a6f6d6e`), PR #21 a main (`83882eb`). Ambos servicios Render cambiados a main según confirmación del usuario; funcionamiento visual confirmado. La configuración actual de ambos servicios en Render queda pendiente de reconfirmación.
- Pendiente: verificar host de producción de Render sin mostrar credenciales; diseñar migraciones y seed controlados de producción con copia/recuperación, revisión y orden de despliegue. No aplicar TF-036 en producción por ahora. No ejecutar rollback de esquema con datos reales sin plan y autorización.

## 6. Modelo de datos

En development hay siete tablas de negocio. A las cinco deportivas del MVP se suman `users` y `user_sessions`.

| Tabla | Responsabilidad / relación |
|---|---|
| training_plans | UUID, user_id FK obligatorio; género, objetivo, días, duración, estado, fechas |
| workouts | UUID; plan_id FK; orden y día |
| exercises | UUID; catálogo, músculos, equipo, dificultad, tracking, recursos y origen |
| workout_exercises | UUID; workout_id y exercise_id FK; objetivos, bloques, orden, series, descanso, tempo |
| exercise_history | UUID; workout_exercise_id FK; session_uuid agrupa ejecución (no FK), serie, peso, reps, tiempo, distancia, RPE, fecha |
| users | UUID, identidad, perfil, rol y suscripción. Propietario de planes y sesiones |
| user_sessions | UUID, user_id FK, token_hash único, expiración, revocación y metadatos de cliente |

```mermaid
erDiagram
    TRAINING_PLANS ||--o{ WORKOUTS : contiene
    WORKOUTS ||--o{ WORKOUT_EXERCISES : programa
    EXERCISES ||--o{ WORKOUT_EXERCISES : referencia
    WORKOUT_EXERCISES ||--o{ EXERCISE_HISTORY : registra
    USERS ||--o{ USER_SESSIONS : mantiene
    USERS ||--o{ TRAINING_PLANS : posee
    TRAINING_PLANS {
        uuid id PK
        uuid user_id FK
        varchar status
    }
    USERS {
        uuid id PK
        varchar username
        varchar email
    }
```

Seis relaciones 1:N. `workout_exercises` resuelve la relación N:M entre entrenamientos y catálogo. Las FK deportivas usan ON UPDATE CASCADE y ON DELETE RESTRICT. Las sesiones de autenticación usan CASCADE en ambas operaciones. `SequelizeMeta` es técnica.

### Propiedad de planes (TF-056)

La migración transaccional `backend/migrations/20261213112616-add-user-ownership-to-training-plans.cjs` añade `training_plans.user_id UUID NOT NULL` y la FK `training_plans_user_id_fkey` hacia `users.id`. Sequelize refleja la relación mediante `User.hasMany(TrainingPlan)` y `TrainingPlan.belongsTo(User)` con los alias `trainingPlans` y `user`. El índice parcial único `training_plans_user_active_idx` sobre `user_id` donde `status = 'active'` sustituye a `training_plans_single_active_idx`. El índice `training_plans_user_id_idx` permite consultar todos los estados del propietario.

**Producción bloqueada hasta decidir el tratamiento de los planes sin propietario.** La migración no rellena filas existentes. No eliminar ni asignar datos compartidos sin aprobación. La reversión recupera el índice global y puede fallar si hay varios planes activos entre cuentas.

### TF-036: contrato de users

| Campo | Tipo PostgreSQL | Nulabilidad / defecto |
|---|---|---|
| id | UUID | PK, NOT NULL, gen_random_uuid() |
| username | VARCHAR(12) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255) | NULL permitido |
| google_id | VARCHAR(255) | NULL permitido, UNIQUE |
| profile_image_url | VARCHAR(2048) | NULL por defecto |
| role | VARCHAR(20) | NOT NULL, user |
| subscription_type | VARCHAR(20) | NOT NULL, free |
| is_active | BOOLEAN | NOT NULL, true |
| email_verified | BOOLEAN | NOT NULL, false |
| created_at | TIMESTAMPTZ | NOT NULL, CURRENT_TIMESTAMP |
| updated_at | TIMESTAMPTZ | NOT NULL, CURRENT_TIMESTAMP |

Reglas:
- Username ASCII, 3–12 caracteres totales, mínimo tres letras; admite mayúsculas, minúsculas, números, guion y guion bajo. Conserva capitalización. Regex JS/SQL: `^[A-Za-z0-9_-]{3,12}$` y `[A-Za-z].*[A-Za-z].*[A-Za-z]`. Unicidad sin distinguir mayúsculas mediante índice funcional `LOWER(username)`.
- Email: trim y lowercase en setter; Sequelize comprueba formato; SQL exige normalización y no vacío; no confundir con verificación de propiedad del correo.
- Al menos un método de autenticación no nulo; password_hash y google_id, si presentes, no pueden ser vacíos ni contener solo espacios convencionales. SQL no comprueba hash criptográfico ni identidad Google. Argon2id y OAuth se implementarán después.
- Roles: user/admin. Suscripciones: free/premium. Las entradas públicas no podrán concederse privilegios ni premium por sí mismas (requisito futuro de servicio/API).
- Foto opcional mediante URL. No se implementa todavía subida de imágenes, almacenamiento ni política definitiva de formatos.
- Sequelize `defaultScope` excluye password_hash/google_id; `withPassword` incluye hash y excluye google_id; `toJSON()` elimina ambos. No son una frontera de autorización: consultas raw, objetos directos o unscoped requieren revisión. No devolver hashes en respuestas ni logs.
- `updated_at` lo gestiona Sequelize en actualizaciones ORM; no se ha creado trigger SQL para actualizaciones directas.
- 17 restricciones observadas: 9 NOT NULL, 5 CHECK, 2 UNIQUE, 1 PK. Cuatro índices únicos btree: `users_pkey`, `users_email_key`, `users_google_id_key`, `users_username_lower_unique_idx`.
- Migración `20261210164026-create-users.cjs`: up transaccional, down elimina users. Modelo `src/models/user.model.js`; exportado en `associations.js`, sin relaciones en TF-036.

## 7. Reglas deportivas y producto

- Generación de planes según gender (male/female), goal (strength/hybrid), days_per_cycle (3/4), session_minutes (60/90). Ocho plantillas según objetivo, frecuencia y duración; sexo se registra como parámetro.
- `session_minutes` representa la duración planificada en minutos. OpenAPI lo declara en la solicitud de creación y en el esquema de respuesta del plan. El validador admite 60 o 90 y convierte el valor a entero. El generador lo usa para elegir la plantilla y persistir el atributo `TrainingPlan.session_minutes` en la columna del mismo nombre. `session_duration` era una denominación documental sin campo asociado. Por separado, `duration_seconds` registra el tiempo realizado en una serie cuando el tipo de seguimiento lo requiere.
- Un plan activo como máximo por usuario. Desde `active` se admite `paused`, `completed` o `abandoned`. Desde `paused` se permite reanudar sin perder progreso o abandonar. Los otros dos estados son finales.
- Orden por día y bloques warmup/power/main/accessory/conditioning; selección de ejercicios según plantilla y catálogo. Desbloqueo progresivo y avance por ciclos; recuperar sesiones pendientes y últimos registros.
- Registro según tracking del ejercicio: peso, repeticiones, tiempo y/o distancia; RPE obligatorio 1–10. Historial agrupado por session_uuid, progreso calculado a partir de series.
- Objetivo futuro: demo sin registro, free/premium con cuenta, permisos de administrador independientes de suscripción. Límites concretos y monetización aún por especificar.

## 8. API y contratos

El backend incluye salud, cinco operaciones de autenticación y catorce deportivas.

| Ruta | Método / propósito |
|---|---|
| /api/health | GET estado |
| /api/plans | GET listar, POST generar |
| /api/plans/active | GET activo |
| /api/plans/:id | GET detalle, DELETE plan y dependencias |
| /api/plans/:id/progress | GET progreso |
| /api/plans/:id/status | PATCH estado |
| /api/workouts/:id | GET entrenamiento |
| /api/workouts/:id/progress | GET progreso |
| /api/workout-exercises/:id | GET ejercicio programado |
| /api/workout-exercises/:id/sets | POST serie |
| /api/workout-exercises/:id/history | GET historial programado |
| /api/exercises/:id/history | GET historial propio en todos los planes |
| /api/exercise-history/:id | DELETE serie individual |

En TF-056 hay 18 rutas con 20 operaciones. El contrato se mantiene en `backend/src/docs/openapi.yaml` y se publica en `/api-docs` y `/api-docs.json`.

### Aislamiento y concurrencia (TF-056)

Las 14 operaciones deportivas exigen `requireAuth` con cookie `trainflow_access`. Las cinco escrituras requieren además `trainflow_csrf` y `x-csrf-token` coincidentes. El único propietario válido procede de `req.user.id`. Planes, entrenamientos, ejercicios programados, progreso e historial se filtran por esa identidad, también para admin. Rol y suscripción son independientes. TF-042 reservará rutas específicas para gestionar terceros. Un recurso personal ajeno o inexistente devuelve 404. El catálogo es común y un ejercicio existente sin historial propio devuelve 200 con `[]`.

Las escrituras bloquean primero la fila del usuario y después la del plan existente cuando procede. Esto serializa la creación y reactivación concurrentes, el registro frente a pausa o borrado y la eliminación simultánea de series. El índice `exercise_history_session_exercise_set_unique_idx` impide duplicar una serie del mismo ejercicio y ejecución. El servicio rechaza con 409 reutilizar un `session_uuid` en otro entrenamiento del mismo usuario. Dos usuarios pueden compartir el valor sin mezclar registros.

`DELETE /api/plans/:id` elimina dentro de una transacción el historial, los ejercicios programados, los entrenamientos y por último el plan. Un fallo revierte toda la eliminación. `DELETE /api/exercise-history/:id` elimina solo la serie y conserva el ejercicio programado, el entrenamiento y el plan. Ambas operaciones devuelven 204 sin cuerpo y preservan el catálogo y las demás cuentas. Los controladores registran errores inesperados con mensajes genéricos sin datos sensibles.

## 9. Catálogo, visuales y diseño

- Kinetic (https://kinetic.place/, https://api.kinetic.place/v1/exercises), origen principal; Free Exercise DB como alternativa explorada. No asumir licencia comercial. Revisar condiciones y atribución.
- Pipeline: origen bruto → selección/normalización → validaciones → JSON local → seeder PostgreSQL (UPSERT, conserva UUID existentes). No depender de fetch directo del proveedor para cada sesión.
- Campos: nombre ES, descripción/instrucciones, categoría, músculos principales/secundarios, equipamiento, dificultad, movimiento, tracking, vídeo, imagen, source y external_id. Revisar casos Yoke Walk, Split Squat, Bradford/Rocky Press.
- Catálogo conocido: 61 ejercicios; 61 vídeos y 61 imágenes WebP tras TF-034 según README. Recursos en `frontend/public/images/exercises/`, mapeo `exercise-images.json`; rutas almacenadas en image_url. TF-035 corrigió recorte de imágenes. Revisión anatómica/técnica y licencias pendiente.
- Preferencia: modelos anatómicos 3D grises, músculos activos naranja/rojo; animados si viable, estáticos aceptables; evitar fotografías de personas. Referencias MoveKit, GymVisual, RepDB; alternativas exploratorias Weger, OpenGym 3D, ExerciseDB. No proveedores contratados ni licencias confirmadas.
- Tema claro: #f3f5f8, #517b12, #c5f52e, texto #111b39. Oscuro: #111b39, #1e2b4c, #c5f52e, texto blanco. Variables CSS en index.css, estilos globales App.css y componentes BEM; mantener tema y accesibilidad. Iconografía Lucide React. Confirmar valores actuales en código.

## 10. Seguridad: requisitos y decisiones pendientes

Implementado: validación backend, Helmet/CORS, separación de entornos, protección CLI y tests de integración, TLS local, restricciones SQL, serialización de users. No implica aplicación autenticada ni lista para uso comercial.

La referencia técnica para diseño y verificación es [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/). La directriz aprobada incluye Argon2id para hashes de contraseña, JWT de acceso y cookies HttpOnly y Secure con SameSite adecuado al despliegue. TF-038 concreta access tokens de 15 minutos, refresh tokens opacos rotatorios de 7 días, expiración, revocación y CSRF.

Los controles requeridos incluyen protección frente a CSRF, XSS, inyección SQL y fuerza bruta, rate limiting en rutas sensibles, validación de servidor, Helmet, CORS y HTTPS/TLS. La autorización del servidor deberá aplicar roles y propiedad del recurso, con aislamiento completo de planes, entrenamientos e historial. Verificar los controles con pruebas automatizadas positivas y negativas, incluidas operaciones sobre recursos propios y ajenos. El cliente no puede conceder roles, suscripción ni propiedad.

Verificación de correo y recuperación segura de contraseñas corresponden a TF-051. Google OAuth (TF-045) y MFA/passkeys (TF-052) son ampliaciones previstas. Almacenar los verificadores de contraseña como hashes Argon2id y mantener fuera del almacenamiento las contraseñas en claro o cifradas de forma reversible. Mantener los tokens fuera de localStorage y las contraseñas, hashes y secretos fuera de respuestas y logs. Definir asimismo auditoría y protección de datos, y revisar CORS, HTTPS, cookies y licencias en el despliegue real.

### Diseño de autenticación aprobado e implementado parcialmente

- TF-037: registro/login, Argon2id y verificación de contraseña, validación de entradas, errores genéricos ante credenciales incorrectas, protección de fuerza bruta y enumeración. Integrado en develop; no guardar contraseñas originales ni hashes ficticios en cuentas reales.
- TF-037 y PR #28 establecen sesiones y CSRF. TF-038 vincula el acceso a la sesión y añade comprobaciones de identidad y rol. CORS permite credenciales para `FRONTEND_URL` con alternativa local `http://localhost:5173`.
- TF-056 aplica autorización por propietario y cubre accesos cruzados en development (sección 8).
- TF-045 Google OAuth/OIDC; TF-051 verificación y recuperación por email; TF-052 MFA/passkeys. Revisar requisitos mínimos de lanzamiento antes de publicar usuarios reales.

### TF-037 · Registro y login

- Decisión aprobada: el registro solicita `username`, `email` y `password`. La contraseña admite de 8 a 20 caracteres sin espacios en blanco. El username conserva mayúsculas, cumple las reglas ASCII y el email se normaliza a minúsculas.
- Implementado en `feature/TF-037-consolidacion-auth`: `POST /api/auth/register` y `POST /api/auth/login`, validación HTTP, persistencia mediante `User`, hash Argon2id, verificación de credenciales, JWT HS256 de 15 minutos en cookie HttpOnly y limitación de intentos de login.
- Las respuestas públicas no incluyen `password_hash` ni `google_id`. El login devuelve un error genérico ante credenciales incorrectas. Los roles y suscripciones no se aceptan desde el cliente.
- Dependencias incorporadas: `argon2`, `jsonwebtoken`, `express-rate-limit` y `@types/express`. `JWT_SECRET` se documenta en `backend/.env.example` y debe tener al menos 32 caracteres.
- Validación real del cierre: 52/52 pruebas ordinarias y `npm run typecheck` pasaron. La evidencia previa de integración es 18/18 en Neon development; no se repitió en esta sesión por falta de `backend/.env`.
- TF-015 conecta registro y login con React. TF-016 incorpora la gestión de sesión. Siguen pendientes Google OAuth, verificación de correo y recuperación.

### TF-038 · Autorización y seguridad · 12/12/2026

**Objetivo y alcance.** Comprobar la identidad y los permisos vigentes en cada petición protegida, invalidar accesos de sesiones revocadas y evitar dos renovaciones válidas del mismo token. Mantener compatibilidad con JavaScript y evitar credenciales en JSON. La autorización deportiva queda fuera del bloque.

**Contratos bajo `/api/auth`.** Véase [OpenAPI](../backend/src/docs/openapi.yaml) para cuerpos, cabeceras y errores. POST register (201, 5 solicitudes/hora por IP) y login (200, 10/15 minutos por IP) aplican límites antes de validar y responden 429 al superarlos. Registro crea usuario y sesión en una transacción. POST refresh (200) comparte con ambos la respuesta `{ message, user }` del modelo serializado sin hash ni Google ID. GET me (200, `Cache-Control: no-store`) devuelve solo `{ user: { id, username, role, subscription_type } }`. El identificador de sesión es interno.

**Sesión.** JWT HS256 de 15 minutos, emisor `trainflow-api`, audiencia `trainflow-web`. Las cookies `trainflow_access` y `trainflow_refresh` son HttpOnly. La renovación opaca aleatoria dura siete días y se persiste como SHA-256. La cookie legible `trainflow_csrf` dura siete días. Todas usan Path=/, SameSite=Lax y Secure en producción. POST refresh y logout requieren cookie y cabecera `X-CSRF-Token` no vacías e iguales. Se comprueba tipo y longitud UTF-8 antes de `crypto.timingSafeEqual` para evitar excepciones por buffers desiguales (403).

**Atomicidad y revocación.** Refresh bloquea la fila vigente por hash con `LOCK.UPDATE`, verifica usuario activo, revoca la sesión, crea otra y genera acceso, renovación y CSRF en una transacción Sequelize. Un fallo revierte la rotación. Tras confirmar, la renovación anterior falla (401) y el JWT previo pierde acceso en la siguiente comprobación. POST logout con CSRF revoca por hash si recibe el refresh y expira las tres cookies al finalizar correctamente (204). Sin refresh no identifica una sesión que revocar.

**Identidad y permisos.** `requireAuth` verifica firma, algoritmo, emisor, audiencia, expiración y UUID de `sub` y `sid`. Consulta la sesión propia vigente y el usuario activo antes de construir `req.user` con rol y suscripción actuales de PostgreSQL. Rechaza identidad o sesión inválida (401), valores de permisos desconocidos (403) y errores internos (500). `requireRole(...roles)` exige identidad (401) y uno de los roles permitidos (403 si falta). Premium no implica admin. La política deportiva prevista permite al administrador entrenar sin Premium. La comprobación administrativa se realiza en una aplicación Express de pruebas.

**Archivos en backend.** Nuevos `src/middlewares/{auth,authorize}.middleware.ts` y `src/types/{auth.types.ts,express.d.ts}` para tipar identidad y ampliar Express. `package.json` y `package-lock.json` incorporan `@types/jsonwebtoken` como dependencia de desarrollo. Siguen en JS `src/services/auth.service.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js` y `src/middlewares/csrf.middleware.js`. Sin cambio de esquema. Documentación en OpenAPI, README, AGENTS y este SDD.

**Aceptación y evidencia de Erik.** El 12/12/2026 pasaron `npm run typecheck`, `npm test` (78/78 unitarias, HTTP y Swagger), `npm run test:integration` (30/30 en PostgreSQL) y `git diff --check` (solo advertencias LF/CRLF en documentación). Total de 108/108, sin fallos ni omisiones. Las 38 pruebas nuevas sobre las 70 anteriores equivalen a un aumento del 54,3 % en el recuento, sin medir cobertura de código.

- Nuevo `tests/auth.middleware.test.js` (15) con dobles de prueba. Verifica JWT ausente, inválido, caducado o sin sid válido, sesiones ajenas, revocadas o caducadas, usuarios ausentes o inactivos, identidad válida y prevalencia del rol en BD.
- Ampliados `tests/auth.security.test.js` (8, cinco nuevas) para cookies y CSRF incorrecto o malformado y `tests/auth.service.test.js` (2) para el JWT asociado a sesión.
- Nuevo `tests/integration/auth.integration.js` (12 más las 18 anteriores). Verifica identidad, denegación a usuarios free y premium, acceso admin y retirada del rol, logout, rechazo de tokens anteriores, una sola renovación concurrente y rollback ante fallo de firma. Usuarios temporales en Neon development y limpieza en `finally`. Se reorganizaron las pruebas al superar diez logins sin modificar el limitador. Los archivos se ejecutan en serie.

**Swagger resuelto.** `backend/src/config/swagger.js` carga directamente `src/docs/openapi.yaml` con `readFileSync()` y `js-yaml@4.3.3` como dependencia directa. El YAML es la fuente única de `/api-docs.json` y de `/api-docs` con `swagger-ui-express`. Erik registró la retirada de 14 paquetes al desinstalar `swagger-jsdoc`. En TF-038 las 17 rutas pasaron la validación estricta sin metadatos dentro de `paths`. Las cinco pruebas nuevas de `tests/swagger.test.js` usan `@apidevtools/swagger-parser@12.1.0` de desarrollo y verifican OpenAPI 3.0.3, estructura de rutas, cinco operaciones de autenticación, seguridad por cookie y ausencia de la ruta temporal de administración.

**Controlador reforzado.** Se sustituyeron los objetos completos de error por mensajes controlados. `baseCookieOptions()` centraliza los atributos comunes y `clearSessionCookies()` llama a `clearCookie()` sin `maxAge`. Logout captura errores inesperados y responde 500 con `{"message":"No se pudo cerrar la sesión."}`. La prueba añadida a `tests/auth.routes.test.js` simula un fallo de PostgreSQL al revocar y verifica que no se confirma el cierre, no se envía `Set-Cookie` y el detalle interno no aparece en la respuesta ni en el log.

**Dependencias · Riesgo residual del 12/12/2026.** Erik notificó siete vulnerabilidades moderadas con `npm audit`, dos de ellas presentes con `npm audit --omit=dev`. Ninguna alta ni crítica en esos informes. En desarrollo afectan a sequelize-cli, js-beautify, glob, editorconfig y minimatch. En producción afectan a Sequelize 6.37.8 y su dependencia transitiva uuid 8.3.2. El [aviso de uuid](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq) afecta a v3, v5 y v6 cuando se proporciona un buffer. Los siete modelos usan UUIDV4. No se detectaron llamadas directas afectadas en el código revisado, aunque podrían existir usos internos en dependencias.

**Decisión técnica.** Mantener versiones por compatibilidad y estabilidad, sin ejecutar `npm audit fix --force` ni degradar Sequelize. Los avisos siguen abiertos. Queda pendiente una tarea de mantenimiento para reevaluarlos antes del despliegue comercial y revisar las advertencias de scripts de instalación de Argon2 y `@scarf/scarf` en instalaciones reproducibles.

**Mejoras posteriores.** Acordar campos explícitos por operación antes de React. Evaluar CSRF firmado y vinculado a sesión, pues hoy solo se compara el par. Revisar el proxy y sustituir contadores en memoria por almacenamiento compartido al escalar. Aislar credenciales y base de pruebas más allá de la guarda de hostname. Los resultados no constituyen una auditoría ni habilitan el lanzamiento comercial.
### TF-015 · Registro e inicio de sesión en React

**Alcance implementado.** `Main.jsx` expone `/register` y `/login`. Los formularios validan antes de enviar, permiten mostrar u ocultar las contraseñas y evitan envíos simultáneos con una referencia síncrona y controles deshabilitados durante la petición. Presentan errores generales y por campo. El registro envía usuario, correo normalizado y contraseña. La confirmación permanece en el formulario. El login envía `identifier` (usuario o correo sin espacios extremos y en minúsculas) y contraseña. La API sigue siendo la autoridad de validación.

**Sesión.** El registro crea la sesión automáticamente. Tras registro o login, React sustituye la entrada actual del historial por `/` y Home solicita el plan activo. El navegador gestiona las cookies HttpOnly de acceso y renovación. Axios envía credenciales y copia la cookie CSRF legible en la cabecera cuando está disponible. No se persisten contraseñas ni tokens en almacenamiento web. `auth.types.ts` describe la identidad mínima consumida por React. OpenAPI conserva la respuesta completa y las cinco operaciones de autenticación sin cambios.

**Herramientas.** Según el historial facilitado por Erik, se probó inicialmente TypeScript 7.0.2 en frontend y se seleccionó 6.0.3 por compatibilidad con typescript-eslint 8.75.0. El lockfile confirma ambas versiones finales y ESLint 10.16.0. `frontend/tsconfig.json` admite JS/JSX junto a TS/TSX, con `strict: true`, `checkJs: false` y `noEmit: true`. La compilación de Vite y la comprobación de tipos son pasos separados. Se conserva JavaScript existente.

**Interfaz.** Home y los dos formularios reutilizan `LoadingIndicator` mientras esperan la respuesta, sin retardos artificiales. El [README del frontend](../frontend/README.md) detalla componentes, estilos, tipos, reglas y cliente HTTP.

### TF-016 · Gestión de sesión y rutas privadas

**Estado en React.** Login y Register comunican el usuario a `AuthProvider`. Los componentes consultan `AuthContext` mediante `useAuth`. Al recargar, `SessionGate` muestra un indicador mientras se recupera la identidad con `GET /api/auth/me`. Ante un error recuperable ofrece «Reintentar». Sin sesión, `/`, `/plan`, `/workouts/:id` y `/history` redirigen a `/login`. Con sesión, `/login` y `/register` redirigen a Inicio. `Header` muestra el usuario y permite cerrar sesión. Si falla la revocación, informa del error sin confirmar el cierre.

**Peticiones concurrentes.** Los interceptores de `api` identifican las peticiones protegidas y limitan su reintento tras recuperar el acceso. `authApi` permite registrar, iniciar, renovar y cerrar sesión y consultar la identidad directamente sin volver a activar el interceptor. Ambas instancias Axios comparten cookies y CSRF. Single Flight comparte una promesa entre llamadas concurrentes de la misma pestaña. `epoch` distingue ciclos de sesión y permite descartar respuestas antiguas. `generation` identifica recuperaciones confirmadas para evitar otra renovación por un 401 tardío.

**Pestañas.** Web Locks serializa las transiciones y la recuperación entre pestañas del mismo origen. Dentro del bloqueo se vuelve a consultar la identidad antes de rotar las cookies, por si otra pestaña ya renovó el acceso. BroadcastChannel comunica cambios de sesión. Si cambia la cuenta, la pestaña anterior invalida su identidad local.

**Conflicto de identidad.** Cuando se conoce el usuario esperado, `x-expected-user-id` permite contrastar su UUID con la identidad verificada por `requireAuth` en `/me` y las rutas deportivas, o con el propietario de la sesión de renovación en refresh y logout. Estos últimos comprueban la identidad bajo bloqueo de fila antes de rotar o revocar. Una discrepancia devuelve HTTP 409 con `code: SESSION_IDENTITY_CHANGED` y `message`. Distinguirlo por código de los conflictos deportivos. La cabecera opcional no autentica ni autoriza. Se conservan cookies, CSRF y propiedad derivada de `req.user.id`.

## 11. Testing y criterios de aceptación

Desde backend:

```bash
npm test                    # node --test tests/*.test.js
npm run test:integration    # node --test --test-concurrency=1 tests/integration/*.integration.js
npm run db:status
```

### TF-016 · Validación en desarrollo del 14/12/2026

- Erik confirmó ESLint, TypeScript y build del frontend, TypeScript del backend y **96/96** pruebas ordinarias de Node Test y Supertest, incluidas las de Swagger. Las pruebas nuevas comprueban identidad esperada y operaciones de sesión con dobles de prueba.
- Playwright en Chrome instalado, un trabajador y cero reintentos automáticos. E2E-01 a 03 cubren rutas privadas, login incorrecto y correcto y persistencia al recargar. E2E-04 a 06 cubren renovación automática, una sola renovación entre tres pestañas y sesión compartida. E2E-07 a 09 cubren logout sincronizado, invalidación de la pestaña antigua al cambiar de cuenta y recuperación tras un error de red.
- **9/9 E2E en varias ejecuciones y 105/105 acumuladas**. Cada caso validado pasó sin intervención manual durante la prueba. La primera aparición de «Reintentar» en E2E-02 sigue sin causa confirmada. El límite de 10 intentos de login por IP cada 15 minutos bloqueó una repetición. Tras reiniciar el backend de desarrollo, E2E-02 pasó por separado en 3,9 segundos. Se mantuvo el límite.
- No se ejecutó la suite completa de integración PostgreSQL ni se verificó exhaustivamente por E2E el aislamiento de cada registro deportivo. Quedan por validar otros navegadores, carreras adicionales y entornos sin Web Locks, donde el coordinador lanza un error al solicitar el bloqueo. TF-063 debe verificar despliegue y cookies entre dominios antes de considerar producción.

### TF-015 · Evidencia del frontend

- En la revisión documental pasaron `npm run lint`, `npm run typecheck` y `npm run build` desde `frontend/`. En TF-015 no había una suite automatizada específica de los formularios en el proyecto. Las 178 pruebas de TF-056 corresponden al backend.
- Erik informó de `git diff --check` correcto y cero vulnerabilidades conocidas detectadas por `npm audit` y `npm audit --omit=dev` tras instalar las dependencias. Se trata de resultados de aquella ejecución.
- Validación manual comunicada por Erik desde React contra development: registro con sesión automática (`POST /api/auth/register`, 201), generación de plan autenticado (`POST /api/plans`, 201) y recuperación del plan y progreso (200 y 304). Confirmó login por usuario y por correo.
- El primer intento de registro falló según Erik. Los registros disponibles muestran un reinicio de Node en modo watch y un registro posterior correcto. La causa inicial sigue sin confirmarse.

### TF-056 · Validación en development del 13/12/2026

Erik comunicó **178/178**, sin fallos, cancelaciones ni omisiones. Pasaron `npm test` (89 ordinarias), `npm run test:integration` (18 de usuarios, 12 de autenticación, 51 deportivas y 8 de concurrencia y rollback), `npm run typecheck` y `git diff --check`. La revisión documental repitió las 89 ordinarias, incluidas las cinco de Swagger, sin ejecutar integración.

Las suites `backend/tests/integration/sports.integration.js` y `sports-concurrency.integration.js` cubren propiedad, acceso cruzado, CSRF, conflictos concurrentes y reversión. `backend/tests/helpers/sports.helpers.js` centraliza la comprobación del entorno autorizado exclusivamente para Neon development, las cuentas temporales y su limpieza, las sesiones y las operaciones deportivas auxiliares.

Según la comprobación de Erik, antes de migrar se eliminaron expresamente con autorización los antiguos datos deportivos de prueba de development. Producción quedó intacta. Tras ocho migraciones aplicadas, PostgreSQL registraba 4 filas en `users`, 14 en `user_sessions`, 61 en `exercises` y 0 en cada una de `training_plans`, `workouts`, `workout_exercises` y `exercise_history`. No quedaron registros deportivos temporales.

### Base histórica del 10/12/2026 · 45 pruebas (28 + 17)

- `tests/app.test.js`: 4 pruebas (health 200, UUID inválido 400, plan inválido 400, RPE inválido 400).
- `tests/user.model.test.js`: 24 unitarios en memoria (14 username, 2 email, 1 defaults, 2 role/subscription, 3 foto, 2 serialización).
- `tests/integration/user.integration.js`: 17 pruebas reales (conexión, creación, cuatro unicidades, siete CHECK, tres scopes/serialización, rollback). Cada inserción usa una transacción con rollback; datos ficticios aleatorios y hash de prueba; `validate:false` intencionado para comprobar SQL, consulta parametrizada para omitir setter de email. Se comprueba SQLSTATE 23505/23514 y nombre de restricción.
- Protección integration: host exacto de development; prueba con URL ficticia de producción produjo el error de bloqueo previsto antes de ejecutar los tests. Esta prueba negativa no se suma a los 45 tests funcionales. No usar credenciales reales.
- Migraciones: `20261211120000-create-user-sessions.cjs` aplicada en Neon development y `db:status` devuelve todas las migraciones como `up`. Los 17 tests de integración de usuarios pasan; no se ejecutaron cambios contra producción.
- Criterios futuros: pruebas positivas y negativas, aislamiento y autorización por recurso, regresiones, documentación, migraciones reproducibles y revisión de secretos. No ejecutar tests de escritura en producción.

## 12. Comandos de referencia

Desde raíz: `npm run install:all`, `npm run dev`, `npm test`, `npm run lint`, `npm run build` (confirmar scripts raíz antes de usar). Desde backend: `npm run db:status`, `npm run db:migrate`, `npm run db:rollback`, `npm run catalog:normalize`, `npm run catalog:seed`, `npm run catalog:sync`, `npm run test:integration`. Rollback de datos de una transacción no equivale a rollback de esquema. El último puede eliminar tablas completas.

## 13. Roadmap y decisiones de secuenciación

Estado histórico según conversaciones y README disponible; contrastar Trello/Git. TF-008 backend, TF-009 frontend, TF-010 database, TF-011 models, TF-012 exercises, TF-013 import, TF-017 templates, TF-018 generator, TF-019 plan management, TF-028 testing, TF-029 Swagger, TF-030 deployment y TF-033 README: base implementada. TF-034 detalle, TF-035 ajuste visual y TF-053 entornos: integradas/desplegadas según confirmaciones anteriores. No se dispone aquí de todos los estados del tablero.

| ID | Objetivo | Estado al corte |
|---|---|---|
| TF-036 | Modelo users, migración y testing | Integrado en develop (PR #22); Completado en Trello |
| TF-054 | Infraestructura mínima de TypeScript en backend | Integrada en develop (PR #25); Completado en Trello |
| TF-055 | Conversión gradual backend | Evolución incremental; fuera de la ruta crítica del núcleo multiusuario |
| TF-037 | Registro y login | Consolidación integrada por PR #30 (`40195c7`) |
| TF-038 | Autorización y seguridad | Integrada por PR #31 (`affe667`) |
| TF-039 | Sustitución de ejercicios | Fuera del bloque activo |
| TF-040 | Progresión automática de cargas | Fuera del bloque activo |
| TF-061 | Restricciones Free/Premium y modo demo | Pendiente |
| TF-042 | Administración y gestión de usuarios mediante rutas específicas | Pendiente |
| TF-043 | Cronómetro e intervalos | Pendiente |
| TF-044 | Pruebas y documentación de seguridad | Pendiente |
| TF-045 | Google OAuth | Pendiente |
| TF-046 | Suscripción y pagos | Pendiente |
| TF-047 | Ampliación catálogo | Pendiente |
| TF-048 | Estadísticas | Pendiente |
| TF-049 | Plantillas deportivas | Pendiente |
| TF-050 | Rebranding | Pendiente de verificación |
| TF-051 | Verificación de email y recuperación | Pendiente |
| TF-052 | MFA/passkeys | Pendiente |
| TF-056 | Propiedad y aislamiento de datos por usuario | Integrada en develop por PR #32 (`fe1d42c`) |
| TF-015 | Registro y login en React | Integrada en develop por PR #33 |
| TF-016 | Sesión y rutas protegidas en React | Integrada en develop por PR #34 (`316e476`) y cerrada en Trello |
| TF-063 | Preparación de producción y disponibilidad | Pendiente |
| TF-066 | Mantenimiento y auditoría de dependencias | Pendiente |
| TF-067 | Indicadores de carga y estados asíncronos del frontend | Sprint actual, validada funcionalmente y pendiente de integración |
| TF-057 | Perfil, configuración personal y menú avanzado `UserMenu.tsx` | Pendiente |
| TF-023 | Historial personal, estadísticas y personalización del entrenamiento | Por hacer |
| TF-058 | Contratos API | Pendiente |

### Estrategia TypeScript y alcance de TF-054

Preferir TypeScript para las nuevas funcionalidades cuando sea compatible y aporte valor. JavaScript y TypeScript conviven. Los módulos JavaScript que funcionan se conservan y se migran progresivamente cuando se amplíen, corrijan o modifiquen y exista una razón concreta. TF-055 deja de ser requisito previo para desarrollar usuarios. El frontend aplica esta metodología desde TF-015.

TF-054 añade `backend/tsconfig.json`, el comando `npm run --prefix backend typecheck` y las dependencias de desarrollo `typescript` y `@types/node` para Node 24. `NodeNext` adapta la resolución de módulos al entorno de Node. `allowJs` permite incluir JavaScript y `checkJs: false` mantiene la comprobación estricta centrada en TypeScript. `noEmit` permite comprobar tipos sin generar artefactos de ejecución. El arranque JavaScript y la CLI con archivos `.cjs` mantienen sus puntos de entrada.

Validación local de TF-054 con Node 24.21.0, TypeScript 7.0.2 y `@types/node` 24.19.5. En la comprobación inicial, `typecheck` aceptó un archivo temporal válido que usaba los tipos de Node y devolvió `TS2322` al asignar un string a un number. Se retiró el archivo temporal. En la revisión para la PR volvieron a pasar `typecheck`, las 28 pruebas ordinarias de `npm test` (incluido `GET /api/health` con HTTP 200) y `npm run build` del frontend. La prueba de salud ejercita la aplicación Express. El arranque de `src/server.js` contra Neon y las pruebas de integración de base de datos quedan fuera de esta validación.

La revisión del diff confirmó que el lockfile incorpora el compilador y sus paquetes opcionales por plataforma, y alinea los tipos de Node y su dependencia `undici-types`. El README recoge el comando de comprobación y AGENTS recoge la estrategia incremental aprobada. El alcance se limita a configuración, dependencias de desarrollo y documentación. OpenAPI y los diagramas de arquitectura y esquema no requieren actualización.

El roadmap no supone que todas las tarjetas estén creadas o aprobadas en Trello.

## 14. Punto de continuidad (actualizar por hito)

**14/12/2026 · [TF-067](https://trello.com/c/542ffIyJ) validada funcionalmente en local.** La rama `feature/TF-067-indicadores-carga` y `develop` coinciden en `316e476`. Árbol limpio al iniciar la auditoría. TF-015 y TF-016 integradas. Erik aprobó la auditoría y los bloques 1 a 4. Bloque 5 revisado y documentado. Erik confirmó las tres suites y la validación visual local. Pendientes commit, push, PR a develop, merge y cierre en Trello.

### TF-016 · Cierre confirmado

[TF-016](https://trello.com/c/sW7Rbgfa) figura en Completado. Commit `40b5506`, PR #34 integrada en `develop` mediante `316e476` (34 archivos, 2.527 inserciones y 77 eliminaciones). Erik aceptó el cierre documental y confirmó que no se modificaron `main` ni producción. Se conservan los resultados acumulados y las limitaciones de las secciones 10 y 11.

El usuario y el cierre de sesión permanecen en `Header.jsx`. Erik trasladó a TF-057 el menú avanzado `UserMenu.tsx` junto al selector de tema, con suscripción, despliegue superpuesto y cierre al pulsar fuera o con Escape.

### TF-067 · Alcance y criterios de aceptación

Reutilizar la mancuerna de `LoadingIndicator` solo mientras exista trabajo asíncrono real. Distinguir carga, éxito, vacío y error. Evitar esperas artificiales, avisos duplicados y dobles envíos. Preservar foco, contenido útil, mensajes de estado, `aria-busy` donde proceda, movimiento reducido, ambos temas y diseño responsive. Mantener autenticación, límites de peticiones, datos deportivos y contratos HTTP. Sin dependencias nuevas ni migración general a TypeScript.

**Auditoría inicial aprobada.** Situación anterior al desarrollo y propuesta por ámbito.

| Ámbito | Situación observada | Cambio propuesto |
|---|---|---|
| Sesión y acceso | SessionGate, Login y Register ya usan el indicador. Header muestra «Cerrando...». | Mantener la restauración global y la renovación transparente. Usar la variante en línea para logout. |
| Inicio y generación | Home ya indica la consulta del plan activo. PlanForm cambia el texto al crear. | Conservar Home y proteger la creación con una guarda síncrona e indicador en el botón. |
| Plan | Consulta inicial con texto. Pausar cambia el texto. Reanudar deshabilita todos los botones sin identificar el plan en curso. | Identificar acción e ID. Distinguir el resultado de la escritura del de la recarga posterior. |
| Entrenamiento | Workout carga detalle y progreso en paralelo. Los ejercicios llegan con el detalle. Cada ExerciseCard consulta su historial. | Indicador de sección y avisos locales por tarjeta. Reiniciar el estado al cambiar de ID y descartar respuestas obsoletas. |
| Series y detalle | SetForm muestra «Guardando...». ExerciseDetail recibe datos y carga una imagen si existe URL. | Proteger cada envío e indicar su estado local. Gestionar carga y fallo de imagen sin bloquear el diálogo. |
| Historial | History usa texto para la lista y el progreso del plan seleccionado. | Separar estados, errores y recuperación por región. Conservar la lista durante la consulta de progreso. |

Iniciar entrenamiento genera un UUID local. Finalizar requiere el cumplimiento actual y navega a `/plan`. Ninguna acción necesita una espera simulada. La pantalla de destino gestiona su propia consulta.

### TF-067 · Bloque 1 · Planificación y generación · 14/12/2026

**Implementación local.** Home permite recuperar una consulta fallida y descarta respuestas obsoletas. PlanForm protege la creación con una referencia síncrona y controles deshabilitados, conserva las opciones ante error y evita navegar tras desmontarse. Plan reutiliza `LoadingIndicator` en la consulta y las acciones. La referencia de escritura evita nuevos envíos y el ID pendiente identifica el botón de reanudación. Los indicadores en botones tienen nombre accesible explícito. Se retiró el estilo de carga sustituido en Plan.

**Recuperación.** Tras crear el plan, la navegación comunica la confirmación a Plan y se consume el aviso para evitar que reaparezca al volver. Tras pausar o reanudar, Plan utiliza el estado confirmado para consultar los planes pausados o el detalle y progreso. Ante un fallo posterior se informa de la escritura confirmada, se ocultan las acciones obsoletas y «Reintentar consulta» vuelve a leer el estado activo mediante GET. No se repiten POST ni PATCH. Sin cambios en servicios, autenticación, contratos, dependencias o lógica deportiva.

**Evidencia.** Desde `frontend/` pasaron `npm run lint`, `npm run typecheck` y `npm run build`. La comprobación TypeScript estricta separada de `e2e/loading.spec.ts` también pasó (el tsconfig solo incluye src). `npm run test:e2e -- loading.spec.ts --max-failures=1` pasó **6/6 en una ejecución de Chrome de 13,7 s**. Se interceptaron las solicitudes de datos, incluida la identidad, sin credenciales reales ni escrituras en PostgreSQL.

| Caso | Comprobación superada |
|---|---|
| LOAD-01 | Indicador en Home, error de consulta y recuperación del plan activo. |
| LOAD-02 | Dos envíos del formulario, un POST y botón deshabilitado durante la generación. |
| LOAD-03 | Error de creación, opciones conservadas y respuesta tardía sin redirección al salir de Home. |
| LOAD-04 | Consulta, cambio a tema oscuro, movimiento reducido, ancho de 360 px sin desbordamiento durante la carga y estado vacío. |
| LOAD-05 | Pausa y reanudación con indicador específico y bloqueo de los otros planes. |
| LOAD-06 | Fallos de lectura tras crear, pausar y reanudar. Tras recuperar las tres consultas se contabilizaron exactamente un POST y dos PATCH. |

**Incidencias y límites.** LOAD-02 detectó un botón sin nombre accesible durante la espera y LOAD-05 detectó que pausa conservaba solo texto. Se corrigieron antes de la ejecución final. La simulación verifica la interfaz y las peticiones del cliente. Quedan fuera de esta ejecución la integración con datos reales, los nueve casos de autenticación y una revisión completa con teclado, lectores de pantalla y distintos tamaños. Se conserva la configuración de espera de Axios. Revisar README al cierre de TF-067. Erik validó estos resultados y autorizó el bloque 2.

### TF-067 · Bloque 2 · Entrenamiento y registro de series · 14/12/2026

**Implementación local.** Workout monta la sesión con una clave por ID de entrenamiento. Consulta el detalle y el progreso en paralelo, muestra `LoadingIndicator` hasta disponer de ambos y permite reintentar tras un error. Al cambiar de ID se reinician los formularios y el progreso de la vista. Las respuestas obsoletas se descartan. Cada ExerciseCard consulta y recupera su propio historial. Iniciar una sesión local solo modifica el filtrado de los registros existentes.

**Guardado.** SetForm combina una guarda síncrona con `useRef`, campos deshabilitados, `aria-busy` e indicador en el botón. Conserva los valores si falla el POST. Tras la confirmación utiliza `exerciseHistory` de la respuesta, sin consulta adicional. Solo informa al entrenamiento cuando se completan las series programadas del ejercicio. El porcentaje sigue calculándose sobre ejercicios completados. Un fallo independiente del historial permite reintentar solo esa lectura. Se mantiene la condición de finalización existente.

**Evidencia.** Desde `frontend/` pasaron lint, typecheck, comprobación TypeScript estricta de `e2e/loading.spec.ts` y build. `npm run test:e2e -- loading.spec.ts` pasó **10/10 en una ejecución de Chrome de 17,2 s**, incluidos los seis casos del bloque 1. La identidad y las respuestas deportivas se simularon con Playwright.

| Caso | Comprobación superada |
|---|---|
| LOAD-07 | Espera al progreso, cambio de ruta sin recarga, recuperación de la segunda consulta y descarte de la respuesta anterior. |
| LOAD-08 | Historial independiente, error y reintento local, sin repetir consultas al iniciar la sesión. Vista de 360 px en tema oscuro sin desbordamiento horizontal en el estado probado. |
| LOAD-09 | Doble envío con un POST, otro formulario disponible y progreso del 0 % al 50 % tras confirmar uno de dos ejercicios. Finalización aún oculta. |
| LOAD-10 | Peso, repeticiones y RPE conservados ante error. Segundo envío explícito correcto, consulta posterior fallida y recuperación del historial sin tercer POST ni pérdida de progreso. |

**Límites.** Estas pruebas verifican la interfaz con datos simulados. No cubren persistencia real, todas las modalidades de registro ni una revisión exhaustiva con lectores de pantalla. No se modificaron las reglas deportivas ni se adelantó TF-023. Erik validó los diez casos y autorizó el bloque 3.

### TF-067 · Bloque 3 · Historial y recursos visuales · 14/12/2026

**Historial.** History separa la carga, los datos, el vacío y los errores de la lista y del progreso. Se puede cerrar un panel o abrir otro mientras hay una lectura pendiente. Un contador identifica la petición vigente y descarta datos, errores y finalizaciones obsoletos al cambiar de plan, cerrar o salir. Cada reintento repite únicamente la consulta GET afectada. Los botones comunican el estado desplegado y conservan la navegación por teclado.

**Detalle.** ExerciseDetail presenta los datos recibidos mientras `LoadingIndicator` señala la carga de la imagen. Se reserva una altura adaptable y se conserva la imagen completa con `object-fit: contain`. La clave por URL reinicia el estado del recurso. Se comprueban `complete` y `naturalWidth` al montar y se utilizan `onLoad` y `onError`. La ausencia de URL se distingue de una descarga fallida. El diálogo enfoca su título al abrir y se cierra con Escape o el botón de cierre.

**Evidencia.** Pasaron lint, typecheck del frontend, TypeScript estricto por separado de `frontend/e2e/loading.spec.ts` y build. En Chrome, los tres casos nuevos pasaron en 8,1 s. La ejecución conjunta de `npm run test:e2e -- loading.spec.ts` pasó **13/13 en 24,2 s** con respuestas simuladas, incluidos los diez casos anteriores.

| Caso | Comprobación superada |
|---|---|
| LOAD-11 | Carga y lista vacía. Apertura con Enter, cambio de plan y conservación del 67 % del segundo al llegar el 33 % del primero. Cierre con la barra espaciadora. |
| LOAD-12 | Error y recuperación de la lista y del progreso. El reintento de progreso solo envió un GET a la ruta del plan seleccionado. |
| LOAD-13 | Texto disponible durante la carga, área de imagen estable a 360 px, imagen válida, URL ausente, error 404 y recurso precargado. Escape, devolución del foco, cierre con botón y cambio de tema. Sin consultas deportivas adicionales al abrir las fichas. |

**Límites y continuidad.** La precarga usó una URL de datos SVG. No se verificaron la caché HTTP del despliegue, la sustitución de URL dentro de la misma ficha abierta ni lectores de pantalla. Se probaron fichas distintas y dos temas en Chrome. Sin cambios de contrato, datos reales ni funcionalidades de TF-023. Erik aprobó los trece casos y autorizó el bloque 4.

### TF-067 · Bloque 4 · Autenticación y consistencia transversal · 14/12/2026

**Implementación local.** Header usa una sola instancia en línea de `LoadingIndicator` mientras espera el cierre. La guarda síncrona existente bloquea activaciones repetidas. `aria-disabled` conserva el foco del botón y `aria-busy` comunica la espera. El error se vincula mediante `aria-describedby` y utiliza los colores del tema. Login y Register conservan sus indicadores y guardas, con nombres accesibles explícitos durante el envío. SessionGate ya presenta un solo indicador de comprobación y se conserva sin cambios. No se modificaron los mecanismos de TF-016.

**Validación.** Lint, typecheck del frontend, TypeScript estricto de `e2e/loading.spec.ts` y build correctos. En Chrome, LOAD-14 y LOAD-15 pasaron en 4,0 s. La ejecución conjunta de `npm run test:e2e -- loading.spec.ts` pasó **15/15 en 26,5 s** con API simulada, incluidos los trece casos anteriores.

| Caso | Comprobación superada |
|---|---|
| LOAD-14 | Una sola petición de cierre durante la espera pese a varias activaciones, identidad esperada y CSRF simulados, indicador único y foco conservado. Tras un 500 se mantiene la identidad y se permite reintentar. El segundo envío explícito recibe 204 y abre el login. Tema oscuro a 360 px sin desbordamiento horizontal en el estado observado. |
| LOAD-15 | Comprobación inicial única, recuperación de un 401 mediante una renovación transparente y mantenimiento del indicador local de Historial. Al salir y volver, el resultado antiguo no sustituye al actual. |

**Límites y continuidad.** En el bloque 4 se revisaron los nueve casos de `auth.spec.ts`. Erik confirmó su ejecución en la validación final del bloque 5. Para repetirlos, usar Chrome, Vite local en el puerto 5173, backend de desarrollo en el 3001 y dos cuentas distintas mediante variables temporales `E2E_USER_A`, `E2E_PASSWORD_A`, `E2E_USER_B` y `E2E_PASSWORD_B`. Ejecutar `npm run test:e2e -- auth.spec.ts` desde `frontend/` con la ventana de login disponible (10 intentos por IP cada 15 minutos). La simulación no acredita la revocación real ni sustituye la regresión entre pestañas. Erik validó los quince casos y autorizó el bloque 5.

### TF-067 · Bloque 5 · Validación y cierre documental · 14/12/2026

**Estado.** Implementación local revisada frente a `develop` (`316e476`). Tarjeta en Sprint actual, validada funcionalmente y pendiente de integración. Se actualizaron AGENTS, SDD y los dos README. Sin cambios de rutas, contratos, arquitectura de sesión, esquema o relaciones. OpenAPI y diagramas se conservan. Se mantiene la integración de TF-016 por PR #34 como antecedente. La sección 2 recoge el acuerdo de aprendizaje para la tarjeta siguiente.

| Comprobación final | Evidencia |
|---|---|
| Backend | TypeScript correcto. `npm test` con configuración de prueba aislada, 96/96 ordinarias, incluidas las cinco de Swagger, sin omisiones ni cancelaciones. Sin integración PostgreSQL. |
| Frontend | ESLint, TypeScript de src y build correctos. TypeScript estricto de ambos archivos E2E correcto con `--types node` y `--typeRoots ../backend/node_modules/@types`. La primera invocación sin esos tipos no resolvía `process` en auth.spec.ts (TS2591). Sin instalación de dependencias. |
| Playwright | LOAD-01 a LOAD-15, 15/15 en una ejecución de Chrome de 23,8 s con API simulada. |
| Autenticación real | Erik confirmó 9/9 en `auth.spec.ts` en una única ejecución de 24,5 s. |
| Resultado final | **120/120 pruebas superadas en tres suites independientes** (96 + 15 + 9). Erik realizó satisfactoriamente la validación visual en local, fuera del recuento automatizado. |
| Revisión | `git diff --check` correcto. Nuevo archivo `frontend/e2e/loading.spec.ts` comprobado por separado sin errores de espacios, con aviso de conversión LF/CRLF. Se reutiliza LoadingIndicator por pantalla, sección o acción. Se comprobaron cargas, vacío, éxito, error, recuperación, respuestas antiguas, guardas de escritura y renovación transparente. Hay cobertura parcial de foco, teclado, ambos temas, ancho de 360 px y movimiento reducido. Sin temporizadores artificiales añadidos. |

**Escritura de resultado incierto.** En una comprobación adicional con Playwright se simuló la creación de un plan en memoria y la pérdida de la respuesta del POST. Home mostró «No se ha podido generar el plan de entrenamiento.» y habilitó el envío. Hubo un solo POST y al recargar apareció el plan creado. Este mensaje puede inducir a repetir la operación. Las guardas protegen mientras la petición está pendiente. Tras perder la respuesta no hay reconciliación automática ni garantía general de ejecución única. Antes de repetir una creación, cambio de estado, registro de serie o cierre de sesión, comprobar el estado recuperado del servidor. Posible medida por concretar en la futura tarjeta de resiliencia de red e idempotencia: distinguir la falta de confirmación de un rechazo explícito y ofrecer una consulta de comprobación. El caso de escritura confirmada seguida de lectura fallida sí está cubierto por LOAD-06 y LOAD-10.

**Red y límites.** Se observaron dos GET iniciales de `/api/plans/active` en Home con Vite de desarrollo y uno al servir localmente los archivos de `dist` con Playwright, siempre con API simulada. El efecto de montaje y StrictMode ya existían en develop. Descartar respuestas antiguas no cancela el transporte. No se detectaron consultas nuevas de detalle ni recargas de historial al iniciar la sesión deportiva. Axios sigue sin plazo global explícito. Una petición que no se resuelve puede prolongar la espera. Se conservan las limitaciones de los bloques anteriores, incluida la falta de auditoría exhaustiva de accesibilidad y navegadores.

**Trabajo futuro.** Erik acordó abordar las escrituras de resultado incierto por pérdida de conexión y las peticiones sin tiempo máximo explícito en una tarjeta específica de resiliencia de red e idempotencia, pendiente de creación en Trello. También quedan pendientes la integración exhaustiva con PostgreSQL y la verificación de compatibilidad con otros navegadores y lectores de pantalla.

**Siguiente hito.** Esperar autorización para preparar el commit, hacer push y abrir la PR a develop. Quedan pendientes el merge, su verificación y el cierre en Trello. Tras cerrar TF-067, continuar con TF-057 aplicando el acuerdo de aprendizaje de la sección 2. Erik participará directamente en la programación desde la próxima tarjeta.

### TF-023 · Alcance futuro fuera de TF-067

- [TF-023](https://trello.com/c/7xWGQVCB) prevé una barra de progreso fija mediante `position: sticky` bajo la cabecera, con porcentaje visible durante el desplazamiento y botón de finalizar siempre disponible.
- Permitir finalizar con ejercicios o series pendientes tras confirmación explícita. Conservar las series y el porcentaje real, diferenciando sesión finalizada de cumplimiento completo. Queda por definir el avance de ciclo tras una finalización parcial y el caso sin series registradas.
- Incorporar selector de alternativas compatibles, comentarios personales por ejercicio y ejecución, series adicionales, edición y eliminación de registros, consulta de pesos anteriores y mejoras de historial y estadísticas.

### Continuación y mejoras pendientes

- Tras TF-067, TF-057 (perfil y fotografía opcional) y TF-023 (historial y personalización). TF-061 definirá restricciones Free/Premium y modo demo.
- TF-063 debe comprobar cookies entre dominios, CORS, SameSite, acceso de Axios a la cookie CSRF y disponibilidad en producción. Evaluar cron-job.org con `GET /api/health` para reducir arranques en frío de Render, sujeto a condiciones y cuotas. No hay decisión de activarlo.
- TF-066 abarca mantenimiento, auditoría de dependencias y futura actualización compatible de TypeScript. La ampliación de indicadores corresponde a TF-067. Revisar en TF-066 si se necesita conservar `react-loader-spinner`.
- Revisar transversalmente validación de entradas, centralización de las reglas de correo y pruebas de seguridad. Mantener por ahora el límite de 255 caracteres.

### Antecedentes hasta el 11/12/2026

- Base de TF-054 verificada en Git con `develop` y `origin/develop` locales en `92b2e28` antes de iniciar la rama.
- TF-036: cierre técnico confirmado en `develop`, commit `164c08f`, merge `30655a3` y PR #22. Entregables: modelo y migración de `users` (12 columnas, 17 restricciones y 4 índices), exportación sin relaciones y pruebas descritas en la sección 11. El 11/12/2026 se verificó la [tarjeta TF-036](https://trello.com/c/QfP2VcyD/36-tf-036-modelo-y-migraci%C3%B3n-de-usuarios) en la lista Completado.
- Mantenimiento documental: PR #23 integrada en `develop` mediante el merge `e7b474d` (commit documental `b7d59f7`). La consolidación de README y SDD se integró mediante la PR #24 (merge `92b2e28`).
- Pruebas y base de datos: resultados locales de TF-054 en la sección 13. Una invocación directa de `node --test` desde la raíz puede fallar en el test del modelo porque `dotenv` resuelve `.env` desde el directorio de trabajo y la inicialización de Sequelize necesita `DATABASE_URL`. El script de npm delega en el paquete `backend`. Los 17 resultados de integración son históricos. El `db:status` final y el recuento global posterior a los últimos tests siguen pendientes de evidencia.
- Producción: TF-036 no consta integrada en `main`. Erik confirmó el cambio de Render a `main` durante TF-053. Quedan pendientes reconfirmar la rama y el host de Neon configurados en Render y definir el procedimiento de migraciones de producción.
- Se conserva `stash@{0}` de TF-036. Verificar el contenido recuperado antes de plantear su eliminación.
- TF-054 se integró en `develop` mediante la PR #25 (merge `4639cfa`) y figura en Completado en Trello.

### Antecedente de TF-038 · Sesiones y CSRF · 11/12/2026

- Decisión aprobada: access JWT de 15 minutos en cookie HttpOnly y refresh token opaco rotatorio de 7 días, almacenado únicamente como hash en `user_sessions`.
- Integrado en `develop` mediante la PR #28 (`2c0a6b8`), procedente de `feature/TF-036-users-actualizada`: sesiones, logout, refresh, cookies separadas y middleware CSRF.
- La migración `20261211120000-create-user-sessions.cjs` está aplicada (`up`) en Neon `development`. Producción no se ha modificado.
- Validación real: 40 tests ordinarios, 17 tests de integración de usuarios, typecheck y `git diff --check`, sin fallos.
- La PR #27 (`00f6266`) integró el registro y login iniciales. La PR #30 completó la consolidación de TF-037.

## 15. Protocolo para retomar con una IA

Copiar o adjuntar este archivo y dar acceso al código pertinente. Prompt de recuperación:

> Estamos desarrollando TrainFlow. Lee `docs/SDD.md` completo, contrasta sus especificaciones con README, código, Git, tests y Trello cuando estén disponibles. No asumas estados no verificados. Respeta las reglas de colaboración, explica cada paso en español y espera mi validación antes de avanzar. Identifica la tarjeta activa y el siguiente paso seguro. No modifiques producción ni solicites secretos. Si hay discrepancias, indícalas y actualiza la documentación después de resolverlas.

Comprobación inicial recomendada desde raíz:

```bash
git status --short --branch
git log -5 --oneline
git branch -vv
git stash list
```

Si es necesario, `git fetch origin` y comparar ramas; no cambiar de rama ni hacer pull sin revisar modificaciones. Leer los archivos que afectan a la tarea. Comprobar el entorno antes de cualquier migración o test de integración.

## 16. Historial de decisiones

| Fecha | Decisión |
|---|---|
| 30/11/2026 | Reducir MVP tras feedback: 5 tablas, 2 modalidades, 2 frecuencias, 2 duraciones, RPE obligatorio |
| 09/12/2026 | MVP presentado; evolución hacia proyecto comercial, rebranding por estudiar |
| 10/12/2026 | Separar Neon development/production; main estable; CLI protegida; imágenes corregidas |
| 10/12/2026 | TF-036: username ASCII y unicidad case-insensitive, perfil opcional, roles/suscripción, scopes, 45 tests funcionales y bloqueo producción |
| 10/12/2026 | Adoptar SDD versionado; TypeScript incremental antes de autenticación |
| 11/12/2026 | TF-036 integrada en develop mediante PR #22; mantenimiento de AGENTS y SDD integrado mediante PR #23; diseño de autenticación aún propuesto |
| 11/12/2026 | Priorizar el núcleo multiusuario, adoptar TypeScript de forma incremental sin dependencia de TF-055 y usar OWASP como referencia de seguridad |

**Mantenimiento:** al cerrar una tarjeta, actualizar alcance real, criterios satisfechos, resultados de tests, decisiones, pendientes y punto de recuperación. No almacenar secretos, datos personales de terceros ni transcripciones innecesarias. Este documento es una reconstrucción de decisiones conocidas, no una transcripción exhaustiva de todos los prompts históricos.

## Anexo histórico de cierre TF-037 · 12/12/2026

Este anexo conserva el estado previo a la PR #30. El estado vigente figura en la sección 14. La rama revisada es `feature/TF-037-consolidacion-auth` y queda pendiente de revisión e integración; no se ha realizado commit, push ni merge.

### Alcance confirmado

- `backend/src/validators/auth.validator.ts` es la fuente principal y `auth.validator.js` el adaptador de Express. Se eliminan reglas duplicadas y se usa `matchedData` para aceptar solo campos autorizados.
- Registro y login validan antes del controlador; el email se normaliza; `identifier` acepta username o email y `email` se conserva por compatibilidad. Username se busca con `LOWER(username)` y el índice único funcional de PostgreSQL.
- Argon2id protege contraseñas. JWT HS256 dura 15 minutos; el refresh token dura 7 días y solo se persiste como hash SHA-256. Access y refresh usan cookies HttpOnly; CSRF usa cookie accesible y cabecera coincidente; `SameSite=Lax` y `Secure` en producción.
- Refresh rota sesiones; logout revoca la sesión y elimina access, refresh y CSRF. El registro usa transacción y revierte si falla JWT o la sesión. `JWT_SECRET` es obligatorio, requiere 32 caracteres y activa Fail Fast con código 1 si es inválido.
- `npm run create:admin` ejecuta `backend/src/scripts/create-admin.ts`: entrada interactiva, contraseña oculta y confirmada, reutiliza validación/hash, asigna admin internamente, limita Neon development y no crea endpoint público.

### Reglas y pendientes

La política de contraseña aprobada es 8-20 caracteres sin espacios, sensible a mayúsculas y compatible con Unicode; no se amplía sin autorización. Registro: 5 intentos por IP/60 minutos. Login: 10 intentos por IP/15 minutos. El cliente no puede asignar admin ni premium.

Está prohibido guardar credenciales, JWT o refresh tokens en `localStorage`, `sessionStorage` o IndexedDB. React deberá mantener autenticación en memoria y limpiar datos personales al cerrar sesión; solo se permiten preferencias no sensibles en almacenamiento local. La invalidación inmediata de access tokens ya emitidos, autorización, `/api/auth/me`, integración React, email, recuperación, OAuth y MFA siguen pendientes.

### Validación de cierre

- `npm.cmd test`: 52/52 ordinarias, 0 fallos.
- `npm.cmd run typecheck`: correcto; cero errores de TypeScript.
- `node --check src/server.js`, `src/services/auth.service.js` y `src/scripts/create-admin.ts`: correctos.
- 18/18 pruebas de integración y pruebas manuales de autenticación constan como evidencia previa confirmada, pero no se repitieron: falta `backend/.env` y no se ejecuta escritura sin confirmar Neon development.
- `git diff --check`: correcto tras la edición documental.

### Ampliaciones futuras

Las actividades complementarias (spinning, Body Pump, running, natación, pádel, cross training, yoga/pilates y otras) se registran como propuesta futura. Deben aparecer en historial/calendario, no avanzar el día ni ciclo del plan y poder registrarse sin plan activo. `complementary_activities` es una propuesta preliminar, no una decisión de arquitectura. El historial futuro también requiere calendario, filtros, evolución de pesos/repeticiones/RPE, volumen, frecuencia y comparativas.

## Corrección histórica y decisiones de TF-037 previas a la PR #30 · 12/12/2026

La revisión de `git log` confirma que la implementación inicial de TF-037 se integró mediante el merge de la PR #27 (`00f6266`, procedente de `feature/TF-037-auth`). Los cambios iniciales de sesiones y CSRF se integraron mediante la PR #28 (`2c0a6b8`, con `5996a98`) y están presentes en `develop`. En ese momento faltaba integrar la consolidación de TF-037, posteriormente incorporada mediante la PR #30. No se asignarán identificadores de Trello a futuras funcionalidades sin contrastar primero las tarjetas reales.

Los planes de entrenamiento, entrenamientos asociados e historiales deportivos anteriores a la implantación del sistema multiusuario son datos de prueba desechables. Su futura eliminación requerirá autorización expresa y comprobación del entorno Neon antes de ejecutar cualquier operación. Se conservarán los usuarios autorizados que Erik decida mantener, el catálogo de ejercicios, las imágenes, las migraciones y la estructura. No se ha eliminado ningún dato en esta sesión.

En el cierre de TF-037 quedaban pendientes la revisión de concurrencia y atomicidad de la rotación del refresh token, la revisión del mecanismo CSRF y su vinculación con la sesión, la invalidación inmediata de access tokens de sesiones revocadas y la revisión del rate limiting detrás del proxy de producción. Estos puntos no se implementan en esta corrección documental.
