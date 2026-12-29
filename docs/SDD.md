# TrainFlow — Especificación maestra de desarrollo (SDD)

**Versión:** 1.25.10 · **Fecha de corte:** 23/12/2026 · **Responsable:** Erik Buitrago Martín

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

### Acuerdo permanente de aprendizaje

Al revisar cada módulo, identificar su responsabilidad, qué entradas recibe, qué devuelve o modifica, de qué depende y cómo comunica los errores. Comprobar estas relaciones con un ejemplo del bloque.

Erik prioriza su aprendizaje como desarrollador Full Stack por encima de la velocidad de implementación. TF-067 fue una excepción autorizada. Para TF-023 Erik autorizó temporalmente la implementación mediante Codex por bloques, con aprobación expresa antes de cada bloque. Salvo autorización expresa para el bloque concreto, Erik escribirá e incorporará el código mediante VS Code y Git Bash. ChatGPT entregará el código por bloques funcionales, explicará los archivos afectados, sus responsabilidades y relaciones, el funcionamiento de las funciones, hooks, tipos, consultas, endpoints y demás conceptos. Cada bloque se validará antes de avanzar.

Las autorizaciones de TF-067, TF-023 y TF-068 son históricas. Desde el 17/12/2026, Codex puede implementar refactorizaciones expresamente autorizadas por Erik. Toda implementación requiere un alcance aprobado. Se mantienen Spec-Driven Development, TypeScript progresivo, Conventional Commits en español y las fuentes de continuidad `AGENTS.md` y `docs/SDD.md`.

## 3. Flujo de trabajo SDD, Trello y Git

Tablero histórico: Would Love to Do – Manifest. Identificadores TF-xxx. Una tarjeta y una rama por objetivo; separar mejoras independientes. Consultar el tablero real antes de cambiar estados o crear números nuevos.

### Protocolo obligatorio por bloque

Dentro de la tarjeta y rama del objetivo, especificar cada bloque antes de implementarlo. Usar un prompt directo que indique qué se puede cambiar, qué queda fuera, los contratos y comportamientos esperados, los riesgos y los criterios verificables de la plantilla siguiente. Separar refactorización, funcionalidad y diseño visual. Una refactorización mantiene el comportamiento y los contratos existentes salvo cambio funcional autorizado expresamente.

La aprobación del bloque no autoriza commits, push, merges, despliegues ni operaciones contra bases de datos. Obtener aprobación para esas operaciones. Ejecutar pruebas destructivas de PostgreSQL únicamente en bases desechables, aisladas y verificadas.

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

### Política de arquitectura obligatoria · 17/12/2026

El objetivo es un **monolito modular** con responsabilidades claras y dependencias sencillas. La auditoría estática de `develop` en `702b43f` detectó servicios y componentes sobrecargados, contratos deportivos incompletos y acoplamiento entre módulos. Aplicar los criterios de `AGENTS.md`, sección 7, a cada tarea. La evolución será incremental, sin microservicios ni reescrituras completas.

| Área | Criterio de revisión |
|---|---|
| Arranque y HTTP | `server.js` arranca el proceso y `app.js` configura Express. Configuración, rutas, middleware, validación y controladores tienen funciones diferenciadas. |
| Casos de uso | Los servicios coordinan operaciones y transacciones. El dominio concentra las reglas comprobables de forma independiente. La persistencia encapsula consultas, modelos y asociaciones. |
| React | Las vistas presentan datos, los hooks coordinan estado y asincronía, los servicios gestionan HTTP y los cálculos independientes se prueban como funciones puras. |
| Contratos | TypeScript estricto y progresivo, entradas y salidas explícitas, errores estructurados y decisiones por códigos estables. |
| Mantenibilidad | Funciones cohesivas, dependencias sin ciclos y duplicación controlada. Justificar separaciones por responsabilidad. Aplicar SOLID cuando aporte valor y evitar capas especulativas. |
| Seguridad y rendimiento | Preservar privacidad, identidad, propiedad, transacciones y orden de bloqueos. Distinguir hipótesis de mediciones y comparar el rendimiento antes y después de optimizar. |

### Implementación y antecedentes técnicos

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

TF-068 mantiene las nueve tablas de TF-023. La migración 11 añade level, schedule y dos indicadores de catálogo y amplía los días hasta seis. No se consultó Neon para esta tarjeta.

| Tabla | Responsabilidad / relación |
|---|---|
| training_plans | UUID, user_id FK obligatorio; género, objetivo, días, duración, estado, fechas |
| workouts | UUID; plan_id FK; orden y día |
| exercises | UUID; catálogo, músculos, equipo, dificultad, tracking, recursos y origen |
| workout_exercises | UUID; workout_id y exercise_id FK; objetivos, bloques, orden, series, descanso, tempo |
| exercise_history | Serie por ejecución y ejercicio programado, métricas, RPE y fecha |
| workout_sessions | Ejecución por plan, propietario y entrenamiento, UUID deportivo, ciclo, estado, versión y avance |
| exercise_session_notes | Comentario privado único por ejecución y ejercicio programado |
| users | UUID, identidad, perfil, rol y suscripción. Propietario de planes y sesiones |
| user_sessions | UUID, user_id FK, token_hash único, expiración, revocación y metadatos de cliente |

```mermaid
erDiagram
    TRAINING_PLANS ||--o{ WORKOUTS : contiene
    WORKOUTS ||--o{ WORKOUT_EXERCISES : programa
    EXERCISES ||--o{ WORKOUT_EXERCISES : referencia
    WORKOUT_EXERCISES ||--o{ EXERCISE_HISTORY : registra
    TRAINING_PLANS ||--o{ WORKOUT_SESSIONS : delimita
    WORKOUTS ||--o{ WORKOUT_SESSIONS : ejecuta
    WORKOUT_SESSIONS ||--o{ EXERCISE_HISTORY : agrupa
    WORKOUT_SESSIONS ||--o{ EXERCISE_SESSION_NOTES : contiene
    WORKOUT_EXERCISES ||--o{ EXERCISE_SESSION_NOTES : contextualiza
    USERS ||--o{ USER_SESSIONS : mantiene
    USERS ||--o{ TRAINING_PLANS : posee
    TRAINING_PLANS {
        uuid id PK
        uuid user_id FK
        varchar status
        varchar level
    }
    USERS {
        uuid id PK
        varchar username
        varchar email
    }
```

Once relaciones 1:N. `workout_exercises` resuelve la relación N:M con el catálogo. Las FK compuestas de TF-023 usan RESTRICT en actualización y borrado. El propietario se verifica mediante el par (plan_id, user_id), sin FK directa adicional a users. `SequelizeMeta` es técnica.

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

- V1 con nivel aplica la matriz y prescripciones descritas en [Training Engine](TRAINING_ENGINE.md).
- Generación histórica sin nivel según gender (male/female), goal (strength/hybrid), days_per_cycle (3/4), session_minutes (60/90). Ocho plantillas según objetivo, frecuencia y duración; sexo se registra como parámetro.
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

Las 22 operaciones deportivas exigen `requireAuth` con cookie `trainflow_access`. Las 11 escrituras requieren además `trainflow_csrf` y `x-csrf-token` coincidentes. El único propietario válido procede de `req.user.id`. Planes, entrenamientos, ejercicios programados, progreso e historial se filtran por esa identidad, también para admin. Rol y suscripción son independientes. TF-042 reservará rutas específicas para gestionar terceros. Un recurso personal ajeno o inexistente devuelve 404. El catálogo es común y un ejercicio existente sin historial propio devuelve 200 con `[]`.

Las escrituras bloquean primero la fila del usuario y después la del plan existente cuando procede. Esto serializa la creación y reactivación concurrentes, el registro frente a pausa o borrado y la eliminación simultánea de series. El índice `exercise_history_session_exercise_set_unique_idx` impide duplicar una serie del mismo ejercicio y ejecución. El servicio rechaza con 409 reutilizar un `session_uuid` en otro entrenamiento del mismo usuario. Dos usuarios pueden compartir el valor sin mezclar registros.

`DELETE /api/plans/:id` elimina dentro de una transacción el historial, los ejercicios programados, los entrenamientos y por último el plan. Un fallo revierte toda la eliminación. `DELETE /api/exercise-history/:id` elimina solo la serie y conserva el ejercicio programado, el entrenamiento y el plan. Ambas operaciones devuelven 204 sin cuerpo y preservan el catálogo y las demás cuentas. Los controladores registran errores inesperados con mensajes genéricos sin datos sensibles.

## 9. Catálogo, visuales y diseño

- Kinetic (https://kinetic.place/, https://api.kinetic.place/v1/exercises), origen principal; Free Exercise DB como alternativa explorada. No asumir licencia comercial. Revisar condiciones y atribución.
- Pipeline: origen bruto → selección/normalización → validaciones → JSON local → seeder PostgreSQL (UPSERT, conserva UUID existentes). No depender de fetch directo del proveedor para cada sesión.
- Campos: nombre ES, descripción/instrucciones, categoría, músculos principales/secundarios, equipamiento, dificultad, movimiento, tracking, vídeo, imagen, source y external_id. Revisar casos Yoke Walk, Split Squat, Bradford/Rocky Press.
- TF-068 unifica 908 registros y mantiene 137 candidatos automáticos. Si falta una imagen o falla su carga, se omite la zona completa.
- Catálogo histórico: 61 ejercicios; 61 vídeos y 61 imágenes WebP tras TF-034 según README. Recursos en `frontend/public/images/exercises/`, mapeo `exercise-images.json`; rutas almacenadas en image_url. TF-035 corrigió recorte de imágenes. Revisión anatómica/técnica y licencias pendiente.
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

### Aceptación obligatoria de bloques y tarjetas

Antes de aceptar cada bloque, revisar la arquitectura y el diff completo, incluidos los archivos nuevos. Comprobar responsabilidades, mantenibilidad, seguridad, aislamiento, contratos y coherencia de código, comentarios y documentación. Una ejecución correcta y pruebas verdes por sí solas no acreditan el cierre.

Validar según el alcance con lint, typecheck, build, pruebas ordinarias, integración y E2E. Al refactorizar, comprobar equivalencia del comportamiento y de los contratos afectados. En cambios transaccionales, incluir regresiones de propiedad y concurrencia. Aplicar las restricciones de la sección 3.

Al cerrar cada bloque, actualizar `AGENTS.md`, este SDD y la documentación pertinente. Informar de archivos modificados, decisiones, riesgos, pruebas realizadas y resultados, validaciones sin ejecutar y cambios pendientes.

### Evidencias y criterios de pruebas por etapa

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
| TF-067 | Indicadores de carga y estados asíncronos del frontend | Completada e integrada por PR #35 (`e77ed1c`) |
| TF-057 | Perfil, configuración personal y menú avanzado `UserMenu.tsx` | Pendiente |
| TF-023 | Mejoras de la sesión de entrenamiento | Integrada por PR #36 en cd79b23 |
| TF-068 | Training Engine V1 | Completada e integrada en `develop` mediante PR #37 (`702b43f`) |
| Pendiente de creación | Resiliencia de red, timeout e idempotencia | Antes del despliegue privado |
| Pendiente de creación | Motivación contextual | Prioridad alta antes del despliegue Alpha 0.1 |
| TF-058 | Contratos API | Pendiente |

### Estrategia TypeScript y alcance de TF-054

Preferir TypeScript para las nuevas funcionalidades cuando sea compatible y aporte valor. JavaScript y TypeScript conviven. Los módulos JavaScript que funcionan se conservan y se migran progresivamente cuando se amplíen, corrijan o modifiquen y exista una razón concreta. TF-055 deja de ser requisito previo para desarrollar usuarios. El frontend aplica esta metodología desde TF-015.

TF-054 añade `backend/tsconfig.json`, el comando `npm run --prefix backend typecheck` y las dependencias de desarrollo `typescript` y `@types/node` para Node 24. `NodeNext` adapta la resolución de módulos al entorno de Node. `allowJs` permite incluir JavaScript y `checkJs: false` mantiene la comprobación estricta centrada en TypeScript. `noEmit` permite comprobar tipos sin generar artefactos de ejecución. El arranque JavaScript y la CLI con archivos `.cjs` mantienen sus puntos de entrada.

Validación local de TF-054 con Node 24.21.0, TypeScript 7.0.2 y `@types/node` 24.19.5. En la comprobación inicial, `typecheck` aceptó un archivo temporal válido que usaba los tipos de Node y devolvió `TS2322` al asignar un string a un number. Se retiró el archivo temporal. En la revisión para la PR volvieron a pasar `typecheck`, las 28 pruebas ordinarias de `npm test` (incluido `GET /api/health` con HTTP 200) y `npm run build` del frontend. La prueba de salud ejercita la aplicación Express. El arranque de `src/server.js` contra Neon y las pruebas de integración de base de datos quedan fuera de esta validación.

La revisión del diff confirmó que el lockfile incorpora el compilador y sus paquetes opcionales por plataforma, y alinea los tipos de Node y su dependencia `undici-types`. El README recoge el comando de comprobación y AGENTS recoge la estrategia incremental aprobada. El alcance se limita a configuración, dependencias de desarrollo y documentación. OpenAPI y los diagramas de arquitectura y esquema no requieren actualización.

El roadmap no supone que todas las tarjetas estén creadas o aprobadas en Trello.

### Mejoras arquitectónicas pendientes · 17/12/2026

La lista registra trabajo pendiente de especificación y autorización. No fija identificadores de Trello ni un orden de ejecución. La resiliencia de red e idempotencia sigue siendo requisito previo a la Alpha privada.

| Objetivo | Resultado que se deberá comprobar |
|---|---|
| Limpieza estructural de bajo riesgo | Eliminar redundancias y clarificar el arranque sin alterar el comportamiento. |
| Refactorización de `SetForm` | Separar cálculo, envío y presentación conservando valores, foco y reglas de series. |
| Errores estructurados | Clasificar por código estable y conservar estados y respuestas HTTP. |
| Contratos TypeScript deportivos | Cubrir planes, progreso, sesiones, series y prescripciones en coherencia con OpenAPI. |
| Resiliencia de red e idempotencia | Acotar esperas y reconciliar escrituras inciertas sin duplicarlas. |
| Separación de servicios deportivos | Aislar consultas, escrituras y reglas preservando propiedad, transacciones y bloqueos. |
| Refactorización de hooks y pantallas | Separar coordinación y presentación conservando el descarte de respuestas obsoletas. |
| Modularización de autenticación | Delimitar configuración, identidad, tokens y sesiones manteniendo renovación, revocación y coordinación entre pestañas. |
| Simplificación del Training Engine | Comprobar equivalencia de las 44 configuraciones V1 válidas y las ocho plantillas históricas. |
| Medición y optimización del rendimiento | Establecer una línea base de consultas, respuestas y carga inicial antes de decidir optimizaciones y comparar resultados. |

## 14. Punto de continuidad (actualizar por hito)

**Estado vigente.** TF-075 integrada y desplegada. Cierre técnico local aceptado (685/685) y [H4 aceptado en el perímetro actual de Render](#tf-075--aceptación-h4-y-preparación-del-cierre). Sin cierre definitivo: retirada de compatibilidad histórica y demás pendientes de seguridad. TF-076 no iniciada.

**Continuidad V2 local.** [G.1.2](#g12--resolución-experimental-del-déficit-deportivo) implementado y validado en `feature/catalogo-deportivo-v2` sobre `82e40a7`, pendiente de revisión e integración. Sin autorización operativa ni cambios en D.3 o V1.

**Continuidad funcional · 19/12/2026.** Preservar las funcionalidades existentes y su comportamiento validado. Toda evolución debe ser compatible y progresiva, con pruebas de regresión. No modificar funcionalidades que funcionan correctamente sin una necesidad técnica justificada. Priorizar el alcance de la primera versión alfa de Evorix.

**Estado histórico · 17/12/2026.** TF-070 está cerrada e integrada mediante PR #39, commit de merge `6de60e7`. La rama activa es `feature/TF-071-contratos-typescript`. El Bloque 1 de TF-071 consolidó DTOs locales de backend y frontend, validaciones runtime justificadas y pruebas de contrato. El Bloque 2 tipó progresivamente `plan.service`, `workout.service` y consolidó `workout-session.service`. El Bloque 3 tipó los controladores backend y completó la migración UUID de las fixtures E2E deportivas.

**TF-071 · Bloque 1 validado localmente.** Se añadieron contratos deportivos locales en backend y frontend, se separó la identidad autenticada mínima del perfil público y se añadieron comprobaciones runtime de UUID, versión textual, decimales históricos, sesiones, progreso y errores. Typecheck backend y frontend correctos; pruebas afectadas 98/98; suite ordinaria backend 346/346, incluyendo las 342 anteriores y 4 nuevas; `git diff --check` correcto. Sin acceso a bases reales, sin cambios de OpenAPI y sin cambios funcionales. El Bloque 2 queda pendiente de aprobación.
**TF-071 · Bloque 2 validado localmente.** Se migraron a TypeScript los servicios deportivos de plan y workout, se tiparon entradas, salidas, parámetros y correcciones de historial, y se consolidó el servicio de sesiones. Los validadores de frontera mantienen la compatibilidad con fixtures históricas de Playwright sin convertir identificadores; la API real conserva UUID y contratos OpenAPI. Frontend: typecheck, lint y build correctos. Backend: typecheck correcto, contratos afectados 98/98 y suite ordinaria 346/346. Playwright aislado con respuestas simuladas: 55/55. `git diff --check` correcto. Sin base real, dependencias nuevas, cambios de OpenAPI o modificaciones funcionales. Pendiente aprobación del Bloque 3.
**TF-071 · Bloque 3 validado localmente.** Se migraron `plan.controller` y `workout.controller` a TypeScript y se consolidó el tipado de `workout-session.controller`, reutilizando identidad autenticada y DTOs deportivos sin alterar el adaptador `sportErrorResponse`. Se añadieron pruebas frontend de validadores: 3/3. Las fixtures de `loading.spec.ts` y `workout.spec.ts` usan UUID deterministas en recursos, rutas, relaciones, referencias y respuestas; se conservaron como números los campos de dominio correspondientes. Suite E2E simulada completa: 58/58. Typecheck backend/frontend, lint frontend y build correctos; suite backend 346/346; contratos y OpenAPI 142/142; `git diff --check` correcto. Sin base real, cambios de OpenAPI, dependencias, commit, push o merge. Bloque 4 pendiente de aprobación.
**TF-071 · Bloque 4 validado localmente.** Se consolidaron contratos JSDoc en `plan.service.js`, `workout.service.js` y `workout-session.service.js`, usando los DTOs deportivos existentes para entradas, identificadores, estados, versiones, historiales y resultados. `workout-session.domain.ts` recibió tipos explícitos para progreso, cursor y decisión de cierre. Se añadió `WorkoutProgress` y la forma de resultados de series al catálogo local backend. La frontera de persistencia Sequelize permanece JavaScript y no se simuló como DTO HTTP: queda pendiente para una tarjeta posterior si requiere una modelización específica. Suite backend 346/346; servicios, dominio, errores y OpenAPI 165/165; typecheck backend/frontend, lint frontend, build frontend y `git diff --check` correctos. No se alteraron OpenAPI, consultas, transacciones, reglas, autenticación ni respuestas. No se ejecutó integración PostgreSQL por falta de una base desechable verificada; no se accedió a Neon. Bloque 4 pendiente de aprobación.
**TF-071 · Bloque 5 validado localmente.** Se ampliaron las pruebas de contratos para UUID, decimales históricos, enteros deportivos, campos opcionales y anulables, sesiones, notas, referencias, progreso, estados y errores públicos. Se endurecieron únicamente los guards para rechazar respuestas incompletas o incompatibles, sin modificar contenido válido. Se añadieron comprobaciones estáticas positivas y negativas con `@ts-expect-error` en backend y frontend para identidad, UUID, versiones y estados. Backend: contratos y OpenAPI 16/16 y suite ordinaria 348/348. Frontend: contratos 4/4. Typecheck backend/frontend y `git diff --check` correctos. La comprobación acotada con `checkJs` produce errores existentes en modelos, plantillas y servicios Sequelize; por ello no se activa globalmente. Los JSDoc de Bloque 4 sí tipan las firmas consumidas por TypeScript, pero no verifican internamente todo el JavaScript. No se modificaron autenticación, OpenAPI, reglas, consultas ni transacciones.

**Preparación del Bloque 6.** No existen archivos Docker Compose en el repositorio. Los mecanismos actuales son `tests/helpers/disposable.js`, que exige `NODE_ENV=test`, `TF023_DISPOSABLE`, host 127.0.0.1, nombre aleatorio y marca de base `disposable:<nombre>`, y `sports.helpers.js`, que valida el destino antes de importar la aplicación y escribir. La integración futura deberá arrancar PostgreSQL Docker desechable, crear una base nueva con esa identidad, aplicar migraciones en proceso aislado, ejecutar las suites en serie y retirar el contenedor al finalizar. No reutilizar `LOCAL_TEST_DATABASE_URL`, Neon ni credenciales reales.

**TF-071 · Bloque 6 validado localmente.** Revisión final en `feature/TF-071-contratos-typescript`, sobre `6de60e7`, sin commit ni integración. Se conservaron los contratos TypeScript, guards runtime, OpenAPI, separación DTO/dominio/persistencia y la limitación de `checkJs` desactivado. Las fixtures E2E se corrigieron para usar UUID válidos en recursos contractuales, manteniendo números donde el dominio los admite; no se flexibilizaron guards de producción. Validación: backend ordinario 348/348; `npm run test:integration` 89/89; `workout-session.postgres.js` 7/7; `engine.postgres.js` 5/5; E2E 68/68 (59 simuladas, incluidas 4 pruebas de contratos frontend, y 9 de autenticación real); typecheck backend/frontend, lint frontend, build frontend y `git diff --check` correctos. Las dos suites PostgreSQL específicas son archivos `tests/*.postgres.js` y no forman parte del glob `tests/integration/*.integration.js`; por ello se ejecutaron separadamente y se incluyen ahora en el total definitivo sin duplicidades: **517 pruebas**. Se verificaron rama, diff, importaciones migradas y ausencia de ciclos observables. Se usó `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host local y credenciales efímeras; no se accedió a Neon, no se modificaron `.env` y se retiraron procesos, contenedor y puertos temporales. Pendientes: commit, push, merge y cualquier deuda JSDoc/Sequelize para una tarjeta posterior.

**TF-072 · Bloque 1 — Caracterización y mapa de dependencias.** Rama `feature/TF-072-servicios-deportivos`, base `1ac782e`. No se extrajeron funciones de producción ni se modificaron consultas, transacciones, bloqueos, DTOs, OpenAPI o frontend. El mapa actual identifica `plan.service.js` como coordinador de planes, estados y eliminación; `workout.service.js` como coordinador de consultas, métricas, series e historial; `workout-session.service.js` como coordinador de progreso, sesiones, notas y referencias; y `workout-session.domain.ts` como módulo de reglas puras. `lockExecution` y `lockParents` quedan caracterizados como flujos distintos: el primero bloquea usuario en su caller, entrenamiento y sesión; el segundo bloquea usuario, plan y entrenamiento, mientras `position` usa la transacción sin bloqueo. Se añadieron dos pruebas que verifican orden y propagación de `transaction`, incluida la consulta inicial sin lock. Suite ordinaria backend: **350/350**; typecheck backend y `git diff --check`: correctos. Candidatas para el Bloque 2, sujetas a aprobación: funciones puras de validación de métricas, proyección/resumen, progreso y decisiones; cualquier helper transaccional requiere preservar el orden actual. Riesgos pendientes: cambios accidentales de lock, aislamiento, idempotencia, conflicto de versión o propagación de transacciones. El Bloque 1 queda pendiente de aprobación.

**TF-072 · Bloque 2 — Extracción de funciones puras del dominio deportivo.** Se añadió `backend/src/services/workout-metrics.domain.ts`, que contiene `validateMetrics` y `allowedMetricFields` para validar campos requeridos, incompatibles y tipos de tracking. El módulo solo depende de `SportError` y de tipos de entrada; no conoce Sequelize, Express ni transacciones. `workout.service.js` reutiliza los helpers tanto en el registro de series como en la edición de historial, manteniendo las firmas públicas y los contratos de error. Las reglas ya existentes de `workout-session.domain.ts` (`validateSetNumber`, `progressOf`, `cursor` y `decideClosure`) se conservaron sin cambios. Pruebas nuevas: métricas **3/3** y caracterización conjunta **5/5**. Suite ordinaria backend: **353/353**; typecheck backend y `git diff --check`: correctos. No se modificaron consultas, transacciones, bloqueos, `lockExecution`, `lockParents`, `position`, OpenAPI, frontend ni autenticación. Riesgo residual: futuras extracciones de proyecciones o helpers transaccionales deben preservar exactamente el orden de locks y la propagación de `transaction`. Bloque 2 pendiente de aprobación.

**TF-072 · Bloque 3 y validación integral final.** Se revisaron `lockExecution` en `workout.service.js` y `lockParents` en `workout-session.service.js` junto con sus consumidores y la caracterización del Bloque 1. No se realizó extracción: `lockExecution` valida el plan activo y bloquea entrenamiento→sesión, además de comprobar `workout_id`; `lockParents` bloquea usuario→plan→entrenamiento, aplica errores de recurso y devuelve las opciones de lock a su flujo llamador. Sus precondiciones, secuencias, errores y resultados no son equivalentes. `position` conserva su lectura transaccional sin lock. No se modificaron consultas, fronteras transaccionales, modos de lock, `transaction`, firmas públicas ni comportamiento. La construcción común de `{ transaction, lock }` se consideró demasiado trivial y semánticamente opaca para justificar un helper. Las funciones extraídas de métricas permanecen puras y sin dependencias de Sequelize, Express o infraestructura; no se observaron ciclos nuevos.

Validación definitiva sin duplicidades: backend ordinario **353/353**; integración backend **89/89**; `workout-session.postgres.js` **7/7**; `engine.postgres.js` **5/5**; Playwright E2E completo **68/68** (9 de autenticación real, API simulada y contratos frontend). Total: **522/522**. Typecheck backend/frontend, lint frontend, build frontend y `git diff --check`: correctos. Las suites PostgreSQL se ejecutaron exclusivamente en Docker local con dos bases efímeras, `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host 127.0.0.1, marca `disposable:<nombre>`, migraciones en serie y catálogo ficticio. Se detuvieron API/Vite, se liberaron 3101/5273 y se eliminaron los contenedores. No se accedió a Neon ni se modificaron `.env`. TF-072 queda técnicamente validada y pendiente de commit e integración. Trabajo pospuesto: proyecciones, persistencia y migración amplia a TypeScript.

**Registro histórico de TF-070.** El estado anterior de esta entrada queda supersedido por el estado vigente anterior: TF-070 está cerrada e integrada mediante PR #39, commit de merge `6de60e7`.

**Bloque 5 · Consolidación.** Las 22 operaciones deportivas comparten la adaptación de excepciones. En `controllers/sport-error-response.ts`, `sportErrorResponse` transforma error y operación en estado y cuerpo. `sendSportError` aplica el resultado a Express y conserva los registros genéricos de los 500 de planes y entrenamientos. Sesiones sigue sin registrar excepciones. Se eliminaron los dos auxiliares locales de envío y la compatibilidad temporal de los bloques anteriores. Los 40 lanzamientos de producción usan una sola clase `SportError(code, message)` sin estado HTTP, tercer argumento ni reexportación. La revisión de importaciones locales de 54 módulos JS/TS del backend no detectó ciclos.

Se preservan autenticación, validación de comentarios, el estado del parser en `note-privacy.middleware.ts` y la cabecera de referencias `Cache-Control: private, no-store`. `backend/src/docs/openapi.yaml` precisa respuestas, códigos y ejemplos por operación. Se mantienen fuera de la especificación los ocho códigos internos. La confirmación de descarte inválida sigue produciendo un 400 de validación antes del dominio. Sin cambios de instalación, comandos, esquema ni despliegue que requieran actualizar README o diagramas.

**Validación final local de TF-070.** Node 24.21.0. Las 25 pruebas nuevas de `sport-openapi.test.js` verifican las 22 operaciones, los códigos internos excluidos, los ejemplos de comentarios y las referencias. Se actualizó la prueba transitoria de la clase en `sport-error-response.test.js`. Las 69 pruebas de caracterización permanecen intactas. La ejecución específica de Swagger, OpenAPI deportivo, adaptador y contratos pasó 148/148 y está incluida en la suite ordinaria.

| Suite | Resultado | Cobertura |
|---|---:|---|
| Backend ordinario | 342/342 | Sin acceso a bases reales, con comprobación Swagger/OpenAPI |
| Sesiones PostgreSQL | 7/7 | Migraciones, propiedad, concurrencia, comentarios y cierres |
| Motor PostgreSQL | 5/5 | Generación, catálogo, periodización y aislamiento |
| Integración | 89/89 | API y persistencia en PostgreSQL desechable |
| Playwright | 64/64 | Chrome, autenticación real (9), carga (19) y entrenamiento (36) con API simulada en estos dos últimos grupos |
| **Total** | **507/507** | **Sin fallos ni omisiones** |

Se reutilizó la imagen local de PostgreSQL 18.6 en un contenedor nuevo con tmpfs y puerto aleatorio en 127.0.0.1. Esquema público vacío e identidad comprobada mediante `verifyDisposable` antes de las migraciones y de cada fase. Sin Neon ni cambios en .env. Express y Vite aislados, health 200 y dos altas ficticias por API (201). Comprobación adicional fuera del total con Supertest, autenticación, CSRF y PostgreSQL. Creación, edición, lectura y eliminación de notas verificadas. La salida de aplicación mostró el GET de control y no incluyó los marcadores privados, la ruta de nota, el identificador de ejercicio comprobado, el parámetro de versión ni los valores de cookies o CSRF comprobados. No cubre registros de infraestructura externa ni otros navegadores.

Se verificaron la salida de los procesos, la eliminación del contenedor y los tres puertos libres. Typecheck de backend y frontend, lint y build de Vite en directorio temporal, sintaxis y `git diff --check` correctos. Backend sin script de build independiente. Los apartados siguientes recogen el estado histórico de cada bloque.

**Arquitectura general aprobada.** Evolucionar `SportError` con códigos estables, separar su adaptación HTTP y migrar incrementalmente planes, entrenamientos e historial y finalmente sesiones. Conservar los contratos públicos por operación, los límites transaccionales, los bloqueos, la propiedad y la privacidad.

**Bloque 4 · Entrenamientos, series e historial.** Las ocho operaciones de `workout.controller.js` usan el adaptador en siete manejadores de error porque edición y borrado comparten `changeHistory`. Se retiraron seis igualdades y una comparación de prefijo sobre el mensaje. El controlador conserva los registros genéricos de cada 500 y el envío HTTP. Se confirmaron los cuatro productores de `INVALID_METRICS` en `workout.service.js` (tres en `validateMetrics` y uno al editar). Se mantienen los textos dinámicos y el código público.

- Las consultas individuales de entrenamiento y ejercicio programado ahora rechazan con `SportError` si falta el recurso. Los consumidores se migraron conjuntamente. `WORKOUT_NOT_FOUND`, `WORKOUT_EXERCISE_NOT_FOUND`, `EXERCISE_NOT_FOUND` y `EXERCISE_HISTORY_NOT_FOUND` conservan el 404 con solo `message`. El 404 de ejecución con `NOT_FOUND` conserva su código. En `workout-session.service.js` este bloque solo cambia el lanzamiento de `getWorkoutProgress`.
- Se retiraron las cuatro capturas que solo relanzaban errores de consulta. Al rechazarse la transacción de registro, únicamente un `UniqueConstraintError` de Sequelize con `parent.constraint === "eh_session_slot_uq"` se traduce a `SET_ALREADY_EXISTS` (409). Se conservan validaciones, filtros de propietario, escrituras, versiones y orden de bloqueos. Ningún cambio en Swagger ni en el controlador de sesiones.
- `backend/tests/workout-errors.test.js` añade diez casos. Caracterización intacta más pruebas nuevas 79/79. Suite ordinaria aislada 317/317 (307 anteriores y 10 nuevas), sin fallos, omisiones ni cancelaciones. Sintaxis, typecheck del backend y `git diff --check` correctos. Los dobles comprueban el rechazo original del callback, la clasificación estricta y los 500 seguros ante coincidencias textuales. Sin bases reales, integración ni E2E. Pendiente comprobar rollback, restricción y concurrencia en PostgreSQL desechable autorizado.

**Bloque 3 · Gestión de errores de planes.** Las siete operaciones de `plan.controller.js` usan el adaptador y mantienen el envío HTTP y los registros genéricos de cada 500. Se eliminaron las seis comparaciones textuales y las dos inspecciones del índice. Las respuestas de `PLAN_NOT_FOUND`, `PLAN_STATUS_CHANGE_NOT_ALLOWED`, `ACTIVE_PLAN_EXISTS` y `TEMPLATE_INCOMPATIBLE` siguen llevando solo `message`. Se mantienen los códigos públicos de `PROGRAM_INCOMPLETE` y `ACTIVE_SESSION_EXISTS`.

- `services/plan-errors.ts` crea errores de ausencia y plan activo. Solo traduce `UniqueConstraintError` de Sequelize con la restricción exacta `training_plans_user_active_idx` tras el rechazo de la transacción de creación o cambio de estado. Relanza los demás errores intactos. Se mantienen los controles previos, consultas por propietario, transacciones y orden de bloqueos.
- `plan.service.js` exporta el generador como `createPlan`. La ausencia en `getPlanById` pasa internamente de devolver null a rechazar con `PLAN_NOT_FOUND`. Su único consumidor mantiene el 404. `getActivePlan` sigue admitiendo 200 con null. En `workout-session.service.js` solo se incorporó el auxiliar para la ausencia en `getPlanProgress`. En `plan-generator.service.js` únicamente un `TemplateError` durante la generación aporta el mensaje público del 422. De las cinco capturas redundantes de planes y generador, cuatro se retiraron y una traduce ahora el error de plantilla.
- `backend/tests/plan-errors.test.js` añade siete pruebas. La ejecución conjunta con las 69 de caracterización intactas pasó 76/76. Suite ordinaria aislada 307/307 (300 anteriores y 7 nuevas), sin fallos, omisiones ni cancelaciones. Sintaxis, typecheck del backend y `git diff --check` correctos. La simulación comprueba que Sequelize recibe el rechazo original del callback. Rollback, índice y concurrencia reales requieren posterior validación autorizada en PostgreSQL desechable. Sin acceso a bases reales, integración ni E2E. Sin cambios en OpenAPI ni en los contratos públicos.

**Bloque 2 · Error compartido y adaptador unitario.** La clase única `backend/src/errors/sport-error.ts` recibe un código de la unión `SportErrorCode` y un mensaje público controlado. No importa módulos. El dominio de sesiones la importa y reexporta para conservar la identidad de `instanceof`. El constructor admite temporalmente el tercer argumento y conserva `status` con valor predeterminado 409. Retirar el argumento, la propiedad y la reexportación en el bloque 5 tras migrar los lanzamientos, lecturas de estado e importaciones y adaptar la prueba de compatibilidad. Migrar cada productor de códigos internos junto con su controlador para evitar que un consumidor antiguo los publique.

- `backend/src/controllers/sport-error-response.ts` depende solo del módulo de errores. La función pura `sportErrorResponse(error, operation)` devuelve estado y cuerpo. El mapa exhaustivo con `satisfies Record` clasifica los 18 códigos existentes y mantiene internos los ocho previstos para contratos históricos. Ignora el estado heredado, conserva el mensaje específico del caso y permite solo las propiedades públicas. Los errores desconocidos generan 500 con texto seguro para cada una de las 15 operaciones o grupos. El controlador seguirá a cargo de cabeceras, registro y envío. Al cierre del bloque 2 ningún controlador utilizaba aún el adaptador.
- `backend/tests/sport-error-response.test.js` comprueba identidad y compatibilidad, los 26 códigos, tres mensajes de versión, fallos desconocidos, objetos de JavaScript y respuestas 500. Node 24.21.0. Pruebas unitarias 44/44 y suite ordinaria 300/300 (256 anteriores, incluidas las 69 de caracterización, más 44). Sin fallos, cancelaciones u omisiones. Sintaxis, typecheck del backend y `git diff --check` correctos. Dependencias nuevas sin ciclos. Mismo aislamiento de red del bloque 1. Sin bases reales, integración ni E2E. En el bloque 2 la suite HTTP ejercitó los controladores originales.

**Bloque 1 · Evidencia.** `backend/tests/sport-error-contract.test.js` envía solicitudes ficticias por Supertest a Express con JWT firmado localmente. Usa validadores, middleware, controladores y servicios reales. Simula las consultas de Sequelize y ejecuta los callbacks transaccionales sin conexión. Comprueba estados, JSON exacto, tipo de contenido, ausencia de Set-Cookie, Cache-Control de referencias y marcadores privados en cabeceras y registros de texto. El GET de control confirma que Morgan escribe. Los dobles comprueban filtros de propietario y comparan recursos ajenos e inexistentes en planes, ejecuciones y notas. No prueban el SQL ejecutado, bloqueo, rollback ni carreras reales.

- Se observaron 404 y 409 tanto con código como sin él, 422 de catálogo vacío, los 400 de métricas y validación, conflictos de versión con mensajes específicos, 401, 403, cambio de identidad y 500 genéricos por operación. Se preserva 200 con `null` sin plan activo. Se simularon errores Sequelize de los índices `training_plans_user_active_idx` y `eh_session_slot_uq` en las escrituras y una restricción distinta que conserva 500.
- Las métricas inválidas llegan como `INVALID_METRICS`. No se fabricaron errores genéricos para activar la igualdad histórica con «Tipo de registro no válido.» ni el prefijo «El campo ». El descarte con `confirmDiscard: false` se rechaza en el validador antes de `INVALID_CONFIRMATION`. La posible redundancia se revisará al migrar, sin concluir que se han agotado todos los productores.
- OpenAPI pendiente de revisión. El PATCH de estado menciona `PROGRAM_INCOMPLETE` en la descripción, pero su respuesta 409 no detalla los cuerpos con ese código y `ACTIVE_SESSION_EXISTS`. El 400 de registro de series enumera `EXTRA_SET_LIMIT_REACHED` y deja implícito `INVALID_METRICS` en el esquema genérico. Revisar también respuestas de sesiones y comentarios descritas sin esquema preciso. Swagger permanece intacto.
- Node 24.21.0. Ejecución específica 69/69 y suite ordinaria completa 256/256 (187 anteriores intactas más 69 nuevas), sin fallos, cancelaciones ni omisiones. Sintaxis, typecheck del backend y `git diff --check` correctos. URL ficticia, carga del .env desactivada, conexiones TCP de Node restringidas a loopback con puertos 1 y 5432 bloqueados y guarda de adquisición de conexiones en la suite nueva. Sin bases reales, integración ni E2E. Sin cambios en producción, código funcional ni pruebas anteriores.

**Antecedente TF-068.** Integrada mediante PR #37, merge `702b43f`, desde `feature/TF-068-training-engine` sobre la base de la PR #36 (`cd79b23`). El [cierre local](#cierre-local-de-tf-068) conserva la evidencia del 16/12/2026 de 340/340 pruebas en cinco ejecuciones independientes, sin fallos ni omisiones. Véase [Training Engine](TRAINING_ENGINE.md).

**17/12/2026 · [TF-069](https://trello.com/c/wEOkrVLm) · Completada e integrada en `develop` mediante PR #38 (`ed2ea27`).** Rama `feature/TF-069-arquitectura-base` desde `develop` (`702b43f`). Rige la política de arquitectura de las secciones 3, 4 y 11.

| Validación final | Resultado | Cobertura |
|---|---:|---|
| Backend ordinario | 187/187 | Ejecución aislada, incluidas las regresiones de arranque y privacidad |
| `workout-session.postgres.js` | 7/7 | Esquema vacío, migraciones, sesiones, comentarios y aislamiento |
| `engine.postgres.js` | 5/5 | Migración del motor, catálogo, planes y concurrencia |
| `npm run test:integration` | 89/89 | Integración sobre la misma base desechable |
| `npm run test:e2e` | 64/64 | Chrome, 9 casos de autenticación real y 55 con API simulada (19 de carga y 36 de entrenamiento) |
| **Total de cinco ejecuciones** | **352/352** | **Sin fallos ni omisiones** |

**Aislamiento y limpieza.** Docker Desktop local con la imagen disponible de PostgreSQL 18.6, almacenamiento tmpfs y puerto aleatorio publicado en 127.0.0.1. Se comprobó el nombre dentro del contenedor antes de asignar el comentario de identidad. `verifyDisposable` validó el destino antes de las migraciones, de cada suite PostgreSQL, de la comprobación adicional y del arranque E2E. Esquema público inicialmente vacío. Variables de proceso efímeras, sin modificar `.env`, sin CLI de development ni Neon. Express en 3101 y Vite en 5273, modo aislado, health 200, dos altas ficticias por API con 201. Tras las pruebas se confirmó la salida de ambos procesos, la ausencia del contenedor y cero escuchas en los tres puertos. Informes de Playwright en el directorio temporal del sistema.

**Privacidad comprobada por separado, sin sumar al total.** Ensayo temporal con Supertest, Express, autenticación real, CSRF y PostgreSQL desechable. Se crearon y editaron dos valores ficticios únicos del mismo comentario (201 y 200), se leyó el valor actualizado y se verificó la ausencia tras borrar (204). En stdout y stderr se observó el GET de control de la ejecución. No aparecieron los dos valores, la ruta de nota, el identificador de ejercicio, el parámetro de versión ni los valores de cookies o CSRF comprobados. El GET ordinario sí registra la ruta con el identificador de ejecución. La evidencia se limita a ese recorrido y a la aplicación local. No cubre proxies, Render, registros de PostgreSQL ni otros navegadores.

**Revisión final.** Typecheck de backend y frontend, sintaxis de archivos JS/TS afectados y `git diff --check` correctos. Revisados imports, reexportaciones JWT y cinco archivos nuevos. Sin cambios de contrato HTTP, instalación, esquema ni despliegue que requieran actualizar README, OpenAPI o diagramas. Sin correcciones funcionales durante la validación.

**Bloque 3 aceptado por Erik en su alcance.** Los resultados y límites de cada bloque corresponden a su validación parcial.

- `backend/tests/helpers/test-database-urls.js` exporta dos cadenas locales distintas sin entradas, dependencias ni efectos secundarios. Cuatro suites usan la primera y tres la segunda. Cada una asigna su valor original a `DATABASE_URL` antes de importar dinámicamente los módulos que construyen Sequelize. Estas constantes por sí solas no aíslan la red.
- En las pruebas de app, middleware y rutas de autenticación, el gancho `after` devuelve directamente la promesa de `sequelize.close()`. El ejecutor espera el cierre y recibe cualquier rechazo. En `tests/integration/user.integration.js` solo se renombró el caso de conexión al entorno PostgreSQL de pruebas.
- Node 24.21.0. Sintaxis verificada en nueve archivos con `node --check`. Typecheck y 187/187 pruebas ordinarias superadas con el aislamiento del bloque 1, sin fallos, cancelaciones ni omisiones. Sin ejecución de integración ni acceso a bases reales. Sin cambios en `src` durante este bloque.
- Para futuras tarjetas, revisar nueve capturas que solo relanzan el error en los servicios deportivos de planes (2), generador (3) y entrenamientos (4). Verificar propagación y transacciones al intervenir. Evaluar el máximo de BIGINT duplicado en los validadores de entrenamientos y sesiones cuando se revise la validación de versiones. Ambos ámbitos quedan excluidos del bloque 3.

**Bloque 2 aceptado por Erik en su alcance.**

- Privacidad HTTP de comentarios. `app.js` monta Morgan antes de procesar el cuerpo y el manejador de errores después de JSON, cookies y formularios, antes de las rutas. `src/middlewares/note-privacy.middleware.ts` reúne la ruta, el filtro sobre la URL original y la respuesta genérica `INVALID_NOTE` (400 o 413). Mantiene la delegación de errores sin tipo mediante `next(error)`.
- Seis casos HTTP de `tests/note-privacy.test.js` pasaron antes y después de la extracción. Cubren el registro de salud sin cabeceras privadas, PUT y DELETE sin sesión (401), JSON incompleto (400), JSON excesivo y exceso de parámetros de formulario (413). Se comprobó la salida textual de stdout y stderr con datos ficticios. Un séptimo caso comprueba la propagación del error original.
- Node 24.21.0. Sintaxis de los tres archivos del bloque, typecheck y 187/187 pruebas ordinarias superadas sin fallos, cancelaciones ni omisiones, con el aislamiento del bloque 1. Sin pruebas de escritura autenticada contra PostgreSQL ni verificación de registros de infraestructura. Sin cambios de contrato, dependencias o despliegue. Esperar revisión.

**Bloque 1 aceptado por Erik en su alcance.**

- `server.js` valida JWT, espera a `connectDB()` y solo entonces llama a `app.listen`. Conserva los mensajes y la salida 1 ante configuración inválida o fallo de conexión. `config/database.js` propaga el error original de Sequelize. `app.js` conserva la configuración de Express.
- `config/jwt.ts` lee el secreto en cada llamada, exige al menos 32 caracteres y define las opciones de firma existentes. `auth.service.js` conserva la firma y las exportaciones previas para mantener compatibles los consumidores. Sin cambios en middleware, sesiones, cookies, API ni esquema.
- Node 24.21.0. Sintaxis de los cinco archivos de código y pruebas verificada con `node --check`. En backend pasaron `npm run typecheck` y `npm test` (180/180, cero fallos, cancelaciones u omisiones). Las cinco pruebas de `tests/startup.test.js` cubren el límite del secreto, la propagación del error, ambos fallos de arranque y el orden correcto en caso de éxito.
- Revisión del arranque ESM con Node 24.21.0. Al diferir `authenticate()` con `setImmediate`, la prueba detectó que `import()` terminaba antes de la llamada a `listen` (4/5 pruebas específicas con la llamada original). Con `await startServer()` la importación espera esa llamada, sin esperar el evento HTTP de escucha. Typecheck y 180/180 pruebas ordinarias superadas en aislamiento. Verificadas las referencias y reexportaciones de `getJwtSecret` y `ACCESS_TOKEN_TTL`, incluidos los archivos nuevos.
- Pruebas ordinarias con URL local ficticia, sin cargar el .env del proyecto y con conexiones TCP de Node restringidas a loopback, bloqueando también el puerto 5432. Arranque simulado sin PostgreSQL real. Sin integración, E2E, commit ni despliegue. Detenerse hasta revisión. Los estados previos de TF-023 y TF-068 son antecedentes.

**15/12/2026 · [TF-023](https://trello.com/c/7xWGQVCB)** · Implementación local en `feature/TF-023-mejoras-entrenamiento` desde `e77ed1c`. Pendiente de aprobación final de Erik, limpieza del entorno temporal, commit, PR a develop, integración y cierre en Trello. Solo se autoriza el cierre documental. Véase «Validación final de TF-023» al final de los bloques. Los pendientes de cada bloque describen su fecha de ejecución.

**Cierre de [TF-067](https://trello.com/c/542ffIyJ).** Commit `3e70cc2`, PR #35 integrada en `develop` mediante `e77ed1c` y tarjeta completada en Trello. Referencia histórica de 120/120 en tres suites independientes (96 de backend, 15 de carga y 9 de autenticación real), más validación visual local de Erik.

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

**Estado.** Implementación local revisada frente a `develop` (`316e476`). Tarjeta en Completada e integrada por PR #35 (`e77ed1c`). Se actualizaron AGENTS, SDD y los dos README. Sin cambios de rutas, contratos, arquitectura de sesión, esquema o relaciones. OpenAPI y diagramas se conservan. Se mantiene la integración de TF-016 por PR #34 como antecedente. La sección 2 recoge el acuerdo de aprendizaje para la tarjeta siguiente.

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

### TF-023 · Bloque 1 · Barra de progreso persistente

**Alcance.** `Workout.jsx` entrega a `WorkoutProgress.tsx` el porcentaje calculado y el recuento de ejercicios completados y programados. El indicador se monta con la sesión iniciada o recuperada, al principio del contenedor que abarca todos los ejercicios. La cabecera solo se fija en la vista de entrenamiento. La barra usa `position: sticky` y `ResizeObserver` mide la altura real de la cabecera, el panel y el pie para ajustar la posición y los márgenes de desplazamiento del foco. Al desmontar se desconecta el observador y se eliminan las variables temporales. Se mantienen los temas, el movimiento reducido, LoadingIndicator y el requisito de completar todos los ejercicios para mostrar Finalizar. Sin cambios de backend, contratos ni persistencia.

**Validación del bloque 1.** Pasaron lint, typecheck del frontend, TypeScript estricto de las tres especificaciones E2E y build. El chequeo inicial detectó que `offsetHeight` no existe en todos los tipos de elemento de Playwright. Se corrigió la prueba con `getBoundingClientRect().height`. En Chrome, `npm run test:e2e -- workout.spec.ts loading.spec.ts` pasó **18/18 en 30,7 s** con API simulada (3 WORK y 15 LOAD). No se repitieron las pruebas reales de autenticación ni las de backend.

| Caso | Evidencia |
|---|---|
| WORK-01 | 320 × 640 y 360 × 740, cabecera en varias líneas, cambio de altura con aviso simulado, ambos temas, desplazamiento y último botón de guardado por encima del Footer. |
| WORK-02 | 1440 × 900, foco por teclado en el último ejercicio, navegación por el Footer y retirada del comportamiento persistente al salir a Historial. |
| WORK-03 | Inicio local, dos series confirmadas para dos ejercicios, progreso 0 %, 50 % y 100 %. Finalizar aparece al completar ambos sin navegación automática. |

**Límites.** Pantallas simuladas en Chrome con soporte para `:has()` y `ResizeObserver`. Pendiente la comprobación en dispositivos físicos, otros navegadores y lectores de pantalla.

### TF-023 · Bloque 2A · Diseño de referencia de sesiones deportivas

**Estado a 14/12/2026.** Diseño aceptado como base de 2B con las precisiones de su apartado de implementación. Las notas y extras siguen reservados para bloques posteriores. Erik confirma que los planes y registros actuales son exclusivamente de prueba. Cualquier limpieza o migración en desarrollo exige autorización independiente.

**Base anterior a 2B en e77ed1c.** Las ocho migraciones existentes definen siete tablas funcionales y la propiedad de TF-056. En esa versión React genera `session_uuid` al iniciar. `workout.service.js` agrupa series por UUID dentro del entrenamiento, comprueba los números 1…N y solo recupera como activa la última ejecución si está incompleta. `plan.service.js` calcula ciclos a partir de ejecuciones completas en orden de día y fecha. Finalizar en React solo navega. No existe evidencia histórica de una pulsación de cierre. La unicidad actual de serie es `(session_uuid, workout_exercise_id, set_number)`. La misma UUID deportiva puede pertenecer a usuarios diferentes. Los tests de TF-056 y el contrato actual deben conservar esa propiedad.

#### 2A.1. Modelo entidad-relación objetivo

```mermaid
erDiagram
    USERS ||--o{ USER_SESSIONS : autentica
    USERS ||--o{ TRAINING_PLANS : posee
    TRAINING_PLANS ||--o{ WORKOUTS : programa
    WORKOUTS ||--o{ WORKOUT_EXERCISES : contiene
    EXERCISES ||--o{ WORKOUT_EXERCISES : referencia
    TRAINING_PLANS ||--o{ WORKOUT_SESSIONS : ordena
    WORKOUTS ||--o{ WORKOUT_SESSIONS : ejecuta
    WORKOUT_SESSIONS ||--o{ EXERCISE_HISTORY : agrupa
    WORKOUT_EXERCISES ||--o{ EXERCISE_HISTORY : registra
    WORKOUT_SESSIONS ||--o{ EXERCISE_SESSION_NOTES : contextualiza
    WORKOUT_EXERCISES ||--o{ EXERCISE_SESSION_NOTES : anota
```

`user_sessions` solo identifica accesos y rotaciones de TF-016. No hay FK a ella desde el dominio deportivo. Logout, expiración, renovación y cambio de dispositivo no cierran una ejecución deportiva. La identidad deportiva pública es `session_uuid` dentro del propietario. El UUID interno `workout_sessions.id` sirve para las asociaciones Sequelize y no se toma del cliente. El diagrama expresa relaciones lógicas. Las FK compuestas siguientes materializan la coherencia sin añadir una FK directa redundante a users.

#### 2A.2. Especificación SQL propuesta para PostgreSQL

Convención: NN indica `NOT NULL`. IDs UUID, fechas `TIMESTAMPTZ` del servidor, claves de relación inmutables. Se conservan las tablas y migraciones existentes. Las restricciones que abarcan varias filas se identifican por separado de los CHECK de fila.

| Columna de `workout_sessions` | Tipo, nulabilidad y regla |
|---|---|
| `id` | UUID PK, `DEFAULT gen_random_uuid()`. |
| `session_uuid` | UUID NN, generado una vez por el cliente al iniciar. |
| `user_id`, `plan_id`, `workout_id` | UUID NN cada uno. Se obtienen de la identidad y del entrenamiento autorizado. |
| `cycle_number` | INTEGER NN CHECK > 0. El día se obtiene del entrenamiento inmutable. |
| `status` | TEXT NN, CHECK en `active`, `finished`, `discarded`. Sin estado de cumplimiento duplicado. |
| `started_at` | TIMESTAMPTZ NN DEFAULT CURRENT_TIMESTAMP, fijado por el servidor al iniciar. |
| `finished_at`, `discarded_at` | TIMESTAMPTZ nullable. Solo el evento correspondiente fija una fecha. |
| `advance_reason` | TEXT NN, CHECK en `none`, `finish`. Decisión de avance separada del cumplimiento. |
| `version` | BIGINT NN DEFAULT 1, CHECK positivo. Versión de concurrencia, incluida en la API como cadena decimal. |
| `created_at`, `updated_at` | TIMESTAMPTZ NN DEFAULT CURRENT_TIMESTAMP. Sequelize actualiza `updated_at`.

**Claves y restricciones.** Los nombres siguientes se reservarán en las migraciones para verificar errores exactos.

- Añadir claves únicas de soporte `training_plans(id,user_id)`, `workouts(id,plan_id)` y `workout_exercises(id,workout_id)`. Aunque los ID sean PK, estas combinaciones permiten FK que verifican pertenencia sin confiar en el ORM.
- `ws_plan_owner_fk`: `(plan_id,user_id) → training_plans(id,user_id)`. `ws_workout_plan_fk`: `(workout_id,plan_id) → workouts(id,plan_id)`. Conservar `workouts.day_number` sujeto al índice real `workouts_plan_day_unique_idx` sobre `(plan_id,day_number)`. Verificar al crear o migrar que el día pertenece a 1…days_per_cycle y que el plan contiene exactamente los días previstos.
- `ws_owner_uuid_uq` UNIQUE `(user_id,session_uuid)`. Evita reutilización dentro del propietario incluso después del cierre. Los UUID ajenos no se consultan para resolver conflictos. `ws_id_workout_uq` UNIQUE `(id,workout_id)` para las FK de detalle.
- `ws_active_plan_uq` UNIQUE parcial `(plan_id) WHERE status = 'active'`. Solo una ejecución abierta por plan, incluso entre días distintos. La unicidad de plan activo por usuario de TF-056 y la obligación de escribir solo en ese plan permiten conservar una ejecución congelada en otro plan pausado, sin dos ejecuciones entrenables simultáneamente.
- `ws_advance_uq` UNIQUE parcial `(plan_id,cycle_number,workout_id) WHERE advance_reason <> 'none'`. El índice de día de workouts hace equivalente el entrenamiento al día dentro de ese plan. Hay varios intentos sin avance posibles, nunca dos avances del mismo día y ciclo.
- `ws_state_ck`: `active` exige ciclo, ambas fechas terminales NULL y `none`. `finished` exige ciclo, solo `finished_at` presente y decisión `finish` o `none`. `discarded` exige ciclo, solo `discarded_at` presente y `none`. En `ws_dates_ck` exigir que ninguna fecha terminal preceda al inicio.
- Índices de lectura `(user_id,plan_id,started_at DESC,id DESC)` para historial por inicio con cursor de fecha e ID y `(workout_id,cycle_number DESC,id)` para recuperar ejecuciones. Medir con datos sintéticos antes de añadir otros índices.
- Todas las FK deportivas nuevas usan borrado restringido y claves inmutables. Al borrar un plan propio, en la transacción existente eliminar primero notas y series, después ejecuciones, ejercicios programados, entrenamientos y plan. Nunca borrar catálogo, usuarios ni sesiones de autenticación. Actualizar también la limpieza de fixtures. No usar borrado físico al descartar una ejecución vacía: conservar su identidad terminal, oculta del historial ordinario, para reconocer reintentos.

**Transiciones permitidas.** Crear en `active` con decisión `none`. Admitir solo `active → finished` o `active → discarded`. Conservar identidad e inicio. Contabilizar las notas al evaluar el descarte cuando exista su tabla.

**Series y compatibilidad.** Añadir a `exercise_history` los UUID `workout_session_id` y `workout_id`, ambos NN desde la migración. Mantener `workout_exercise_id` y la FK y restricciones actuales de métricas. La coincidencia del entrenamiento en ambas FK impide asociar una serie a una ejecución distinta aunque ambas pertenezcan al mismo usuario.

| Relación | Integridad propuesta |
|---|---|
| Ejecución | `eh_session_workout_fk` sobre `(workout_session_id,workout_id) → workout_sessions(id,workout_id)`. |
| Ejercicio y posición | `eh_programmed_workout_fk` sobre `(workout_exercise_id,workout_id) → workout_exercises(id,workout_id)`. Añadir `eh_session_slot_uq` UNIQUE `(workout_session_id,workout_exercise_id,set_number)`. Conservar el índice de consulta por ejercicio y fecha. |
| UUID público | En la tabla vacía sustituir la unicidad anterior y retirar los índices dependientes y la columna `exercise_history.session_uuid` en la nueva migración. Obtener el UUID desde `workout_sessions` por asociación. Adaptar también consultas directas y fixtures de pruebas. |

El coste de repetir `workout_id` en los detalles se justifica por las dos FK de igualdad. No copiar propietario, plan, porcentaje ni contadores a cada serie. Mantener las asociaciones Sequelize por ID simple y declarar las garantías compuestas en las migraciones.

**Bloque 3.** Con prescripción inmutable N, posiciones 1…N planificadas y N+1…N+10 adicionales. Clasificación por número sin guardar un booleano. Reponer la primera posición libre sin renumerar. Véase el cierre del bloque 3. Si se permite cambiar una prescripción ya utilizada, versionarla antes de editarla. Una sustitución futura deberá conservar el ejercicio real y el programado por ejecución. No sobrescribir `exercise_id` histórico ni anticipar columnas de estadísticas.

**Futuro bloque 5.** `exercise_session_notes` se especifica ahora sin crearla. `id UUID PK DEFAULT gen_random_uuid()`, `workout_session_id UUID NN`, `workout_id UUID NN`, `workout_exercise_id UUID NN`, `comment VARCHAR(1000) NN`, `created_at` y `updated_at TIMESTAMPTZ NN` con los mismos valores técnicos. `esn_session_workout_fk` y `esn_programmed_workout_fk` análogas a las dos FK definitivas de series. `esn_session_exercise_uq` UNIQUE `(workout_session_id,workout_exercise_id)`. `esn_comment_ck` exige entre 1 y 1.000 caracteres y al menos uno que no sea espacio en blanco. Aplicar normalización consistente en API y SQL. Índice `(workout_exercise_id,workout_session_id)` para consultas inversas. Una nota por ejercicio programado y ejecución, incluso sin series. Texto plano sin contenido en logs. Ausencia de fila equivale a ausencia de comentario. Borrar una serie nunca elimina la nota. La autoría procede de la ejecución y del plan, sin duplicar usuario ni tocar el catálogo o las instrucciones programadas.

#### 2A.3. Reglas y transacciones propuestas

1. **Inicio.** Solo sobre el plan activo propio y el día esperado, con prescripción válida y al menos un ejercicio. El servidor obtiene ciclo y día. Un UUID ya abierto para el mismo entrenamiento devuelve esa ejecución. Si existe otra abierta, informar del conflicto y permitir recuperar la propia. Un UUID terminal nunca abre un nuevo intento. El inicio confirmado persiste aunque no haya series. Pausar un plan conserva y congela la ejecución. Reanudar preserva su identidad. Proponer 409 al completar o abandonar un plan con ejecución abierta hasta resolverla. Si está pausado, reanudar primero.
2. **Progreso.** Un ejercicio cuenta solo al existir todas las posiciones planificadas 1…N. `progress = round(100 × ejercicios completos / ejercicios programados)`, cero si no hay ejercicios. `isCompleted` exige total positivo y todos los ejercicios completos. Usar esa condición exacta, no el redondeo, para decidir si hace falta confirmación. Mostrar además series reales y pendientes. El servidor devuelve el resultado autorizado. La interfaz refleja registros confirmados. Al 100 % sigue abierta hasta pulsar Finalizar.
3. **Cierre.** Botón disponible durante toda ejecución abierta y entrenable. Esperar escrituras en curso y resolver cambios locales sin guardar antes de confirmar. Si falta algún ejercicio, mostrar porcentaje real, ejercicios y series pendientes, opciones de continuar o confirmar. Cancelar no escribe. Una serie registrada puede coexistir con 0 % por ejercicios. Si hay al menos una serie y corresponde al día previsto, finalizar con `advance_reason=finish`, aunque sea parcial. No fabricar registros ni forzar 100 %. Si el día cambió, devolver conflicto y pedir una lectura actualizada. Al confirmar, devolver también la versión de sesión. El cliente descarta versiones inferiores para que dos respuestas de series simultáneas no hagan retroceder la vista.
4. **Sin series.** Sin notas, ofrecer descarte explícito y reversible hasta confirmar. Persistir estado `discarded` sin avance, sin contar como entrenamiento finalizado. Con notas, conservarlas y permitir `finished` con 0 % y `none` tras confirmar, manteniendo el día pendiente. La comprobación de notas se activará al introducir la tabla en el bloque 5. En 2B/2C no habrá notas. Eliminar la última serie no descarta ni finaliza automáticamente.
5. **Ciclo.** No guardar un segundo cursor mutable en el plan. Partir de ciclo 1, día 1. Buscar el último avance del plan por ciclo y día de `workouts`, nunca por `updated_at`. El siguiente es día + 1 o día 1 del ciclo + 1 al alcanzar `days_per_cycle`. Solo se inserta el avance esperado bajo bloqueo. Para un plan de tres días, cerrar día 1 al 50 % con series lleva al día 2, sin alterar ese 50 %. Cerrar sin series con nota en día 2 mantiene día 2. Cerrar los días 2 y 3 con series lleva al ciclo 2, día 1. El porcentaje de ciclo mide días avanzados y el de sesión mide cumplimiento.
6. **Inmutabilidad.** No reabrir estados terminales. Impedir modificar claves de propiedad, día, prescripción ya utilizada, ciclo atribuido, decisión de avance y fechas terminales. En 2B se incorpora protección SQL de transiciones mediante trigger de actualización que rechace cambios en esos campos tras el cierre, permitiendo revisión técnica de versión. Las comprobaciones de número de series, notas, plan activo y secuencia requieren la transacción de servicio. No usar CHECK con consultas a otras tablas. Las correcciones históricas autorizadas en el futuro recalculan el cumplimiento actual sin borrar el avance, incluso si se elimina la última serie. Mostrar que se trata del historial corregido. No prometer reconstrucción de valores previos a una edición sin una decisión adicional de auditoría.
7. **Competencia entre peticiones.** Para inicio, registro, edición, borrado, cierre, descarte, notas y cambios del plan, abrir una única transacción Sequelize por escritura. Orden común de bloqueo `FOR UPDATE`: usuario autenticado → plan propio → entrenamiento → ejecución → ejercicio programado → series → notas. Dentro de cada grupo, ordenar IDs ascendentemente. Resolver primero IDs por una lectura filtrada por propietario y repetir las comprobaciones tras tomar bloqueos. Si la ejecución aún no existe, el bloqueo del plan serializa su creación. No esperar al usuario dentro de una transacción. No adquirir bloqueos de hijo antes de padre en los flujos existentes. Compartir la misma transacción en todas las consultas y revertir en cualquier fallo.
8. **Versiones y repetición.** Cada mutación efectiva de la ejecución, series o futuras notas incrementa una vez `version` en la misma transacción. La confirmación envía la versión vista. Comprobar propiedad antes de resolver una repetición. Si ya está en el estado terminal solicitado, devolver 200 con la misma identidad, fecha y decisión, sin otra mutación ni incremento, incluso si la versión enviada es antigua. La representación puede incluir correcciones posteriores. Si el destino es incompatible, 409. Si está abierta y cambió la versión, 409 y nueva lectura antes de volver a confirmar. Si gana un guardado, el cierre desactualizado exige revisión. Si gana el cierre, un alta tardía se rechaza. Los índices únicos son la última defensa. No interpretar cualquier violación de unicidad como éxito.
9. **Lectura coherente.** Obtener detalle, resumen y versión desde la misma instantánea para las confirmaciones. Agrupar las consultas por ejecución, evitar recorrer todo el histórico del usuario para calcular el día siguiente y paginar listados nuevos. Evitar una petición por comentario. No exponer payloads privados en mensajes o logs. La repetibilidad del cierre no resuelve los timeouts ni la idempotencia general de otras escrituras. La tarjeta de resiliencia de red sigue pendiente antes del despliegue privado.

#### 2A.4. Contratos HTTP propuestos

Rutas relativas a `/api`. Mantener TF-016 sin cambios. Registrar `requireAuth` explícitamente para todos los prefijos deportivos, especialmente `/workout-sessions`, ausente del listado protegido actual. Verificar JWT de acceso, sesión de autenticación vigente y propietario efectivo desde `req.user.id`. El cliente incluye `x-expected-user-id` cuando conoce la identidad. Conservar su carácter opcional y la respuesta 409 `SESSION_IDENTITY_CHANGED` cuando difiere. El identificador esperado no autentica ni selecciona propietario. En cada POST, PATCH, PUT y DELETE exigir además `requireCsrf` y el par cookie `trainflow_csrf` / cabecera `x-csrf-token`. Ningún privilegio implícito para admin.

Todos los parámetros de recurso son UUID válidos. `:sid` en esta tabla designa exclusivamente el **ID deportivo interno** devuelto como `workoutSessionId`, jamás el claim de autenticación. Usar el nombre `:workoutSessionId` en el router y OpenAPI para evitar confusión. Listas blancas de campos, booleanos estrictos y versiones decimales positivas. No aceptar propietario, estado, fechas, porcentaje, ciclo ni decisión de avance del cliente. Consultar por cadena de propiedad y devolver 404 indistinguible para recurso inexistente o ajeno.

| Método y ruta | Entrada y resultado |
|---|---|
| POST `/workouts/:id/sessions` | Cuerpo `{session_uuid}`. 201 con resumen de la ejecución iniciada. 200 al repetir el mismo inicio activo. 409 ante otra ejecución incompatible, UUID terminal o día no disponible. Tras perder la respuesta, consultar progreso antes de generar otro UUID. |
| GET `/workout-sessions/:sid` | 200 con resumen, series registradas ordenadas por ejercicio y número y, desde el bloque 5, notas propias de esa ejecución. Permite reconciliar estados. |
| POST `/workout-sessions/:sid/finish` | `{expectedVersion, confirmPartial}`. 200 al cerrar o repetir un cierre confirmado. Si no está completa, exigir `confirmPartial: true`, incluso si solo tiene notas. Sin datos devolver 409 `EMPTY_SESSION` y ofrecer descarte. |
| POST `/workout-sessions/:sid/discard` | `{expectedVersion, confirmDiscard: true}`. Solo sin series ni notas. 200 con resumen terminal en primer descarte y repetición. 409 si tiene contenido o ya finalizó. No habilita eliminación masiva. |
| GET `/workouts/:id/progress` | Conservar `latestSession`, `activeSession`, `sessions` y campos actuales. Recuperar por estado incluso al 100 % y sin series. Descartadas fuera del listado normal. `activeSession` puede indicar una ejecución congelada con `canWrite=false`. |
| GET `/plans/:id/progress` | Conservar `currentCycle`, `nextDay`, `nextWorkout`, `activeSession`, `completedDays` y `progress`. Documentar que estos dos últimos representan avance en el ciclo actual. Añadir `advancedDays`, `lastAdvancedAt` y resumen por día con cumplimiento real. Mantener `lastCompletedAt` para el último hito de cumplimiento completo conocido, sin usarlo como cursor ni inventar un cierre histórico. |
| POST `/workout-exercises/:id/sets` | Mantener cuerpo con `session_uuid`, `set_number`, RPE obligatorio 1–10 y métricas permitidas por los ocho tracking actuales. Buscar por propietario y UUID y cotejar entrenamiento y ejercicio. 201 conserva `message` y `exerciseHistory` y añade resumen y versión. Sin extras en 2B/2C. Duplicado 409. |
| DELETE `/exercise-history/:id` | Conservar 204 sin cuerpo y la autorización por propietario de TF-056. Incrementar versión y recalcular al leer sin alterar avances confirmados. No descartar una ejecución al borrar la última serie. |
| GET `/workout-exercises/:id/history` y `/exercises/:id/history` | Conservar formato y UUID de los registros propios. No incluir notas en arrays de series ni en el catálogo. |
| PATCH `/plans/:id/status` y DELETE `/plans/:id` | Preservar contratos, adaptar transiciones y borrado transaccional de dependencias. |

**Resumen de sesión.** Incluir `workoutSessionId`, `sessionUuid`, `workoutId`, `cycleNumber`, `dayNumber`, `status`, `version`, `canWrite`, `startedAt`, `finishedAt`, `discardedAt`, `firstPerformedAt`, `lastPerformedAt`, `totalExercises`, `completedExercises` (IDs), `pendingExercises` (IDs), `registeredSetCount`, `pendingPlannedSets`, `progress`, `isCompleted`, `isFinished`, `advanced` y `advanceReason`. Fechas en ISO 8601 o null cuando no existan. Incluir `registeredSets` en la lectura completa y en el progreso compatible. Cierre y descarte devuelven `{session, planProgress}` con el siguiente día confirmado. No duplicar historiales completos en las respuestas de mutación.

**Errores.** 400 para formato, tracking o validación inválidos. 401 para autenticación ausente o inválida. 403 para CSRF o permiso denegado. 404 para recursos ajenos. 409 con `{code,message}` para `ACTIVE_SESSION_EXISTS`, `SESSION_UUID_CONFLICT`, `SESSION_CLOSED`, `SESSION_VERSION_CONFLICT`, `DAY_MISMATCH`, `PLAN_NOT_ACTIVE`, `PARTIAL_CONFIRMATION_REQUIRED`, `EMPTY_SESSION`, `SESSION_NOT_EMPTY` o `SET_ALREADY_EXISTS`. Diferenciar el conflicto de identidad de TF-016. Solo incluir resumen propio en conflictos recuperables tras autorizar. Mantener errores ya publicados y añadir códigos de forma compatible. 500 controlado sin trazas, SQL ni texto de notas.

**Compatibilidad de clientes.** Mantener los nombres públicos `session_uuid` en series y `sessionUuid` en progreso. Se descarta el inicio implícito. El cliente anterior supone avance al 100 % y no confirma cierres. Requiere actualización coordinada y renovación de pestañas antiguas antes de habilitar escrituras.

**Fechas.** `startedAt` siempre presente. Sin series, `firstPerformedAt` y `lastPerformedAt` son null. Sin avance, `lastAdvancedAt` del plan es null. Documentar la nulabilidad en OpenAPI en 2B.

**Reserva para bloques posteriores, sin implementación en 2B/2C.** GET `/plans/:id/sessions` con cursor opaco, límite 1–100 (20 por defecto) y `{items,nextCursor}` para historial propio. PATCH `/exercise-history/:id` para métricas y RPE con validación del registro resultante. PUT y DELETE `/workout-sessions/:sid/exercises/:workoutExerciseId/note` con texto validado para PUT (201/200) y 204 para DELETE. Versión requerida para correcciones nuevas mediante precondición documentada antes del bloque correspondiente. Incluir referencias anteriores agrupadas por entrenamiento en el bloque 6. No crear rutas para sustituciones o estadísticas avanzadas.

#### 2A.5. Limpieza opcional de pruebas y migración propuesta

**Alcance original de 2A.** Solo diseño. La implementación de 2B mantiene pendiente cualquier intervención sobre datos. Se prescinde de reconstruir sesiones, inferir avances o comparar el progreso de planes destinados a eliminación. No se ha comprobado el contenido de PostgreSQL. Si aparece actividad real, dudosa o que deba conservarse, detener el proceso y diseñar una migración conservadora con reconciliación de progreso. Esta excepción no se traslada a futuros clientes.

1. **Autorización previa.** Presentar a Erik por separado el procedimiento exacto con destino inequívoco sin secretos, comandos, SQL, recuentos esperados, controles de parada y restauración. Diferenciar permisos de inspección, ensayo, limpieza y migración. Verificar entorno de desarrollo permitido, TLS, guardas de CLI, versión de esquema, FK, triggers y dependencias externas. Cualquier discrepancia bloquea el cambio.
2. **Ensayo y respaldo.** Ensayar primero con datos sintéticos en PostgreSQL aislado. Para el eventual corte autorizado, detener escritores, obtener una copia protegida y verificar su restauración aislada antes de borrar. Registrar recuentos de las cuatro tablas y comprobar la integridad de las tablas protegidas mediante comparación interna sin exportar credenciales a informes.
3. **Limpieza puntual de desarrollo.** Fuera de las migraciones, en una transacción con acceso exclusivo a las tablas afectadas, repetir las comprobaciones y eliminar solo las filas deportivas en orden hijo → padre, `exercise_history → workout_exercises → workouts → training_plans`. Sin CASCADE ni reinicio de secuencias. Verificar filas afectadas, cuatro recuentos finales a cero y conservación íntegra de `users` (administrador y todas las cuentas de prueba), `user_sessions`, `exercises` y `SequelizeMeta`. Ante diferencias revertir antes de confirmar. Mantener el servicio detenido.
4. **Esquema versionado.** Conservar intactas las migraciones compartidas. En una nueva migración Sequelize transaccional, bloquear y exigir las cuatro tablas vacías antes del DDL. Abortar ante cualquier fila. Crear las claves de soporte, `workout_sessions`, vínculos obligatorios, restricciones e índices de 2A.2. Reservar notas para el bloque 5. Sin limpieza en up/down ni sincronización forzada. Verificar esquema, nuevas entradas de la CLI en `SequelizeMeta`, datos protegidos y compatibilidad de las versiones de API y cliente antes de reabrir.
5. **Recuperación.** Un fallo de DDL revierte su transacción, pero la limpieza ya confirmada requiere restaurar la copia para recuperar registros. Verificar también el estado de la CLI. Ensayar down solo con tablas vacías y restaurar el esquema anterior, incluida la columna UUID y su unicidad. Si ya hay actividad nueva, congelar escrituras y reconciliarla antes de cualquier reversión. No sobrescribirla con una copia antigua.

**Alpha privada.** Proponer una base independiente inicialmente vacía, con acceso, guardas y copias propios. Aplicar desde cero la cadena versionada validada, cargar el catálogo mediante el seed aprobado y provisionar el administrador de forma segura. No copiar cuentas, sesiones ni planes de desarrollo. No aplicar la limpieza de pruebas en Alpha. Confirmar destino y autorización de despliegue por separado.

#### 2A.6. Secuencia propuesta

**2B · Persistencia, dominio y API.** Implementación y pruebas locales en el apartado 2B. La salida requiere confirmar integridad, reintentos, concurrencia y conservación de las tablas protegidas en PostgreSQL aislado. La aprobación del diseño no autoriza ejecutar migraciones en desarrollo.

**2C · Integración React.** Tras aceptar 2B, añadir tipos y servicio de sesiones sobre `api`, sin tocar `authApi`, interceptores, cookies ni almacenamiento. Adaptar Workout, WorkoutProgress, ExerciseCard, SetForm, Plan y WorkoutCard. Extraer diálogo accesible de confirmación, mantener el foco y mostrar avance y cumplimiento por separado. Inicio persistente y recuperación tras recarga incluso al 100 %. Guardas síncronas, indicadores de TF-067 y descarte de respuestas de otra vista, identidad o versión anterior. Si falta confirmación de una escritura, consultar la ejecución antes de ofrecer repetirla. Actualizar WORK-03 y LOAD-09 cuando el botón cambie de regla. Validar en conjunto sin anticipar extras, comentarios, sustituciones o motivación. Salida: recorrido completo comprobado, incluyendo cancelación y recuperación ante conflictos, con autorización separada para integración o despliegue.

#### 2A.7. Plan de pruebas y criterios de salida

| Área | Evidencia exigida en los bloques posteriores |
|---|---|
| Dominio | 0 %, parcial, 100 % abierto, huecos, números repetidos, extras simuladas que no completan huecos, serie con 0 % por ejercicios, cero series, notas simuladas, ciclos de tres y cuatro días y correcciones sin movimiento del cursor. |
| Integridad SQL | PostgreSQL aislado. Comprobar SQLSTATE y nombre real: 23503 en las FK de plan, entrenamiento y detalle, 23505 en identidad, ejecución activa, avance y posición duplicados, 23514 en estado y fechas, 23502 en obligatorios y columna exacta. Incluir UUID iguales de dos propietarios y ejercicio de entrenamiento distinto dentro del mismo propietario. |
| Migración | Instalación limpia y actualización desde las ocho migraciones con datos sintéticos. Probar rechazo con filas, limpieza separada, conservación de administrador, cuentas, sesiones y catálogo, fallo intermedio, restauración y ciclo up/down/up vacío. Comparar ambos esquemas finales. |
| API y seguridad | Node Test y Supertest por ruta con A, B y admin. Casos propios y ajenos, UUID inválido, inyección de campos protegidos, sesión revocada, CSRF ausente o incorrecto, identidad esperada válida/ausente/distinta, versión caducada y errores sin filtraciones. Verificar cuerpo, código y ausencia de efectos laterales. |
| Concurrencia | Dos conexiones y barreras deterministas para inicio simultáneo con UUID iguales y distintos, cierre doble, último día de ciclo, cierre contra alta, borrado, pausa o descarte, reintento tras pérdida de respuesta y fallo entre mutaciones. Comprobar una sola decisión de avance y fecha terminal estable, rollback íntegro y ausencia de huérfanos. |
| React y regresión | Inicio y recarga sin series, confirmación parcial y cancelación, sesión completa aún abierta, descarte, estado del plan siguiente, foco, móvil, escritorio, ambos temas, respuesta tardía y conflicto entre pestañas. Mantener WORK y LOAD con aserciones adaptadas solo a decisiones aprobadas. Revalidar backend, Swagger, integración deportiva, autenticación real con entorno autorizado, lint, tipos y build. |

**Pendientes.** Validar el corte coordinado, la recuperación y los índices en PostgreSQL. Aprobar por separado el límite futuro de notas y la política de extras. La intervención en desarrollo depende de evidencia previa, autorización de destino y recuperación ensayada.

### TF-023 · Bloque 2B · Persistencia, dominio y API · 14/12/2026

**Implementación local.** Erik aprobó 2A con inicio explícito obligatorio. El bloque 2B implementa el modelo y los contratos de 2A.1–2A.4 para sesiones y series planificadas. La migración `backend/migrations/20261214120000-create-workout-sessions.cjs` se ha aplicado únicamente en PostgreSQL desechable. Declara las claves compuestas, índices parciales y el trigger de transición, exige tablas deportivas vacías en ambos sentidos y reemplaza la copia del UUID en series. Las ocho migraciones compartidas se conservan. La API sigue exponiendo `session_uuid` desde la asociación. El UUID del cliente identifica un intento dentro del propietario. El ID interno identifica la ejecución en rutas y FK. Ninguno identifica una sesión de autenticación.

- `WorkoutSession`, el dominio, el controlador y los validadores nuevos usan TypeScript. El servicio JavaScript coordina las asociaciones Sequelize existentes. Cada escritura deportiva toma primero el usuario y el plan. El inicio y el cierre revalidan el día. El estado terminal y el avance se guardan juntos. La protección SQL impide cambiar la decisión terminal y exige incrementar la versión en cada actualización. La API valida pertenencia, contenido y confirmación. Las lecturas de progreso usan una instantánea repetible.
- POST `/api/workouts/:id/sessions` requiere `session_uuid`. GET `/api/workout-sessions/:workoutSessionId` devuelve detalle propio. POST sobre ese recurso con sufijos `/finish` y `/discard` exige `expectedVersion` como cadena decimal positiva de bigint y el booleano correspondiente. `confirmPartial` puede ser falso al 100 %. `confirmDiscard` debe ser verdadero. Repetir el mismo destino terminal devuelve el estado actual sin incrementar versión. Un plan incompleto al iniciar produce 409 `INVALID_PLAN`.
- Registrar series requiere ejecución propia abierta y plan activo. Un UUID desconocido devuelve 404. Eliminar una serie propia en plan activo incrementa versión sin revertir avances. Eliminar un plan elimina también sus ejecuciones dentro de la transacción. Completar o abandonar un plan con ejecución abierta devuelve 409. Pausar la conserva. El resumen por día refleja el ciclo actual. El último cumplimiento se consulta por posiciones existentes, separado del cursor de avance. Medir el coste de esa consulta con historiales grandes.
- **Compatibilidad.** Activar esquema, API y React de forma coordinada. El frontend previo a 2C carece de inicio y cierre persistentes. No habilitar escrituras con pestañas anteriores. Mantener TF-016, cookies, CSRF, cabecera opcional de identidad y aislamiento para admin. Las notas siguen reservadas al bloque 5 como prioridad alta. No hay extras ni edición histórica nueva. Resiliencia de red, timeout e idempotencia y motivación contextual siguen pendientes en tarjetas independientes antes de Alpha 0.1.

#### 2B.1. Evidencia de integración aislada · 14/12/2026

Desde `backend/`, sin cargar el .env real, con URL ficticia local sin servicio, `npm test` dio **113/113** (96 anteriores y 17 nuevas). `node --test tests/swagger.test.js` dio **6/6**, ya incluidas. `npm run typecheck`, comprobación sintáctica de los archivos de integración y `git diff --check` correctos. Las simulaciones de Sequelize verifican rutas, identidad, CSRF, revocación, inicio, recuperación, repetición de cierre parcial y guardas de migración. El dominio cubre huecos, ciclos de tres y cuatro días, cierres, versiones y descarte. Las 18 E2E simuladas pertenecen al bloque 1.

**Resultado del ensayo autorizado.** 175/175 pruebas del repositorio superadas en tres ejecuciones independientes (113 ordinarias, 3 de sesiones y 59 deportivas). Swagger está incluido en las ordinarias. Se repitieron TypeScript y Swagger por separado. Sin fallos funcionales detectados y sin cambios de código ni de pruebas en esta validación.

- PostgreSQL 18.6 en Docker Desktop Linux, con imagen local existente, puerto aleatorio solo en 127.0.0.1, almacenamiento temporal en memoria y credenciales ficticias de proceso. Se verificaron destino, usuario, nombre aleatorio y marca de base antes de migrar. No se consultó Neon ni se comprobó la versión exacta de su instancia. Docker sigue siendo opcional.
- Las nueve migraciones se ejecutaron directamente con la interfaz Sequelize sobre esquema vacío. La novena superó up/down/up, incluida la recuperación de la columna anterior y la nueva FK obligatoria. Se cargaron 61 ejercicios. Las pruebas cubrieron rechazo del down con datos, FK, aislamiento de admin, cierre parcial y completo, descarte, pausa, reanudación, concurrencia, versión, rollback inducido y conservación del avance tras eliminar una serie.
- Las 59 pruebas deportivas, incluidos subtests, verificaron también CSRF, propiedad, UUID compartido entre propietarios, altas simultáneas, duplicados, borrado y rollback de plan. La concurrencia probada no agota todos los órdenes de ejecución de 2A.7.
- **Comprobaciones puntuales fuera del recuento**, ejecutadas en memoria sin añadir archivos. Se recorrieron ciclos completos de tres y cuatro días hasta ciclo 2, día 1. Dos inicios con el mismo UUID devolvieron 201 y 200 para la misma ejecución. Los cierres simultáneos coincidieron. Se verificaron 12 rechazos por SQLSTATE y restricción o columna, incluidos 23503 (cuatro FK compuestas), 23505 (UUID, abierta, avance y posición), 23514 (estado, fechas y transición) y 23502 (session_uuid). Al terminar quedaron cero usuarios, planes, ejecuciones y series, con los 61 ejercicios intactos.
- Se comprobó la identidad del contenedor antes de detenerlo y su desaparición posterior. El almacenamiento temporal se retiró con él. La imagen preexistente conservó su ID. Sin intervención en desarrollo ni producción. No se ensayaron la CLI con SequelizeMeta, la restauración de copias ni el procedimiento 2B.2.

**Reproducción del ensayo.** No ejecutar el comando general de integración contra desarrollo. Para repetirlo, aprovisionar en un clúster local desechable una base nueva sin tablas llamada `tf023_<32 hex minúsculas aleatorias>` con comentario de base `disposable:<nombre completo>`. Usar entorno de proceso aislado, `NODE_ENV=test`, `TF023_DISPOSABLE` igual al nombre, `DOTENV_CONFIG_PATH` apuntando a un archivo inexistente, secreto JWT efímero de pruebas y `DATABASE_URL` exclusiva de ese destino en 127.0.0.1 sin parámetros. El verificador contrasta nombre, host y marca interna antes de escribir. No reutilizar credenciales reales.

1. Desde backend ejecutar `node --test tests/workout-session.postgres.js` solo en ese entorno. Aplica las migraciones por interfaz Sequelize en orden, comprueba down/up vacío y carga catálogo de ensayo. Prueba conflictos de FK, aislamiento, pausa, avance, competición entre escrituras y rollback inducido. Al fallar el montaje descartar el entorno y repetir en uno nuevo. Este ensayo directo no verifica el registro de la CLI en SequelizeMeta.
2. Tras éxito y con las mismas guardas, ejecutar `node --test --test-concurrency=1 tests/integration/sports.integration.js tests/integration/sports-concurrency.integration.js`. Las pruebas de TF-056 ahora abren la ejecución del día 1 antes de registrar series. Comprobar los casos de 2A.7 pendientes, la migración por CLI y la recuperación del respaldo en un destino expresamente aprobado antes del corte. No desactivar las guardas de desarrollo de la CLI.

#### 2B.2. Procedimiento de desarrollo pendiente de autorización expresa

**No ejecutado.** Aplicable una sola vez a los datos deportivos de prueba confirmados por Erik. No usar en Alpha ni producción. Requiere herramientas PostgreSQL, un servicio local de conexión protegido `tf023_dev` con TLS verify-full para el destino aprobado y otro `tf023_restore` para una base vacía aislada. Son nombres propuestos. No registrar secretos. Comprobar previamente que CLI y servicio apuntan al mismo desarrollo permitido. Detener todos los escritores y mantenerlos detenidos hasta el final.

1. En backend revisar `npm run db:status` (previsión de ocho aplicadas y pendientes la novena y la décima, detenerse si difiere). Con `psql -X -v ON_ERROR_STOP=1 "service=tf023_dev"` verificar destino y esquema. Registrar solo recuentos y nombres de migración. Revisar todas las FK entrantes y triggers de usuario. Parar ante extensiones del esquema, actividad no confirmada de prueba, destino incierto o recuentos sin aprobar. Presentar los cuatro recuentos a Erik antes de autorizar su eliminación.

```sql
SELECT current_database(), current_schema(), inet_server_addr();
SELECT name FROM public."SequelizeMeta" ORDER BY name;
SELECT conrelid::regclass, confrelid::regclass, pg_get_constraintdef(oid)
FROM pg_constraint WHERE contype='f' AND confrelid IN
 ('public.training_plans'::regclass,'public.workouts'::regclass,
  'public.workout_exercises'::regclass,'public.exercise_history'::regclass);
SELECT tgrelid::regclass, tgname FROM pg_trigger WHERE NOT tgisinternal;
SELECT (SELECT count(*) FROM public.exercise_history) AS series,
       (SELECT count(*) FROM public.workout_exercises) AS ejercicios,
       (SELECT count(*) FROM public.workouts) AS dias,
       (SELECT count(*) FROM public.training_plans) AS planes,
       (SELECT count(*) FROM public.users) AS cuentas,
       (SELECT count(*) FROM public.users WHERE role='admin') AS administradores,
       (SELECT count(*) FROM public.user_sessions) AS sesiones_auth,
       (SELECT count(*) FROM public.exercises) AS catalogo;
```

2. Desde Git Bash definir `BACKUP` como ruta nueva protegida fuera del repositorio. Exigir éxito de cada comando. No sobrescribir copias. Restaurar únicamente en el destino vacío verificado y aislado. Repetir inventario y comparar con origen. Proteger y retirar la copia de ensayo según el plazo autorizado.

```bash
test -n "$BACKUP" && test ! -e "$BACKUP" &&
pg_dump --format=custom --file="$BACKUP" --dbname="service=tf023_dev" &&
pg_restore --list "$BACKUP" >/dev/null &&
pg_restore --exit-on-error --single-transaction --no-owner --no-acl --dbname="service=tf023_restore" "$BACKUP"
```

3. Solo tras validar la restauración y autorizar los recuentos, en una sesión interactiva nueva de psql de desarrollo con ON_ERROR_STOP ejecutar el siguiente bloque. Introducir exclusivamente los enteros aprobados. No imprimir filas de las tablas protegidas. Un error obliga a ROLLBACK y revisión.

```sql
\prompt 'Series aprobadas ' n_series
\prompt 'Ejercicios programados aprobados ' n_ejercicios
\prompt 'Entrenamientos aprobados ' n_dias
\prompt 'Planes aprobados ' n_planes
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public, pg_catalog;
LOCK TABLE users, user_sessions, exercises, "SequelizeMeta" IN SHARE MODE;
LOCK TABLE training_plans, workouts, workout_exercises, exercise_history IN ACCESS EXCLUSIVE MODE;
SELECT 1 / ((current_database()='trainflow'
 AND (SELECT count(*) FROM "SequelizeMeta")=8
 AND (SELECT count(*) FROM exercise_history)=:'n_series'::bigint
 AND (SELECT count(*) FROM workout_exercises)=:'n_ejercicios'::bigint
 AND (SELECT count(*) FROM workouts)=:'n_dias'::bigint
 AND (SELECT count(*) FROM training_plans)=:'n_planes'::bigint)::int);
DELETE FROM exercise_history;
DELETE FROM workout_exercises;
DELETE FROM workouts;
DELETE FROM training_plans;
SELECT 1 / ((NOT EXISTS (SELECT FROM exercise_history)
 AND NOT EXISTS (SELECT FROM workout_exercises)
 AND NOT EXISTS (SELECT FROM workouts)
 AND NOT EXISTS (SELECT FROM training_plans))::int);
```

4. Comparar cada DELETE con lo aprobado y repetir inventario dentro de la transacción. Confirmar que no hay cascadas ni triggers inesperados y que las tablas protegidas permanecen intactas. Si hay dudas ejecutar `ROLLBACK;`. Solo con todas las condiciones satisfechas y permiso de confirmación ejecutar `COMMIT;`. La limpieza no forma parte del up/down.
5. Con autorización de migración ejecutar desde backend `npm run db:status && npm run db:migrate && npm run db:status`. Exigir diez aplicadas, cero pendientes. Repetir inventario, verificar que solo se añadieron la novena y décima entradas, comprobar `\d+ public.exercise_session_notes`, `\d+ public.workout_sessions`, `\d+ public.exercise_history`, restricciones, índices y trigger. Verificar cuentas, roles, sesiones de autenticación y catálogo contra la copia mediante comparación interna sin revelar filas. No reabrir el cliente antiguo.
6. Si falla el DDL comprobar transacción y metadatos antes de actuar. Comprobar primero si consta aplicada la décima. Con las tablas deportivas vacías y permiso específico por paso, revertir la última aplicada, primero la décima si existe y después la novena, comprobando el estado entre pasos mediante `npm run db:rollback && npm run db:status`. El down no recupera datos. Para recuperar la situación previa usar la copia restaurada y verificada en destino nuevo, restituir permisos y validar antes de autorizar el cambio de conexión y la versión previa. Si existen nuevas escrituras, detener y reconciliar antes de revertir.

**Aprobación.** Erik aprobó 2B tras el ensayo de PostgreSQL aislado y autorizó exclusivamente 2C. Siguen sin autorizarse el procedimiento 2B.2 y la integración Git.

### TF-023 · Bloque 2C · Integración React · 14/12/2026

**Implementado localmente.** El nuevo servicio TypeScript `workout-session.service.ts` usa el cliente `api` de TF-016. `Workout` separa la vista por usuario y entrenamiento. `useWorkoutExecution` coordina inicio explícito, registro, consulta y cierre. El UUID del intento se conserva ante una respuesta perdida. La recarga recupera la ejecución por estado incluso sin series o al 100 %. Una ejecución pausada se puede consultar y queda bloqueada para escrituras. No se modificaron backend, autenticación, Axios ni dependencias.

- **Cumplimiento y avance.** La barra persistente de `WorkoutProgress` mantiene la acción de finalizar debajo del Header. En móvil se apila y en escritorio comparte fila. El 100 % sigue abierto hasta la acción expresa. `FinishWorkoutDialog.tsx` usa diálogo modal nativo, foco inicial en continuar, cancelación por Escape y retorno del foco. Muestra cumplimiento real, número de series y nombres pendientes. Con series permite confirmar el cierre parcial incluso al 0 %. Sin series ofrece descarte confirmado y mantiene el día pendiente. La futura excepción para notas corresponde al bloque 5.
- **Datos y concurrencia.** `ExerciseCard` y `SetForm` consumen las series del resumen del servidor. Se obtiene la primera posición planificada libre. Cada formulario mantiene sus valores y su guarda de envío. Puede haber guardados independientes, pero el cierre requiere que todos hayan terminado. Se valida la identidad de la ejecución y se descartan respuestas de vistas abandonadas y versiones inferiores. La versión decimal del servidor se envía como `expectedVersion` en cierre y descarte. Ante `SESSION_VERSION_CONFLICT` se actualiza el detalle y el usuario vuelve a decidir.
- **Resultado incierto.** Consultar el progreso tras perder el inicio o el detalle por ID tras perder un guardado, cierre o descarte. No repetir automáticamente escrituras. Si falla la comprobación, bloquear nuevas escrituras y ofrecer «Consultar estado». Si se confirma el estado terminal, volver al plan. Esta reconciliación local no sustituye la futura estrategia transversal de timeout e idempotencia. Una lectura no garantiza que una operación todavía en tránsito haya terminado.
- **Plan.** `Plan` consume una sola vez el avance devuelto por el cierre si coincide el plan activo. Ante error posterior solo reintenta consultas. `WorkoutCard` diferencia pendiente, en curso, 100 % pendiente de finalizar, cierre parcial con porcentaje y cumplimiento completo. El avance del ciclo se muestra por días avanzados. Las consultas de montaje evitan peticiones duplicadas al descartarse un efecto antes de iniciarlo.

#### 2C.1. Evidencias y límites

- Chrome instalado, Playwright con API simulada y un trabajador. `npm run test:e2e -- e2e/workout.spec.ts e2e/loading.spec.ts --reporter=list --max-failures=2` desde frontend, **33/33 en una ejecución de 51,3 s**. Incluye 15 LOAD y 18 casos WORK. WORK-03 y LOAD-09 reflejan la disponibilidad del cierre antes del 100 %. Se adaptaron las respuestas simuladas al inicio explícito y a los resúmenes versionados.
- WORK-01 a WORK-08, WORK-19 a WORK-22 y WORK-24 cubren barra a 320/360 px y escritorio, temas, teclado, recarga, pausa simulada, inicios simultáneos o perdidos, día desactualizado, cierre al 100 %, cierre parcial con y sin ejercicios completos, cancelación, descarte, fallos de lectura y escritura, versiones, respuestas invertidas y tras navegación, operaciones pendientes, doble cierre y cambio de ciclo. Algunos identificadores tienen variantes. No se suman ejecuciones parciales previas.
- ESLint, TypeScript frontend, comprobación estricta de los tres archivos E2E y `git diff --check` correctos. Para E2E se resolvió la ausencia local de tipos Node indicando `--typeRoots ../backend/node_modules/@types --types node` con el compilador del frontend, sin instalar dependencias. Compilación Vite 8.4.1 correcta mediante su API con `envDir: false` y URL de prueba `/api`. El puerto 5173 ya estaba ocupado por el frontend de esta rama. Se comprobó el módulo servido y se reutilizó el servidor sin detenerlo.
- Las pruebas de navegador simulan la API. No se ejecutaron autenticación real ni el recorrido completo React → Express → PostgreSQL en 2C. Los 175/175 y las 12 comprobaciones SQL corresponden al bloque 2B aprobado. Para futuras pruebas reales usar exclusivamente un entorno nuevo desechable y verificado según 2B.1. Sin acceso a Neon. Pendientes la revisión visual personal, otros navegadores y lectores de pantalla, y condiciones de carrera adicionales.

**Continuidad.** Erik validó técnicamente 2C. Sigue pendiente el recorrido integrado real de React, Express y PostgreSQL.

### TF-023 · Bloque 3 · Series adicionales · 14/12/2026

**Trabajo de Erik.** Implementó manualmente la regla de diez adicionales en el dominio, servicio y controlador de entrenamiento, además del formulario y estilos en SetForm. El botón «Añadir serie» aparece tras completar la prescripción. Las filas Extra y el contador independiente distinguen el volumen adicional. Se conserva el RPE obligatorio. Solo las posiciones planificadas determinan el porcentaje, aunque todas cuentan para el cierre.

**Cierre de Codex.** Se comprobó la primera posición libre también para las planificadas bajo los bloqueos existentes. El servicio conserva propietario, transacción, unicidad y versión. Swagger documenta 400 EXTRA_SET_LIMIT_REACHED y 409 PLANNED_SETS_INCOMPLETE, INVALID_EXTRA_SET_NUMBER y SET_ALREADY_EXISTS. El formulario mantiene la posición adicional elegida. Tras un conflicto se consulta la ejecución, se informa del duplicado y se conservan los valores para una apertura expresa. No se convierte automáticamente un envío en la siguiente serie. Sin dependencias ni migraciones nuevas.

**Validación específica, 55/55 en cuatro ejecuciones independientes.**

- 20/20 de sesiones y Swagger (13 y 7 respectivamente). TypeScript backend correcto.
- PostgreSQL 18.6 temporal en Docker con las guardas de 2B.1, nueve migraciones existentes y catálogo de ensayo. 4/4 en workout-session.postgres.js y 11/11 de integración deportiva seleccionada, incluidos subtests. Probados primera y décima adicionales, rechazo de la undécima, huecos planificados y adicionales preparados mediante la ruta existente, duplicados concurrentes, RPE, pausa, cierre, versión y porcentaje. Contenedor eliminado y retirada verificada.
- Chrome con API simulada, 20/20 en 37,5 s. WORK-03, 05, 06, 09, 10, 11, 19, 20, 21 y LOAD-09/10, incluidas variantes. Recarga, diez extras, cierre, cancelación sin HTTP, error con valores conservados, conflicto de otra pestaña simulado y los ocho tipos de registro. ESLint, TypeScript frontend y E2E estricto, build Vite sin cargar .env y git diff --check correctos.

**Límites y continuidad.** La concurrencia real se probó en la API aislada. El recorrido completo desde React con PostgreSQL y la regresión integral siguen para el bloque 7. Pendientes CLI y SequelizeMeta, respaldo y limpieza y migración controladas de Neon, motivación contextual, resiliencia de red e idempotencia y despliegue Alpha privado. Erik aprobó el bloque 3 tras las 55/55 pruebas específicas.

### TF-023 · Bloque 4 · Edición y eliminación de series · 14/12/2026

**Implementación local autorizada.** Aplica a posiciones planificadas y adicionales. El controlador y servicio comparten la comprobación de propiedad y la transacción para corregir series. Bloqueos por usuario, plan, entrenamiento, ejecución, ejercicio programado y registro. Se mantienen los controles de TF-016, CSRF, identidad esperada y aislamiento incluso para administradores. Sin cambios de esquema ni dependencias.

- PATCH `/api/exercise-history/:id?expectedVersion=…` exige versión decimal positiva y plan y ejecución activos. Cuerpo parcial no vacío con números compatibles con el tipo de registro y/o RPE. Se valida el resultado conservando los valores omitidos. Se rechazan identificadores, propiedad, número, ejecución, campos ajenos, nulos y precisión incompatible. Devuelve 200 con serie y resumen. Una edición sin cambios no aumenta la versión.
- DELETE sobre la misma ruta mantiene el 204 sin cuerpo y su permiso histórico anterior en plan activo. La versión es opcional por compatibilidad y React siempre la envía. Cada cambio efectivo incrementa la versión una vez. Los huecos se recuperan sin renumerar. Se recalcula el cumplimiento al consultar sin deshacer avances ni reabrir sesiones terminales.
- En la ejecución abierta se ofrecen Pencil y Trash2. Diálogo nativo independiente, cancelación, confirmación de borrado, foco, indicadores, bloqueo de operaciones incompatibles y conservación del borrador. El alta mantiene los minutos y la edición usa segundos explícitos para preservar la precisión almacenada. Ante versión obsoleta se muestran los valores actuales antes de otra confirmación. Tras DELETE o una respuesta incierta se consulta la ejecución. Si falla la lectura se ofrece repetir solo la consulta.

**Validación específica.** 61/61 en cuatro ejecuciones, sin sumar repeticiones de desarrollo.

| Ejecución | Resultado |
|---|---|
| Sesiones y Swagger | 21/21, incluidas 8 de Swagger |
| PostgreSQL desechable, workout-session.postgres.js | 5/5, incluidas correcciones, concurrencia, aislamiento, pausa y avance terminal |
| Integración deportiva seleccionada | 11/11 con subpruebas de historial, eliminación y rollback |
| Playwright en Chrome, API simulada | 24/24 en 46,6 s. WORK-03, 05, 06, 09 a 14, 19 a 21 y LOAD-09/10, con ocho tipos de registro y respuestas perdidas |

PostgreSQL 18.6 temporal en memoria con las guardas de 2B.1. Contenedor eliminado y retirada verificada. TypeScript backend y frontend, tipos estrictos de E2E, ESLint frontend, build Vite sin cargar .env y git diff --check correctos. En el primer ensayo Vite no sirvió la importación del portal. Se separaron los formularios como hermanos y se corrigió una coma residual antes del ensayo satisfactorio.

**Continuidad.** Erik aprobó el bloque 4 y autorizó el bloque 5. No se habilitó edición histórica. El recorrido React → Express → PostgreSQL y la regresión integral siguen para el bloque 7. Siguen pendientes los requisitos de preparación de Alpha indicados en el bloque 3.

### TF-023 · Bloque 5 · Comentarios personales · 14/12/2026

**Implementación local autorizada.** Décima migración `20261214180000-create-exercise-session-notes.cjs` conforme al diseño 2A. Una nota por ejecución y ejercicio programado. Dos FK compuestas comprueban el entrenamiento común. El propietario procede de la ejecución. La asociación `sessionNotes` evita colisionar con las instrucciones `WorkoutExercise.notes`. Borrar una serie conserva la nota. El borrado transaccional del plan elimina sus notas antes que las ejecuciones. La reversión de la décima se detiene si quedan comentarios.

**Contrato.** PUT y DELETE en `/api/workout-sessions/:workoutSessionId/exercises/:workoutExerciseId/note?expectedVersion=…`. Propiedad, identidad esperada de TF-016, cookies y CSRF. Solo ejecución y plan activos. Bloqueos en orden usuario, plan, entrenamiento, ejecución, ejercicio y nota. PUT admite únicamente `comment`, texto plano de 1 a 1000 puntos de código tras normalizar saltos a LF, con contenido no blanco. Devuelve la sesión (201 al crear, 200 al actualizar). Solo cambia la versión ante cambios efectivos. DELETE devuelve 204 y React consulta la versión. Los errores de cuerpo no reflejan el texto y Morgan omite esta ruta.

**Experiencia.** Mis comentarios bajo las series, contador, guardado explícito, confirmaciones, conservación del borrador y consulta ante respuestas inciertas. Los borradores en memoria bloquean la finalización y se avisa al seguir enlaces, cerrar sesión, recargar o cerrar la página o recorrer el historial cuando el navegador permite cancelar la navegación. No se garantiza recuperación tras cierre forzado, revocación ni navegación no cancelable. Las notas se incluyen en el resumen de ejecución. Historial consulta el progreso de cada día a demanda y agrupa por ejecución, sin peticiones por ejercicio. El porcentaje sigue dependiendo de las series planificadas. Una ejecución solo con notas exige cierre parcial confirmado, conserva el día y no se puede descartar.

**Evidencia específica.** 65/65 casos en ejecuciones separadas, sin sumar repeticiones.

- 22/22 de sesiones y Swagger, incluidas 9 de Swagger.
- 6/6 en PostgreSQL 18.6 temporal con las guardas de 2B.1. Contenedor eliminado y retirada verificada. Diez migraciones mediante interfaz Sequelize, reversión y reaplicación de la décima y novena en orden de dependencia. El caso de notas se amplió y repitió correctamente. Incluye autorización, CSRF, restricciones SQL, Unicode, concurrencia, pausa, cierre sin avance, nueva ejecución, conservación al borrar series y limpieza al eliminar el plan.
- 37/37 en Chrome con API simulada (WORK y LOAD-09, 11 y 12). Repetición específica 5/5 tras ampliar los avisos de navegación. ESLint frontend, TypeScript de ambos proyectos y E2E estricto, build Vite sin cargar .env y git diff --check correctos.

**Continuidad.** Pendiente de aprobación de Erik. Sin migrar desarrollo ni producción. Pendientes CLI y SequelizeMeta, recorrido integrado React → Express → PostgreSQL y regresión integral en el bloque 7. El historial reutiliza la lectura de ejecuciones del día sin paginación. Revisar volumen antes de escalar.

### TF-023 · Bloque 6 · Referencias de entrenamientos anteriores · 15/12/2026

**Implementación local autorizada.** GET `/api/workouts/:id/references` con sesión autenticada, comprobación de identidad esperada de TF-016 y respuesta privada sin caché. Un entrenamiento ajeno o inexistente devuelve 404. El historial global existente sigue disponible. El nuevo recurso permite consultar y reintentar las referencias de toda la vista independientemente del registro en curso.

**Selección.** Una sentencia SQL parametrizada obtiene el entrenamiento propio y sus ejercicios de catálogo. Considera únicamente ejecuciones finalizadas del mismo propietario en cualquier plan. Por cada ejercicio, selecciona por fecha de cierre la última ejecución con series y, por separado, la última con comentario. Desempata por UUID de ejecución y, entre comentarios de la misma ejecución, por actualización e identificador. Ordena las series por ejercicio programado y número. Clasifica las adicionales respecto de la prescripción original. El mapa omite ejercicios sin referencias y admite comentarios sin series. Sin nuevas tablas ni migraciones.

**Interfaz.** `PreviousWorkout.tsx` muestra Último entrenamiento en un desplegable nativo antes del registro actual. Expone las fechas de cierre de cada referencia, métricas disponibles, RPE y texto plano. No rellena los controles actuales. Una sola carga agrupada con indicador y reintento sustituye las lecturas por tarjeta de TF-067. Una respuesta tardía de otra vista se ignora. Las referencias permanecen estables hasta volver a abrir la vista.

**Validación específica.** 44/44 en tres suites independientes, sin contar reintentos.

- Sesiones y Swagger 23/23, incluidas 10 de Swagger.
- PostgreSQL 18.6 temporal 7/7 con las diez migraciones y guardas de 2B.1. Comprobados vacío, descarte, ejecución activa, cierres sucesivos, planes distintos, adicionales, comentario sin series, fechas independientes, identidad y aislamiento entre usuarios. Caso ampliado y repetido para verificar la selección tras el cierre de la ejecución actual. Contenedor eliminado y retirada verificada.
- Chrome con API simulada 14/14 en 37 s. WORK-01, 03, 09, 12, 13, 15, 16, 17 y 20, LOAD-07 a 10 y 13. WORK-17 verifica teclado, 320 px y una consulta para tres tarjetas incluso tras registrar dos series. Se corrigieron los datos simulados de LOAD-13 y la comprobación de la propiedad nativa value del progreso en WORK-17 antes del pase satisfactorio.
- TypeScript backend y frontend, tipos E2E estrictos, ESLint frontend, build Vite sin cargar .env y git diff --check correctos.

**Límites.** Sin mediciones de rendimiento sobre historiales comerciales. Quedan pendientes el recorrido completo React → Express → PostgreSQL y la regresión integral. Desarrollo y producción siguen sin migrar.

### Validación final de TF-023 · 15/12/2026

**Procedencia.** Codex documentó ensayos parciales por bloque, entre ellos 175/175 en 2B.1 y 44/44 en el bloque 6. Tras la interrupción, Erik y ChatGPT completaron las comprobaciones pendientes y comunicaron el balance consolidado. No se dispone de un desglose por ejecutor de cada caso. Los ensayos históricos y reintentos no se suman al balance. Esta revisión documental no ejecutó suites.

| Suite | Superadas |
|---|---:|
| Backend ordinario | 118/118 |
| Integración PostgreSQL | 89/89 |
| Sesiones deportivas | 7/7 |
| Playwright con autenticación real | 9/9 |
| Playwright WORK y LOAD con API simulada | 50/50 |
| **Acumulado en ejecuciones independientes** | **273/273** |

Erik y ChatGPT confirmaron ESLint, TypeScript de backend y frontend, build frontend y `git diff --check` correctos. Sequelize CLI aplicó diez migraciones. Se importaron y verificaron 61 ejercicios.

**Incidencias resueltas.** Se conservó la condición del interceptor `config.url === "/auth/me" && config._expectedUserId === null && !hasCsrfCookie()` para evitar renovar una sesión inexistente. Autenticación real pasó en dos ejecuciones (7 + 2). Las dos últimas pruebas pasaron tras reiniciar Express. El límite de peticiones es una causa probable, sin HTTP 429 que lo confirme. En WORK-02 se corrigió manualmente el selector ambiguo de «Último entrenamiento» mediante `filter({ has: last })` sobre el artículo del octavo ejercicio. Pasó conservando la exigencia de foco.

**Recorrido manual de Erik.** React (5273) → Express (3101) → PostgreSQL Docker (55432), con marca de seguridad en la base desechable, dos usuarios ficticios y sin operaciones contra Neon. Erik verificó registro y autenticación, generación de planes, inicio persistente, series planificadas y adicionales, edición, eliminación, comentarios y persistencia tras recargar. Comprobó cierre parcial con confirmación, cierre completo, avance entre días y avance de ciclo observado manualmente, historial y referencias anteriores. El segundo usuario no vio el historial del primero. Esta observación acredita aislamiento visual en ese recorrido.

**Respaldo manual.** Se restauró con `pg_restore` un respaldo de 51 KB creado con `pg_dump` en una segunda base desechable, sin errores. Se compararon recuentos, sin cotejar cada campo.

| Tabla | Origen | Destino |
|---|---:|---:|
| users | 2 | 2 |
| exercises | 61 | 61 |
| training_plans | 1 | 1 |
| workouts | 3 | 3 |
| workout_exercises | 29 | 29 |
| workout_sessions | 2 | 2 |
| exercise_history | 22 | 22 |
| exercise_session_notes | 1 | 1 |
| user_sessions | 14 | 14 |
| SequelizeMeta | 10 | 10 |

**Flujo implementado.** El [README](../README.md#flujo-de-la-sesión-deportiva) recoge responsabilidades y el catálogo de rutas. El diseño 2A es histórico. La API actual consulta referencias mediante `GET /api/workouts/:id/references`. La ruta paginada de sesiones por plan reservada en 2A sigue fuera del contrato implementado.

**Roadmap pendiente.** Mantener separadas la motivación contextual mediante mensajes temporales y la resiliencia de red, timeout e idempotencia. Antes de la Alpha 0.1 privada quedan la auditoría previa al despliegue y la migración controlada de Neon, con decisión expresa sobre datos existentes según 2B.2. Sustitución de ejercicios y estadísticas avanzadas siguen aplazadas.

### Motivación contextual · Propuesta histórica incorporada en TF-068

Prioridad alta antes del despliegue de la Alpha 0.1 privada. Componente reutilizable en TypeScript para mensajes variados según el evento, únicamente tras confirmación del backend al registrar series, completar ejercicios o finalizar entrenamientos. Duración aproximada de dos segundos durante las series y tres al finalizar el entrenamiento. Desaparición automática con transición suave y recuperación del estado visual habitual. Respetar ambos temas y movimiento reducido. No bloquear la interacción, acumular mensajes ni repetirlos por recargas o respuestas obsoletas. Sin sonido ni vibración por defecto, sin tablas ni peticiones HTTP adicionales. La implementación posterior forma parte de TF-068.

### Continuación y mejoras pendientes

- Mantener TF-057 (perfil, menú avanzado y fotografía opcional) en el roadmap tras priorizar TF-023. TF-061 definirá restricciones Free/Premium y modo demo.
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

## Hitos previos de TF-068

**TF-068 · 1.** Base cd79b23. Erik autorizó la implementación por bloques en esta rama. Solo PostgreSQL desechable verificado. Sin operaciones sobre Neon ni publicación. Véase docs/TRAINING_ENGINE.md.

**TF-068 · 2.** Maestro único exercises.json generado con 908 claves, 114 imágenes y 26 candidatos V1 en la primera versión, ampliados a 137 en la revisión. La migración 11 exige sincronizar después el maestro. Conservar fuentes y permisos multimedia por separado.

**TF-068 · 3.** Plantillas deterministas de fuerza e híbrido para 60/90 min. Nivel explícito para V1, experto desde cuatro días. Validaciones al final de este documento.

**TF-068 · 4.** Prescripciones por ciclo y sugerencias conservadoras basadas en series planificadas propias. Descargas 4/8/12. Cierre del programa dentro de la transacción de TF-023.

**TF-068 · 5.** React ofrece nivel y frecuencia, fase, objetivos, intervalos y aceptación opcional de carga. Mensajes temporales tras confirmación.

**TF-068 · 6.** Validación acumulada en ejecuciones separadas, 332/332 (169 ordinarias, 89 integración, 7 sesiones, 3 V1 PostgreSQL, 55 Playwright simuladas, 9 autenticación real). Imágenes condicionales sin reserva si faltan o fallan. Revisión profesional, licencias multimedia, seguridad de despliegue, Neon e integración pendientes.

**Evidencia local.** PostgreSQL temporal en 127.0.0.1:55468 identificado por marca. Once migraciones aplicadas por interfaz Sequelize, con reversión de la 11 verificada posteriormente en otra base temporal. Comparación de los 61 registros históricos con Git y de los 908 UUID antes y después de repetir el UPSERT. Chrome real a 375 × 812 verificó inicio de sesión, creación de híbrido experto de seis días, inicio, registro, recarga y ausencia de desborde horizontal en la vista comprobada. El recorrido de 36 avances utilizó API real y cierres parciales. En Playwright simulado se verificó la ficha a 360/1440 px, ambos temas, imagen válida, URL vacía o con espacios, error 404 y URL añadida. ESLint, TypeScript backend y frontend, tipos estrictos E2E y build Vite en modo test correctos. La ejecución de autenticación satisfactoria usó credenciales temporales de longitud admitida tras corregir una preparación inválida. El contenedor del ensayo se retiró y se comprobó su ausencia.

**Límites.** Resultados acumulados sin sumar reintentos. Sin validación clínica o profesional, medición física de tiempos, prueba exhaustiva de todas las combinaciones con navegador y BD, otros navegadores o verificación individual de vídeos. Sin cambios en Neon, producción ni Trello. Implementación local pendiente de revisión e integración.

**TF-068 · Revisión de catálogo y calidad.** 137 ejercicios alcanzables en 44 configuraciones (61 históricos y 76 de la ampliación). Mantener variantes por identidad y compatibilidad revisada, independientes de las imágenes y estables por programa. 771 pendientes. Pruebas específicas 76/76 en ejecuciones separadas (54 de motor, 10 de Swagger, 7 de sesiones y 5 de motor en PostgreSQL). Reversión y reaplicación de la 11 correctas sin planes. Reversión bloqueada con V1 mediante P0001. No sumar estas pruebas a los recuentos anteriores. Sin cambios en Neon.

## Cierre local de TF-068

**Estado histórico previo a la PR #37.** **16/12/2026 · Pendiente de integración.** Desarrollo funcional finalizado en `feature/TF-068-training-engine`. Falta la aprobación de Erik para cerrar la rama. Quedan pendientes commit, PR a `develop`, integración y cierre administrativo. No se autoriza migrar Neon ni desplegar.

Erik confirmó estas cinco ejecuciones independientes el 16/12/2026.

| Ejecución | Resultado | Cobertura |
|---|---:|---|
| `npm test` (backend) | 175/175 | Pruebas ordinarias |
| `workout-session.postgres.js` | 7/7 | Migraciones, registro de series, historial y cierre de sesiones |
| `engine.postgres.js` | 5/5 | Migración 11, UPSERT, periodización, aislamiento, concurrencia y planes de referencia |
| `npm run test:integration` | 89/89 | Integración con PostgreSQL desechable |
| `npm run test:e2e` | 64/64 | 9 de autenticación con backend real y 55 de interfaz con API simulada |
| **Total acumulado del 16/12** | **340/340** | **0 fallos y 0 omitidas** |

PostgreSQL desechable en Docker, identificado con `verifyDisposable`. Se usaron variables y usuarios ficticios temporales, Express en 3101 y frontend en 5273. E2E-01 falló inicialmente porque Express estaba detenido. Tras arrancarlo en el entorno aislado, pasó individualmente y dentro de la suite completa. Solo se cuenta la suite completa. Se detuvo el backend y se retiró el contenedor. No se editó `.env` ni se operó contra Neon.

Se aplicaron las 11 migraciones desde una base vacía mediante la interfaz de Sequelize. Se revirtió y reaplicó la 11. El UPSERT conservó los UUID del catálogo de 908 ejercicios, con 137 seleccionables automáticamente, incluidos los 61 históricos. Se verificaron 36 avances parciales en 12 semanas de un plan de referencia, el plan experto de fuerza de seis días y la comparación de [cinco planes](TRAINING_ENGINE.md#validación-del-16122026).

**Recuentos anteriores.** El subtotal de 165/165 corresponde a las cuatro ejecuciones de PostgreSQL, integración y E2E incluidas en el total final. Los resultados históricos de 332/332 y 76/76 se solapan con estas suites. Se conservan los recuentos anteriores de 169 pruebas ordinarias y 54 específicas del motor sin sumarlos de nuevo.

**Comprobaciones técnicas.** Pasaron el typecheck del backend y el lint, el typecheck y el build de Vite del frontend. Vite emitió una advertencia no bloqueante por el tamaño del bundle JavaScript (661,88 kB minificado y 194,81 kB con gzip). Queda pendiente evaluar la división del código (*code splitting*) para reducir la carga inicial.

**Revisión documental.** OpenAPI 3.0.3 recoge el nivel opcional, las frecuencias, las prescripciones, las sugerencias y el cierre del programa. ER v3 conserva nueve tablas y once relaciones. La migración 11 añade `exercises.legacy`, `exercises.automatic`, `training_plans.level` y `workout_exercises.schedule` y amplía los días admisibles.

**Pendiente de nomenclatura.** En `backend/tests/integration/user.integration.js`, sustituir «Conecta correctamente con Neon development» por «Conecta correctamente con PostgreSQL en el entorno de pruebas». Mantener intactas las comprobaciones. Antes de la Alpha privada siguen pendientes resiliencia de red, idempotencia, auditoría y migración controlada. Se mantienen los límites de revisión deportiva y licencias multimedia.

**TF-073 · Bloques 1 y 2 — Caracterización y extracción de configuración y validación de métricas.** Se añadió `frontend/src/components/Main/Workout/ExerciseCard/SetForm/SetFormMetrics.ts`, módulo TypeScript puro que concentra `trackingFields`, `fieldConfig`, `editConfig`, `getTrackingFields` y `readMetrics`, reutilizando `MetricName` y `SetMetrics`. `SetForm.jsx` solo sustituyó las definiciones locales por imports; no se alteraron JSX, CSS, textos, foco, guardas, doble envío, selectores, coordinación asíncrona, servicios API ni `SetCorrectionDialog`. La caracterización cubre las ocho combinaciones de `tracking_type`, campos desconocidos, RPE, vacíos, ceros, límites, `Infinity`, decimales y precisión diferenciada entre registro y edición. Pruebas puras: **7/7**; E2E simulado de `loading.spec.ts` y `workout.spec.ts`: **55/55**; typecheck frontend, lint, build y `git diff --check`: correctos. No se accedió a bases de datos ni se modificaron backend, contratos HTTP, OpenAPI o reglas deportivas. Los Bloques 1 y 2 quedan pendientes de aprobación; el Bloque 3 no se inicia.

**TF-073 · Bloques 3 y validación residual final · 17/12/2026.** Se añadió `frontend/src/components/Main/Workout/ExerciseCard/SetForm/SetFormSelectors.ts` para las proyecciones puras de series y se integró en `SetForm.jsx` sin cambiar la numeración, clasificación, JSX, estilos, textos, foco, guardas, doble envío o coordinación asíncrona. El comando reproducible `npm run test:unit` ejecuta las 11 pruebas puras; no se añadieron dependencias. Se verificaron exclusivamente los 13 casos pendientes: `auth.spec.ts` **9/9** con autenticación real y `sport-contracts.spec.ts` **4/4**. Validación definitiva sin duplicidades: unitarias frontend **11/11**, backend ordinario **353/353**, integración backend **89/89**, sesiones PostgreSQL desechable **7/7**, motor PostgreSQL desechable **5/5**, E2E simulado afectado **55/55** y E2E residual **13/13**, total **533/533**. Typecheck backend/frontend, lint frontend, build frontend y `git diff --check` fueron correctos. Docker utilizó una base local ficticia verificada con `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host local e identidad `disposable:<nombre>`; backend, preview y contenedor fueron retirados, sin acceso a Neon ni modificación de `.env`. TF-073 está técnicamente validada, pendiente de commit e integración; no está integrada.
**TF-073 · Corrección de continuidad.** TF-073 quedó integrada mediante PR #42 en el commit de merge `52e4e0e`, con **533/533 pruebas superadas**. La mención anterior de «pendiente de integración» queda supersedida por este estado.

**TF-074 · Bloque 1 — Caracterización de hooks y coordinación deportiva.** Se revisaron `frontend/src/components/Main/Workout/useWorkoutExecution.ts`, `Workout.jsx`, `frontend/e2e/workout.spec.ts` y `frontend/e2e/loading.spec.ts`. No se modificó producción, JSX, CSS, contratos HTTP, servicios deportivos, autenticación ni backend. La caracterización existente cubre el ciclo de sesión, doble envío, locks y guardas, conflictos de versión, idempotencia, reconciliación tras respuestas inciertas, descarte de respuestas obsoletas, cambios de entrenamiento, navegación, notas privadas, errores, estados de carga y limpieza de efectos. Se conservaron como garantías críticas la aceptación por entrenamiento/sesión, el orden por versión, la lectura posterior a escrituras inciertas, la no repetición de POST/DELETE, la separación de cargas de historial y entrenamiento y la limpieza de listeners. No se añadieron pruebas: la cobertura relevante ya estaba presente y añadir casos equivalentes duplicaría expectativas. Typecheck frontend, lint frontend y `git diff --check` correctos. La E2E afectada no pudo completarse: el primer caso terminó con `ERR_CONNECTION_REFUSED` en `http://localhost:5173/`; no se repitió. Candidatas futuras: Bloque 2, separar acotadamente la coordinación de carga de `Workout.jsx`; Bloque 3, extraer solo funciones puras o coordinadores pequeños de `useWorkoutExecution`, manteniendo juntas sus invariantes de lock, versión, reconciliación y navegación. Bloque 2 pendiente de aprobación.
**TF-074 · Bloque 2 — Separación de carga y presentación de Workout.** Se añadió `frontend/src/components/Main/Workout/useWorkoutData.ts` como hook local especializado para separar la coordinación de datos de `Workout.jsx`. Mantiene dos ciclos independientes: referencias históricas con su propio error/reintento y entrenamiento/progreso con `Promise.all`, `accept`, error/reintento y descarte de respuestas obsoletas mediante `ignore`. Se conservaron `queueMicrotask`, la limpieza de efectos, el montaje/desmontaje, la navegación y todo el JSX visual; `useWorkoutExecution.ts`, servicios, contratos HTTP, autenticación y backend permanecen intactos. Validación posterior: typecheck frontend, lint frontend, build frontend y `git diff --check` correctos; pruebas unitarias frontend **11/11**. La validación E2E posterior queda pendiente de ejecución manual; la validación previa aportada por Erik fue **55/55** (`loading.spec.ts` + `workout.spec.ts`) con Vite aislado en `localhost:5273`. Bloque 3 pendiente de aprobación.
**TF-074 · Bloque 3 — Refactorización acotada de `useWorkoutExecution`.** Se extrajeron únicamente las funciones puras `needsWorkoutRead` y `workoutErrorMessage` a `frontend/src/components/Main/Workout/useWorkoutExecution.utils.ts`. La primera conserva la política de reconciliación por estados HTTP/códigos; la segunda conserva el mensaje público y su fallback. El hook mantiene juntas las responsabilidades que dependen de estado, efectos u orden asíncrono: locks, doble envío, idempotencia, versiones, reconciliación, descarte de respuestas obsoletas, sesiones, notas y navegación. Se añadieron pruebas unitarias positivas y negativas; suite frontend **13/13**. Typecheck, lint, build y `git diff --check` correctos. No se modificó `useWorkoutData.ts`, JSX, CSS, servicios, contratos, backend ni autenticación. Las 55 E2E previas del Bloque 2 fueron superadas manualmente y no se repitieron; queda pendiente la ejecución E2E posterior a este bloque. Cierre integral pendiente.
**TF-074 · Ajuste final del Bloque 3.** Las dos pruebas de las funciones puras `needsWorkoutRead` y `workoutErrorMessage` se trasladaron desde `frontend/tests/set-form-metrics.test.mjs` a `frontend/tests/workout-execution-utils.test.mjs`. El script existente `npm run test:unit` descubre ambos archivos y conserva la cobertura completa sin duplicidades: **13/13**. No se modificó producción, no se ejecutó Playwright y el cierre integral queda pendiente.
**TF-074 · Validación integral y cierre técnico.** Revisión final sobre `feature/TF-074-refactor-hooks-frontend`, commit base `52e4e0e`. El diff revisado contiene únicamente archivos de TF-074 y documentación. `Workout.jsx` presenta y compone; `useWorkoutData.ts` coordina cargas independientes y reintentos; `useWorkoutExecution.ts` conserva estado, efectos, locks, versiones, reconciliación, escrituras, notas y navegación; `useWorkoutExecution.utils.ts` contiene decisiones puras de error. Las pruebas unitarias se separan entre configuración/selectores de SetForm y utilidades de ejecución.

Validación sin duplicidades: backend ordinario **353/353**; integración PostgreSQL **89/89**; sesiones PostgreSQL desechable **7/7**; motor deportivo PostgreSQL desechable **5/5**; unitarias frontend **13/13**; contratos frontend **4/4**; typecheck backend/frontend, lint frontend, build frontend y `git diff --check` correctos. Las suites E2E de carga y entrenamiento **55/55** fueron ejecutadas manualmente por Erik sobre el código definitivo y no se repitieron. La autenticación E2E **9/9** es evidencia histórica validada previamente; esta sesión no la ejecutó por ausencia de credenciales `E2E_USER_A/B` y `E2E_PASSWORD_A/B`. Total consolidado: **535/535** sin duplicidades, con la distinción anterior entre resultados actuales y evidencia histórica/manual.

La validación PostgreSQL utilizó solo Docker local desechable: tres bases con identidad y marca verificadas, migraciones en serie y catálogo ficticio. El contenedor temporal fue retirado y el puerto `55474` quedó libre. Vite existente PID `26480` permaneció operativo en `http://localhost:5273/` con HTTP 200. No se accedió a Neon ni se modificaron `.env`. TF-074 está técnicamente validada, pendiente de commit e integración; no declarar integrada hasta el merge.
**TF-074 · Validación residual de autenticación.** La ejecución actual de `auth.spec.ts` queda bloqueada antes de preparar PostgreSQL: el Vite existente en `localhost:5273` expone `VITE_API_URL=http://localhost:3001/api`, pero la configuración aislada `TF023_E2E_LOCAL=1` autoriza el backend en `localhost:3101`. La diferencia está incorporada en el bundle servido y no puede corregirse mediante variables del proceso Playwright ni modificando `.env`. No se inició Docker ni se crearon usuarios ficticios o recursos temporales. Las 9 pruebas de autenticación permanecen pendientes; no se declara todavía el total 535/535 actual. Vite PID `26480` se conserva operativo.
**TF-074 · Validación residual de autenticación — resultado definitivo de la sesión.** Se verificó Vite en `localhost:5273` con `VITE_API_URL=http://localhost:3101/api`, HTTP 200. Se preparó exclusivamente una base PostgreSQL Docker desechable con `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host local, marca `disposable:<nombre>` y las 11 migraciones aplicadas. Se registraron dos usuarios ficticios mediante la API local, ambos HTTP 201, y el backend aislado respondió en `3101`. La ejecución exclusiva de `auth.spec.ts` inició los 9 casos, pero el entorno Codex se interrumpió después de iniciar el caso 2 sin emitir recuento final; no se repitió. Backend, logs y contenedor fueron retirados; Vite no se detuvo. Las 9 pruebas permanecen pendientes de validación actual. Se conservan las 526 pruebas anteriores y no se declara todavía 535/535.

**TF-074 · Cierre técnico definitivo.** Erik confirmó `auth.spec.ts` desde Git Bash sobre el entorno aislado: **9/9 en 29,6 s**. Esta evidencia actual sustituye el estado pendiente y la evidencia histórica de autenticación de los registros anteriores. Total sin duplicidades: **535/535** (526 ya verificadas y 9 de autenticación); no se repitieron otras suites. `Workout.jsx` presenta y compone; `useWorkoutData.ts` coordina cargas y reintentos independientes; `useWorkoutExecution.ts` conserva estado, locks, versiones, reconciliación, escrituras, notas y navegación; `useWorkoutExecution.utils.ts` concentra decisiones puras de error con pruebas propias. Se retiraron únicamente el backend PID 27164, tras verificar su identidad, y el contenedor `tf074-manual-5b6fdca412854ef792ab206aef3b4b0f`. Puertos 3101 y 55476 libres; Vite en 5273 siguió respondiendo HTTP 200. Cierre técnico completado; pendiente de commit e integración.

**Alternativa de validación manual.** Reutilizar Vite en 5273 solo si sirve `VITE_API_URL=http://localhost:3101/api`. Preparar PostgreSQL Docker efímero publicado en `127.0.0.1`, establecer `NODE_ENV=test`, `TF023_DISPOSABLE` y la marca `disposable:<nombre>`, ejecutar `verifyDisposable` antes de migrar, levantar el backend local en 3101 y registrar dos usuarios ficticios. Desde `frontend/`, pasar `TF023_E2E_LOCAL=1`, `E2E_USER_A/B` y `E2E_PASSWORD_A/B` como variables del comando `npx --no-install playwright test e2e/auth.spec.ts --workers=1 --retries=0 --timeout=60000 --global-timeout=180000 --reporter=line`. Mantener los recursos hasta recibir el resultado; después retirar solo los recursos de prueba. No editar `.env` ni conectar a Neon.

## TF-075 · Bloque 1: caracterización y decisiones pendientes

**Base y alcance.** `feature/TF-075-auditoria-autenticacion`, base `ee8b75c` y PR #43. Los 535/535 son la referencia histórica de TF-074; no se repitieron. Solo pruebas y documentación. Sin cambios en producción, contratos, migraciones, dependencias, `.env` ni acceso a Neon. Sin commit ni publicación.

**H1 · PostgreSQL real desechable.** Se comprobó `verifyDisposable` antes de migrar y desde el fichero de integración; PostgreSQL en Docker ligado a loopback, nombre aleatorio, marca propia y 11 migraciones existentes aplicadas. El contenedor se retiró al terminar. En [auth.integration.js](../backend/tests/integration/auth.integration.js), el primer caso alcanza un bloqueo de fila y una barrera espera a que la segunda petición entre en su consulta con bloqueo antes de liberar la primera. Resultados: refresh/refresh **200/401**; refresh/logout **200/204** con la sucesora activa; logout/refresh **204/401** sin sucesora. La fila original quedó revocada, su access y refresh rechazados, y la sesión independiente conservó su fila activa y su acceso válido. Las sucesoras emitidas permitieron acceso y renovación. **3/3 caracterizaciones** sin fallos ni omisiones. El `204` no acredita el cierre de toda una sesión lógica; si se aprueba esa garantía, diseñar una identidad persistente de familia y serializar rotación y revocación por familia. No deducir parentesco por usuario ni revocar otras sesiones. Un cambio de esquema requiere aprobación.

**H2 · Navegador.** [auth-coordination.spec.ts](../frontend/e2e/auth-coordination.spec.ts): **3/3 en 7,1 s**, Chrome headless, API interceptada, Vite existente en 5273 verificado y preservado. El fallo local simulado de logout conserva la identidad anterior tras un cierre remoto recibido durante la transición: defecto reproducido por una aserción de caracterización. Un login exitoso conserva su identidad confirmada frente a un aviso previo; un cambio remoto desmonta la vista privada y no muestra una respuesta de plan de la cuenta anterior liberada después. Este último caso prueba el resultado en pantalla, no por sí solo todos los caminos del interceptor. La E2E real previa ya cubre renovación entre pestañas, cierre y cambio de cuenta fuera de esa carrera. Propuesta sin esquema: registrar la señal pendiente y resolverla al concluir la transición, sin auto-adoptar otra cuenta ni invalidar una confirmación más reciente; sustituir la expectativa del defecto por la de regresión cuando se corrija.

**H3–H5 · Alfa.** La demo documenta frontend y backend en hosts separados; no se encontró una topología alfa aprobada en el repositorio. Recomendación: un origen HTTPS con `/api` detrás de un proxy inverso; conservar cookies host-only y verificar que el frontend pueda leer CSRF sin exponer los tokens HttpOnly. Acordar orígenes exactos, hosting, cadena de proxies y política de IP. No activar confianza global en proxies; verificar el perímetro real y decidir si la alfa necesita cuota compartida entre réplicas. El preflight de login probado en memoria devolvió `204` para dos orígenes locales y anunció exclusivamente el configurado, con credenciales habilitadas; esto verifica la respuesta CORS, no el rechazo servidor de escrituras. Registro/login no comprueban explícitamente Origin ni usan el guard CSRF; el guard existente de refresh/logout compara cookie y cabecera sin asociarlas a la sesión. Proponer aceptación explícita de orígenes confiables en creación de sesión, con política aprobada para clientes sin Origin, y evaluar CSRF firmado ligado a la sesión como endurecimiento separado. No se reprodujo explotación ni se probó hosting real. Web Locks es necesario para mutar/renovar desde el flujo actual y BroadcastChannel para sincronizar pestañas; aprobar navegadores y comportamiento ante APIs no disponibles. El Chrome local no certifica otros navegadores.

**Validación adicional.** Guardia CSRF/parseo **8/8**; límite de registro **1/1** (cinco respuestas 400, sexta 429); dos comprobaciones de preflight de laboratorio correctas, fuera del recuento de suites. Typecheck backend, frontend y del spec E2E estricto correctos. Para repetir H2: Vite verificado en 5273 y `TF023_E2E_LOCAL=1`; desde frontend, `npx --no-install playwright test e2e/auth-coordination.spec.ts --workers=1 --retries=0 --reporter=line`. No requiere API, credenciales reales ni base de datos. Para repetir H1: tras verificar y migrar exclusivamente una base Docker desechable, desde backend ejecutar `node --test --test-name-pattern "TF-075" tests/integration/auth.integration.js` con las variables efímeras del ensayo.

**Continuidad.** Pendiente aprobación: corregir primero H2 sin cambiar el contrato; decidir si H1 exige garantía de familia y fijar condiciones operativas de H3–H5 antes de aprobar la alfa. Posponer detección de reutilización, gestión de dispositivos, retención y límite absoluto a sus propias tarjetas. TF-076 conserva resiliencia general de red. No iniciar el Bloque 2 sin aprobación.

## TF-075 · Bloque 2: consistencia de sesiones frontend

**18/12/2026 · Resultado local aprobado formalmente por Erik según las evidencias y limitaciones siguientes, sin nuevas ejecuciones.** Sustituye el estado de H2 del Bloque 1, no sus evidencias históricas. La transición bloqueaba la invalidación remota y, si el logout fallaba, no había otra confirmación ni una lectura que justificara seguir mostrando la cuenta. Se convirtió la caracterización del defecto en regresión.

**Transiciones e invariantes.** El servicio de sesión agrupa los avisos de cambio, cierre o invalidación mientras hay transición, también al esperar el Web Lock. El Provider retira el contenido privado y pasa a carga si hay identidad previa. Confirmar una identidad local o confirmar el cierre consume únicamente los avisos ya recibidos. Al liberar la guarda, incluso por error, una señal aún pendiente se tramita como cualquier aviso remoto. Sin identidad esperada se cierra localmente sin consultar otra cuenta. Con identidad previa se avanza el epoch, se oculta la vista y se consulta directamente /auth/me con la cabecera de identidad esperada, sin refresh recursivo. Una identidad coincidente permite volver a autenticado; otra identidad, 401 o 409 SESSION_IDENTITY_CHANGED cierran localmente. Otros fallos muestran el estado recuperable y mantienen el identificador esperado para el reintento. Los avisos de renovación no confirman identidad. No se publican respuestas a avisos.

**Concurrencia y revisión.** Una sola lectura remota en curso por Provider. Otro aviso invalida el resultado anterior, incluido su error, y agrupa las señales solapadas en una lectura posterior. Se descartó ignorar avisos durante el lock, invalidar siempre al terminar o lanzar una petición por aviso. Se mantienen generación, epoch, recuperación compartida y reintento único, separación api/authApi, guardas síncronas y limpieza de interceptores y canal. La revisión detectó que el aviso puede desmontar Header antes de acabar el logout; se protegieron sus actualizaciones tardías y las del Provider. Sin datos privados nuevos en almacenamiento ni canal. No se modificaron reglas deportivas, backend, contratos ni configuración de seguridad.

**Evidencia.** Unitarias frontend 13/13. Chrome headless, API simulada y Vite existente 5273: 15/15 en 33,8 s, sin reintentos (14 de coordinación y LOAD-14). Incluye cierre/cambio durante fallo, varios avisos, login confirmado, aviso entre confirmación y liberación del lock, respuesta privada tardía, error obsoleto y recuperable, identidad distinta, limpieza de efectos bajo StrictMode, canal ausente o fallido, falta de Web Locks, tres 401 con una sola renovación y un reintento por petición, foco y doble envío. Typecheck frontend y estricto del spec, lint, build Vite en modo test y git diff --check correctos. La ejecución preliminar de 12 se solapa y no se suma. Repetición desde frontend con Vite aislado verificado: `TF023_E2E_LOCAL=1 npx --no-install playwright test e2e/auth-coordination.spec.ts e2e/loading.spec.ts --grep 'TF-075|LOAD-14' --workers=1 --retries=0 --timeout=12000 --global-timeout=59000 --reporter=line`.

**Límites y decisiones para alfa.** H1 caracterizado, no corregido (decidir revocación por familia); H2 corregido y verificado con API simulada; H3 topología HTTPS y lectura CSRF pendientes; H4 proxy, IP y réplicas pendientes; H5 política de origen y vinculación CSRF pendientes; H6 atomicidad de login pendiente; H7 proyección pública y caché pendientes; H8 caducidad absoluta, reutilización, retención y diferencias temporales sin resolver; H9 degradación y segundo 401 parcialmente caracterizados, política de compatibilidad pendiente; H10 se conserva la separación de clientes, sin ciclo nuevo observado, consolidación adicional aplazada. Sin canal no hay aviso inmediato. Un aviso tardío puede desmontar la vista y perder estado local no guardado aunque se reconfirme el mismo usuario. Las lecturas sin respuesta quedan para TF-076. No se validaron backend real, cookies de despliegue ni otros navegadores en este bloque. No se inicia el siguiente bloque.

## TF-075 · Arquitectura de sesiones

**18/12/2026 · Especificación aprobada por Erik; implementación no iniciada.** D1–D4 recuperadas y D5–D6 aprobadas expresamente. Sustituye las propuestas previas en estos puntos, no los resultados de los bloques 1 y 2 ni el alcance de la aprobación local del segundo. H1 sigue reproducido, H6 pendiente de implementación. Los H1–H10 son hallazgos, no hitos.

### D1–D4 · Identidad y persistencia

- **D1.** Logout revoca toda la familia lógica, incluidas sucesoras de rotaciones concurrentes. No afecta a sesiones independientes del mismo propietario.
- **D2 · B.** `session_families` es la entidad estable de coordinación transaccional. Cada fila de `user_sessions` pertenece a una familia del mismo usuario.
- **D3.** El JWT conserva `sid` como identificador de generación, no de familia. Autorizar exige comprobar propietario, generación vigente y familia no revocada; una familia activa no rehabilita una generación invalidada.
- **D4 · M2.** Invalidar de forma controlada las sesiones preexistentes y exigir nueva autenticación sin alterar usuarios ni datos deportivos. Autorización limitada a futuras pruebas en PostgreSQL desechable verificado; nunca Neon, producción ni desarrollo compartido. No ejecutar en este bloque.

**Esquema objetivo (no aplicado).**

| Tabla | Definición y garantías |
|---|---|
| `session_families` | `id UUID PRIMARY KEY`, `user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`, `created_at TIMESTAMPTZ NOT NULL`, `revoked_at TIMESTAMPTZ NULL`, `updated_at TIMESTAMPTZ NOT NULL`. UNIQUE (id, user_id), índice de user_id y CHECK cronológico: actualización no anterior a creación y, si existe, revocación entre ambas. |
| `user_sessions` | Conservar columnas, FK directa a users e índices existentes. Añadir solo `family_id UUID NOT NULL` y `revocation_reason VARCHAR(16) NULL`. FOREIGN KEY (family_id, user_id) REFERENCES session_families(id, user_id), índice de family_id e índice único parcial sobre family_id WHERE revoked_at IS NULL. |

La unicidad limita a una generación **no revocada**, incluso si ya caducó. No garantiza por sí sola el estado de la familia. La FK compuesta impide mezclar propietarios; las asociaciones Sequelize no sustituyen esa garantía. Sin tablas adicionales, cadenas, contadores, triggers preventivos ni `consumed_at`.

### D5 · L2: elegibilidad exclusiva para cierre

Reutilizar `revoked_at` como instante de invalidación. Dos CHECK independientes:

- `CHECK ((revoked_at IS NULL) = (revocation_reason IS NULL))`.
- `CHECK (revocation_reason IS NULL OR revocation_reason IN ('rotated', 'logout', 'historical'))`.

Un CHECK no rechaza UNKNOWN. Las pruebas IS NULL producen booleanos definidos y evitan admitir una fecha sin motivo o viceversa. Rotación marca la saliente como `rotated`; cierre marca la generación no revocada como `logout`, sin reclasificar las rotadas; M2 distingue las históricas.

Exigir CSRF válido, hash reconocido y persistido, relación generación–familia–propietario válida, identidad esperada coincidente si se aporta y vigencia original al inicio de la primera comprobación autorizada en PostgreSQL. Admitir generación vigente o consumida específicamente por rotación. Una rotada solo permite solicitar el cierre de su propia familia: nunca autenticar, renovar, leer datos privados ni reactivar. Conservar los hashes necesarios durante la elegibilidad y no romper cierres ya elegibles en espera.

Fijar una sola referencia al inicio de esa consulta (por ejemplo, `statement_timestamp()`); exigir `expires_at > referencia`. El logout elegible puede terminar aunque caduque durante la espera. Refresh, en cambio, debe reevaluar la vigencia efectiva **después** de adquirir los bloqueos con tiempo actual de PostgreSQL (por ejemplo, `clock_timestamp()`), no con la hora de inicio de transacción ni una fecha JS previa al bloqueo.

### D6 · HTTP-1: POST /api/auth/logout

Conservar endpoint y compatibilidad frontend. 204 acepta el cierre local; solo ante una referencia reconocida y elegible garantiza familia persistentemente revocada o ya terminal. No todo 204 demuestra revocación persistente.

| Caso | HTTP | Persistencia | Cookies |
|---|---:|---|---|
| Normal | 204 | Revocar familia y generación vigente | Eliminar |
| Repetido autorizado | 204 | Sin cambios adicionales | Eliminar |
| Refresh ausente | 204 | Sin revocación identificable | Eliminar |
| Refresh desconocido | 204 | Sin revocación identificable | Eliminar |
| Refresh previamente caducado | 204 | Sin revocación adicional | Eliminar |
| Generación consumida elegible | 204 | Revocar familia y sucesora vigente | Eliminar |
| Familia previamente revocada | 204 | Conservar estado terminal | Eliminar |
| Identidad reconocida discrepante | 409 | Sin modificaciones | Conservar |
| CSRF inválido | 403 | Sin modificaciones | Conservar |
| Error de persistencia | 500 | Rollback cuando sea posible | Conservar |

El guard CSRF precede al servicio. Si se reconoce propietario, comparar primero la identidad esperada antes de revocar o limpiar, incluso con referencias caducadas o invalidadas. No usar identificadores del cliente como recurso alternativo de revocación. Eliminar cookies solo tras confirmar la operación correspondiente. Un refresh tardío puede reinstalarlas; sus credenciales serán inutilizables si la familia fue efectivamente revocada.

### Garantías transaccionales y transición

Identificar por hash sin tomar primero un bloqueo de generación. Serializar refresh y logout en la familia estable; mantener el mismo orden familia → generaciones, releer bajo bloqueo y verificar pertenencia, identidad y estado. Si gana refresh, invalidar la anterior antes de insertar la sucesora y permitir que logout elegible alcance esta última. Si gana logout, revocar familia y generación no revocada atómicamente e impedir nuevas sucesoras. Nunca reactivar ni extender el cierre por user_id.

**H6.** Login creará familia y generación y firmará JWT en la misma transacción. Mantener atomicidad en registro y rotación; firmar antes del commit, entregar credenciales solo tras confirmación. Ante fallo previo, revertir; ante resultado de commit desconocido, no inferir rollback ni éxito, no repetir escrituras a ciegas ni emitir o limpiar cookies. Contrastar el estado persistido antes de repetir; si no se confirma, tratar como error de persistencia. Sin ampliar TF-076.

**Compatibilidad actual.** El servicio crea generaciones sin familia y revoca sin motivo; refresh filtra vigencia antes del bloqueo de fila y logout excluye revocadas sin filtrar caducidad. El middleware comprueba la generación, no la familia. Login crea la sesión fuera de la transacción de firma. La ruta, el guard, la cabecera de identidad y la limpieza posterior al servicio son reutilizables. El esquema final no admite las escrituras antiguas: Hito I aislado, no desplegable por separado ni compatible con pruebas funcionales antiguas sobre ese esquema sin adaptación posterior.

### Hito I · Alcance aprobado, ejecución pendiente de autorización

**A · Aislamiento aprobado.** Mantener código y esquema en la rama de trabajo y probar solo en PostgreSQL desechable verificado, sin conexiones compartidas. El modelo nuevo puede leer columnas inexistentes en el esquema anterior. El backend antiguo no proporciona familia en registro, login y refresh ni motivo al revocar en refresh y logout. No debilitar restricciones para mantenerlo operativo.

**C · Transición aprobada.** Solo dentro de la migración transaccional se permite `family_id` nullable durante M2. Verificar vínculos y propiedad antes de imponer NOT NULL definitivo y confirmar. Ninguna aplicación debe operar sobre el esquema intermedio.

**D · Reversión aprobada.** Antes de retirar la estructura familiar, preservar las revocaciones y dejar invalidadas también las generaciones de familias revocadas que pudieran recuperar acceso. Revertir el esquema no restaura la validez de credenciales.

**Continuidad.** Esperar autorización para iniciar la especificación ejecutable del Hito I. Su validación estructural está pendiente y no acredita compatibilidad funcional. No integrar aisladamente en develop: demostrar antes migración, reversión y regresión conjunta de registro, login, autorización, refresh, logout, concurrencia y aislamiento. Integración y despliegue requieren autorizaciones independientes. Antes de desplegar, verificar destino, recuperación y transición sin instancias incompatibles; M2 no está autorizada en Neon, producción ni desarrollo compartido.

1. Revisar la migración existente sin editarla y definir modelos, asociaciones usuario–familia y familia–generaciones conservando usuario–generaciones.
2. Crear una migración versionada con transición de datos, restricciones e índices finales. **B · M2 aprobada para validar con datos sintéticos:** una familia terminal por fila anterior, sin inferir parentesco; preservar fechas de revocación existentes, invalidar las restantes y clasificar como historical. Completar vínculos antes de exigir NOT NULL. Verificar coherencia temporal.
3. En PostgreSQL desechable verificado, ensayar desde esquema vacío y con datos históricos sintéticos (vigentes, caducados y revocados), comprobar integridad y reversión. No modificar comportamiento de autenticación.
4. Aceptar solo con evidencia de columnas, asociaciones, índices y restricciones; rechazos por FK cruzada, familia ausente, segunda generación no revocada, cronología y combinaciones fecha/motivo inválidas (incluido NULL), comprobando código y restricción exactos. Probar casos válidos, familias independientes, cascada de usuario, conservación de usuarios/datos deportivos e inutilización histórica. Verificar up/down/up; revertir estructura no debe resucitar sesiones. Revisar diff y documentación antes de cerrar.

### Secuencia posterior propuesta, no aprobada

- **II:** emisión transaccional en registro/login (H6) y autorización de ambos niveles (D3); probar fallos de firma y aislamiento.
- **III:** rotación y logout coordinados (H1, D5–D6), contrato OpenAPI y concurrencia real en ambos órdenes, caducidad durante espera, cookies tardías y commit incierto. II y III no son entregas desplegables por separado del esquema.
- **IV:** integración real y regresión de H2, H9 y H10; acordar compatibilidad y degradación. Conservar clientes separados.
- **V:** resolver con Erik H3–H5 (HTTPS, CSRF, origen, proxy, IP y réplicas), revisar H7 (proyección y caché) y delimitar H8 (caducidad absoluta, reutilización, retención y diferencias temporales) antes de evaluar la Alpha. No implica despliegue.

## TF-075 · Aislamiento de integración y protocolo permanente

**Incidencia y causa.** En `0e62649`, 546/552 en conjunto: seis preparaciones de login recibieron 429; los 12 casos originales pasaron aparte. Las tres caracterizaciones consumían seis logins en el mismo proceso que los diez de la suite original. El limitador de login de Express no configura almacén externo: `express-rate-limit` crea un `MemoryStore` por instancia (10 peticiones por IP en 15 minutos). Limpiar datos PostgreSQL no reinicia ese contador.

**Corrección local.** Extraer las tres carreras sin cambiar expectativas a [auth-concurrency.integration.js](../backend/tests/integration/auth-concurrency.integration.js); los doce casos originales permanecen en [auth.integration.js](../backend/tests/integration/auth.integration.js). [auth.helpers.js](../backend/tests/helpers/auth.helpers.js) comparte guardas, fixtures, cookies, login, salud previa y cierre de conexión, no el estado entre procesos. Para repetir H1 usar el archivo nuevo en lugar de la ruta histórica del Bloque 1. Desde backend, `npm run test:integration` sigue descubriendo todos los archivos sin filtros. En Node 24.21.0 el aislamiento predeterminado es por proceso; `--test-concurrency=1` solo serializa archivos, no las peticiones concurrentes dentro de cada caso.

**Protocolo reutilizable para cualquier tarjeta.**

1. Identificar dónde vive el estado (proceso, almacén externo, datos, navegador). Empezar cada grupo independiente con contadores limpios. Para Express en memoria, separar archivos con aislamiento de proceso; no usar `--test-isolation=none`. Si cambia el almacén, verificar aislamiento propio: reiniciar Node no limpia un almacén externo.
2. Para servidor independiente, automatizar en el ejecutor el arranque y cierre del proceso propio, detenerlo y arrancarlo limpio entre grupos independientes que lo requieran. Fallar si el puerto está ocupado por terceros. No tocar servidores personales, compartidos, Neon, producción ni procesos ajenos. Nunca reiniciar ni eliminar bases reales.
3. Antes de probar, exigir `GET /api/health` con 200 y `status: ok`; no sustituye la verificación de destino. Para PostgreSQL desechable exigir TF-023 y `verifyDisposable` antes de escribir, datos sintéticos y retirada exclusiva de recursos propios.
4. Mantener el mismo proceso y estado durante cada escenario de límites, concurrencia o continuidad. No relajar protecciones, filtrar casos, esperar a que caduque la cuota, reintentar ni reiniciar para ocultar fallos. Registrar fallos y separar diagnósticos y repeticiones del inventario único.

**Validación local · 18/12/2026.** Dos ejecuciones consecutivas sin filtros en bases nuevas verificadas: 92/92 (46,17 s) y 92/92 (41,92 s), cada una con 12 originales, 3 carreras, dos controles de salud correctos y sin 429 de login. Comprobación independiente en un solo proceso: diez login con cuerpo vacío devuelven 400 y el undécimo 429 (10/15 min). H1 sigue caracterizado: refresh seguido de logout 200/204 deja sucesora activa.

**Inventario único: 552/552**, sin fallos ni omisiones. Backend 353, integración 92, sesiones 7, motor 5, unitarias frontend 13, contratos 4, coordinación 14, cargas 19, entrenamiento 36 y autenticación real 9 (53,2 s). Segunda integración y comprobaciones auxiliares no sumadas. Typecheck de ambos proyectos y spec de coordinación, lint frontend y build de prueba correctos; advertencia de chunks >500 kB. Chrome headless, API deportiva simulada en navegador, integración deportiva real en PostgreSQL. Cinco bases TF-023 locales, contenedor retirado. Sin cambios productivos. Hito I no iniciado.

## TF-075 · II.1 Registro

**19/12/2026 · Implementación local sobre `3e51b6d`.** Solo registro abre una familia y crea su primera generación con el mismo propietario y la transacción del usuario. Firma con sid de generación antes del commit; el servicio espera la confirmación. Sin cambios HTTP. Login (II.2, H6), autorización familiar (II.3) e integración real (II.4) requieren permisos independientes. Refresh y logout siguen incompatibles (III, H1 abierto).

Backend ordinario 359/359 (353 anteriores y 6 nuevas), sin omisiones. Modelos construidos en memoria y transacción simulada: emisión, espera de confirmación y fallos de familia, generación, firma y confirmación incierta sin reintento del servicio. No demuestra rollback PostgreSQL ni entrega HTTP. No sumar las 12 estructurales ni las 552 históricas.

## TF-075 · II.2 Login transaccional

**19/12/2026 · Local, sin commit.** Erik aceptó II.1 (359/359). Login verifica credenciales antes de abrir la transacción administrada y reutiliza la emisión inicial de registro: familia independiente, generación del mismo propietario y firma antes del commit. R2 y R7 corregidos en código. H6 pendiente de comprobar persistencia y rollback reales en II.4. Ante confirmación incierta, sin cookies ni reintento automático; comprobar persistencia antes de repetir.

Backend ordinario 372/372 (359 anteriores, 11 nuevas de servicio y 2 HTTP con persistencia simulada), sin omisiones; tipos y sintaxis correctos. Primera ejecución 370/372: contraseña sintética HTTP demasiado larga, corregida sin cambiar el validador. Sin PostgreSQL. II.3 y II.4 requieren autorización individual. H1 abierto; revisar la opcionalidad de familyId en createSession al adaptar refresh, como máximo al cerrar III. Sin cambios de esquema.

## TF-075 · II.3 Autorización conjunta

**19/12/2026 · Local, sin commit.** Erik aceptó II.2 (372/372). D3/R6: requireAuth exige generación vigente y familia no revocada del mismo sub mediante asociación family obligatoria. Solo proyecta el id de generación; conserva la consulta de usuario activo, permisos, identidad esperada y contexto. Backend 385/385 (372 anteriores y 13 nuevas), sin omisiones; tipos y sintaxis correctos. Filtros en memoria y SQL generado interceptado antes de ejecución, no certificación PostgreSQL.

**II.4 propuesto, no iniciado:** en PostgreSQL desechable TF-023 verificado, comprobar registro/login, rollback antes del commit, ausencia de huérfanos, familias independientes, acceso HTTP y aislamiento. Ensayar familia revocada con generación abierta, generación revocada o caducada con familia activa y JWT con sid inexistente o ajeno. No fabricar vínculos huérfanos ni cruzados: la FK compuesta los impide. H6 pendiente de evidencia real; H1 sigue abierto para III.

## TF-075 · II.4 Certificación local

**19/12/2026 · Erik acepta II.4, las 409/409 pruebas y la certificación de R1, R2, R6 y R7. Cierre técnico del Hito II.** Sustituye estados anteriores: Hito I aceptado y registrado en `3e51b6d`; II.1, II.2 y II.3 aceptados (359, 372 y 385 ordinarias respectivamente, no acumulables). Sin cambios funcionales en II.4.

**Reproducción.** Node 24.21.0, Docker Desktop local, PostgreSQL 16.16 Alpine. Dos contenedores independientes, puerto aleatorio en 127.0.0.1, NODE_ENV=test, nombre TF-023 aleatorio, marca propia y verifyDisposable con comprobación del puerto efectivo antes de migrar. Credenciales efímeras. Desde backend, en el primero vacío ejecutar `node --test tests/session-family.postgres.js`. En el segundo vacío verificado, desde tests ejecutar el CLI local con `db:migrate --to 20261218230000-create-session-families.cjs --env test --config helpers/session-family-cli.cjs --migrations-path ../migrations`; volver a backend y ejecutar `node --test tests/auth-family.postgres.js`. La [suite independiente](../backend/tests/auth-family.postgres.js) exige 12 entradas, última migración correcta y tablas de identidad vacías; vuelve a verificar destino y exige salud 200/ok antes de datos sintéticos. Ejecutar completa: escenario secuencial Supertest sobre Express en un proceso, cuatro registros y seis logins sin reiniciar límites. Ambos contenedores retirados y ausencia verificada.

**Resultados únicos:** npm test 385/385 (10,365 s), estructura 12/12 (12,216 s), integración II 12/12 (2,607 s): 409/409 sin omisiones. Typecheck y sintaxis correctos. No incluye las 552 históricas ni certifica refresh, logout, concurrencia familiar, navegador o despliegue.

**R1, R2, R7 y H6.** Registro 201 y login 200 por username/email: familias y generaciones independientes, propietario, sid, hash del refresh, cookies y DTO comprobados. Credenciales incorrectas e inactividad sin escrituras. Cuatro fallos inducidos solo en pruebas: antes de insertar generación tras crear familia y al firmar tras insertar generación, en registro y login. Transacción Sequelize real finalizada en rollback, 500 sin Set-Cookie e instantáneas SQL independientes idénticas antes/después (IDs y huellas de filas completas de las tres tablas). Erik aprueba el cierre de H6 para la emisión transaccional. No se provocó pérdida de confirmación de commit: evidencia simulada únicamente; no inferir rollback ni repetir sin contrastar estado.

**R6/D3.** /me 200 antes del cambio y 401 con JWT vigente ante familia revocada con generación abierta, generación rotada o caducada con familia activa, usuario inactivo y sid ausente en BD o ajeno. Otra familia conserva acceso; identidad discrepante 409. No se fabricaron relaciones inválidas: la FK compuesta impide aislar mediante filas cruzadas el filtro familiar de propietario; se complementa con SQL generado en II.3 y restricciones del Hito I.

**Pendiente:** H1 y R3–R5 para III (no iniciado): coordinación familia → generaciones, rotación y logout D1/D5/D6, revisión de familyId opcional como máximo al cerrar III. Persiste el riesgo de separación entre commit de migración y SequelizeMeta. Sin integración ni despliegue aislado.

## TF-075 · Hito I estructural

**18/12/2026 · Resultado local sobre `add0a2c`.** Implementación estructural de D2, M2 y clasificación de D5, no del comportamiento D1–D6 completo. Sustituye los estados previos «no iniciado». Pendiente de aceptación y commit, sin integrar.

**Persistencia.** [Migración 12](../backend/migrations/20261218230000-create-session-families.cjs) y [SessionFamily](../backend/src/models/session-family.model.ts) en TypeScript estricto. [UserSession](../backend/src/models/user-session.model.js) conserva su definición previa y añade solo family_id UUID obligatorio y revocation_reason VARCHAR(16) nullable. [Asociaciones](../backend/src/models/associations.js): User → sessionFamilies → generations, inversas user y family; se conserva User → sessions y su inversa. La asociación con family no genera FK simple: PostgreSQL impone (family_id, user_id) → (id, user_id) UNIQUE. Cascada desde users, índice por propietario de familia, índice por familia y unicidad parcial solo para revoked_at IS NULL (también si caducó). CHECK cronológico familiar con igualdad permitida; equivalencia de IS NULL sobre fecha y motivo más dominio rotated/logout/historical. No hay triggers ni nuevas garantías de autorización en el ORM.

**UP y DOWN.** Una transacción por dirección. Solo durante UP se admite family_id nulo; M2 asigna UUID distinto por fila y crea una familia terminal por generación. Conserva revocaciones previas, invalida las demás y clasifica todas como historical. Una revocación anterior a la creación aborta y revierte DDL y datos. DOWN bloquea ambas tablas, conserva bajas y materializa el cierre familiar en generaciones aún abiertas, nunca antes de su creación. No cierra por defecto familias activas. Al retirar columnas y tabla se pierden motivos y agrupaciones; repetir UP vuelve a invalidar por M2. No es restauración de credenciales ni procedimiento autorizado de reversión compartida.

**Ensayo reproducible.** Desde backend, exclusivamente en base nueva vacía Docker local con NODE_ENV=test, URL de loopback, nombre aleatorio TF023_DISPOSABLE y marca correspondiente, ejecutar `node --test tests/session-family.postgres.js`. [Suite](../backend/tests/session-family.postgres.js) con verifyDisposable previo y antes de cada transición; sin Express ni CLI de desarrollo. Aplica las 11 migraciones previas, prueba esquema vacío y datos sintéticos (dos usuarios, un plan, generaciones vigente, caducada y revocada). Verifica asociaciones, cascada del usuario sin plan, conservación de filas, rollback inducido, errores 23502 por columna y 23503/23505/23514 por restricción, NULL, índices y comparación del catálogo antes/después de DOWN y al repetir UP. No ensaya registro SequelizeMeta de CLI ni todas las tablas deportivas con datos.

**Resultados.** Durante el desarrollo se corrigieron el traslado de una baja familiar anterior a la generación y una muestra que mezclaba hora JS y PostgreSQL. Versión final: 11/11 en dos bases nuevas (3,12 y 3,78 s; Node incluye el caso padre), sin omisiones; contenedores retirados. Backend `npm test` 353/353 y `npm run typecheck` correcto. No sumar repeticiones ni presentar las 552 históricas como regresión actual.

**Continuidad.** No usar el CLI de desarrollo ni conectar los modelos nuevos al esquema anterior. Registro/login/refresh aún no asignan familia, refresh/logout no clasifican bajas y el middleware no comprueba familia. No se certifican integración HTTP, concurrencia familiar ni E2E; H1 sigue abierto y H6 pendiente. Sin integración aislada, despliegue o migración compartida. Revisar ER público al consolidar la arquitectura funcional; sin cambios HTTP. Esperar validación de Erik; II–V solo propuestos.

### Validación complementaria del Hito I · 18/12/2026

Amplía el ensayo anterior y sustituye sus límites de cobertura deportiva y CLI. Mismo comando desde backend, URL postgres: con puerto explícito y guardas TF-023. La suite ejecuta el binario local sequelize-cli desde tests, con [configuración exclusiva test](../backend/tests/helpers/session-family-cli.cjs), sin configuración de desarrollo. Verifica destino y marca antes de cada invocación. En vacío: 11 → 12 → 11. Con datos: 11 tras fallo → 12 → 11 → 12. Se comparan los nombres ordenados exactos de SequelizeMeta, tabla y columnas, catálogo previo y repetido. DOWN por nombre solo de la 12.

Instantáneas de filas completas JSONB como texto ordenadas por id, recuentos y uniones por propietario y claves deportivas: users 2, exercises 1, training_plans 1, workouts 1, workout_exercises 1, workout_sessions 2 finalizadas, exercise_history 4 y exercise_session_notes 2. Sin cambios en fallo, UP, DOWN ni segundo UP. user_sessions: 3 originales, 5 adicionales de las pruebas; comparación de campos estables separada de familia, motivo, baja y actualización. DOWN conserva bajas y materializa una, queda una abierta; segundo UP deja 8 terminales. Cronología inválida: 23514 session_families_chronology_check directo y salida 1 con la misma restricción en CLI; esquema, filas y 11 entradas intactos.

Umzug registra o retira la entrada después de resolver la migración. No hay transacción común demostrada; no se simuló caída entre commit y registro. Ante discrepancia detener reintentos y contrastar esquema y metadatos. Sin defecto material observado en migración o modelos.

Final en dos bases independientes PostgreSQL 16 Alpine locales: 12/12 en 19,51 y 24,99 s (un caso independiente, un padre y diez subpruebas), sin omisiones; contenedor retirado. Ensayos preliminares y repeticiones no sumados. Backend ordinario 353/353, typecheck y sintaxis correctos: 365/365 únicas según Node, no una repetición de las 552 históricas. Sin validación HTTP sobre el esquema nuevo. Pendiente de aceptación y commit.

### TF-075 — Registro de validación provisional del Hito III (19/12/2026)

Estado: EN CURSO — NO CERTIFICADO.

#### Avance implementado

- Rotación transaccional de refresh con aislamiento READ COMMITTED.
- Bloqueo de familia antes del bloqueo de generación.
- Revalidación de generación bajo bloqueo.
- Comprobación de caducidad mediante clock_timestamp().
- Revocación de generación saliente con motivo rotated.
- Emisión de generación sucesora dentro de la misma familia.
- Firma JWT dentro de la transacción.
- Entrega de credenciales tras confirmación transaccional.

#### Evidencias de validación

- Pruebas ordinarias: 410/410.
- Integración focalizada PostgreSQL: 3/3.
- Total: 413/413 pruebas superadas.
- Migraciones locales: 12/12.
- Typecheck, sintaxis y diff: correctos.
- Health HTTP: 200.

Escenarios reales superados:

1. Rotación e invalidación de credenciales anteriores.
2. Dos refresh simultáneos: un HTTP 200 y un HTTP 401.
3. Rollback de renovación ante fallo de firma JWT.

La ejecución se realizó exclusivamente sobre PostgreSQL
desechable TF-023 con identidad verificada.
El contenedor fue eliminado al finalizar.

#### Limitaciones y pendientes

- La validación focalizada no constituye una regresión completa.
- Los dobles de prueba no sustituyen las pruebas reales
  de bloqueo, caducidad y concurrencia familiar.
- Logout familiar D5/D6 pendiente.
- La implementación actual de logout no es compatible
  con todas las restricciones de la nueva estructura.
- Pendiente validar concurrencia refresh/logout en ambos órdenes.
- Pendiente validar caducidad durante espera y commit incierto.
- Pendiente actualizar OpenAPI y ejecutar regresión completa.
- H1 y R3-R5 permanecen abiertos.
- Hitos I y II conservan su certificación previa.

No se autoriza integración ni despliegue.

### TF-075 · III.3: logout familiar, validación ordinaria

**22/12/2026 · Implementación local sobre `4e77e4e`, sin commit ni certificación.** Este avance sustituye el estado anterior de logout como no implementado. El [servicio](../backend/src/services/auth.service.js) usa READ COMMITTED: localiza por hash y fija la elegibilidad con `expires_at > statement_timestamp()`; compara identidad reconocida antes de descartar por caducidad o motivo. Bloquea familia y relee generación por hash, identidad y pertenencia sin recalcular la vigencia. Una generación rotada elegible solo puede cerrar su familia. La escritura marca `logout` en la generación no revocada, aunque haya caducado o sea sucesora, y deja terminal la familia en la misma transacción. Preserva las generaciones invalidadas y las familias independientes. Las fechas se calculan en PostgreSQL sin invertir la cronología. La confirmación incierta se propaga como fallo sin reintento ni suponer rollback.

**Validación actual.** Backend ordinario 437/437 (410 de referencia + 21 casos de servicio + 6 HTTP), 0 fallos y 0 omisiones. Los casos cubren D5/D6 con dobles, incluyendo SQL generado interceptado y no ejecutado, alcance de escrituras, dos rotaciones previas, caducidad e identidad, idempotencia, fallo previo al commit y confirmación incierta simulada. HTTP conserva 204/403/409/500 y comportamiento de cookies. Typecheck, comprobación de sintaxis en los tres JS y `git diff --check` correctos.

**Continuidad.** Las 3/3 PostgreSQL de refresh del registro anterior son históricas, no se suman ni validan logout. Sin Docker, migraciones, acceso a bases ni cambios de modelos, frontend, OpenAPI o pruebas de concurrencia real. H1 y R3–R5 no se dan por cerrados: falta comprobar ambos órdenes bajo bloqueo real, caducidad durante espera y regresión integrada en PostgreSQL desechable TF-023; actualizar luego OpenAPI. No se acredita un resultado de commit incierto real. Esperar aprobación para III.4; sin integración ni despliegue.

### TF-075 · III.4: concurrencia real y regresión focalizada

**22/12/2026 · Evidencia local, sin certificación ni commit.** III.3 aprobado por Erik. Sobre `4e77e4e`, la [suite de concurrencia](../backend/tests/integration/auth-concurrency.integration.js) conserva los tres escenarios H1 y sustituye la expectativa antigua de sucesora activa por el cierre de familia. Añade siete casos. Cuatro carreras ordenadas (refresh/refresh, refresh/logout, logout/refresh y logout/logout) observan la consulta familiar `FOR UPDATE` y su bloqueador en `pg_blocking_pids` antes de liberar la barrera. Los dos cruces de caducidad verifican `query_start < expires_at` y `clock_timestamp() >= expires_at` mientras la espera sigue activa; el intervalo de sondeo no decide el orden.

**Resultados HTTP y persistencia.** 200/401 deja solo la sucesora vigente; 200/204 deja familia revocada y sucesora `logout`, incluidas sus cookies reutilizadas tras el cierre (me y refresh 401); 204/401 no crea sucesora; 204/204 es idempotente. Se conserva acceso y renovación de otra familia del mismo usuario. G1 elegible cierra G3 caducada preservando G1/G2 como `rotated` y sus fechas. Logout inicialmente caducado: 204 sin persistencia; si caduca esperando: 204 con revocación. Refresh que caduca esperando: 401 sin cambios. Discrepancia vigente o caducada: 409 sin cookies de respuesta ni cambios. Fallo inducido tras ambos UPDATE, antes del commit: 500 sin limpiar cookies, cambios visibles dentro de la transacción y revertidos fuera de ella; la sesión sigue operativa. SQL ejecutado y valores persistentes confirman `GREATEST`, cronología y ambos timestamps, incluido `updated_at` posterior al reloj.

**Validación.** 437/437 ordinarias y 34/34 PostgreSQL focalizadas (10 de concurrencia, 12 de integración de autenticación y 12 de emisión/autorización familiar): 471/471 únicas, sin sumar repeticiones ni las 3 históricas. Typecheck, sintaxis y diff correctos. PostgreSQL 16 Alpine en contenedores propios publicados solo en loopback, dos bases nuevas por ejecución con `verifyDisposable`, 12/12 migraciones existentes por base mediante el CLI aislado y health HTTP 200 en cada suite. Procesos Node independientes; login HTTP en los tres casos H1 y emisión por servicio real para fixtures nuevas. Contenedores y bases propios retirados. Sin cambios productivos adicionales ni acceso a Neon.

**Continuidad.** Pendiente aprobación para III.5. No se actualizó OpenAPI ni se ejecutó regresión global, E2E ni un ensayo real de commit incierto. No se certifica el Hito III ni se autoriza integración o despliegue. IV y V no iniciados.

### TF-075 · III.5: contratos HTTP y OpenAPI

**22/12/2026 · Validación local, sin commit ni certificación.** Erik aprobó III.4. La [fuente OpenAPI](../backend/src/docs/openapi.yaml) documenta rotación dentro de la familia e invalidación de la generación anterior; elegibilidad exclusiva de una generación rotada para logout (D5); y diferencia entre cierre local 204 y revocación persistente confirmada (D6). Conserva rutas, parámetros, estados y schemas. CSRF se comprueba antes del controlador; logout coteja identidad reconocida antes de descartar por caducidad o revocación. Refresh establece cookies solo al confirmar y logout las expira solo en 204. Un 500 con confirmación incierta no acredita rollback ni provoca reintento automático en el servidor.

**Evidencia.** Coherencia revisada con controlador, middleware y consumidor frontend sin modificarlos en este bloque. Tres [pruebas Swagger](../backend/tests/swagger.test.js) verifican parámetros, respuestas y cookies, además de la validación OpenAPI 3.0.3 existente. Suite ordinaria 440/440 (437 + 3), sin fallos ni omisiones; typecheck y diff correctos. Las 34 PostgreSQL de III.4 son evidencia previa, no repetida ni contabilizada como resultado actual. No hubo Docker, migraciones, acceso a bases ni cambios funcionales. No se ensayó pérdida real de confirmación de commit. Esperar aprobación antes de III.6; Hito III no certificado, sin integración ni despliegue.

### TF-075 · III.6: validación final y propuesta de cierre del Hito III

**23/12/2026 · Evidencia local, pendiente de aceptación expresa.** III.1–III.5 aprobados por Erik. Los criterios documentados del hito son coordinación familia → generaciones, rotación y logout D1/D5/D6, concurrencia real en ambos órdenes, caducidad durante espera, cookies tardías, commit incierto y contrato OpenAPI; se revisó también `familyId`: `createSession` exige familia y transacción, y refresh reutiliza la familia de origen. Se ejecutó la regresión del backend ordinario y su integración estándar, más los ensayos específicos de emisión/autorización y esquema M2. La integración real del frontend y regresión H2/H9/H10 del Hito IV no se iniciaron.

| Decisión | Evidencia verificable |
|---|---|
| D1 | Carreras reales en ambos órdenes y doble refresh/logout. `pg_blocking_pids` acredita espera sobre la familia. Logout alcanza a la sucesora y deja otra familia operativa. H1 corregido en los escenarios acreditados. |
| D2 | Ensayo estructural de FK compuesta y unicidad de generación abierta; uso de la familia estable en rotación y revocación reales. |
| D3 | Emisión/autorización PostgreSQL: `sid` por generación; generación o familia invalidadas no autorizan acceso; propiedad e identidad verificadas. |
| D4 | Ensayo estructural de M2: invalidación de sesiones preexistentes, conservación de usuarios/datos deportivos, UP/DOWN/UP y sin reactivación. Solo datos sintéticos TF-023. |
| D5 | G1 elegible cierra G3 caducada preservando motivos históricos. Reloj PostgreSQL y bloqueo real prueban caducidad previa y durante espera; refresh caducado ya no emite. Una rotada no autoriza acceso ni renovación. |
| D6 | HTTP real y contrato OpenAPI: 204 con/sin revocación persistente, 403 CSRF, 409 sin mutaciones ni Set-Cookie ante identidad discrepante y 500 sin Set-Cookie. Credenciales tardías de la familia cerrada rechazadas. |

**Atomicidad y confirmación.** En la [suite de concurrencia](../backend/tests/integration/auth-concurrency.integration.js), el fallo anterior al commit prueba rollback real de logout; la regresión de autenticación conserva el rollback de refresh por fallo de firma. Dos ensayos nuevos ejecutan el COMMIT real de refresh/logout y suprimen la confirmación en el límite del ORM antes de que llegue al servicio. Otra lectura comprueba persistencia: refresh deja una sucesora no entregada y la original `rotated`; logout deja la familia terminal. Cada operación devuelve 500 sin cookies, con un intento, un COMMIT y cero rollbacks posteriores; otra familia sigue operativa. Los dobles ordinarios son evidencia separada. No se provocó una pérdida TCP real.

**Inventario.** 440/440 ordinarias; 101/101 integración estándar (incluye 12 de concurrencia familiar, dos nuevas); 12/12 emisión/autorización y 12/12 estructura M2: **565/565 únicas**, sin fallos, omisiones ni repetición de recuentos históricos. Typecheck, sintaxis y `git diff --check` correctos. Tres bases en PostgreSQL 16 Alpine local, publicadas solo por loopback, marca e identidad verificadas con TF-023, 12 migraciones por base dentro de los ensayos y health 200 en las suites HTTP de autenticación; contenedor propio retirado. Sin Neon, cambios productivos en III.6 ni operaciones de publicación.

**Veredicto propuesto.** H1 acreditado como corregido para los escenarios exigidos. R3–R5 se registran colectivamente como coordinación, rotación y logout pendientes en la documentación anterior; no se localizaron definiciones individuales. La cobertura del bloque colectivo está acreditada contra D1–D6, sin certificación individual por identificador. Propuesta de cierre local del Hito III, con esta limitación documental y sin acreditar una pérdida real de comunicación. Esperar aprobación expresa antes de cerrar, hacer commit o avanzar; sin integración ni despliegue. IV y V no iniciados.

**Cierre formal del Hito III · 23/12/2026.** Erik aprueba el cierre técnico local: 565/565 pruebas únicas, D1–D6 acreditadas y H1 corregido en los escenarios verificados. R3–R5 sin definición individual localizada. COMMIT real con confirmación suprimida en el ORM; no se ensayó pérdida TCP real. Pendiente de integración, sin despliegue. Hito IV siguiente objetivo pendiente, no iniciado; Hito V pendiente.

### TF-075 · IV.1: aceptación y línea base

Erik acepta el diseño H2/H9/H10: regresión completa en Chromium, autenticación focalizada en Firefox y WebKit, sin certificar Safari en iPhone ni PWA instalada. Sin Web Locks no se envían operaciones que exigen exclusión; sin BroadcastChannel no hay aviso remoto inmediato. Mantener `api` y `authApi` separados. La política del segundo 401 queda para IV.3. Línea base original: 8/9 en Chrome, E2E-04 recibió 401 de refresh. Diagnóstico posterior: 1/1 aislada y 9/9 en suite, sin causa demostrada para aquella ejecución; se conserva el fallo original.

### TF-075 · IV.2: integración real de H2

El [spec H2 real](../frontend/e2e/auth-h2-real.spec.ts) usa Chrome, Express y PostgreSQL TF-023. Difiere la publicación de avisos generados por la aplicación mediante BroadcastChannel nativo, conserva Web Locks y verifica un lock tomado y otro en cola en las carreras. Las operaciones remotas, cookies y lecturas de identidad son reales. Se abortan únicamente las peticiones señaladas como fallo inyectado; la respuesta anterior de `/auth/me` se retiene tras obtener el 200 real. Se comprueba que la identidad anterior no reaparece y que no se adopta la nueva en la pestaña antigua. Separar las tandas con procesos Express propios y limitadores nuevos; no relajar sus límites.

**Reproducción.** Con `TF023_E2E_LOCAL=1`, usuarios sintéticos y servidores aislados verificados, ejecutar el spec H2 con un trabajador, sin reintentos, primero con `--grep 'durante logout local fallido|cierre local confirmado'` y después con `--grep 'reconfirmaci|respuesta privada anterior'`. Reiniciar únicamente el backend propio entre tandas y antes de ejecutar `auth.spec.ts`. Esta separación respeta el máximo de diez intentos de login por IP.

**Defecto H2 demostrado y corregido.** Si fallaba la reconciliación remota y desaparecía el acceso antes de pulsar «Reintentar», el Provider usaba la ruta de restauración inicial: la lectura protegida y la comprobación directa devolvían 401, pero un refresh posterior devolvía 200 y volvía a mostrar la vista privada. El reintento con identidad esperada reutiliza ahora la reconciliación directa y sus guardas; un 401 o 409 cierra localmente sin refresh. Sin identidad esperada se conserva la restauración inicial. No se modifican el interceptor, los clientes, el backend ni el esquema.

**E2E-04, recurrencia preservada.** En la primera regresión de IV.2 (8/9), sendas lecturas de plan del documento anterior recibieron 401 tras retirar la cookie de acceso. Se observó un primer POST de refresh sin respuesta HTTP completada y un segundo POST, tras la recarga, con 401. PostgreSQL acreditó que la referencia presentada en el 401 estaba `rotated` y no caducada, con propietario y familia activos y una generación abierta. Secuencia compatible con una rotación confirmada en servidor cuya respuesta no recibió el documento que navegó. El 401 es correcto para esa referencia; no se ha cambiado el fixture ni la expectativa 200. Propuesta fuera de este bloque: usar una barrera de preparación que impida que el documento anterior inicie recuperación al retirar el acceso, y contar todos los refresh del contexto desde antes de retirar la cookie.

**Validación final local.** H2 real 6/6 en dos tandas (3/3 en 21,9 s y 3/3 en 15,6 s), coordinación simulada y LOAD-14 15/15, unitarias frontend 13/13, E2E real existente 9/9 en 27,7 s: **43/43 únicas** en las ejecuciones finales. E2E-04 y E2E-05 tuvieron un refresh 200 cada uno en la última ejecución; no se descarta la recurrencia anterior. Typecheck frontend y del spec estricto y diff correctos. Health 200, identidad TF-023 y 12 migraciones verificadas; PostgreSQL confirmó motivo `logout`, familia revocada y cero generaciones abiertas, mientras una familia distinta del mismo titular conservó acceso HTTP 200. Contenedores y procesos propios retirados. Solo Chrome/Chromium; sin repetir III, sin Neon, sin integración ni despliegue. Erik aprobó IV.2 con sus 43/43 pruebas; queda pendiente de commit.

### TF-075 · IV.3.A: estabilización de E2E-04

Solo pruebas y documentación. [E2E-04](../frontend/e2e/auth.spec.ts) comienza a registrar los POST de refresh del contexto antes de descargar el documento anterior. Confirma la transición a `about:blank` antes de retirar la cookie de acceso; ninguna petición de plan de ese documento debe competir con la restauración de la sesión. Al visitar el frontend de nuevo exige un solo POST de refresh, respuesta HTTP 200 completada, identidad original y cookie de acceso restaurada. La barrera es de navegación, sin temporizadores ni reintentos.

El [caso independiente de navegación](../frontend/e2e/auth-refresh-navigation.spec.ts) usa una respuesta real de Express pero retiene su entrega al navegador mediante un almacén de cookies de prueba separado. Distingue la interrupción observada por el navegador sin respuesta HTTP de una respuesta HTTP 401 completa en la visita posterior. No simula la lógica del servidor ni pretende reproducir bit a bit un corte del transporte entre el navegador y Express. [El observador](../frontend/e2e/refresh-observer.ts) cuenta solicitudes, estados y desenlaces sin guardar credenciales. Backend, contratos, D1–D6, código de producción de frontend y cambios IV.2 intactos. H9/H10 fuera de este bloque.

**Reproducción.** Con el entorno TF-023 y los usuarios sintéticos verificados, ejecutar desde frontend `npx --no-install playwright test e2e/auth.spec.ts --grep 'E2E-04:' --workers=1 --retries=0`; repetir con `--repeat-each=5` para cinco contextos independientes. Ejecutar `e2e/auth-refresh-navigation.spec.ts` por separado y arrancar después un proceso Express propio con el limitador limpio antes de ejecutar los nueve casos de `e2e/auth.spec.ts`. Un caso individual, cinco repeticiones y la caracterización consumen siete intentos de login en el primer proceso; la suite ordinaria usa otro proceso con sus límites intactos.

**Evidencia nueva (Chrome 158, Playwright 1.66).** E2E-04 individual 1/1 (8,3 s), repeticiones controladas 5/5 (33,2 s), navegación 1/1 (7,0 s), regresión E2E-01–09 9/9 (47,2 s): 16/16 ejecuciones, 10 casos únicos, sin retries ni fallos nuevos. Typecheck frontend y estricto de pruebas, y diff correctos. PostgreSQL 16 Alpine TF-023 local: identidad y marca verificadas, 12 migraciones, health 200 con limitadores aislados. En la caracterización, Express completó 200 para la primera solicitud, pero el navegador registró interrupción sin estado HTTP; la segunda solicitud con la misma referencia completó 401. PostgreSQL confirmó `rotated`, no caducada, familia activa y una generación abierta en ambas lecturas posteriores. Se retiraron el contenedor y los procesos propios. Se conserva el 8/9 histórico; estas ejecuciones no certifican Firefox ni WebKit, y no sustituyen la evidencia de III o IV.2. IV.3.A pendiente de aceptación; IV.3.B no iniciado.

Erik aprobó IV.3.A con 16/16 ejecuciones y 10 casos únicos, y autorizó exclusivamente IV.3.B y IV.3.C a continuación.

### TF-075 · IV.3.B–C: reconciliación y degradación

**H9.** Se conserva la recuperación compartida y un único reintento por petición. Tras un segundo 401, los reintentos solapados del mismo ciclo y generación comparten una lectura directa de identidad esperada. Con la misma identidad, se conserva la sesión y la operación devuelve error; con 401, 409 de identidad o una identidad distinta se cierra localmente; si el resultado no confirma identidad, se invalidan las peticiones del ciclo y se ocultan datos privados en estado recuperable. La lectura no repite operaciones ni renueva. Un resultado obsoleto no modifica el estado; el reintento manual de lectura sigue la regla de IV.2.

**Degradación y H10.** Web Locks ausente o fallo anterior a adquirirlo: el logout no se envía y la cabecera lo indica. Un fallo sin respuesta concluyente se presenta como no confirmado, sin afirmar revocación; un rechazo HTTP conocido conserva el mensaje de fallo. BroadcastChannel ausente o fallido no reemplaza el bloqueo ni garantiza aviso remoto inmediato. Separación de `api` y `authApi` intacta: refresh, logout y lectura directa no pasan por el interceptor de recuperación. Sin cambios en D1–D6, backend, contratos ni fixture E2E-04. Matriz de motores, IV.4 y Hito V no iniciados.

**Evidencia local.** En Chrome, 24/24 de coordinación simulada (incluye H2, H9/H10 y LOAD-14) y 9/9 de autenticación real, incluido E2E-04; 33/33 casos únicos. No se suman los 22 casos de la tanda preliminar, solapados con la final. Typecheck frontend y del spec estricto, lint frontend y diff correctos. PostgreSQL TF-023 desechable local con identidad, marca, 12 migraciones y health 200 verificados; limitador nuevo para la autenticación real. Recursos propios retirados. La política del segundo 401 y los fallos de capacidades se verificaron con respuestas controladas, no en otros motores ni frente a un despliegue. IV.3.B–C pendientes de aceptación.

Erik aprobó IV.3.B–C con 33/33 casos únicos y autorizó IV.3.D. IV.4 se ejecutará solo si la matriz resulta satisfactoria. Hito V y TF-076 siguen excluidos.

### TF-075 · IV.3.D: matriz focalizada de autenticación

Playwright 1.66, Windows, headless: Chrome 158.0.8127.108 (Chromium), Firefox 162.0 y WebKit 27.2 de Playwright. En los tres motores, el origen local fue contexto seguro y expuso BroadcastChannel y `crypto.randomUUID`; se adquirió un Web Lock real. Por motor: 24 casos de coordinación (H2, H9/H10 y LOAD-14) con respuestas controladas, y seis reales (E2E-04/05/07/08 y las dos carreras H2 de aviso durante logout fallido). Un trabajador, cero retries. Backend propio con health 200 y limitador nuevo por motor, sobre PostgreSQL TF-023 verificado, con 12 migraciones. No se certifican Safari comercial, dispositivos iOS ni PWA instalada.

**Incidencia WebKit y resolución.** Primera pasada: Chrome 30/30, Firefox 30/30, WebKit 29/30. En WebKit, el caso 409 entre confirmación de login y liberación del lock no alcanzó la barrera del fixture. El diagnóstico focalizado volvió a observar login 200 sin ejecutar el callback envuelto. Se instrumentó el método del prototipo de `LockManager` en la prueba, delegando en el método nativo con su receptor original, sin alterar la barrera ni la expectativa 409. Validación posterior del caso modificado: 1/1 por motor. Matriz consolidada: 90/90 combinaciones caso–motor sobre 30 casos distintos; se conservan ambos fallos de la instrumentación anterior y no se suman ejecuciones solapadas. No se cambió código productivo, D1–D6 ni la política de coordinación.

### TF-075 · IV.4: regresión final, cierre pendiente

Se reutilizan los 30 casos de Chrome de IV.3.D; se ejecutaron los cinco casos E2E reales restantes y navegación interrumpida (6/6), los cuatro H2 reales restantes (4/4) y la regresión simulada restante de carga, entrenamiento y contratos (57/58). Unitarias 13/13, typecheck frontend y del spec modificado, lint, build y diff correctos. Total frontend deduplicado **110/111** (97/98 E2E, 13/13 unitarias). Los resultados de Firefox y WebKit no se vuelven a contar como casos únicos.

**Bloqueo de cierre: WORK-20.** La respuesta tardía de cierre llevó de `/history` a `/plan` en la suite. El diagnóstico focalizado e instrumentado pasó 1/1, pero observó que `pushState('/history')` ocurrió con Workout aún montado y que se desmontó después. Existe una ventana entre el cambio de URL y el desmontaje; queda por demostrar si ese orden causó exactamente el fallo inicial. No se sustituyó el fallo por el diagnóstico ni se modificaron la prueba deportiva, su expectativa o la lógica de Workout. Proponer un bloque focalizado para determinar la frontera de navegación antes de cerrar IV.

Recursos TF-023 y procesos HTTP propios retirados; sin Neon ni operaciones Git de publicación. Matriz acreditada, Hito IV no cerrado, V y TF-076 no iniciados.

**Aceptación y corrección focalizada de WORK-20.** Erik aprobó IV.3.D (90/90 combinaciones caso–navegador) y autorizó resolver únicamente WORK-20. El diagnóstico mostró que la URL podía ser `/history` con Workout aún montado: el fixture liberaba el cierre en ese punto, sin acreditar que la vista se hubiera abandonado. La prueba conserva la navegación por el enlace y la expectativa de permanecer en Historial, pero mantiene la respuesta bloqueada hasta verificar por separado la URL, el desmontaje de Workout y el encabezado de Historial. Después libera el POST, exige un HTTP 200 íntegro y comprueba que sigue en Historial. Se mantienen las aserciones de versión y progreso. No se toca la guarda deportiva ni TF-075; el cierre del fixture usa la rama HTTP exitosa, no la recuperación de autenticación.

**Evidencia de cierre propuesta.** Chrome: WORK-20 10/10 en contextos nuevos y regresiones directas 8/8 (WORK-03/05/16/19/21/22 y LOAD-07; WORK-19 contiene dos casos), un trabajador y cero retries. Diez repeticiones acotadas para comprobar la estabilidad de la barrera, no para calcular una tasa de fallos. Typecheck estricto del spec y diff correctos. API simulada, sin iniciar base de datos; Vite propio retirado. El fallo original queda registrado; el orden exacto del primer fallo no se grabó. La validación acredita el caso tras desmontar Workout; no establece una garantía nueva durante la transición previa. Resultado acumulado deduplicado **111/111** (98 E2E y 13 unitarias), no una única ejecución. No se repiten suites completas porque solo cambió el caso bloqueante y se validaron las regresiones relacionadas. Hito IV pendiente de aceptación de Erik; V y TF-076 no iniciados.

**Cierre formal de IV.** Erik acepta 111/111 casos únicos acumulados y 90/90 combinaciones caso–navegador, y autoriza abordar V. No implica integración, despliegue ni certificación de Safari comercial, dispositivos iOS o PWA instalada.

### TF-075 · Hito V: revisión y decisiones pendientes

| Hallazgo | Evidencia y decisión |
|---|---|
| H3 · Topología y cookies | Cookies host-only, `SameSite=Lax`, `Secure` en producción; acceso y refresh HttpOnly. Axios lee la cookie CSRF desde el frontend, por lo que orígenes en hosts distintos no garantizan acceso a ella. **Propuesta:** un origen HTTPS para la alfa con `/api` por proxy inverso, sin ensanchar dominio de cookies. Erik debe confirmar origen exacto, hosting y perímetro. |
| H4 · Proxy, IP y cuotas | No se configura `trust proxy`; los límites de login/registro usan almacenes por proceso. **Propuesta:** una réplica inicialmente si se aprueba y la operación lo permite; confiar solo en saltos verificados, con cabeceras saneadas en el borde y sin entrada directa que eluda el proxy. Si se necesitan varias réplicas y límites globales, aprobar un almacén compartido. Confirmar cadena real y alcance de cuota antes de cambiar Express. |
| H5 · Origin y CSRF | CORS no rechaza por sí mismo la ejecución de escrituras. Registro/login no tienen comprobación explícita de Origin. Refresh/logout comparan cookie y cabecera sin ligarlas a la sesión. **Propuesta:** política explícita para escrituras de sesión desde el origen aprobado; rechazar valores ajenos y `null`, y rechazar ausente salvo flujo no navegador identificado y aprobado. Delimitar la vinculación a familia como decisión separada; cualquier diseño debe conservar el logout elegible con una generación rotada (D5), sin habilitar su uso para renovar. |
| H7 · Proyección y caché | **Revisado, sin cambios.** `/auth/me` devuelve cuatro campos y `no-store` en éxito. Login/registro/refresh serializan el modelo menos `password_hash` y `google_id`, con campos adicionales que figuran en OpenAPI; no usan una política uniforme de caché. **Propuesta:** lista explícita que preserve primero el contrato, y `Cache-Control: no-store` para respuestas de autenticación; reducir campos solo tras acordar compatibilidad. |
| H8 · Ciclo de vida | **Delimitado, sin cambios.** Siete días por generación de refresh; rotar emite una nueva caducidad y no hay tope absoluto familiar. D5 distingue tiempo inicial de elegibilidad de logout y reevaluación tras bloqueos para refresh. Mantener el rechazo de generaciones consumidas y no depurarlas antes de que termine su elegibilidad. Caducidad absoluta, reacción a reutilización, retención y política temporal adicional quedan para una especificación separada; no confundir con TF-076. |

**Orden propuesto.** Aprobar juntos origen, terminación TLS, cadena de proxy, número inicial de réplicas y política Origin. Implementar H3–H5 como bloque compatible, primero en entorno aislado: navegador HTTPS con prueba de cookies y CSRF; comprobar IP legítima y separación de cuotas; probar orígenes aceptados/rechazados y ausencia de efectos en las escrituras rechazadas. Mantener intactas las invariantes D1–D6 con regresión focalizada. H7 solo se implementará tras aprobar el contrato; H8 queda delimitado. Después, revisar diff y contratos, certificar V y completar el cierre documental y administrativo de TF-075. Integración y despliegue requieren autorización independiente.

**Evidencia de revisión.** 8/8 pruebas del parser y guard CSRF actual; 3/3 pruebas focalizadas con dobles de emisión, proyección vigente y rotación. No prueban el perímetro real, la política Origin propuesta ni cookies bajo el futuro despliegue. Sin base de datos, Neon, cambios de código o configuración. No se localizó aprobación de topología, frontera de proxy ni política de Origin para la alfa; H3–H5 esperan decisión. TF-076 no iniciada.

### TF-075 · Hito V: implementación parcial y transición CSRF

Erik aprobó un Web Service, una réplica, origen HTTPS único, Origin estricto, CSRF familiar y H7; H8 queda delimitado. La implementación independiente activa el modo alfa con `ALPHA_WEB_DIR` y exige un `FRONTEND_URL` HTTPS exacto. Sirve build y SPA sin sustituir el API, health ni Swagger. Las escrituras de `/api` con Origin ausente, `null` o diferente se rechazan con 403 antes del parser y de cualquier operación. Sin el modo alfa se conserva el comportamiento local. Las cookies son seguras y host-only en alfa. Express conserva `trust proxy=false`; no se acredita una IP por visitante ni se cambian las cuotas. H7 conserva los campos del contrato con listas explícitas y `no-store` en todo `/api/auth`, incluidos rechazos.

**Decisión de migración CSRF pendiente.** Las familias anteriores no guardan el valor CSRF ni su resumen; las generaciones previas podían tener valores CSRF diferentes. No se puede reconstruir el vínculo ni exigirlo de inmediato sin rechazar sesiones válidas. No se modifican esquema, modelos, guard ni datos. Se propone una migración aditiva, sin borrar ni invalidar: introducir un resumen CSRF nullable por familia y una marca de vínculo por generación; las familias nuevas nacen vinculadas. Para las preexistentes, mantener temporalmente Origin estricto más el guard vigente para generaciones sin vínculo. En su primer refresh válido, guardar el nuevo vínculo y emitir la sucesora vinculada dentro de la misma transacción; no cambiar el plazo ni el motivo de la saliente. Tras la transición, una generación histórica sin vínculo solo conserva la excepción D5 de logout mientras sea elegible por la referencia y el instante originales, sin renovación ni acceso mediante una generación consumida. Las generaciones vinculadas no usan esa excepción. Aprobar explícitamente esta coexistencia, su retirada y el tratamiento de familias aún no migradas; antes de aplicar, probar con datos sintéticos preexistentes y carreras de ambas ramas. H8 sigue sin cambios de caducidad o limpieza.

**Evidencia local.** 109/109 pruebas ordinarias focalizadas (incluidas las cuatro nuevas de alfa y Swagger 13/13, este último revalidado tras editar OpenAPI), 12/12 regresiones de concurrencia familiar HTTP/PostgreSQL y 1/1 flujo Chrome sobre HTTPS local y build con API relativa. Total 122/122 casos únicos. Se comprobaron alta, navegación profunda, cookies, renovación y logout; las carreras conservaron D5 vigente. PostgreSQL TF-023 desechable con marca, 12 migraciones existentes y health 200; no hubo migración nueva. Certificado local de prueba sin comprobar cadena pública. Typecheck backend, build Vite de producción y diff correctos. Recursos activos retirados. La ejecución HTTPS no certifica el ingress de Render ni el vínculo familiar todavía no implementado; tampoco se accedió a Neon ni se modificó Render.

### TF-075 · Hito V: transición CSRF familiar

Erik aceptó la implementación parcial (122/122) y autorizó la transición aditiva. La [migración 13](../backend/migrations/20261223120000-bind-family-csrf.cjs) añade un resumen nullable a la familia y una marca de vínculo por generación; no cambia datos previos ni invalida sesiones. Alta y login emiten un CSRF familiar desde el principio. En el primer refresh legítimo de una familia anterior, el servicio consume la generación vigente bajo los bloqueos D5, guarda el vínculo si aún es nulo y crea la sucesora vinculada en la misma transacción; solo entrega cookies tras confirmación. Refresh de familia vinculada conserva su CSRF y no vuelve a comparar solo cookie y cabecera. La autorización deportiva obtiene el resumen de la familia desde la unión autenticada, sin exponerlo. Una referencia consumida no puede renovar ni establecer el vínculo.

**Compatibilidad acotada.** La generación vigente sin vínculo de una familia no migrada conserva autorización y guard previo (más Origin estricto en alfa) hasta su refresh, logout o caducidad. Tras el vínculo, solo una referencia antigua marcada sin vínculo, rotada y elegible según D5 puede cerrar esa familia usando el guard previo; nunca se usa esa excepción para acceso ni refresh. La elegibilidad se fija con PostgreSQL antes de esperar el bloqueo; no se amplía la vigencia. Se conservan el 409 de identidad y el 204 sin revocación verificable para referencias ausentes, desconocidas o inelegibles. Una referencia reconocida vinculada exige su prueba familiar incluso si caducó: un 403 no cambia cookies ni persistencia; con la prueba correcta, una referencia caducada mantiene el 204 solo local.

**Corte y retirada (no ejecutados).** Aplicar primero la migración aditiva en un destino autorizado; impedir que versiones antiguas sigan atendiendo escrituras cuando se active la versión que crea vínculos. No volver a arrancar una versión que ignore vínculos después del corte. La migración de vuelta rechaza quitar columnas si existen vínculos. Para retirar posteriormente la compatibilidad, verificar en el destino autorizado, con hora de PostgreSQL, que no quedan generaciones sin vínculo vigentes ni rotadas elegibles; usar sus expiraciones originales, no un plazo inventado. Drenar también los logout D5 en curso que fijaron elegibilidad antes de expirar. Solo entonces retirar la rama de compatibilidad por cambio separado y aprobado, con pruebas; no borrar familias, revocar sesiones por lote ni introducir retención nueva.

**Evidencia local deduplicada: 251/251.** 140 ordinarias focalizadas (las 97 del alcance que volvió a cambiar se revalidaron); PostgreSQL TF-023: 4 de transición, 24 de autenticación y concurrencia, 59 deportivas, 12 de emisión y 12 de regresión estructural histórica. Se conserva el registro de fallos iniciales de metadatos omitidos y preparación de fixtures; las correcciones se verificaron sin retries automáticos. Se comprobaron migración 12→13 con filas anteriores, aislamiento entre familias del mismo titular, comparación CSRF en escrituras deportivas, rollback después del vínculo, concurrencia, referencias consumidas, logout D5 y negativa a revertir el esquema con vínculos. Typecheck backend y diff correctos. Solo bases desechables TF-023 verificadas; contenedores propios retirados. No se repitió la matriz de navegadores ni se acreditó proxy real: `trust proxy=false`. Erik aceptó la transición CSRF familiar (251/251). H4, corte de versiones, migración real, integración y despliegue siguen pendientes de autorización y verificación.

### TF-075 · Validación definitiva local

**Resultados acumulados sin duplicidades: 685/685.** No corresponden a una sola ejecución.

| Bloque | Casos únicos y alcance |
|---|---|
| Backend ordinario | 444/444 en una ejecución; absorbe las tandas focalizadas ordinarias anteriores. |
| Integración estándar | 101/101 acumulados: 52 correctos en la primera ejecución y 49 en el filtro de los 12 casos deportivos fallidos, incluidos sus subcasos. Los 24 de autenticación/concurrencia y 59 deportivos de la transición no se suman aparte. |
| PostgreSQL específico | 28/28 ya acreditados y aprobados: transición 4, emisión/autorización 12 y estructura M2 12. M2 acredita su esquema histórico, no una reversión del vínculo activo. |
| Frontend | 112/112: 95 casos del Hito IV reutilizados (13 unitarios y 82 E2E con respuestas controladas, carga, deporte y contratos); los 16 reales de IV se sustituyen por su ejecución con migración 13 (9 autenticación, 6 H2, 1 navegación). Se añade 1 caso deportivo real. No se suman la matriz de motores, las repeticiones ni el ensayo HTTPS histórico. |

**Diagnóstico y verificación.** La primera integración registró 12 fallos deportivos con catálogo vacío. Conservando código, migraciones y guardas, se aplicó el seed versionado antes del filtro (0 → 908 filas en TF-023) y los 12 casos y sus subcasos pasaron. En Chrome local se comprobó el 403 sin prueba CSRF, la creación del plan con prueba válida (201) y su lectura activa (200), además de renovación, coordinación, logout y navegación. PostgreSQL confirmó las 13 migraciones y 29 generaciones vinculadas de las cuentas ficticias. La primera preparación de Chrome se detuvo porque la contraseña sintética superaba 20 caracteres; se corrigió solo el dato efímero. Typecheck de backend y frontend, lint, build y diff correctos. Contenedores y procesos de prueba retirados; sin Neon ni operaciones Git de publicación.

**H1–H10.** H1: revocación familiar y concurrencia acreditadas; H2: coordinación real revalidada; H3: modo alfa HTTPS y cookies acreditados en laboratorio con migración 12, no en el ingress real ni combinados con migración 13; H4: pendiente, `trust proxy=false`, sin certificar IP ni cuotas por visitante; H5: Origin estricto acreditado en alfa local y vínculo CSRF acreditado con migración 13; H6: emisión y login transaccional acreditados; H7: proyección explícita y `no-store` acreditados; H8: ciclo delimitado, sin cambios de caducidad absoluta ni retención; H9: degradación y segundo 401 cubiertos con respuestas controladas y regresión real del flujo; H10: clientes separados, sin renovación recursiva observada. La matriz previa no certifica el estado final en Firefox, WebKit, Safari comercial, iOS ni PWA instalada.

**Requisitos registrados antes del despliegue:** verificar H4 en el perímetro real; autorizar y aplicar la migración real; impedir escrituras de versiones antiguas durante el corte; retirar la compatibilidad histórica en un cambio posterior aprobado, tras verificar expiraciones y drenar los logout D5 elegibles en curso. Erik acepta el cierre técnico local de TF-075 (685/685), no la integración ni el despliegue. TF-076 no iniciada.

### TF-075 · Validación real del despliegue

Evidencia comunicada por Erik, sin repetir comprobaciones: `main` y `develop` sincronizadas en `ed0aa79`; Neon con 13/13 migraciones en ambos entornos. En producción quedaron 908 ejercicios y se eliminaron los datos deportivos de prueba.

Render: origen HTTPS único, health 200 y uso móvil correcto. Renovación 401 → refresh 200 → me 200; escritura sin cabecera CSRF rechazada con 403; creación de sesiones deportivas y series con 201. Persistencia tras logout/login y logout entre pestañas correctos.

**H4 abierto.** Cuota compartida entre IP distintas (9 → 8 → 7) y `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`. Consulta enviada a soporte de Render, respuesta pendiente. `trust proxy=false`; no se da por verificada la frontera de confianza ni la separación de cuotas.

**Sin cierre definitivo.** Mantener los demás pendientes de seguridad y compatibilidad. La retirada histórica exige comprobar expiraciones con el reloj de PostgreSQL, drenar operaciones D5 elegibles y aprobar un cambio separado. La evidencia aportada no acredita por sí sola el drenaje de versiones antiguas durante el corte ni amplía la matriz de navegadores. TF-076 no iniciada.

### TF-075 · H4: cuotas en Render

Render confirmó Cloudflare y el uso de `CF-Connecting-IP`; no publica rangos de proxies confiables. Erik comunicó health 200 normal y 403 con esa cabecera aportada por el cliente. No se generaliza esa prueba a otras entradas públicas.

Corrección local: `AUTH_RENDER_CLIENT_IP=true` requiere `RENDER=true`; por defecto se conserva `req.ip`. Con el modo activo se exige exactamente una cabecera válida en login/registro, se responde 400 si falta o no es válida y se ignoran `X-Forwarded-*`; `trust proxy=false` no cambia. IP canónica para metadatos y claves IPv4; clave IPv6 /56 mediante `keyGenerator` en express-rate-limit 7.5.1, que no exporta `ipKeyGenerator`. Refresh puede persistir IP nula (columna nullable); CSRF y logout intactos. Límites por IP sin cambios (10/15 min y 5/60 min), memoria por proceso y reinicio de cuotas al reiniciar el servicio.

Validación local: 119/119 pruebas focalizadas (H4, rutas y servicio de autenticación, alfa y OpenAPI), typecheck y diff correctos. Pendiente: verificar todas las entradas públicas antes de activar, acreditar cuotas independientes en Render y mantener abierta la retirada de compatibilidad histórica. Sin dependencias nuevas, migraciones ni despliegue.

### TF-075 · Aceptación H4 y preparación del cierre

**24/12/2026 · Evidencia aportada por Erik.** Render Live `706ca68`, único dominio público `onrender.com`, `AUTH_RENDER_CLIENT_IP=true` y `trust proxy=false`. Cuotas independientes A→B→A: 9→9→8; cabecera de cliente falsificada: 403. Login, acceso protegido, logout y nuevo login correctos. IPv6 acreditado localmente, no en producción. Erik acepta H4 para este perímetro. Auto-Deploy On Commit activo en `main`: coordinar el corte antes de publicar cambios allí.

**Retirada histórica — propuesta, no ejecutada.** La consulta devuelve solo agregados. Usa el reloj de PostgreSQL y el mismo `>` estricto que la lectura inicial de D5. La familia debe seguir abierta para que la referencia pueda revocarla; se desglosan el logout legado de familia no vinculada y la excepción rotada de familia vinculada. Como criterio conservador, exigir cero referencias sin vínculo no caducadas, además de acreditar el drenaje.

```sql
BEGIN READ ONLY;
WITH legacy AS (
  SELECT s.expires_at, s.revoked_at, s.revocation_reason,
         f.revoked_at AS family_revoked_at,
         f.csrf_token_hash IS NOT NULL AS family_bound
  FROM user_sessions s
  JOIN session_families f ON f.id = s.family_id AND f.user_id = s.user_id
  WHERE s.csrf_bound IS FALSE
)
SELECT statement_timestamp() AS checked_at,
       count(*) FILTER (WHERE expires_at > statement_timestamp()) AS unexpired_unbound,
       max(expires_at) FILTER (WHERE expires_at > statement_timestamp()) AS latest_pending_expiry,
       count(*) FILTER (WHERE expires_at > statement_timestamp()
         AND family_revoked_at IS NULL AND NOT family_bound
         AND revoked_at IS NULL) AS legacy_current,
       count(*) FILTER (WHERE expires_at > statement_timestamp()
         AND family_revoked_at IS NULL AND revoked_at IS NOT NULL
         AND revocation_reason = 'rotated' AND NOT family_bound) AS d5_unbound_family,
       count(*) FILTER (WHERE expires_at > statement_timestamp()
         AND family_revoked_at IS NULL AND revoked_at IS NOT NULL
         AND revocation_reason = 'rotated' AND family_bound) AS d5_bound_family
FROM legacy;

-- Corroboración conservadora: no atribuye las transacciones a una ruta HTTP.
SELECT count(*) FILTER (WHERE xact_start IS NOT NULL) AS other_transactions,
       count(*) FILTER (WHERE xact_start IS NOT NULL AND wait_event_type = 'Lock') AS waiting_on_lock
FROM pg_stat_activity
WHERE datname = current_database() AND backend_type = 'client backend'
  AND pid <> pg_backend_pid();
COMMIT;
```

**Drenaje:** cortar nuevas escrituras de autenticación en todas las entradas y confirmar que las instancias salientes dejaron de admitirlas. Acreditar cero peticiones admitidas pendientes y finalización de sus transacciones mediante señales del servicio o cierre ordenado verificable; repetir el agregado después del drenaje y antes de reabrir. Una petición pudo medir elegibilidad antes de expirar y seguir esperando un bloqueo; cero filas elegibles, un tiempo fijo, el estado Live o una vista parcial de `pg_stat_activity` no prueban drenaje. Si no puede acreditarse, no retirar.

**Impacto previsto:** [servicio de autenticación](../backend/src/services/auth.service.js) (refresh de transición y logout histórico), [autorización](../backend/src/middlewares/auth.middleware.ts) y [guard CSRF](../backend/src/middlewares/csrf.middleware.js) (exigir vínculo en escrituras autenticadas sin romper refresh/logout). Revisar [OpenAPI](../backend/src/docs/openapi.yaml), [transición PostgreSQL](../backend/tests/auth-csrf-transition.postgres.js), [servicio](../backend/tests/auth.service.test.js), [middleware](../backend/tests/auth.middleware.test.js), [rutas](../backend/tests/auth.routes.test.js) y [concurrencia D5](../backend/tests/integration/auth-concurrency.integration.js). Preservar D5 para referencias vinculadas, 409 de identidad y 204 local sin revocación en las referencias inelegibles que corresponda. Sin borrar filas ni quitar columnas. Implementación, consultas y corte requieren autorización.

## Catálogo deportivo V2 · C3.4: cierre de cobertura inicial

C3.4-7 añadió 19 borradores a los 889 existentes: 908/908 (100 %), sin identidades pendientes de perfil. Se preservaron los perfiles previos, las 137 identidades automáticas V1 y las 61 legacy; ninguna identidad es elegible V2 y no se añadieron relaciones. Once fichas tienen familia candidata y ocho quedan sin propuesta. Inventario, perfiles, conflictos por identidad y respaldo del lote anterior se mantienen en el paquete local de revisión externo al repositorio, basado en 073ed46. Quedan pendientes la revisión deportiva, la resolución de discrepancias y la confirmación de las familias sin evidencia suficiente. No hay un siguiente lote incremental ni autorización para una fase posterior.

### C3.5.1: auditoría global de solo lectura

908 identidades verificadas, 137 automáticas V1 preservadas, ninguna activación V2. El inventario externo registra 2.638 incidencias: 36 críticas potenciales, 4 altas, 1.751 medias y 847 bajas. Los originales conservan sus sumas de verificación. La cobertura y el cribado documental no certifican la ejecución ni la elegibilidad. Pendiente de autorización para revisar primero seguridad e identidad.

### C3.5.2: revisión prioritaria de seguridad e identidad

Revisadas 40 incidencias de C3.5.1 sobre 45 identidades: 32 alertas de ejecución (28 confirmadas documentalmente, tres pendientes y una descartada como crítica), cuatro grupos de identidad pendientes y cuatro contradicciones altas confirmadas. Ocho cierres documentales y 32 incidencias abiertas. El registro independiente se conserva en `review-c3.5.2` del paquete local externo con referencias por identidad y huellas SHA-256. Se mantienen los 908 perfiles originales, los 137 automáticos V1 y ninguna activación V2.

Revisión V1 independiente recomendada: press inclinado con mancuerna agarre martillo, por instrucciones compartidas con Palmas Adentro y convención de carga no aclarada; no se acredita un fallo del selector. No iniciar la validación de familias y variantes hasta nueva autorización.

### C3.5.3: cierre operativo de seguridad e identidad

El registro externo `review-c3.5.3` consolida 39 identidades de 34 incidencias prioritarias abiertas o pendientes de evidencia. No hay inadmisibilidades definitivas, cambios de selector ni activaciones V2. Los cuatro grupos de identidad quedan pendientes: siete enlaces comprobados, sin acceso a fotogramas verificables. Las incertidumbres no bloquean trabajo que no dependa de esos ejercicios.

Martillo conserva su selección V1 desde intermediate, aunque el maestro lo describe como beginner; Palmas Adentro no hereda esa selección. Cuatro pruebas existentes y una comprobación focalizada del selector y registro en memoria superadas. Se confirma que el escalar en kg no distingue peso por mancuerna de peso total; queda como mejora independiente, sin reinterpretar históricos. Se preservan las 908 identidades y los 137 automáticos V1. Siguiente fase no iniciada.

### C3.6.1: familias prioritarias y preselección documental

La matriz de 11 necesidades y el registro de 31 referencias candidatas se conservan en el paquete externo `design-c3.6.1`. Se analizaron 114 familias candidatas: 13 de núcleo, 12 complementarias, 31 especializadas y 58 diferidas. Las referencias propuestas se distribuyen en 16 de núcleo, 12 complementarias y tres especializadas; ninguna pertenece a las 39 exclusiones. Cobertura de identidad intacta: 908 perfiles, 137 automáticos V1 y cero activaciones V2.

Permanecen abiertas las brechas de recepción sin vuelo, pliometría inicial de baja amplitud, frenada pautada y respuesta a señal. La futura selección determinista depende de validación individual, contratos de registro y equipo, compatibilidad por contexto y políticas aprobadas de progresión y recuperación. No reinterpretar kilos históricos V1. Siguiente paso propuesto, pendiente de autorización: validar individualmente las referencias del núcleo.

### C3.6.2: validación documental individual del núcleo

Revisadas las 16 referencias exactas de C3.6.1 (13 familias); 11 pueden avanzar condicionadas y cinco siguen pendientes: press de banca en máquina, dominadas, zancada trasera con mancuernas, peso muerto rumano y carrera al aire libre. El registro externo `review-c3.6.2` separa observación documental, inferencia biomecánica, literatura y requisitos por validar. No se asignaron dosis, niveles deportivos definitivos, equivalencias ni conversiones de kg históricos.

Se preservaron 908 perfiles, 137 automáticos V1 y las 39 exclusiones; ninguna activación V2. La cobertura híbrida exige contrastes de carrera exterior, bisagra y trabajo unilateral; persisten las cuatro brechas de recepción sin vuelo, pliometría inicial, frenada pautada y respuesta a señal. Siguiente paso pendiente de autorización: cerrar condiciones técnicas y de registro del núcleo; no se iniciaron complementos ni especialistas.

### C3.6.3: consolidación del núcleo y objetivo Cuerpo griego

Se conservan 11 referencias del núcleo condicionadas y cinco pendientes; se contrastaron cuatro alternativas de catálogo sin aprobar equivalencias y un contraste de interior que no cubre carrera exterior. De 12 complementos examinados, cinco son prioritarios condicionados, seis opcionales por necesidad y uno diferido. El paquete externo `design-c3.6.3` contiene registro trazable y nueve criterios futuros de aceptación para Cuerpo griego, objetivo requerido en la primera implementación operativa del motor común V2.

Las condiciones obligatorias de montaje, competencia, entorno y registro deben verificarse en el contexto. Bisagra, unilateralidad cargada y carrera exterior siguen como huecos cuando el contexto los exige; no cubrirlos con equivalencias no verificadas. Se conservan las cuatro brechas de pliometría/reactividad, las 908 identidades, 137 automáticos V1 y 39 exclusiones; cero activaciones V2. Siguiente paso pendiente de autorización: aprobar cobertura mínima por contexto y requisitos de elegibilidad antes de diseñar la política de selección.

### C3.7.1: contrato de elegibilidad contextual y cobertura mínima V2

El paquete externo `design-c3.7.1` documenta los estados confirmada, desconocida e incompatible; las fuentes admisibles y motivos por requisito; el contexto mínimo; el registro versionado sin reinterpretar V1 y la separación de elegibilidad, cobertura, prioridad, prescripción y progresión. La matriz propuesta cruza cuatro objetivos y tres niveles, con 20 casos de aceptación documentales no ejecutados. Falta de contexto y necesidad obligatoria no soportada son diagnósticos distintos; ninguno autoriza un plan parcial ni un retorno silencioso a V1.

Conservados 908 perfiles, 137 automáticos V1 y 39 exclusiones; cero activaciones V2. La matriz, las fuentes y el alcance operativo necesitan ratificación. El primer bloque propuesto es un evaluador puro y probado con fixtures sintéticos, sin selector, interfaz, API, persistencia ni catálogo operativo. No se ha iniciado la implementación.

### C3.7.2: ratificación condicionada y evaluador puro

**Decisión aprobada.** Según Erik, la alfa desplegada no tiene uso real. V2 puede evolucionar o reemplazar V1; no se exige mantener dos motores ni compatibilidad histórica deportiva absoluta. Son admisibles cambios futuros justificados en contratos, esquemas y modelos deportivos, preservando funcionalidades útiles, autenticación y seguridad auditadas. Reinicializar o eliminar datos exige verificación y autorización expresas. C3.7.2 no autoriza aplicar esos cambios.

**Implementado localmente, sin integrar.** [Evaluador puro](../backend/src/services/exercise-eligibility.domain.ts) por identidad y configuración versionadas, necesidad, contexto y política. Exige aprobación en alcance, respeta exclusiones por identidad y decide con evidencias admisibles y vigentes. Separa declaración, comprobación contextual y competencia acreditada. Motivos y referencias opacas reproducibles; sin HTTP, persistencia, reloj implícito, puntuaciones ni dosis. Una captura nueva explícita no queda vetada por históricos ambiguos; no se comparan bases de carga incompatibles.

**Artefactos y validación.** Los originales externos de C3.7.1 se conservan; verificados el contrato contra la huella registrada en la matriz y las 17 huellas de fuentes. La [ratificación](catalogo-v2/contrato-elegibilidad-c3.7.2.md) y la [matriz](catalogo-v2/matriz-cobertura-y-aceptacion-c3.7.2.json) separan cobertura estructural de factibilidad y auditoría muscular de referencias seleccionables. Híbrido completo conserva fuerza, carrera, potencia, explosividad y reactividad, sin impacto diario. Cuerpo griego sigue requerido para la primera V2 operativa: fuerza, hipertrofia, equilibrio y función, con dos estímulos musculares semanales cuando sea viable, énfasis individualizado, complementariedad y progresión.

**Resultado y continuidad.** 77/77 pruebas focalizadas (17 EL sintéticas, 57 motor V1, 3 métricas), typecheck correcto. No hay lint configurado para backend. Ver [informe de cierre](catalogo-v2/informe-c3.7.2.md). Sin cambios en las 908 identidades, los 137 automáticos V1, las 39 exclusiones ni activaciones V2. CO, PO y RE permanecen pendientes. Siguiente paso recomendado, no iniciado: especificar y autorizar por separado cobertura estructural y factibilidad de ciclo con fixtures, sin conectar el catálogo ni iniciar selección.

### C3.7.3: cobertura estructural y factibilidad del ciclo

Erik aceptó el cierre técnico local de C3.7.2 con 77/77 pruebas y autorizó C3.7.3. Implementados dos componentes puros: cobertura por necesidad a partir de dictámenes de elegibilidad y factibilidad de un único escenario sintético ya suministrado. El primero distingue faltantes de incógnitas; el segundo no deduce viabilidad de la cobertura ni calcula dosis. Se mantienen las necesidades del híbrido completo y la auditoría de equilibrio muscular de Cuerpo griego como comprobación del ciclo, no de ejercicio.

Validación local: 87/87 (10 CO sintéticas, 17 EL, 57 motor V1, 3 métricas), typecheck y diff correctos. Ver [contrato](catalogo-v2/contrato-cobertura-y-factibilidad-c3.7.3.md) e [informe y resultados CO](catalogo-v2/informe-c3.7.3.md). Sin integración, catálogo conectado, cambios de datos ni activaciones V2. PO y RE siguen pendientes. Siguiente paso propuesto, no iniciado: especificar cómo acreditar factibilidad real y conservar la vigencia del contexto entre etapas.

### C3.7.4: prioridad contextual y vigencia

Erik aceptó C3.7.3 (87/87). El [selector puro](../backend/src/services/exercise-selection.domain.ts) ordena una necesidad: exige elegibilidad, usa adecuación acreditada de una política versionada para el objetivo, estímulo, nivel y contexto, favorece continuidad comparable en igualdad y separa el desempate técnico de la preferencia deportiva. No hay puntos, rotación artificial, equivalencia por familia ni especialistas sin la necesidad correspondiente. Mantener Cuerpo griego como objetivo diferenciado de la primera V2 operativa.

La [comprobación de vigencia](../backend/src/services/exercise-selection-freshness.domain.ts) compara ámbito, equipo/configuración, evidencias, exclusiones y versiones de catálogo y política, con horizonte explícito. Un resultado obsoleto no emite un orden reutilizable; se exige reevaluar con la instantánea vigente. El [contrato](catalogo-v2/contrato-prioridad-contextual-c3.7.4.md) delimita trazabilidad, relación con PO y responsabilidades futuras de la fuente de confianza.

**Validación local:** 101/101 (14 PS sintéticas, 10 CO, 17 EL, 57 motor V1, 3 métricas); typecheck y diff correctos. No se certifica un plan, factibilidad real ni una política deportiva operativa. Sin cambios en V1, datos, catálogo, 908 identidades o 39 exclusiones; cero activaciones V2. Siguiente paso recomendado, no iniciado: especificar la fuente de instantáneas y la comprobación de vigencia de extremo a extremo antes de autorizar una integración.

### C3.7.5: orquestación y coherencia de instantáneas

Erik aceptó C3.7.4 (101/101). El [orquestador puro](../backend/src/services/sport-planning-evaluation.domain.ts) rechaza paquetes incompatibles u obsoletos y recalcula elegibilidad, cobertura, factibilidad y ordenación bajo una instantánea y versión de política comunes. Solo habilita revisión prescriptiva futura si hay cobertura suficiente, factibilidad acreditada para el fixture y orden completo en cada necesidad obligatoria activa. Sin plan, dosis, microciclos ni progresión.

El [contrato de orquestación](catalogo-v2/contrato-orquestacion-c3.7.5.md) define qué fuentes deberá resolver el servidor y cómo comparar contexto, equipo, configuraciones, evidencias, exclusiones, catálogo, política y horizonte. La vigencia global se acorta por transiciones de evidencia y deberá comprobarse de nuevo antes del futuro uso. Los sellos no autentican los datos ni proporcionan atomicidad o protección frente a concurrencia real.

**Validación local:** 114/114 (13 OR sintéticas y 101 regresiones), typecheck y diff correctos. Sin conexión al catálogo, cambios de datos, V1 modificado ni activaciones V2. Se preservan las 908 identidades y 39 exclusiones. Siguiente paso recomendado, no iniciado: diseñar y autorizar por separado la fuente de instantáneas del servidor y el mecanismo de consistencia de escritura, manteniendo fuera la prescripción.

### C3.8.1: diseño de políticas deportivas y microciclos

Erik aceptó el cierre técnico local de C3.7 con 114/114 pruebas. El [diseño científico y arquitectónico](catalogo-v2/diseno-politicas-y-microciclos-c3.8.1.md) propone composición común versionada de objetivo, nivel, perfil y contexto para fuerza, hipertrofia, Cuerpo griego e híbrido. Distingue referencias científicas de propuestas de producto y decisiones pendientes. Conserva la frecuencia de dos estímulos musculares semanales cuando sea compatible, sin duplicar aportes directos e indirectos, y trata los perfiles como énfasis editables, no como exclusiones por sexo.

Incluye comparación controlada de políticas de 4×60, una referencia inicial de 3×60 y una envolvente híbrida de 5×90 con presupuestos explícitos; son ejemplos sintéticos, no factibilidad real acreditada. Mantiene abiertas las cuatro brechas de pliometría y reactividad. Running queda preparado como modalidad independiente o combinable, sin programas de 5/10/20 km ni garantías de doce semanas. Se comprobó la aritmética de las nueve filas de presupuesto y `git diff --check`; no se repitieron las pruebas de código del bloque anterior.

**Estado:** propuesta documental pendiente de ratificación, sin modificar dominio, V1, catálogo, 908 identidades ni 39 exclusiones; cero activaciones V2. Primer bloque programable propuesto, no iniciado: contratos versionados y validador puro de políticas y descriptores con fixtures, sin generador ni prescripción. La fuente de instantáneas y la consistencia de la futura escritura siguen pendientes de autorización independiente.

### C3.8.2: contratos y validación de prescripción

Erik ratificó la arquitectura y los principios de C3.8.1; no los rangos definitivos. Implementados [contratos versionados](../backend/src/services/sport-prescription.types.ts) y un [validador puro](../backend/src/services/sport-prescription-validation.domain.ts) que reutilizan las claves de C3.7. Admiten rangos altos, distinguen fuerza, volumen y función en Cuerpo griego, y representan perfiles editables, niveles por disciplina, RPE objetivo/registrado, superseries y Running sin programas.

El [contrato de validación](catalogo-v2/contrato-validacion-prescripcion-c3.8.2.md) separa series físicas de aportes musculares, cuenta frecuencia por días en cada semana y valida presupuesto sin afirmar recuperación ni factibilidad. La aprobación es declarada y no autoriza operación. Validación local: 126/126 (12 PV sintéticas y 114 regresiones), typecheck y diff correctos. Sin conexión al catálogo, cambios de V1 ni activaciones. Se preservan las 908 identidades y 39 exclusiones. Pendiente: ratificar reglas numéricas y fuente de acreditación antes de plantear un bloque autorizado posterior; no iniciar generación ni progresión.

### C3.8.3: diseño cuantitativo de la prescripción

Erik aceptó el cierre técnico local de C3.8.2 con 126/126 pruebas. El [diseño cuantitativo](catalogo-v2/diseno-cuantitativo-prescripcion-c3.8.3.md) propone rangos de entrada y habituales por objetivo, nivel y método y separa anclas de evidencia de decisiones de producto. Cuerpo griego conserva fuerza, volumen, función y equilibrio regional, sin perfilar elegibilidad por sexo. No se han aprobado dosis operativas.

Se contrastaron cuatro borradores de 4×60 con el validador existente de C3.8.2: 16/16 sesiones dentro del presupuesto sintético. Se conserva el faltante de un segundo día directo de brazos en el ejemplo de fuerza, sin elevar el crédito indirecto. Recuperación y factibilidad deportiva no acreditadas. Híbrido mantiene fuerza, carrera, potencia, explosividad y reactividad, con cuatro brechas abiertas. Running mantiene 5/10/20 km y horizonte configurable sin programas.

**Estado:** cambio exclusivamente documental, pendiente de ratificación. Sin modificar el dominio, V1, las 908 identidades ni las 39 exclusiones preventivas; cero activaciones V2. No se repitió la suite del bloque anterior. Paso propuesto, no iniciado: ratificar las reglas y acordar un formato versionado de datos y comprobaciones de fixtures compatible con C3.8.2, sin conectar catálogo ni activar prescripciones.

### C3.8.4: políticas cuantitativas y composición sintética

Erik ratificó las hipótesis de C3.8.3 para fixtures, sin autorización operativa. [Datos versionados](../backend/src/services/sport-quantitative-bands.ts) y [compositor histórico de laboratorio](../backend/tests/fixtures/sport-microcycle-laboratory.fixture.ts) reutilizan C3.7 y C3.8.2. Ordenan candidatos elegibles y comprueban tuplas propuestas, colocan obligatorias primero y redistribuyen un cupo fijo de series por énfasis. Solo se agrupan superseries con compatibilidad en el contexto/configuración; ni el tiempo ni el intervalo de 48–72 h acreditan recuperación. No se aplica progresión.

**Validación:** 138/138 (12 MC sintéticas y 126 regresiones), typecheck y diff correctos. El [contrato](catalogo-v2/contrato-compositor-sintetico-c3.8.4.md) incluye cinco ejemplos generados, diferencias por objetivo y perfil, y límites del algoritmo voraz. Los resultados son borradores sin autorización ni ruta de persistencia. Sin catálogo conectado, V1 modificado, cambios de datos o activaciones V2; se preservan 908 identidades y 39 exclusiones. Híbrido y Running conservan sus dependencias, sin generación. Paso propuesto, no iniciado: validar casos de agenda y atribuciones/recuperación con evidencia autorizada antes de plantear un bloque operativo.

## C3.8.5 — Backtracking acotado del compositor de microciclos

Fecha: 25/12/2026.

### Implementación

Se sustituye la colocación voraz de exposiciones obligatorias
por una búsqueda determinista con retroceso y un máximo de
10000 intentos.

La búsqueda conserva elegibilidad, prioridad contextual,
disponibilidad, continuidad, restricciones y presupuesto temporal.

Los ejercicios complementarios se colocan posteriormente,
sin desplazar las exposiciones obligatorias.

### Diagnósticos

- REQUIRED_PLACEMENT_SEARCH_EXHAUSTED: alternativas agotadas.
- REQUIRED_SEARCH_LIMIT_REACHED: límite de búsqueda alcanzado.

Ninguno de estos resultados autoriza un borrador incompleto.

### Validación

- MC-01 a MC-20: 20/20.
- Suite ordinaria del backend: 536/536.
- Typecheck: correcto.
- git diff --check: correcto.

### Limitaciones

Composición exclusivamente sintética.
La búsqueda no garantiza optimalidad global ni factibilidad
deportiva real. No se han ejecutado pruebas específicas nuevas
contra PostgreSQL real ni pruebas E2E.

Sin cambios en V1, autenticación, API, frontend o base de datos.
Sin activaciones operativas V2.

## C3.9.1-C3.9.2 — Integracion documental del catalogo V2

Fecha: 25/12/2026.

Se incorpora un adaptador puro para cruzar inventario,
perfiles, exclusiones, referencias y revisiones deportivas.

### Distribucion comprobada

- 838 identidades exclusivamente documentales.
- 39 exclusiones preventivas.
- 11 referencias de nucleo condicionadas.
- 5 referencias de nucleo pendientes.
- 12 referencias complementarias.
- 3 referencias especializadas preseleccionadas.

Total: 908 identidades.

### Validacion

- 546/546 pruebas ordinarias del backend.
- DC-01 a DC-10: 10/10.
- 29 comprobaciones SHA-256 de fuentes.
- Typecheck correcto.
- Sin cambios en los archivos originales del catalogo.

### Limites

El adaptador no acredita competencia tecnica, seguridad,
adecuacion deportiva ni autorizacion operativa.

No genera dictamenes positivos de elegibilidad,
no prescribe y no persiste entrenamientos.
Se conservan los 137 automaticos V1.

No se ejecutaron nuevas pruebas de PostgreSQL real ni E2E.

## C3.9.3-C3.9.4 — Configuraciones deportivas documentales

Fecha: 25/12/2026.

Se definen 22 configuraciones candidatas de identidad exacta,
separando los datos de las reglas del dominio.

### Responsabilidades

- configuration-definitions.ts: datos de configuracion.
- catalog-v2-configurations.domain.ts: reglas y propuestas.
- check-catalog-v2-documentary.js: comprobacion real.
- catalog-v2-configurations.domain.test.js: pruebas.

### Validacion

- 908 identidades comprobadas.
- 22 configuraciones candidatas: 11 de nucleo y 11 complementarias.
- 886 identidades sin propuesta de configuracion en este bloque.
- 556/556 pruebas ordinarias.
- 10/10 pruebas CF.
- 29 comprobaciones SHA-256 correctas.
- Typecheck correcto.

### Limites

Las configuraciones son propuestas documentales.
No acreditan seguridad, competencia, prioridad ni elegibilidad.
Los modelos y ajustes concretos de maquinas siguen pendientes.
No hay autorizacion operativa ni cambios en V1.
Sin cambios en API, frontend o base de datos.

## C3.9.5-C3.9.6 — Politicas deportivas documentales

Fecha: 25/12/2026.

Se reutiliza la matriz de necesidades C3.7.2 para fuerza,
hipertrofia y cuerpo griego en los tres niveles.

Datos de vinculacion separados del dominio puro.
Las 19 configuraciones se vinculan por identidad exacta,
sin inferir equivalencias ni prioridades aprobadas.

### Validacion

- 567/567 pruebas ordinarias.
- OP-01 a OP-11: 11/11.
- 908 identidades y 22 configuraciones candidatas.
- 19 configuraciones vinculadas.
- Nueve combinaciones de objetivo y nivel comprobadas.
- 29 comprobaciones SHA-256.
- Typecheck correcto.

### Brechas y limites

Fuerza conserva una necesidad obligatoria de bisagra
sin configuracion candidata.

Hipertrofia y cuerpo griego tienen propuestas para sus
minimos documentales, sin acreditar cobertura deportiva
completa, volumen, recuperacion ni factibilidad real.

La bicicleta no se clasifica como carrera.
No hay prioridades aprobadas ni activaciones V2.
Los niveles no conceden competencia tecnica.
Sin cambios en V1, API, frontend o base de datos.

## C3.10.1 — Configuraciones documentales de bisagra

Fecha: 25/12/2026.

Se incorporan dos configuraciones de identidad exacta:

- C3.10.1-RDL-BB-01: peso muerto rumano con barra.
- C3.10.1-RDL-DB-01: peso muerto rumano con mancuernas.

Las adendas conservan condiciones de revision, fuentes,
version de configuracion y base de registro propuesta.

La ficha historica de barra conserva su diagnostico pendiente.
La nueva configuracion delimitada es una candidatura,
no una certificacion tecnica ni una autorizacion.

Se mantiene el bloqueo de exclusiones preventivas.
No se acreditan equivalencias ni conversiones de carga.

### Requisito de producto

Permitir elegir variantes compatibles con preferencias
personales, una vez acreditada su elegibilidad y sustitucion.
Conservar el ejercicio original y permitir revertir cambios
sin trasladar automaticamente cargas entre implementos.

### Validacion

- 573/573 pruebas ordinarias.
- 24 configuraciones candidatas y 21 vinculadas.
- Nueve combinaciones sin carencias minimas documentales.
- 29 comprobaciones SHA-256.
- Typecheck y git diff --check correctos.

### Limites

Sin cobertura deportiva completa acreditada.
Sin prioridades aprobadas ni autorizacion operativa.
Sin cambios en V1, API, frontend o base de datos.

## C3.10.2 — Auditoria regional deportiva

Fecha: 25/12/2026.

Se incorpora una auditoria documental por regiones
musculares y configuraciones de identidad exacta.

### Arquitectura

- regional-review-definitions.ts: datos regionales.
- sport-regional-review.domain.ts: reglas de auditoria.
- sport-regional-review.domain.test.js: pruebas.
- check-catalog-v2-documentary.js: comprobacion real.

### Validacion

- 908 identidades preservadas.
- 24 configuraciones candidatas y 21 vinculadas.
- Fuerza: 8 de 13 regiones.
- Hipertrofia y cuerpo griego: 13 de 13 regiones.
- 583/583 pruebas ordinarias.
- RG-01 a RG-10: 10/10.
- Typecheck correcto.

### Limites

La presencia de candidatos no acredita volumen,
frecuencia, recuperacion ni factibilidad deportiva.
No se contabilizan automaticamente estimulos secundarios.
Sin autorizacion operativa ni cambios en V1,
API, frontend o base de datos.

## C3.10.3 — Personalizacion del enfasis regional

Fecha: 25/12/2026.

Se incorpora la resolucion de preferencias musculares
mediante el contrato de prescripcion existente.

Los perfiles preestablecidos son editables.
Una lista explicita vacia permite un enfasis neutro.
Se rechazan regiones desconocidas y duplicadas.

### Arquitectura

- regional-emphasis-definitions.ts: datos preestablecidos.
- sport-regional-emphasis.domain.ts: resolucion y validacion.
- sport-regional-emphasis.domain.test.js: pruebas.

### Validacion

- 597/597 pruebas ordinarias.
- RE-01 a RE-14: 14/14.
- Typecheck correcto.
- Catálogo documental conservado.

### Limites

El enfasis no modifica elegibilidad, seguridad,
necesidades obligatorias ni dosis base.
Pendiente de integracion en planificaciones reales.
Sin activaciones V2 ni cambios en V1,
API, frontend o base de datos.

## C3.10.4-C3.11.3 — Laboratorio de microciclos V2

Fecha: 25/12/2026.

Se incorpora un laboratorio aislado en backend/tests,
que utiliza las identidades reales del catalogo y reutiliza
los componentes existentes del motor deportivo.

### Resultados experimentales

- Fuerza: 44 series fisicas semanales.
- Hipertrofia: 56 series fisicas semanales.
- Cuerpo griego masculino: 67 series.
- Cuerpo griego femenino: 67 series.
- Cuerpo griego neutro: 63 series.

Los escenarios de hipertrofia y cuerpo griego presentan dos
exposiciones experimentales en las 13 regiones principales: doce
musculares y una funcional (tronco), diferenciadas desde C3.12.1.
Los perfiles masculino y femenino de cuerpo griego añaden cuatro
series físicas frente al neutro (67 frente a 63), fuera del cupo
complementario. No es una redistribución pura.

### Validacion

- 612/612 pruebas ordinarias.
- CP-01 a CP-15: 15/15.
- Typecheck correcto.
- 908 identidades y 137 automaticos V1 conservados.
- 39 exclusiones preventivas respetadas en el informe.
- 29 comprobaciones SHA-256 correctas.

### Limites

Las prioridades, dosis y evidencias son experimentales.
Las ventanas regionales se suministran mediante fixtures;
no acreditan recuperacion ni optimizacion general de agenda.

Pendientes de validacion deportiva los aportes indirectos,
volumen por nivel, prioridades y progresion.

Sin autorizacion operativa, persistencia de planes,
cambios en V1, API, frontend o base de datos.

## C3.12.1 — Contratos, contabilización muscular y completitud

Bloque A de la auditoría C3.11.4, implementado localmente y pendiente
de revisión. Base: `982ad6f` en `feature/catalogo-deportivo-v2`.
No inicia el bloque B.

- El esquema 2 de prescripción identifica identidad, configuración
  versionada, familia, ocurrencia y unidades físicas. Una ocurrencia
  puede enlazar necesidades adicionales sin multiplicar series.
- El validador comparte el cómputo de trabajo y tiempo que usa el
  compositor. El total físico se deduplica por ID; las vistas directas,
  secundarias y funcionales no son aditivas. El esquema 1 experimental
  conserva su interpretación y no declara completitud.
- La completitud del esquema 2 se evalúa por semana contra criterios
  sintéticos versionados de necesidad, frecuencia, sesiones y duración.
  Los incumplimientos de mínimos y los datos insuficientes no se
  confunden con preferencias pendientes ni con inviabilidad global.
- El compositor conserva la búsqueda, los vetos y la vigencia previos.
  Si el descriptor no cumple los mínimos, devuelve diagnóstico sin
  borrador consumible. El informe del laboratorio muestra avisos de
  composición y de validación.
- Los cinco escenarios de referencia mantienen 44/56/67/67/63 series
  y sus tiempos. La separación del tronco funcional cambia la lectura
  regional, no el trabajo físico.
- Validación local: 62/62 pruebas focalizadas (15 nuevas), 627/627
  ordinarias, typecheck y comprobador documental correctos. El
  comprobador confirmó 908 identidades, 137 automáticos V1,
  39 exclusiones, 24 candidaturas, 29 verificaciones y 0 activaciones.
- No se modifican V1, API, frontend, seguridad, base de datos ni
  fuentes del catálogo. No hay activaciones, autorización operativa ni
  persistencia de planes.

Detalle: [validación de prescripción](catalogo-v2/contrato-validacion-prescripcion-c3.8.2.md#evolución-c3121--esquema-2)
y [composición sintética](catalogo-v2/contrato-compositor-sintetico-c3.8.4.md#evolución-c3121--completitud-del-laboratorio).
Erik aceptó el cierre técnico al autorizar el bloque B (C3.12.2).
Dosis deportivas, asignación dinámica, recuperación y progresión no
se implementaron en C3.12.1.

## C3.12.2 — Resolución de políticas deportivas y candidatos

Erik aceptó el cierre técnico de C3.12.1 y autorizó únicamente el bloque B.
Base `bc03d94` en `feature/catalogo-deportivo-v2`. Implementado localmente,
pendiente de revisión.

- La demanda sintética se resuelve desde C3.7.2, separada del catálogo y
  de la agenda. Las 288 configuraciones no son plantillas: 3 objetivos,
  3 niveles, 4 frecuencias de 3 a 6 sesiones, 2 duraciones y 4 perfiles.
  Cada una admite evaluación en fase de entrada y habitual.
- Se distinguen estímulos obligatorios, preferentes y contextuales.
  Los dos días regionales son objetivos preferentes; sesiones exactas y
  techo temporal son mínimos explícitos versionados junto con las
  necesidades obligatorias. No cambian con el perfil.
- El preparador reutiliza registro, revisión, auditoría regional,
  elegibilidad, selector y orquestador. Las relaciones exactas conservan
  procedencia independiente, y el cribado de dosis se comparte con el
  compositor sin inferir kilos ni duplicar búsqueda.
- El laboratorio histórico mantiene las series 44/56/67/67/63, tiempos y
  avisos. Su énfasis y agenda no son reglas de C3.12.2.
- Sin cambios en V1, seguridad, API, React, datos o fuentes del catálogo.
  No se activa V2 ni se genera o persiste un plan.

Detalle: [contrato C3.12.2](catalogo-v2/contrato-resolucion-politicas-y-candidatos-c3.12.2.md).

### Ampliación de frecuencias y ratificación arquitectónica

Las 3, 4, 5 y 6 sesiones son opciones del contrato de planificación,
independientes del nivel. Cambiar solo el número de sesiones no cambia
la demanda, los métodos, las bandas, el objetivo regional ni el énfasis.
Más días no implican más volumen o intensidad. La distribución según
complementariedad, recuperación y disponibilidad queda para el bloque C.
La cobertura documental no acredita factibilidad real.

Validación local de la ampliación: 288/288 configuraciones, 576/576
resoluciones por fase, 113/113 pruebas focalizadas y 640/640 ordinarias.
Typecheck y comprobador documental correctos: 908 identidades,
137 automáticos V1, 39 exclusiones, 24 candidaturas, 29 verificaciones
y cero activaciones V2.

**Decisión permanente aprobada.** Erik confirma que la alfa desplegada
no tiene usuarios activos. La arquitectura objetivo es un único motor
deportivo V2, sin obligación de compatibilidad deportiva histórica
indefinida ni adaptadores creados solo para conservar V1. Separar datos,
dominio y servicios; usar funciones reutilizables y contratos TypeScript,
con una implementación por responsabilidad. La futura retirada de V1
y del código obsoleto, las migraciones, la eliminación de datos y los
cambios de producción requieren bloques específicos, dependencias
revisadas y autorización expresa. Aquí no se retira ni se cambia V1.

C3.12.2 consolidado en `7f95f37` y aceptado técnicamente por Erik con
640/640 pruebas ordinarias, 288 configuraciones y 576 resoluciones.

## C.1 — Diseño de asignación semanal dinámica V2

Erik autorizó exclusivamente el diseño arquitectónico y deportivo.
El [diseño C.1](catalogo-v2/diseno-asignacion-semanal-v2-c1.md) audita
los componentes y propone evolucionar el único compositor V2 con
retroceso determinista, restricciones explícitas y presupuesto de
búsqueda. Distingue testigo factible, inviabilidad demostrada en un
alcance definido, datos insuficientes y búsqueda no concluyente.

C.1 no cambia la política regional vigente: los dos días de C3.12.2
son preferentes; una frecuencia mínima solo se exige donde la política
versionada aplicable la declare obligatoria. Mantener el trabajo
semanal independiente del número de sesiones.

Sin cambios funcionales, activación, persistencia, retirada de V1 ni
nuevas pruebas ejecutables.

### C.1.1 — Ratificación deportiva y cierre del diseño

Erik acepta la arquitectura de C.1 (retroceso determinista acotado y
reutilización del compositor V2) y ratifica dos estímulos en días
distintos por grupo muscular aplicable como mínimo obligatorio. La
política implementada en C3.12.2 aún registra dos días como preferencia;
no se modifica en este cierre documental.

El [diseño C.1](catalogo-v2/diseno-asignacion-semanal-v2-c1.md#10-c11--aplicación-propuesta-del-mínimo-y-complementariedad)
documenta los grupos propuestos, el crédito por canal, la separación
de frecuencia y complementariedad, el inventario sintético fijo,
recuperación entre microciclos, el orden lexicográfico y la aceptación
de C.2. Un veto no se supera por puntuación, y pasar de 3 a 6 días no
hace crecer el inventario ni la intensidad.

Erik aceptó C.1 y C.1.1 al autorizar C.2. Sin cambios de código ni
activación operativa en C.1.1.

## C.2 — Primera asignación semanal sintética V2

Implementada sobre `b8c731f` y consolidada en `55449ed`. La
política resuelta C3.12.2 se conserva; el borrador C.2 añade el criterio
obligatorio `group_frequency` con versión `c2-synthetic-groups-v1`:
dos días por cada uno de los diez grupos iniciales. Los haces
del hombro no multiplican días; secundarios solo con la
regla de crédito vigente y función separada. No es una lista definitiva
de grupos.

- Inventario cerrado de diez ocurrencias, 16 series de resistencia y
  cuatro unidades técnicas en el fixture aprobado; una sola dosis por
  ocurrencia y sin relleno en 3–6 sesiones exactas con techo de 60/90 min.
- Reutiliza el preparador de candidatos, recorrido de retroceso,
  materialización y validador del compositor V2. Registra ofertas,
  evidencias y versiones; un aporte a varias necesidades no multiplica
  trabajo físico. El compositor histórico conserva su salida.
- Distingue testigo factible, contradicción o agotamiento del espacio
  cerrado, contexto insuficiente, búsqueda no concluyente y entrada
  inválida. El primer testigo no se declara óptimo. Se compara el
  vector lexicográfico con datos sintéticos, sin aplicarlo a la búsqueda.
- Recuperación modelada sobre ventanas reservadas y hechos sintéticos
  direccionales entre semanas; no sobre relojes inferidos de días
  ordinales ni sobre un intervalo universal. Un dato obligatorio
  desconocido no acredita el testigo.
- Validación: 76/76 focalizadas, 653/653 ordinarias, 13 pruebas nuevas,
  comparación con ocho casos de enumeración exhaustiva pequeña y
  typecheck correcto. Comprobador documental: 908 identidades,
  137 automáticos V1, 39 exclusiones, 24 candidaturas, 29 verificaciones
  y cero activaciones V2.

Sin integración ni cambios en V1, API, frontend, autenticación,
seguridad o datos. La primera búsqueda no añade recuperación operativa,
optimización deportiva ni persistencia.

## C.3 — Optimización deportiva sintética V2

Consolidada en `c75e2bf` y aprobada por Erik (662/662). La opción explícita
`optimization` del [asignador semanal](../backend/src/services/sport-weekly-assignment.domain.ts)
mantiene el inventario cerrado y el orden de bloques de C.2. Sin esta
opción se conserva el modo de primer testigo. Se reutilizan el recorrido,
la preparación contextual, la materialización y el validador; no se
exploran inventarios distintos ni permutaciones internas de los bloques.

### Contrato sintético

La [puntuación](../backend/src/services/sport-weekly-score.domain.ts)
`c3-synthetic-lexicographic-v1` exige una referencia de fuente y minimiza,
en este orden, solo sobre testigos validados:

1. Relaciones prioritarias obligatorias calificadas como adecuadas pero
   no preferidas por el selector contextual (recuento).
2. Separaciones preferentes acreditadas e incumplidas (recuento de reglas
   conocidas en todo el espacio comparable), sin rebajar vetos.
3. Necesidades preferentes no cubiertas y pares complementarios
   incumplidos (recuento). Los pares declaran ocurrencias de papeles
   distintos, colocación conjunta o separada y referencia de evidencia.
4. Déficits de días en criterios regionales preferentes, comparados en
   el orden explícito del perfil; no se añade trabajo ni se mezclan canales.
5. Desviaciones de día preferente declaradas para una ocurrencia y
   necesidad con la misma referencia de continuidad comparable confirmada
   por el selector (recuento).
6. Segundos de preparación y transiciones del validador, sin contar
   trabajo, descanso ni reserva como coste logístico.

Desempata la clave canónica de ventanas, ofertas versionadas, dosis y
orden de bloques. La salida contiene versión, fuente, vector y desglose.
La adecuación o una necesidad preferente pueden ser constantes al
redistribuir un inventario fijo. El alcance es el problema sintético
suministrado, no una valoración de fatiga o calidad deportiva real.

La [recuperación sintética](../backend/src/services/sport-weekly-recovery.domain.ts)
usa los mismos intervalos reservados y restricciones direccionales C.2
para sesiones y bordes anterior/siguiente. Cada regla requiere evidencia
y un umbral explícito; por defecto es obligatoria. Las preferentes no
bloquean factibilidad. Una regla preferente con un dato horario o de borde
desconocido se excluye para todos los candidatos y se informa, sin ventaja
por falta de datos. Una ausencia de carga confirmada no es incertidumbre.

`FEASIBLE` entrega un testigo validado. `PROVEN_OPTIMAL` exige agotamiento
del espacio y contexto conocido; `SEARCH_LIMITED` conserva el mejor
testigo validado hasta el corte; `CONTEXT_LIMITED` indica que se agotó la
búsqueda pero quedan hechos relevantes sin acreditar. Sin testigo se
conservan los diagnósticos C.2 y no se devuelve un borrador parcial.

Validación local: 22/22 focalizadas, 662/662 ordinarias (9 nuevas),
typecheck correcto y comprobador documental con 0 activaciones V2.
Se preservan mínimos, dosis, series únicas y 3–6 sesiones exactas con
ambos techos. Sin pruebas contra PostgreSQL ni cambios en README,
OpenAPI o diagramas: no cambia ningún contrato operativo. Sin cambios
en V1, API, frontend, datos, persistencia o modalidades.

## C.4 — Consolidación y medición del compositor V2

Implementada localmente sobre `c75e2bf`. El
[asignador semanal](../backend/src/services/sport-weekly-assignment.domain.ts)
es el único compositor en `backend/src`. La antigua selección por
exposiciones, complementos voraces y superseries acreditadas queda en el
[fixture histórico](../backend/tests/fixtures/sport-microcycle-laboratory.fixture.ts):
no tenía consumidores fuera de las pruebas salvo los constructores
compartidos. El laboratorio conserva sus salidas y usa la misma
materialización base, recorrido, cribado de dosis y validador; no se
trasladan sus heurísticas ni las superseries al asignador semanal.

**Poda:** se descarta una colocación cuando una regla obligatoria que
involucra esa ocurrencia ya tiene ambos intervalos determinados y dicta
un veto. Los descendientes no pueden mover esas anclas. El cálculo es
el de recuperación existente; se mantiene la comprobación al final.
El estado desconocido y las preferencias no podan. Se conserva el
presupuesto de intentos y se informan rechazos por ventana incompatible
del mismo día, número de sesiones, solapamiento, recuperación y tiempo,
además de validaciones parciales, terminales y testigos. Los descartes
de ventana y cardinalidad preceden al cómputo de intentos.

### Medición local

Reproducir con `node backend/tests/fixtures/report-weekly-search.js`.
Diez ocurrencias; agenda restringida con dos ventanas admisibles por
ocurrencia y agenda amplia con doce ventanas (seis días por dos franjas).
Misma dosis, criterios, reglas y presupuesto de 10 000 intentos antes y
después. Milisegundos: mediana de cinco ejecuciones tras calentamiento;
referencia local, no umbral ni garantía de latencia.

| Sesiones | Restringida: intentos antes → después | Restringida: validaciones terminales antes → después | Mediana restringida (ms) | Mediana amplia (ms) |
|---:|---:|---:|---:|---:|
| 3 | 1172 → 594 | 542 → 200 | 88 → 129 | 850 → 687 |
| 4 | 1572 → 779 | 733 → 272 | 121 → 92 | 725 → 816 |
| 5 | 1634 → 800 | 692 → 260 | 139 → 73 | 723 → 809 |
| 6 | 1182 → 576 | 254 → 96 | 99 → 49 | 701 → 832 |

La agenda restringida agota el espacio, conserva 110/107/138/48
testigos y reduce intentos un 49–51 %. La amplia agota el presupuesto
en los cuatro casos: antes no encontró testigo; ahora conserva uno
validado en cada caso, sin demostrar optimalidad. Los tiempos no mejoran
uniformemente. El tamaño depende más de ventanas por ocurrencia y
restricciones que del número de sesiones aislado; en el peor caso el
espacio sigue siendo combinatorio. No se introduce otro solver.

**Validación:** 663/663 pruebas ordinarias, incluida la regresión
conjunta de óptimo, recuperación obligatoria y preferente, tiempo,
frecuencia y diagnósticos. Typecheck correcto; 29 comprobaciones
documentales y 0 activaciones V2. Sin cambios en V1, API, frontend,
datos ni modalidades; no se ejecutó integración con PostgreSQL.
Pendiente de integración.

### Bloqueos y recorrido mínimo propuesto

1. **Fijar un caso de revisión:** cuerpo griego, intermedio habitual,
   perfil neutro, cuatro sesiones de hasta 60 min, en un gimnasio
   conocido. Agenda con horas y equipo verificados por ventana;
   hoy el preparador conoce equipo del contexto y el asignador recibe
   IDs de ventanas compatibles, no verifica por sí mismo el equipo
   de cada franja.
2. **Acreditar un conjunto cerrado** de identidades y configuraciones
   reales, con revisión y vigencia, competencia, vetos, adecuación,
   familia y métodos por necesidad. Partir de configuraciones
   documentales de empuje, tracción, rodilla, posterior y tronco, y
   revisar cobertura explícita de los diez grupos. No heredar créditos
   del fixture: por ejemplo, no dar por hecho gemelos con prensa ni
   isquios con hip thrust; revisar el crédito o una alternativa
   documental como elevación de gemelos o curl femoral.
3. **Acreditar inventario y reglas:** tuplas indivisibles revisadas
   para el mismo contexto (incluidas pausas, transiciones y tiempo),
   aportes directos/indirectos/funcionales y coexistencia de relaciones,
   además de hechos de recuperación anterior y siguiente y reglas
   aplicables. Catálogo documental e identidades reales no acreditan
   esos datos. Los contratos actuales solo admiten entrada sintética
   y no autentican referencias por sí solos. Definir explícitamente
   cómo se verifica su procedencia antes de aceptar datos reales.
4. **Demostrar en revisión local y no operativa:** preparar candidatos,
   congelar el inventario validado y ejecutar el asignador con agenda
   cerrada. Mostrar cuatro sesiones, trazas de dosis y restricciones,
   cobertura y resultado de búsqueda. Un testigo completo basta
   para la demostración, sin venderlo como óptimo. Si falta evidencia
   o no hay testigo, mostrar diagnóstico, no rellenar huecos. Sin API,
   persistencia, prescripción a usuarios ni activación.

## D.1 — Demostración local con identidades reales: preparación bloqueada

Erik aprobó C.4 (663/663), consolidado en `45d7853`. D.1 resolvió la
política exacta: cuerpo griego, intermedio habitual, neutro, cuatro
sesiones de hasta 3600 s. Reproducir la revisión con
`node backend/src/scripts/check-catalog-v2-documentary.js --d1`.
El comando usa el inventario real local y el preparador V2, no los
fixtures. Verifica las fuentes documentales y lista la identidad,
configuración versionada, estado, equipo requerido y proyección regional
de cada candidato. El hash del inventario identifica la fuente revisada,
no una versión deportiva aprobada.

**Evidencia verificada:** 11 candidatos documentales en
`c3.9.3-draft-1` (6 condicionados y 5 complementarios en revisión).
Las propuestas de la preselección cubren nominalmente pecho (press
de banca), espalda alta (remo), dorsales (jalón), hombros (press
sentado), cuádriceps (prensa), glúteos (hip thrust), isquios (curl
femoral), gemelos (elevación de talones), bíceps (curl), tríceps
(pushdown) y tronco funcional (Pallof). Son proyecciones documentales,
no aportes acreditados ni una distribución semanal.

**Resultado ejecutado:** `CANDIDATES_DIAGNOSTIC_ONLY`, cero ofertas
verificadas. Sin oferta en empuje/fuerza, tracción/fuerza,
rodilla/volumen, posterior/volumen ni tronco/función. El preparador
se detiene ante `IDENTITY_VERSION_UNKNOWN`: la identidad de catálogo
y la revisión documental de la configuración existen, pero no se
suministró la versión contextual de identidad.

Para reanudar, aportar un expediente local cerrado y verificable que
vincule esas versiones con aprobación y vigencia, competencia y
requisitos de registro, adecuación, dosis indivisibles por necesidad
y aportes acreditados (directos, indirectos o funcionales). Incluir
cuatro ventanas con intervalos y equipo comprobado por franja y reglas
y hechos aplicables de recuperación intra y entre microciclos. El
contrato actual de entrada es sintético y no autentica referencias:
ningún dato de fixture ni una etiqueta de nivel sustituye esa revisión.

No se ejecutó la asignación con un inventario vacío ni se infirió
inviabilidad; no existe un entrenamiento obtenido ni se acreditaron
mínimos musculares, complementariedad, dosis o duración real. Sin
activación ni persistencia, sin V1, API, frontend o base de datos.
Validación local: 663/663 pruebas, typecheck correcto, 29 verificaciones
documentales y 0 activaciones V2.

## D.2 — Expedientes acotados de acreditación

El [expediente D.2](catalogo-v2/expedientes-d2.md) conserva identidad
documental, configuración, fuentes y condiciones de las 11 referencias
de D.1. Hay referencias nominales para los diez grupos y las cinco
necesidades, no acreditación deportiva. Falta el expediente contextual
de elegibilidad, competencia, dosis, aportes, agenda, equipo y recuperación
que permita elevarlas a ofertas. No se ejecutó asignación semanal ni se
habilitaron candidatos.

Comprobación D.2: huella del inventario y cruce dirigido de las 11
claves con perfiles, configuraciones, proyecciones y política resuelta
(10 grupos y 5 necesidades nominales). Sin repetir la auditoría de
las 908 fichas. Sin cambios de código en D.2.

## D.3 — Demostración controlada con catálogo real

Ejecutar `node backend/tests/fixtures/cuerpo-griego-d3.fixture.js`.
El [fixture](../backend/tests/fixtures/cuerpo-griego-d3.fixture.js) usa
las once referencias verificadas en D.2 y no reabre la auditoría del
catálogo. Identidades, variantes y proyecciones provienen del registro
documental. Las proyecciones se convierten en créditos de prueba
solo para su región explícita; no se atribuyen créditos secundarios.
Competencia, aprobación, versión contextual de identidad, adecuación,
equipo disponible, bases y valores de carga, tiempos y agenda son
hechos sintéticos, no acreditaciones. Las dosis se declaran como
tuplas completas, cribadas por las bandas del motor C3.8.3/C3.12.2;
no se calculan kilos con porcentajes ni se atribuye validez clínica
o deportiva a los valores.

Escenario cerrado: cuerpo griego, intermedio habitual, neutro; cuatro
ventanas de 60 min a las 18:00 de una semana local ficticia. Se simula
equipo disponible en todas, dos franjas de torso y dos de tren inferior,
y los bloques de fuerza disponibles el primer día. Las 22 ocurrencias
son indivisibles. Se comprueba separación sintética de 48 h entre
repeticiones de cada configuración y dos reglas direccionales con
esfuerzos ficticios anterior y siguiente. No es una regla universal
ni una evaluación de fatiga acumulada.

El asignador V2 reutiliza su preparador y validador sin excepciones.
Resultado: `FEASIBLE` y `PROVEN_OPTIMAL` dentro del escenario cerrado
(3582 intentos), 40 series de resistencia y 4 unidades técnicas únicas.
Días 1, 2, 4 y 6: 42:30, 30:00, 40:30 y 30:00, incluidas preparación,
pausas, transiciones y reserva. Cumple las cinco necesidades, dos
días por cada uno de los diez grupos y las 13 reglas de recuperación.
Cumple dos parejas preferentes (fuerza–función y volumen–función);
quedan preferentes fuerza de rodilla y posterior y complemento de
hombro, sin añadir dosis. El comando imprime el detalle de los bloques.

Sin persistencia, activación global, cambios de contrato o uso
operativo. La acreditación contextual real de D.2 continúa pendiente.
Validación local: 664/664 pruebas ordinarias y typecheck correcto.

## D.4 — Secuencia de jornadas independiente de la agenda

Erik acepta D.3 como demostración no operativa y ratifica que toda
secuencia de 3–6 entrenamientos se identifica como A1–A3 hasta A1–A6,
independientemente del objetivo, nivel, perfil o modalidad.

El asignador V2 devuelve `journeys` (ID y ocurrencias ordenadas) por
separado de `journeySchedule` (vínculo a día local y ventana).
En la primera composición numera las jornadas por orden de ejecución.
Al devolver la misma secuencia como entrada, busca en la nueva agenda
sin renumerar, reordenar, dividir ni fusionar jornadas. El llamante
aporta las ventanas compatibles actualizadas y el contexto de recuperación
del nuevo calendario. Los IDs son locales a la secuencia; una futura
sustitución podrá conservarlos dentro del plan, sin convertirlos en
identificadores globales de persistencia.

`day` sigue representando el día local en el borrador validable,
no la identidad de la jornada. Se conserva para contabilizar exposiciones
en días distintos, respetar disponibilidad y ordenar sesiones. Recuperación
usa intervalos acreditados del escenario, no diferencias entre índices A.
No se amplía el alcance de modalidades ni se cambia el laboratorio
histórico, V1, API, frontend o persistencia.

La demostración D.3 muestra A1–A4 con 42:30, 30:00, 40:30 y 30:00,
sin cambiar su asignación ni su óptimo sintético. Se verifican
desplazamiento con IDs y bloques intactos, recuperación incompatible,
dos ventanas del mismo día y rechazo de inversión de la secuencia.
Validación local: 666/666 pruebas ordinarias, 26/26 focalizadas y
typecheck correcto.

## E.1 — Diseño de previsualización V2 (sin implementación)

**Base:** D.4, `3dc57f0` y 666/666 pruebas históricas. Objetivo:
consultar una semana calculada por el motor V2 sin crear un plan,
iniciar sesiones ni cambiar el plan activo V1. La previsualización
no acredita un entrenamiento operativo.

### Recorrido mínimo

1. Desde Inicio autenticado, abrir **Previsualizar microciclo V2** en
   una pantalla separada (propuesta: `/preview/v2`). Seleccionar objetivo
   (fuerza, hipertrofia o cuerpo griego), nivel, perfil (neutro,
   masculino, femenino o personalizado con orden explícito de énfasis),
   techo de 60/90 min y 3–6 jornadas, sin asociar la frecuencia al nivel.
   Fase inicial del flujo: habitual, indicada en pantalla.
2. Al generar, mostrar carga y evitar solicitudes duplicadas. Presentar
   **«Demostración V2 · no es un plan operativo»** y las jornadas A1–An
   por orden, sin etiquetas de lunes a domingo. Cada jornada muestra
   duración estimada, ejercicios en orden, series, repeticiones o
   tiempo técnico, intensidad con unidad y base si aplica, y descansos
   entre series. No inventar RPE o repeticiones en un bloque técnico.
   No incluir acciones de inicio, registro, guardado ni sustitución.
3. Si no hay contexto compatible, no hay una semana factible o se agotó
   la búsqueda sin testigo, mostrar el motivo y conservar la selección
   para poder corregirla. Si existe un testigo con búsqueda limitada,
   mostrarlo sin llamarlo óptimo. Descartar respuestas de solicitudes
   anteriores al cambiar de vista o volver a generar.

### API propuesta y frontera

- **Endpoint separado:** `POST /api/sport/v2/preview`, cálculo efímero.
  Validador estricto de `objective`, `level`, `profile` (y énfasis
  cuando corresponda), `minutes` y `sessions`; usar las opciones y
  reglas del [resolutor V2](../backend/src/services/sport-policy-resolution.domain.ts),
  no las del formulario de creación V1. No aceptar agenda, dosis,
  supuestas acreditaciones, IDs de usuario ni presupuesto desde el cliente.
- **Único recorrido de dominio:** resolver política, seleccionar en
  servidor un contexto sintético versionado compatible y llamar al
  [asignador semanal](../backend/src/services/sport-weekly-assignment.domain.ts),
  que reutiliza la preparación y validación. D.3 es el primer contexto
  acreditado **como prueba**: cuerpo griego intermedio habitual, neutro,
  cuatro jornadas y 60 min. El resto de combinaciones seleccionables
  se identifican como aún sin escenario disponible hasta disponer de
  hechos sintéticos compatibles; no devolver D.3 con otra etiqueta ni
  copiar ejercicios de V1. No importar fixtures de pruebas en el servidor:
  si se aprueba implementar, reutilizar la definición de escenario en
  una fuente de demostración compartida con su prueba, nunca un borrador
  precalculado. Cualquier ejecución debe producir su propio resultado V2.
- **Respuesta mínima:** unión de resultados del motor y diagnóstico
  adicional de escenario no disponible. Para `FEASIBLE` devolver
  selección normalizada, versión del escenario, `optimality` y jornadas
  con ID estable y detalles públicos. Proyectar desde `journeys`,
  `journeySchedule`, el borrador y los presupuestos validados: duración
  y pausas del servidor, sin recalcularlas en React. Resolver el nombre
  público mediante la identidad de catálogo del escenario. Las demás
  respuestas no llevan borrador ni sesiones parciales. Incluir
  `operationallyAuthorized: false` y `persistableAsPlan: false` en los
  resultados deportivos; no exponer agenda interna, trazas de evidencia
  ni snapshots completos. Distinguir resultados de dominio (HTTP 200)
  de entrada inválida (400), autenticación/CSRF (401/403), límite de
  peticiones (429) y fallos internos (5xx), según el adaptador vigente.
- **Seguridad:** acceso autenticado y habilitación explícita del entorno
  de demostración, deshabilitada por defecto. Conservar controles
  existentes de origen, CORS, cookies y CSRF; aplicar el middleware
  CSRF también al POST efímero. `Cache-Control: no-store`, presupuesto
  de búsqueda del servidor y límite de solicitudes concurrentes o por
  usuario para evitar monopolizar el proceso. Medir el tiempo del
  escenario antes de ampliar disponibilidad. No leer datos deportivos
  de otros usuarios ni tocar escrituras de planes, sesiones o progreso.

### Frontend y aceptación futura

Reutilizar guardas de [Main](../frontend/src/components/Main/Main.jsx),
[cliente HTTP](../frontend/src/services/api.js), estilos y controles
visuales existentes y [LoadingIndicator](../frontend/src/components/LoadingIndicator/LoadingIndicator.tsx).
Añadir un servicio de consulta, formulario propio y tarjetas de solo lectura.
[PlanForm](../frontend/src/components/Main/Home/PlanForm/PlanForm.jsx)
crea planes y contiene dependencias V1; no cambiar su comportamiento.
[WorkoutCard](../frontend/src/components/Main/Plan/WorkoutCard/WorkoutCard.jsx)
depende del progreso y la navegación a la sesión: reutilizar su lenguaje
visual, no su lógica ni fabricar un progreso ficticio.

Aceptar la futura implementación cuando una solicitud D.3 produzca
A1–A4 y los tiempos y dosis validados, una combinación sin contexto
no muestre una rutina sustitutiva, y los resultados limitados y de error
sean distinguibles y accesibles. Verificar rechazo sin autenticación
o CSRF, ausencia de escrituras y de acciones de ejecución, y regresión
del recorrido V1. E.1 solo diseña: no modifica API, frontend, motor,
permisos o datos y no ejecuta pruebas funcionales nuevas.

## E.2 — Endpoint local de previsualización V2

Implementado `POST /api/sport/v2/preview`, documentado en
[OpenAPI](../backend/src/docs/openapi.yaml). Solo se monta con
`NODE_ENV=development` y `SPORT_V2_PREVIEW_LOCAL=1`; en ese modo
el servidor escucha en `127.0.0.1`. Requiere socket y Host de
loopback, Origin local exacto de `FRONTEND_URL` (por defecto
`http://localhost:5173`), sesión activa y CSRF vinculado cuando
corresponda. Se preservan CORS, la comprobación de identidad y el
control de origen alfa. Respuestas sin caché.

El cliente selecciona objetivo, nivel, perfil, minutos y jornadas.
JSON estricto de 4 KiB: no admite contexto ni presupuesto del cliente.
El resolver distingue parámetros inválidos (400 con diagnóstico)
de selección válida sin escenario (`SCENARIO_UNAVAILABLE`, 200).
Solo D.3 tiene escenario: cuerpo griego, intermedio habitual, neutro,
cuatro jornadas y 60 min. El escenario compartido con su prueba
aporta supuestos sintéticos al asignador; no importa tests, accede
a datos deportivos personales ni contiene una rutina precalculada.
El éxito proyecta A1–A4, nombres de catálogo, detalle y tiempos
validados sin devolver agenda, evidencia privada ni trazas internas.
Sin testigo no devuelve jornadas. No autoriza ni persiste el plan.

Límites de servidor: 4000 intentos, un cálculo concurrente sin cola
por proceso, 12 solicitudes autenticadas por minuto y 5 s de plazo
para el worker (429 ante saturación o cuota, 503 ante plazo agotado).
El worker ejecuta fuera del hilo HTTP y no hereda variables de
entorno. La frontera de autenticación existente sí consulta sesión
y usuario; no hay escrituras ni consultas de planes.

Sin frontend, cambios funcionales en V1 ni activación global. Para
la siguiente fase se mantiene el recorrido de solo lectura de E.1.
Validación local: 668/668 pruebas ordinarias, typecheck y Swagger
correctos. Pruebas HTTP con autenticación real del middleware y ORM
simulado; D.3 conserva A1–A4 y el óptimo en 3582 intentos. No se
forzó el timeout ni se ejecutó integración contra PostgreSQL.

## E.3 — Vista local autenticada de previsualización V2

Desde Inicio, **Previsualizar microciclo V2** abre `/preview/v2`.
La pantalla usa el cliente con sesión y CSRF existente y no llama
a creación de planes ni inicio de sesiones. Permite seleccionar
objetivo, nivel, perfil y énfasis, 60/90 min y 3–6 jornadas. Presenta
A1–An en detalles de solo lectura y muestra duración y prescripción
devueltas por la API. Distingue la ausencia de escenario, el límite
de búsqueda y los fallos HTTP. El resultado solo vive en memoria.
D.3 sigue siendo el único escenario disponible; no se cambia V1.

### Ejecutar localmente

Con dependencias instaladas, una cuenta de desarrollo y la configuración
local de base de datos y JWT existente, ejecutar desde la raíz en dos
terminales PowerShell. Mantener el mismo hostname en ambos orígenes.

```powershell
# Terminal 1: API (usar el entorno de desarrollo, no producción)
$env:NODE_ENV = 'development'
$env:SPORT_V2_PREVIEW_LOCAL = '1'
$env:FRONTEND_URL = 'http://localhost:5173'
$env:PORT = '3001'
npm.cmd run --prefix backend dev
```

```powershell
# Terminal 2: frontend
$env:VITE_SPORT_V2_PREVIEW_LOCAL = '1'
$env:VITE_API_URL = 'http://localhost:3001/api'
npm.cmd run --prefix frontend dev -- --host localhost --port 5173 --strictPort
```

Iniciar sesión en `http://localhost:5173`, abrir la vista y generar
el caso inicial: cuerpo griego, intermedio habitual, neutro, 60 min y
cuatro jornadas. El frontend solo expone la ruta en Vite de desarrollo
con la bandera e interfaz local; el backend conserva su propia guarda
independiente. No se habilita mediante un build de producción.

El ensayo HTTP de E.3 acorta únicamente la alarma para alcanzar el
timeout: usa terminación y salida reales del worker, comprueba el 503
sin jornadas y vuelve a ejecutar D.3 para verificar que el bloqueo se
liberó. Conserva la prueba de 429 durante un cálculo concurrente.

Validación: 668/668 pruebas ordinarias de backend, 13/13 unitarias
de frontend, typecheck en ambos proyectos, lint y build de frontend.
Chrome/Playwright con API simulada: 2/2 escenarios E.3 (escritorio y
390 px, redirección sin sesión, carga sin duplicar POST, A1–A4,
escenario ausente y timeout recuperable) y 19/19 regresiones de carga
existentes. El endpoint, worker y CSRF se probaron por HTTP con ORM
simulado; no se ejecutó el recorrido contra PostgreSQL real.

## E.4 — Ensayo integral local con PostgreSQL y Chrome

E.2 y E.3 aprobados localmente. El
[spec real](../frontend/e2e/sport-preview-real.spec.ts) conduce Chrome
contra Vite y Express reales, sin reemplazar respuestas. La única
interceptación del navegador bloquea orígenes ajenos al entorno aislado.
Las credenciales del ensayo son ficticias.

Resultado: 3/3 casos reales (dos de previsualización, escritorio
1440×900 y móvil 390×844, y una regresión V1). D.3 devolvió A1–A4
con 2550/1800/2430/1800 s; se consultaron todas las jornadas.
Comprobados 401 sin sesión, 403 sin CSRF y con otro origen, 400 de
parámetros, `SCENARIO_UNAVAILABLE` para seis jornadas y 429 real
reflejado en la vista. Se inspeccionaron las capturas de ambos
tamaños. No se hallaron incidencias de producto que requirieran
correcciones.

PostgreSQL 16 desechable y verificado, con 13 migraciones y semilla
de 908 ejercicios (137 automáticos V1). Antes y después de
previsualizar, planes, entrenamientos, ejercicios programados,
sesiones, historial y notas siguieron en cero. A continuación V1
creó un plan activo con tres entrenamientos y 23 ejercicios
programados; no abrió sesiones. Una nueva previsualización no
alteró esos recuentos. El ensayo no prueba dispositivos físicos
ni una base desplegada.

Regresiones adicionales: 668/668 pruebas de backend y 13/13 unitarias
de frontend. Typecheck de ambos y lint del frontend correctos.
Express y Vite se detuvieron y se verificó la retirada del contenedor
propio; no se cambiaron archivos de entorno ni se accedió a producción.

### Abrir la aplicación con PostgreSQL desechable

En PowerShell, desde la raíz y con dependencias instaladas, Docker
Desktop activo y la imagen local `postgres:16-alpine`, preparar el
entorno en la primera terminal. No usar la URL de una base existente.

```powershell
$e4Db = 'tf023_' + [guid]::NewGuid().ToString('N')
$e4Password = [guid]::NewGuid().ToString('N')
docker run --detach --name $e4Db --label trainflow.scope=e4 --tmpfs /var/lib/postgresql/data -p 127.0.0.1::5432 -e POSTGRES_USER=preview -e "POSTGRES_PASSWORD=$e4Password" -e "POSTGRES_DB=$e4Db" postgres:16-alpine
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear PostgreSQL local' }
docker exec $e4Db pg_isready -U preview -d $e4Db
# Si aún está arrancando, repetir pg_isready antes de continuar.
$e4Current = docker exec $e4Db psql -v ON_ERROR_STOP=1 -At -U preview -d $e4Db -c 'SELECT current_database()'
if ($LASTEXITCODE -ne 0 -or $e4Current -ne $e4Db) { throw 'Base desechable no verificada' }
docker exec $e4Db psql -v ON_ERROR_STOP=1 -U preview -d $e4Db -c "COMMENT ON DATABASE $e4Db IS 'disposable:$e4Db'"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo identificar la base' }
$e4Binding = docker port $e4Db 5432/tcp
if ($LASTEXITCODE -ne 0 -or $e4Binding -notmatch '^127\.0\.0\.1:[0-9]+$') { throw 'Puerto no local' }
$env:TF023_DISPOSABLE = $e4Db
$env:DATABASE_URL = "postgres://preview:${e4Password}@${e4Binding}/$e4Db"
$env:DOTENV_CONFIG_PATH = Join-Path $PWD "$e4Db.env-not-used"
$env:JWT_SECRET = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$env:NODE_ENV = 'test'
Set-Location backend
@'
import { sequelize } from "./src/config/database.js";
import { verifyDisposable } from "./tests/helpers/disposable.js";
try {
  await verifyDisposable(sequelize);
  const [rows] = await sequelize.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
  if (rows.length) throw Error("El esquema debe estar vacío");
} finally { await sequelize.close(); }
'@ | node --input-type=module
if ($LASTEXITCODE -ne 0) { throw 'No migrar: destino no verificado' }
& .\node_modules\.bin\sequelize-cli.cmd db:migrate --env test --config tests/helpers/session-family-cli.cjs
if ($LASTEXITCODE -ne 0) { throw 'Fallaron las migraciones aisladas' }
& .\node_modules\.bin\sequelize-cli.cmd db:seed --seed 20261203161434-import-exercise-catalog.cjs --env test --config tests/helpers/session-family-cli.cjs
if ($LASTEXITCODE -ne 0) { throw 'Falló la carga del catálogo' }
$env:NODE_ENV = 'development'
$env:SPORT_V2_PREVIEW_LOCAL = '1'
$env:ALPHA_WEB_DIR = ''
$env:FRONTEND_URL = 'http://localhost:5273'
$env:PORT = '3101'
node src/server.js
```

En otra terminal, desde la raíz:

```powershell
$env:VITE_SPORT_V2_PREVIEW_LOCAL = '1'
$env:VITE_API_URL = 'http://localhost:3101/api'
npm.cmd run --prefix frontend dev -- --host localhost --port 5273 --strictPort
```

Abrir `http://localhost:5273/register`, registrar una cuenta ficticia e
iniciar sesión. Desde Inicio elegir **Previsualizar microciclo V2** y
generar la selección inicial (D.3). Cambiar después a seis jornadas
para ver el diagnóstico sin rutina sustitutiva. No crear un plan V1
antes de la prueba automatizada de creación.

Para repetir el spec, con ambos servidores arrancados y la cuenta
ficticia previamente registrada, desde la raíz:

```powershell
$env:TF023_E2E_LOCAL = '1'
$env:E4_REAL_PREVIEW = '1'
$env:E2E_USER_A = 'PreviewEve'                # usuario ficticio registrado
$env:E2E_PASSWORD_A = 'LocalPreviewE4!'      # contraseña ficticia de esa cuenta
npm.cmd run --prefix frontend test:e2e -- sport-preview-real.spec.ts --reporter=list
```

Usar un proceso de API recién iniciado para tener la cuota de
previsualización intacta: el caso móvil la agota deliberadamente
para comprobar el 429. Al finalizar, parar Vite y Express con Ctrl+C;
en la terminal que conserva `$e4Db`, retirar solo el contenedor
original (`docker rm -f $e4Db`).

## F.1 — Diseño de prescripción y calidad deportiva V2

**Base verificada:** E.1–E.4 en `4579864`. D.3 valida la integración,
no la calidad operativa: todas las ocurrencias declaran dos series,
el tren inferior repite la misma sesión y los tiempos estimados son
42:30, 30:00, 40:30 y 30:00. El asignador actual coloca un inventario
fijo de tuplas completas; no elige cuántas series necesita el usuario
ni compone la dosis a partir de las bandas. No corregirlo añadiendo
series a D.3 o penalizando automáticamente los minutos libres.

### Contratos y responsabilidades

| Etapa | Entrada y salida propuestas | Límite |
|---|---|---|
| Política | Objetivo, nivel, fase y perfil → necesidades, papeles y prioridades, criterios obligatorios/preferentes y referencias de dosis. | Frecuencia y duración son restricciones de agenda, no multiplicadores de dosis. |
| Prescripción previa | Política resuelta, ofertas admisibles, aportes acreditados, historial comparable y recuperación/tolerancia conocida cuando la regla los requiera → presupuesto semanal y un conjunto finito de inventarios candidatos, sin jornada asignada. | Decide qué trabajo y con qué dosis. No vuelve a juzgar elegibilidad ni asigna días. |
| Asignación | Un inventario y agenda con ventanas, equipo y recuperación aplicable → testigo de 3–6 jornadas A1–An o diagnóstico con alcance. | Coloca trabajo indivisible, conserva mínimos y valida tiempo, recuperación y días distintos. No crea o recorta dosis para hacerlas caber. |
| Optimización | Testigos que ya cumplen restricciones → preferencia lexicográfica y desempate reproducible. | Decide qué solución factible es preferible, no qué es elegible. No afirma optimalidad fuera del espacio agotado. |

El presupuesto propuesto separa **series físicas de resistencia** por
papel de estímulo, **series directas por región** como créditos separados,
unidades técnicas y exposiciones mínimas por grupo. Si posteriormente
se incorporan otras disciplinas, cada una conserva su propia unidad.
Los créditos directos, indirectos y funcionales no se suman como series
físicas. Dos necesidades compatibles pueden compartir una ocurrencia y
una única dosis justificada; no se acredita un segundo papel solo por
usar un ejercicio que admite ambos. Mantener el mínimo D.4 de dos días
locales distintos por grupo aplicable y separar mínimos, objetivos
preferentes y topes. No convertir una banda de investigación en un mínimo
ni en un límite de seguridad individual.

Cada ocurrencia futura conserva identidad, variante/versiones, familia,
método, dosis íntegra, aportes, procedencia y compatibilidad contextual.
Las alternativas pueden cambiar tupla o variante autorizada, no
inventar piezas. RPE/RIR objetivo se distingue del observado; no deriva
kg sin anclaje comparable ni se exige una prueba máxima. Sin referencia
suficiente, no fabricar carga para satisfacer el contrato actual:
informar brecha de dosis o usar una variante admisible con otra
representación ya soportada. Un futuro contrato de carga por calibrar
requiere decisión y versión independiente. No prescribe progresión F.1.

Orden propuesto de selección: reservar primero el trabajo obligatorio
por necesidad y los créditos que deben poder repartirse en dos días;
para cada opción usar el papel, método y banda de objetivo/nivel/fase,
la referencia de intensidad y la pausa asociada a la tupla. Comparar
las combinaciones restantes por cercanía a los objetivos versionados de
volumen y por orden de énfasis, sin superar topes ni desplazar lo
obligatorio. Desempatar por continuidad acreditada y claves estables.
Si hay un compromiso real entre dos configuraciones válidas, conservar
ambas como alternativas finitas en vez de resolverlo con un calendario
implícito. La frecuencia solo se acredita al asignar los días reales.

### Reglas que debe concretar la política versionada

- **Dosis dinámica:** seleccionar una tupla coherente de series,
  repeticiones o tiempo técnico, intensidad, pausas y transiciones.
  Las bandas de [C3.8.3](catalogo-v2/diseno-cuantitativo-prescripcion-c3.8.3.md)
  son hipótesis sintéticas para cribar; no combinar sus extremos ni
  sumar simultáneamente el extremo alto de todos los grupos. La fase
  de entrada y la habitual, la evidencia y la tolerancia orientan la
  elección dentro del método; el nivel no acredita competencia.
- **Complementariedad:** fuerza protege tareas específicas y admite
  volumen de apoyo; hipertrofia protege su estímulo de volumen y no
  exige una exposición de fuerza en todos los grupos; cuerpo griego
  combina fuerza en patrones prioritarios, volumen y función. Definir
  por patrón/grupo y fase dónde se pide un segundo papel y si es
  obligatorio o preferente. No promocionar preferencias vigentes
  sin aprobación. Por ejemplo, si hay dos ofertas acreditadas de
  tren inferior, comprobar una variante con énfasis de fuerza de
  rodilla y apoyo posterior y otra con énfasis complementario, dentro
  del mismo presupuesto. No exigir esa diferencia si repetir es
  la opción mejor acreditada.
- **Variedad funcional:** elegir alternativas por papel, patrón,
  aportes, equipo y recuperación, conservando anclas comparables.
  Repetir está permitido cuando favorece calidad, aprendizaje o
  seguimiento. No rotar por azar ni por igualdad de minutos, ni
  confundir una etiqueta de familia con equivalencia deportiva.
- **Perfil y frecuencia:** neutro no añade preferencia; los presets
  editables y el énfasis ordenado redistribuyen el presupuesto útil,
  sin cambiar elegibilidad, competencia, intensidad base ni mínimos.
  La misma demanda semanal admite 3–6 jornadas para todos los perfiles,
  niveles y objetivos del diseño, siempre condicionada a factibilidad.
  Con los demás hechos fijos, variar frecuencia no sube las series,
  unidades ni intensidad; si un inventario indivisible no cabe, probar
  una redistribución explícita con los mismos totales y reevaluar pausas
  y recuperación. Si no alcanza, diagnosticar en vez de rellenar.
  Híbrido y carrera no se habilitan: mantienen sus brechas de evidencia,
  sin traducirlas a fuerza para simular cobertura.
- **Tiempo útil:** 60/90 min son techos, no metas de ocupación.
  Validar preparación, esfuerzo, pausas, transiciones y reserva con el
  único presupuesto del motor. Si queda margen y falta una preferencia
  deportiva, probar una alternativa acotada que reasigne trabajo dentro
  del presupuesto, preservando calidad y recuperación. Si no aporta
  valor acreditado, conservar holgura y explicarla. Una sesión larga no
  es mejor por duración; tampoco se acortan las pausas requeridas para
  alcanzar un objetivo. Priorizar ejercicios de mayor demanda o calidad
  en el orden de bloques cuando lo justifique la política, no por una
  regla universal de «fuerza primero».

### Reutilización y cambios mínimos

- Reutilizar [resolución de política](../backend/src/services/sport-policy-resolution.domain.ts),
  [bandas](../backend/src/services/sport-quantitative-bands.ts) y
  [preparación de candidatos](../backend/src/services/sport-candidate-preparation.domain.ts).
  Hoy las bandas filtran por método y contexto, y los rangos semanales
  son hipótesis sin aplicación automática. Añadir una política de
  presupuesto y prioridad versionada, no reemplazar ni duplicar el
  selector, los vetos o el cribado de tuplas.
- Añadir solo el paso previo que selecciona dosis admisibles y congela
  inventarios finitos, con trazas de necesidades, reglas de presupuesto y
  preferencias no atendidas. Entregar el contrato de inventario actual
  al [asignador semanal](../backend/src/services/sport-weekly-assignment.domain.ts).
  Reutilizar su búsqueda, recuperación, materialización y
  [validador](../backend/src/services/sport-prescription-validation.domain.ts)
  de tiempos/contabilidad, sin crear un segundo cálculo normativo.
  Aplicar primero a inventarios sintéticos; no eliminar la entrada fija
  de D.3 ni cambiar el endpoint local E.2.
- Ampliar métricas o la [puntuación](../backend/src/services/sport-weekly-score.domain.ts)
  solo si las restricciones y la complementariedad existentes no
  expresan un criterio aprobado. Comparar primero déficits deportivos
  y logística, nunca minutos ocupados como premio. Si se ensayan varios
  inventarios, acotar también el presupuesto total, identificar qué
  alternativas se exploraron y distinguir contexto insuficiente,
  corte de búsqueda, factibilidad y optimalidad. La inviabilidad de
  un inventario no demuestra la de todos los demás.

### Implementación propuesta por bloques

| Bloque | Entrega | Criterio verificable |
|---|---|---|
| F.2 | Política sintética versionada: presupuestos por objetivo/nivel/fase, papeles por grupo/patrón, reglas de redistribución y evidencias requeridas. | La política separa mínimos, preferencias y topes; cambiar 3↔6 o 60↔90 con los demás hechos fijos no cambia el presupuesto. Nivel/perfil no eluden un veto. |
| F.3 | Prescriptor puro de inventarios finitos desde ofertas existentes. | Un fixture comparable selecciona más de una dosis coherente sin cruzar extremos; sin oferta o carga acreditada diagnostica; misma entrada produce mismas decisiones, y las series compartidas se cuentan una vez. |
| F.4 | Integración con asignador y evaluación de calidad sintética, antes de tocar la API. | Matriz 3–6 × 60/90 con casos factibles y bloqueados; verifica mismos totales al redistribuir, A1–An, pausas, mínimos, recuperación y límites. Compara dos variantes de tren inferior complementarias y un caso en que repetir está justificado. Demuestra que una holgura no provoca relleno y que el límite no se informa como inviabilidad. |
| F.5, por aprobar | Revisión deportiva y de evidencia contextual antes de decidir una ampliación de la previsualización. | Trazabilidad de carga comparable, aportes, equipo y recuperación; revisión de calidad y regresión de D.3/E.4. No confiere autorización de persistir, iniciar ni publicar planes. |

F.1 es diseño documental. No cambia código, contratos HTTP, datos,
acreditaciones, modalidades ni activaciones. No se ejecutan pruebas
funcionales nuevas.

## F.2 — Presupuesto deportivo y evidencia V2

**Estado:** F.1 aprobado; F.2 implementado localmente, sin integrar ni activar.
[La política](../backend/src/services/sport-weekly-budget.domain.ts) recibe
una política V2 ya resuelta. Para fuerza, hipertrofia y Cuerpo griego distingue
niveles, fase de entrada/habitual y énfasis neutro, preset o editable. Híbrido
y carrera siguen sin soporte en este bloque. No genera inventarios ni recibe
ventanas de agenda: cambiar 3–6 jornadas o 60/90 min no altera el presupuesto.

- **Mínimos:** cubrir las necesidades requeridas con ofertas exactas y permitir
  los dos días locales distintos de cada grupo D.4, reutilizando sus diez criterios.
  Los mínimos por patrón no se suman como series físicas: una misma dosis puede
  satisfacer varias necesidades si está acreditada para cada una.
- **Preferencias:** crédito directo y orden de énfasis, sin añadir cupo ni
  promover un complemento a obligatorio. Fuerza protege sus tareas específicas;
  hipertrofia no exige fuerza por grupo; Cuerpo griego conserva los papeles
  complementarios por patrón y las tareas de función activa. La fase de entrada
  prefiere menos series si la cobertura obligatoria es equivalente; en habitual
  una dosis mayor debe resolver un déficit acreditado. Reutilizar la tupla
  completa de la banda C3.8.3 (series, reps o tiempo, RPE objetivo y pausa):
  fuerza habitual admite hasta cuatro series en experto, volumen habitual hasta
  cuatro en intermedio/experto; no hay una cantidad universal.
- **Techos sintéticos:** los microciclos F/H/GM de
  [C3.8.3](catalogo-v2/diseno-cuantitativo-prescripcion-c3.8.3.md)
  aportan los límites de referencia por papel, retirando sus series de tronco
  resistido (en V2 se presupuesta como función). La referencia intermedia
  habitual resultante es 20+10, 0+50 y 12+28 series de fuerza+volumen,
  respectivamente. Cada cantidad de referencia se limita al máximo de su
  banda recta por nivel y fase; no se prescribe ni el número de ocurrencias de
  esos microciclos ni sus variantes. Las unidades técnicas tienen un techo aparte:
  dos tareas por patrón funcional activo, limitadas por su banda. Los márgenes
  directos regionales de C3.8.3 son preferencias y topes del ensayo, no mínimos
  fisiológicos ni objetivos que deban cumplirse todos a la vez.
- **Contabilidad y agenda:** el informe de volumen lee el registro V2 validado:
  una carga física al papel primario, directas y secundarias por región, y
  unidades técnicas aparte. No acredita elegibilidad ni suficiencia de la semana.
  Redistribuir sin cambiar totales por papel, perder cobertura, reducir pausas o
  vulnerar recuperación. Probar trabajo alternativo solo si satisface un déficit
  útil; conservar la holgura si no. El asignador conserva A1–An y el cálculo de
  preparación, esfuerzo, pausas, transiciones y reserva.

**Fundamentación.** Las fichas de [evidencia](../backend/src/services/sport-budget-evidence.ts)
documentan población, contexto, dosis observada y límites; cada regla metodológica
vincula esas fichas con la interpretación, el supuesto numérico C3.8.3 y el estado
provisional `f2-synthetic-budget-v1`. Se contrastaron los resúmenes de
[ACSM 2026](https://pubmed.ncbi.nlm.nih.gov/41843416/) y
[Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/) en Europe PMC.
El primero apoya la especificidad y las series múltiples para fuerza y la
relación entre volumen e hipertrofia; el segundo matiza el efecto de frecuencia
y muestra rendimientos decrecientes. Ni el umbral poblacional de ACSM ni el
coeficiente de 0,5 de Pelland se convierten en dosis o créditos individuales.
Los ensayos de cargas y descansos y la escala RIR-RPE delimitan la interpretación
de las bandas; no validan los límites exactos para cada nivel, fase o perfil.

**Verificación local:** 674/674 pruebas ordinarias, incluidas las seis de F.2
(matriz de 576 configuraciones, bandas, vetos, contabilidad y techos); typecheck
del backend correcto. No se ejecutaron pruebas con PostgreSQL ni E2E.

**Continuidad:** Erik aprobó F.2 (674/674, `2c03ac4`). F.3.1 prepara
alternativas; la selección de inventarios finitos queda pendiente. F.4 queda
para integración con la asignación y evaluación
de la calidad del tiempo útil. Sin cambios en README, OpenAPI, previsualización,
V1, datos, dependencias ni despliegue. Las pruebas ordinarias no acreditan
tolerancia individual ni eficacia operativa.

## F.3.1 — Preparación de alternativas V2

Implementación local sin activar. [La preparación](../backend/src/services/sport-prescription-alternatives.domain.ts)
proyecta una alternativa por identidad/configuración versionada, necesidad
y referencia inequívoca de combinación. Reutiliza el cribado de elegibilidad,
vigencia, familia y dosis de candidatos y vincula la oferta admitida con su
papel, banda y ficha científica F.2. No vuelve a combinar extremos, inferir
carga, acortar pausas ni fusionar dos relaciones por compartir una referencia.

La elegibilidad acreditada en el contexto de ensayo y el origen sintético de
la tupla se registran por separado: ninguna alternativa acredita una dosis
real. Las necesidades sin alternativa quedan pendientes y conservan los
diagnósticos existentes. Un contexto rechazado no produce alternativas.
Un resultado parcial no demuestra suficiencia, volumen semanal ni factibilidad.

**Verificación local:** 678/678 pruebas ordinarias; cuatro escenarios nuevos
cubren tuplas de 2/3/4 series, determinismo, papeles separados, vetos,
caducidad y dosis ausentes o inválidas. Typecheck correcto.

**Continuidad:** F.3.1 aprobado con 678/678 (`82e7edc`). La selección del
inventario y la evaluación del presupuesto global corresponden a F.3.2.

## F.3.2 — Selección del inventario semanal V2

Implementación sintética local. [El selector](../backend/src/services/sport-weekly-inventory.domain.ts)
cruza las alternativas F.3.1 con un conjunto finito de oportunidades de una
instantánea. Cada oportunidad puede omitirse o usar una opción. Una opción
identifica la oferta primaria, los aportes por región y sus referencias
contextuales; pide una referencia de esfuerzo objetivo si usa RIR-RPE y de
carga comparable si usa intensidad relativa. Compartir exige una referencia
explícita, ofertas admitidas para cada necesidad, misma identidad/configuración,
misma referencia de combinación y una tupla físicamente idéntica. Las
incompatibilidades declaradas entre oportunidades no se resuelven cambiando dosis.

- **Restricciones:** una carga física al papel primario, créditos directos y
  secundarios separados por región y unidades técnicas aparte. Se aplica el
  evaluador de techos F.2 y se reservan al menos dos ocurrencias con exposición
  acreditada por cada grupo D.4, sin equiparar ocurrencias con días. Un crédito
  secundario no da exposición por defecto.
- **Preferencias:** minimizar en orden los déficits del énfasis, las necesidades
  preferentes sin cubrir y el déficit directo total. Conservar compromisos no
  dominados entre calidad y trabajo físico/técnico. En igualdad, favorecer la
  continuidad acreditada y las claves estables. Ni ocupar más tiempo ni alternar
  ejercicios por sí solos obtiene prioridad; repetir requiere otra oportunidad
  explícita y puede ser la mejor opción.
- **Resultados:** un testigo demuestra factibilidad solo del inventario.
  Sin testigo, agotar un escenario cerrado sin brechas demuestra inviabilidad
  en ese espacio; si faltan evidencias, no la demuestra. Un corte antes de un
  testigo es no concluyente. Con testigo tras un corte se informa su existencia,
  no optimalidad. Los conflictos en la declaración, como compartir dos tuplas
  distintas, se rechazan como entrada inválida.

**Límite:** no se leen jornadas ni minutos para seleccionar. La estructura de
ocurrencias conserva el contrato del asignador, pero compatibilidad temporal,
recuperación y días reales A1–An se verificarán en F.4. No se cambió la
previsualización, API, persistencia ni V1; ninguna dosis queda acreditada para
uso real.

**Verificación local:** 683/683 pruebas ordinarias, incluidas cinco de F.3.2
sobre dosis compartidas, techos y créditos, orden de entrada y agenda,
conflictos, evidencia insuficiente y cortes con o sin testigo. Typecheck
del backend y revisión del diff correctos. No se ejecutó PostgreSQL ni E2E.

## F.4.1 — Integración de prescripción y asignación V2

**Base:** F.3.2 aprobado y cerrado en `d597d20`, 683/683 pruebas ordinarias.
La integración es exclusivamente sintética y no cambia ninguna entrada de D.3.

### Auditoría previa

| Contrato | Reutilización y límite |
|---|---|
| Presupuesto semanal F.2 | Valida techos por papel y créditos sin agenda. Su proyección desde el registro V2 ahora acepta el informe ya validado, sin repetir la validación temporal. |
| Alternativas F.3.1 | Preparan la oferta exacta con versiones, evidencia y vetos en una instantánea. No acreditan una dosis real ni un reparto. Sin cambios. |
| Inventario F.3.2 | El formato coincide con el de la entrada fija del asignador. Su frontera deportiva, por sí sola, no preserva todas las opciones de colocación: el modo de integración retiene también candidatos empatados o dominados, sin cambiar el modo anterior. |
| Asignador semanal | Única búsqueda de colocación, materialización de series, A1–An y validación de recuperación. Comparte con el orquestador la validación formal de ventanas. Las restricciones del escenario se aplican por oportunidad. |
| Puntuación semanal | Se reutiliza dentro de un inventario cuando se solicita o hay preferencias de recuperación. No se comparan puntuaciones entre inventarios en F.4.1 ni se premian minutos ocupados. |
| Validación de prescripción | Único registro de tiempos y aportes materializados; verifica las exposiciones en dos días locales distintos para cada grupo D.4, no por contar ocurrencias. Sin cambios. |

### Integración y alcance de los resultados

[El orquestador](../backend/src/services/sport-weekly-prescription.domain.ts)
intenta las opciones en el orden de prescripción hasta obtener un testigo
o agotar su presupuesto. Entrega al asignador cada inventario sin recortar,
replicar ni ajustar sus tuplas; comprueba los créditos, las series por papel
y las unidades técnicas contra el registro ya validado. La holgura no decide
el volumen. No exige que todas las combinaciones de agenda sean factibles.

Las reglas sintéticas de recuperación y las ventanas permitidas se declaran
para oportunidades del espacio de selección. Una regla que referencia una
oportunidad omitida no se aplica a ese inventario; si sus anclas existen, el
asignador recibe la regla intacta. Si una variante necesita hechos distintos,
hay que declararla como otra oportunidad. No se inventan horarios ni
recuperación si faltan hechos.

El límite global consume **intentos de selección + una unidad por llamada al
asignador + intentos de asignación**. La selección y cada llamada tienen
además su propio tope; el primero se limita al máximo global y cada llamada
al saldo disponible. Es una cota sobre operaciones de búsqueda, no sobre
tiempo de CPU. Se registra la cobertura de la cartera, sus ramas rechazadas,
el rango y las alternativas de cada inventario intentado, sus diagnósticos
y los candidatos no evaluados.

Un inventario factible sin distribución se distingue con el estado de
selección y `distribution: NOT_ACCREDITED`. Sin testigo, solo se declara
inviabilidad tras agotar el espacio cerrado sin brechas y descartar todas las
distribuciones; los cortes son no concluyentes y las brechas de evidencia no
son vetos. Se devuelve un testigo validado aunque haya habido un corte, sin
declarar optimalidad global. Si la disponibilidad o recuperación faltan para
toda la cartera, no se gasta presupuesto en colocar.

### Escenarios y continuidad

| Escenario sintético | Resultado |
|---|---|
| 3, 4, 5 y 6 jornadas × 60/90 minutos | 8/8 distribuciones de un mismo inventario: 16 series de resistencia y 2 unidades técnicas, A1–An, cobertura requerida, recuperación acreditada, pausas intactas y holgura. |
| Opción preferida excede una ventana de 1150 s; otra de igual dosis semanal cabe | Primer inventario no distribuible; alternativa validada sin recortar pausas. Invariante al permutar entradas. |
| Cuatro jornadas solicitadas, tres ventanas de días distintos | Inventarios factibles sin distribución; inviabilidad en el espacio cerrado. Con espacio parcial, evidencia insuficiente; con selección cortada, no concluyente. |
| Veto sintético de recuperación | No distribuible aunque la agenda tenga suficientes días. |
| Tope global antes y después del primer testigo | Corte sin testigo o testigo acreditado sin optimalidad demostrada. |
| Agenda inválida, disponibilidad o recuperación ausente, contexto caducado | Entrada inválida o evidencia insuficiente, según el caso; sin sustituir hechos. |

**Verificación local:** 689/689 pruebas ordinarias (seis nuevas, incluida la
matriz de ocho agendas y las regresiones ordinarias de D.3); typecheck y
`git diff --check` correctos. No se ejecutaron PostgreSQL real, E2E de navegador
ni pruebas de rendimiento.

**F.4.1 aprobado en `caa37f2` (689/689). F.4.2:** comparar testigos válidos de tren inferior
con énfasis complementarios y un caso de repetición justificada. Comparar
déficits de estímulo, recuperación y logística con la misma dosis y evidencias,
sin puntuar la ocupación. Medir costes de repetir el cribado por inventario
antes de plantear caché o búsqueda intercalada. Sin cambios en API,
previsualización, frontend, persistencia, catálogo, dependencias, V1,
híbrido/carrera ni despliegue.

## F.4.2 — Evaluación de calidad deportiva V2

El [ensayo](../backend/tests/fixtures/sport-weekly-quality.fixture.js) usa el
asignador, la puntuación y el presupuesto F.2 vigentes. Mantiene mismo inventario,
ventanas, equipos, hechos y pausas, y cambia solo el orden intrajornada;
A1–A4 se mantienen en días 1, 2, 4 y 6. El estímulo posterior de fuerza
comparte su tupla con volumen sin volver a cargar series.

| Variante | Primer bloque de A2 / A4 | Lectura |
|---|---|---|
| Alternada A | Rodilla / posterior | Mantiene los dos pares complementarios en sus jornadas. |
| Alternada B | Posterior / rodilla | Mismos créditos y recuperación; invierte la prioridad de orden. |
| Repetición | Rodilla / rodilla | Mismas configuraciones, dosis, pausas y anclas de continuidad confirmadas en el ensayo; sin déficit adicional. |

Las tres empatan en los criterios puntuados: 8 ocurrencias requeridas con
adecuación no preferente, 0 interferencias, 4 necesidades preferentes sin
cubrir, 0 déficits de los pares definidos, 0 déficits de continuidad y
2800 s de preparación/transiciones. Cumplen todos los mínimos, incluidos
los diez grupos en dos días distintos, con 16 series de resistencia y
4 unidades técnicas. Las dos separaciones acreditadas son de 342 000 s
entre ventanas reservadas. Tiempos: 23:20 / 26:30 / 23:20 / 26:30, bajo
el techo de 60 min sin relleno. El orden se describe, no se puntúa: falta
aprobar cuándo priorizar un bloque y cómo medir su efecto (técnica,
rendimiento y tolerancia). Las claves estables no son mérito deportivo.

El [informe reproducible](../backend/tests/fixtures/report-weekly-quality.js)
cuenta entradas reales a la preparación con el inspector de Node, excluida
la construcción del fixture. Sin alternativa: 1 asignación y 2 preparaciones;
con rechazo inicial y alternativa: 2 asignaciones y 3 preparaciones. En una
medición local con Node 24.21.0, 31 muestras tras 10 calentamientos:
mediana 2,86 ms y p90 3,68 ms por preparación aislada en el escenario con
alternativa. No mide la latencia total ni escala del catálogo. La selección y
el asignador repiten el cribado sobre la misma instantánea; no se añadió caché
ni se eliminó la revalidación.

**Verificación local:** 690/690 pruebas ordinarias, incluido el ensayo de tres
variantes; typecheck y `git diff --check` correctos. Sin PostgreSQL real ni E2E.

**F.5, por aprobar:** revisar dosis/atribuciones, carga comparable y tolerancia
fuera del ensayo, decidir criterios de orden y contrastar el coste en escenarios
representativos antes de optimizar. Si se propone reutilizar preparación,
demostrar que caducidad, cambios de evidencia y vetos invalidan correctamente
la reutilización. No ampliar previsualización ni activar planes por este ensayo.

## F.5.1 — Acreditación contextual de prensa e hip thrust

**Estado:** revisión documental completada desde F.4.2 (`01dc3df`).
**Cero ofertas acreditadas en contexto real verificadas para estas dos
configuraciones o sus complementos.** Se reutilizan las proyecciones y
condiciones de [D.2](catalogo-v2/expedientes-d2.md) y la separación entre
participación y crédito de [C3.8.3](catalogo-v2/diseno-cuantitativo-prescripcion-c3.8.3.md).
La evidencia de un protocolo orienta una atribución; no confirma una
tupla, una exposición en un día ni tolerancia para una persona concreta.

| Configuración de F.4.2 | Evidencia verificable | Dictamen documental, no operativo |
|---|---|---|
| `leg-press-machine` — `RODILLA:volume` | [Martín-Fuentes et al., PMID 32605065](https://pubmed.ncbi.nlm.nih.gov/32605065/): revisión de sEMG en variantes de prensa; predominio de los vastos y actividad del gastrocnemio medial dependiente de la fase. [Kinoshita et al., PMID 41630124](https://pubmed.ncbi.nlm.nih.gov/41630124/): 17 adultos sin entrenar, comparación contralateral, 12 semanas y RM; crecimiento de vastos y cuádriceps global, sin aumento significativo del recto femoral en prensa. También observó crecimiento del glúteo mayor en su protocolo específico. | Cuádriceps como destino principal respaldado, sin equiparar cabezas ni transferir el resultado entre máquinas. La actividad aguda del gastrocnemio no acredita el crédito directo usado en el fixture, ni un día indirecto. No se asigna un crédito adicional glúteo a esta configuración sin contraste contextual. |
| `hip-thrust-barbell-bench` — `POSTERIOR:strength` y `POSTERIOR:volume` compartidos en el ensayo | [Plotkin et al., PMID 37877099](https://pubmed.ncbi.nlm.nih.gov/37877099/): 34 jóvenes sin entrenar, nueve semanas supervisadas, RM y pruebas de fuerza. Aumento del glúteo mayor, poco o ningún crecimiento isquiotibial en ambos grupos y mejora específica en el 3RM del ejercicio entrenado. La sEMG glútea no predijo de forma consistente la hipertrofia. | Glúteo mayor como destino principal respaldado. El resultado no demuestra ausencia de participación isquiotibial, pero no acredita crédito directo ni día indirecto de isquios. Tampoco acredita que la tupla concreta de F.4.2 sirva para ambos papeles. |

### Hechos contextuales pendientes

| Aspecto | Prensa | Hip thrust |
|---|---|---|
| Equipo | Identificar modelo, geometría, asiento/respaldo, plataforma, seguros y franja disponible. | Identificar banco y anclaje, barra, discos, acolchado y montaje; comprobar estabilidad y disponibilidad. |
| Rango y técnica | Registrar inicio/fin de flexión de rodilla y cadera, colocación del pie y ajuste; comprobar repetibilidad, apoyos y control sin convertir la tarea en flexión plantar. | Registrar recorrido de cadera, altura del banco y apoyo de pies; observar control de pelvis y tronco, y distinguir extensión de cadera de compensación lumbar. |
| Base de carga | Registrar lectura de esa estación y, si carga por discos, qué masa se añade y qué incluye la lectura; sin convertirla a resistencia efectiva ni compararla con otra máquina sin calibración. D.3 usa `machine_reading` sintética; el escalar `external_total` genérico de F.4.2 no la sustituye. | Registrar masa externa total de barra y discos, distinguiéndola de lecturas de máquina. El peso de F.4.2 es ficticio, no una referencia comparable individual. |
| Evidencia para ambos | Comparar solo variante, equipo, rango, base y condiciones equivalentes; justificar por papel la tupla íntegra, esfuerzo objetivo/calibración y pausas. Adjuntar observación de técnica, respuesta durante y después, y recuperación para repetir, con referencia opaca, revisión, alcance y vigencia según D.2. Sin observación, tolerancia desconocida; no fijar ángulos, kilos ni umbrales universales. | Mismo criterio. |

### Cobertura y vías para cerrar las brechas

- **Revalidación en memoria de F.4.2:** al retirar únicamente prensa→gemelos
  e hip thrust→isquios, la estructura de las tres variantes sigue válida,
  pero quedan **8/10 grupos** con la frecuencia sintética mínima: gemelos e
  isquios quedan en **0/2 días** cada uno. Cuádriceps y glúteos se conservaron
  para aislar el efecto; ese recuento no es frecuencia real acreditada.
- **Alternativas ya inventariadas, aún no acreditadas en contexto real:**
  `standing-calf-raise` para gemelos ([Kinoshita et al., PMID 38156065](https://pubmed.ncbi.nlm.nih.gov/38156065/),
  ensayo longitudinal de flexión plantar) y `seated-leg-curl` para isquios
  ([Maeo et al., PMID 33009197](https://pubmed.ncbi.nlm.nih.gov/33009197/),
  ensayo longitudinal de flexión de rodilla). El [fixture D.3](../backend/src/data/sport-preview-d3.js)
  verifica **2/2 días sintéticos (locales 2 y 6, 2 series por día)** para cada
  complemento con crédito directo explícito. Es una comprobación separada:
  no se transplantaron ofertas ni se demostró que cupieran en F.4.2. Sin
  evidencia de oferta, equipo, pausas, aportes y recuperación de un contexto
  real, el cierre de cobertura permanece pendiente.
- **Siguiente paso:** revisar los expedientes exactos de las dos
  configuraciones y, si procede, de los complementos. Solo tras acreditar
  ofertas y créditos, volver a comprobar dos días distintos, tiempo,
  recuperación y presupuesto sin sumar series compartidas ni rellenar huecos.
  La previsualización actual, los fixtures y el motor permanecen intactos.

**Validación:** comparación contrafactual de las tres variantes en memoria,
comprobación de los dos complementos D.3 y 29/29 pruebas focalizadas del
asignador, previsualización y calidad; `git diff --check` correcto. No se
repitieron la suite completa, typecheck ni E2E: el cambio es documental.

## F.5.2 — Reconstrucción de cobertura sintética

**Base:** F.5.1 aprobado en `d5debc5`. La [prueba comparativa](../backend/tests/sport-weekly-coverage-reconstruction.test.js)
conserva los tres testigos de F.4.2 (dos órdenes alternados y repetición).
Sobre copias, elimina solo prensa→gemelos e hip thrust→isquios. Las tres
asignaciones fijas resultan inviables con **8/10 grupos**: gemelos e isquios
quedan en **0/2 días**, sin cambiar cargas ni redistribuir los créditos.

Para reconstruir, se toman las tuplas completas, los aportes documentados
y las reglas sintéticas de separación de gemelos de pie y curl femoral
sentado de D.3. Las ofertas se preparan como hechos de ensayo en la
instantánea de F.4.2 con referencias sintéticas propias; no se trasladan
aprobaciones entre contextos. Cada complemento se coloca una vez en A2
y otra en A4, sin alterar los bloques originales, su orden ni las ventanas
de A1–A4 (días 1, 2, 4 y 6).

| Comprobación | Original F.4.2 | Reconstrucción, en las tres variantes |
|---|---|---|
| Frecuencia | 10/10 sintéticos, incluidos los dos créditos cuestionados | 10/10 en dos días distintos; gemelos e isquios en días 2 y 6 mediante sus propios ejercicios |
| Resistencia | 16 series (8 fuerza, 8 volumen) | 24 series (8 fuerza, 16 volumen); **+8** directas de complementos, no una redistribución de dosis constante |
| Trabajo técnico | 4 unidades | 4 unidades. Presupuesto F.2 dentro de los techos físicos, por papel, técnicos y regionales |
| Tiempo A1–A4 | 23:20 / 26:30 / 23:20 / 26:30 | 23:20 / 34:00 / 23:20 / 34:00 bajo 60 min; cada complemento conserva 120 s de pausa, 45 s de transición y su tupla íntegra |
| Recuperación y complementariedad | Pares inferiores satisfechos | Sin déficits en los pares de complementariedad o continuidad originales; separación de los complementos: 342 000 s entre ventanas, frente al mínimo sintético D.3 de 48 h |

Con 26:30 como techo en ambas ventanas inferiores, la configuración ampliada
es inviable por tiempo: el asignador no produce borrador ni comprime pausas.
Conservar las 16 series originales y añadir esos cuatro bloques indivisibles
también es incompatible con un hipotético límite de 16 series; no se ensayó
un rediseño que retirase otros bloques. Estos resultados no acreditan la
carga, la recuperación ni los aportes en un contexto real. Se mantienen el
motor, la previsualización, API, frontend, V1 y las activaciones sin cambios.

**Verificación local:** 692/692 pruebas ordinarias (dos nuevas), typecheck y
`git diff --check` correctos. Sin PostgreSQL real ni E2E.

## F.5.3 — Condiciones de integración funcional V2

**Estado:** cierre de revisión y diseño F.5; no habilita ninguna función
operativa. F.5.2 aprobado en `0c51930` (692/692). Se reutilizan las
identidades/configuraciones versionadas de [D.2](catalogo-v2/expedientes-d2.md),
el contraste F.5.1 y los contratos F.2–F.4. No se extendió la revisión al catálogo.

| Resultado | Puede entregar | Qué impide pasar al siguiente estado |
|---|---|---|
| Propuesta inicial | Objetivo, preferencias, restricciones y patrones candidatos; qué datos faltan. Una demostración sintética puede mostrar tuplas y jornadas si identifica su origen ficticio y no se presenta como recomendación personal. | El nivel declarado no acredita competencia, ni la banda poblacional equivale a dosis. Una ventana declarada no confirma equipo ni recuperación. |
| Prescripción individual | Una tupla completa por oferta elegible, con referencia vigente de variante, contexto, método, carga o unidad técnica, esfuerzo, aportes por canal y tolerancia aplicable. Presupuesto y restricciones deben cumplirse. | Sin observación y procedencia admisible no se pueden materializar valores faltantes ni habilitar una ejecución. Sin comprobación de agenda, una prescripción no confirma días repartibles. |
| Entrenamiento ejecutable | Inventario íntegro distribuido en A1–An, con equipo/ventanas vigentes, dos días distintos por grupo, pausas, tiempos y recuperación comprobados. | Además del testigo deportivo requiere contrato autorizado de propiedad, persistencia, inicio/registro y compatibilidad con los flujos existentes. Ningún testigo sintético satisface esa puerta operativa. |

**Bloqueos reales.** No se verificaron ofertas acreditadas en contexto real
para prensa, hip thrust ni los dos complementos revisados. D.2 identifica
configuraciones y condiciones; no autoriza créditos, cargas o frecuencia.
F.5.2 demuestra que unas ofertas sintéticas distintas recuperan 10/10 grupos,
pero añade ocho series; no resuelve tolerancia, comparabilidad de la máquina,
ni criterios de orden. Los contratos de preparación y composición vigentes
son `SYNTHETIC_ONLY` y la compleción es de borrador. El motor actual no
convierte un kg desconocido en una alternativa materializable: no relajar
el validador para simular una dosis real. Estas brechas bloquean la
previsualización **individual**, no un futuro ensayo sintético claramente
separado con su propia aprobación.

**Sin historial.** Distinguir «sin registros propios disponibles», «antecedente
real verificado» y «desconocido/no comparable». La falta de datos de TrainFlow
no confirma inactividad previa ni ausencia de fatiga. Proponer fase de entrada
por calibrar, recoger expectativas, disponibilidad/material declarados y
experiencia como restricciones, y señalar qué validación falta. No copiar
cargas de D.3, inferir 1RM o RPE, ni convertir ausencia en `ABSENT` para
recuperación sin corroboración. Solo considerar peso corporal o una tarea
técnica si la configuración, competencia y contexto se acreditan de modo
independiente. Cuando la variante requiere calibrar carga, describir la
calibración como pendiente; reunir una observación comparable de variante,
rango, base de carga, repeticiones, esfuerzo, técnica y tolerancia antes de
prescribirla, sin exigir un test máximo. Si se autoriza registrar esa
observación, el acceso debe quedar limitado al propietario; no añadirlo al
flujo actual ni dar valor acreditado a una autodeclaración.

### Recorrido mínimo propuesto

1. **Aprobar un solo escenario local sintético** sobre identidades D.2:
   Cuerpo griego, intermedio habitual, perfil neutro, 4 jornadas/60 min,
   con ofertas y recuperación explícitas por configuración. F.5.2 es un
   testigo fijo y no debe darse por resultado del selector dinámico:
   reproducir cobertura, presupuesto y pausas con la cartera dinámica primero.
2. **Añadir un adaptador de escenario al worker de previsualización, en un
   bloque posterior.** Selección explícita de la demostración dinámica;
   el servidor arma la instantánea a partir del escenario versionado y
   ejecuta el orquestador V2 existente. No permitir que el cliente inyecte
   evidencia, equipo confirmado o kilos a través de ese adaptador.
   Preservar D.3 como demostración distinta y nunca como sustituto silencioso
   de un escenario dinámico que falte o falle. Proyectar solo jornadas,
   totales y diagnósticos autorizados; no devolver expedientes ni incorporar
   acciones de guardar/iniciar. Acordar por separado el discriminador del
   contrato, la etiqueta visible y el tratamiento de cada estado.
3. **Conservar controles y regresiones.** Mantener autenticación, CSRF,
   origen local, lectura sin persistencia, `no-store`, aislamiento del
   worker, cuota y límite de ejecución vigentes; acotar intentos y tamaño
   de la cartera antes de exponerla. Probar éxito, caso no soportado,
   escenario sin evidencia, tiempo/límite agotado, ausencia de escrituras,
   D.3 y creación V1. El formulario y la ruta operativa V1 se conservan.
   Antes de valorar una fase individual, aprobar cómo emitir/vencer la
   evidencia contextual y el protocolo de entrada; decidir persistencia e
   inicio en un bloque posterior.

### Rendimiento integral del dominio

Node 24.21.0 local; 8 calentamientos y 31 mediciones por caso, muestras
intercaladas, sin instrumentación de cobertura ni construcción del fixture
dentro de la medida. Se cronometra la llamada completa al dominio:

| Caso | Mediana | p90 | Máximo | Trabajo observado |
|---|---:|---:|---:|---|
| D.3 fijo, optimización de su espacio cerrado | 577,1 ms | 610,7 ms | 621,8 ms | 3582 intentos de asignación |
| V2 dinámico, primer inventario distribuible | 61,6 ms | 68,8 ms | 81,7 ms | 2046 intentos de selección + 1 llamada + 32 intentos de asignación |
| V2 dinámico, primero inviable y segunda alternativa factible | 100,3 ms | 109,2 ms | 135,5 ms | 2814 intentos de selección + 2 llamadas + 74 intentos de asignación |

No es una comparación de velocidad entre motores: D.3 optimiza un inventario
fijo diferente y V2 termina al encontrar un testigo. Los tiempos no incluyen
HTTP/worker ni predicen la latencia o memoria del adaptador aún no implementado.
Medido aparte, el worker actual de D.3 desde su creación hasta salida, con
respuesta validada y un worker nuevo por muestra: 11 muestras tras un
calentamiento, mediana 988,0 ms, p90 1160,6 ms y máximo 1323,0 ms. No incluye
navegador, autenticación, HTTP ni PostgreSQL. El plazo existente de 5 s es
un corte de seguridad del worker, no una promesa de latencia.
La revalidación por inventario sigue vigente. Medir aislamiento, memoria, cuota,
cortes y casos más grandes con el adaptador candidato antes de aprobar su
ampliación; no confundir el límite de intentos con una garantía de latencia.

### Regresión D.3 / E.4

- **30/30** pruebas focalizadas del asignador D.3, previsualización y
  reconstrucción F.5.2. No se repitió la suite ordinaria completa ni
  typecheck en este bloque documental.
- **3/3 E.4 reales**: escritorio, móvil y creación/lectura V1, con
  Chrome, Express/Vite y PostgreSQL desechable verificado (13 migraciones,
  908 ejercicios, 137 automáticos V1). Se usaron otros puertos loopback
  porque los habituales estaban ocupados, sin modificar el spec ni los
  servidores originales; solo se ajustaron orígenes en una copia temporal.
  Se mantuvieron A1–A4 (2550/1800/2430/1800 s), los controles de seguridad,
  el caso sin escenario y la cuota. Recuentos plan/entrenamiento/programados/
  sesión/historial/notas: `0/0/0/0/0/0` antes y después de previsualizar;
  `1/3/23/0/0/0` tras generar V1 y sin cambios al previsualizar de nuevo.
- D.3 HTTP autenticado tras crear V1, cuota fresca: cinco respuestas
  secuenciales tras un calentamiento, mediana **1132 ms**, intervalo
  **1114–1220 ms**, incluyendo HTTP, validación de sesión y worker, sin
  medir renderizado de navegador. Es la ruta actual, no una proyección
  de latencia del V2 dinámico aún no conectado.
- Retirados los servidores y el contenedor propios del ensayo; sin
  cambios de entorno persistentes, producción ni contratos operativos.
  `git diff --check` correcto.

## G.1 — Generación semanal dinámica experimental

**Base:** F.5.3 aprobado en `d483df9`. El
[escenario G.1](../backend/src/data/sport-weekly-experiment-g1.ts)
resuelve Cuerpo griego / intermedio habitual / neutro / 4×60 min con las once
identidades D.2 y sus proyecciones de un solo grupo por configuración. Las
ofertas, cargas, competencia, estaciones, disponibilidad y recuperación
pertenecen a una instantánea ficticia independiente, no a D.3 ni a F.5.2.
Se ofrecen dos oportunidades por estación, con alternativas de papel en
jalón y de 2/3 series en press de banca. Las ventanas restringen el sector
de equipo, no fijan el día de una ocurrencia ni el orden de bloques.

El selector existente forma inventarios bajo F.2 y descarta ramas que ni
sumando una exposición por oportunidad restante pueden alcanzar un mínimo
D.4. Esta cota no acredita días. El orquestador pasa las preferencias
de complementariedad declaradas al puntuador existente; solo el asignador
valida las jornadas reales del escenario. Se registra la tupla, el papel,
la referencia de combinación y la evidencia sintética de cada oferta.

| Jornada | Día local | Tiempo | Trabajo |
|---|---:|---:|---|
| A1 | 1 | 44:30 | 12 series de resistencia + 2 unidades Pallof |
| A2 | 2 | 30:30 | 8 series; posterior de fuerza y rodilla de volumen |
| A3 | 4 | 37:30 | 12 series de resistencia |
| A4 | 6 | 31:00 | 8 series; posterior de volumen y rodilla de fuerza |

Resultado: **10/10 grupos en dos días distintos**, sin heredar gemelos de
la prensa ni isquios del hip thrust. **40 series físicas (12 fuerza,
28 volumen) y dos unidades técnicas**, dentro de F.2; el hip thrust de A2
satisface una necesidad adicional de volumen con las mismas dos series.
Dos pares complementarios satisfechos. Diez reglas de separación cumplidas
(mínimo sintético 48 h; 71 h o 95 h entre ventanas). La pausa íntegra es de
180 s para fuerza, salvo 150 s en la tupla compartida; 120 s para volumen y
75 s para Pallof. Los tiempos incluyen 45 s de transición por bloque y
600/300 s de preparación/reserva por jornada. El orden es el del testigo,
no una preferencia deportiva acreditada.

**Trazabilidad y límites:** 795 intentos de selección (tope 2000), 6
inventarios retenidos y uno evaluado; 1200 intentos de asignación (tope por
inventario), una llamada, **1996/5000** unidades de búsqueda global.
La selección agotó su espacio declarado; hubo testigo antes del corte de
asignación y no se afirma optimalidad. La tercera serie de banca no cabe
en los techos del escenario. El segundo bloque técnico y la inversión de
papeles del jalón permanecen como opciones, no como dosis obligatorias.
Queda sin oferta el complemento preferente de hombro; eso no invalida el
grupo hombros D.4. Una agenda de tres ventanas para cuatro jornadas
demuestra inviabilidad del espacio cerrado; con límite cero se informa
búsqueda no concluyente. No se fabrican jornadas ni se rellena el tiempo.

Sin integración con el worker, API ni frontend. No se modificaron D.3,
V1, persistencia, catálogo operativo ni activaciones. La posible
demostración local requiere aprobación y contrato de entrada separados.

**Medición local:** Node 24.21.0, 5 calentamientos y 21 muestras, desde la
construcción del escenario con la matriz ya cargada hasta el testigo validado:
mediana 207,6 ms, p90 235,5 ms y máximo 242,8 ms. No incluye HTTP ni worker.
**Verificación:** 695/695 pruebas ordinarias (tres nuevas: testigo y
determinismo, selección al retirar una oferta y agenda/límite incompatibles),
typecheck y `git diff --check` correctos. No se repitió E.4 ni PostgreSQL real.

## G.1.1 — Calidad deportiva y tiempo útil

**Base:** G.1 consolidado en `f0826c8` (695/695). El mismo
[escenario sintético](../backend/src/data/sport-weekly-experiment-g1.ts)
genera Cuerpo griego, intermedio habitual, neutro con 4×60 y 4×90. Solo cambia
el techo de las ventanas; no cambian la política de dosis, las ofertas, los
días, los hechos contextuales ni los límites de búsqueda.

| Jornada | Ejercicios (mismo orden y dosis en las dos agendas) | Tiempo en ambas | Holgura 60 / 90 |
|---|---|---:|---:|
| A1 · día 1 | Banca, Pallof, tríceps, jalón, curl en polea, press sentado, remo | 44:30 | 15:30 / 45:30 |
| A2 · día 2 | Hip thrust, prensa, curl femoral, gemelos de pie | 30:30 | 29:30 / 59:30 |
| A3 · día 4 | Banca, tríceps, jalón, curl en polea, press sentado, remo | 37:30 | 22:30 / 52:30 |
| A4 · día 6 | Hip thrust, prensa, curl femoral, gemelos de pie | 31:00 | 29:00 / 59:00 |

**143:30** estimados en ambas: **59,8 % / 39,9 %** de sus techos. El total
incluye 40:00 de preparación y 20:00 de reserva; esfuerzo estimado 21:00,
pausas 46:45 y transiciones 15:45. No es tiempo bajo tensión medido. Son las
mismas tuplas G.1: 40 series de resistencia (12 fuerza, 28 volumen), dos
unidades Pallof, RPE objetivo 7 en resistencia y ningún RPE observado; no se
cambian las bases de carga ni las pausas de 180/150/120/75 s. Ambas cubren
10/10 grupos en dos días distintos y satisfacen los dos pares complementarios
inferiores. La recuperación sigue cumpliéndose: al ocupar la ventana
**reservada** de 90 min el cálculo conservador baja de 71/95 h a 70:30/94:30 h.
No se acortó ninguna pausa ni se añadió trabajo por disponer de más minutos.

### Lectura deportiva y decisiones pendientes

- **Presupuesto y regiones.** El techo F.2 de 40 series en este objetivo,
  nivel y fase proviene del microciclo sintético C3.8.3, no de un límite
  fisiológico. Hay 24 series físicas de torso (8 fuerza, 16 volumen) y 16
  inferiores (4 fuerza, 12 volumen); 4 directas en cada uno de los diez grupos
  acreditados en el ensayo, con hombro cubierto solo por deltoides anterior
  y sin créditos secundarios contabilizados. Cuatro es el borde inferior
  de la banda preferente regional de 4–8 para este perfil, no un mínimo
  fisiológico. El tronco aporta dos unidades técnicas aparte. Los intervalos
  F.2 de otras fases y niveles no certifican
  una dosis individual. [ACSM](https://pubmed.ncbi.nlm.nih.gov/41843416/) apoya
  especificidad de carga para fuerza y una relación poblacional entre
  volumen e hipertrofia; [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/)
  encuentra rendimientos decrecientes. Ni el valor de referencia poblacional
  se convierte en un mínimo por región ni se traslada la ponderación analítica
  de secundarios a series físicas.
- **Complementariedad y equilibrio.** A2 protege posterior de fuerza y rodilla
  de volumen; A4 invierte los papeles. A1 concentra fuerza de torso y A3
  refuerza el volumen. Esto acredita la mezcla sintética, no una adaptación
  observada ni una proporción torso/pierna universal. No se evaluó la
  superioridad del orden. Las dosis 2×6 y 2×10 tienen papeles distintos,
  no equivalencia de estímulo. No recortar pausas para mejorar densidad
  (ensayo de [Schoenfeld et al.](https://pubmed.ncbi.nlm.nih.gov/26605807/)).
- **Accesorios.** D.4 no equivale a cubrir cada cabeza del deltoides;
  lateral y posterior suman 0 series directas. Las elevaciones laterales
  y pájaros en máquina tienen proyecciones documentales: [PMID 39593452](https://pubmed.ncbi.nlm.nih.gov/39593452/)
  y [PMID 24947920](https://pubmed.ncbi.nlm.nih.gov/24947920/), sobre activación
  electromiográfica, no hipertrofia individual ni acreditación del contexto.
  Propuesta: comparar por separado una sustitución de la segunda exposición
  de press sentado (volumen), conservando el ancla de fuerza y el mínimo de
  hombro, y medir el crédito nuevo y el perdido. No eliminar curl, tríceps,
  gemelos o curl femoral para liberar cupo sin revalidar sus grupos.
  Si el objetivo aprobado requiere conservar las dosis existentes y cubrir
  ambas regiones nuevas, comparar primero sustituciones a dosis constante.
  Solo si el coste en cobertura/calidad resulta inaceptable, proponer y
  aprobar una nueva envolvente F.2, con tolerancia y recuperación acreditadas
  y contraste de beneficio marginal. No se amplió la cartera en esta revisión.
- **Superseries y preparación.** [Iversen et al.](https://pubmed.ncbi.nlm.nih.gov/39072654/)
  respalda estudiar ahorro de tiempo, no superioridad ni igualdad de fuerza
  para todo par. El asignador semanal actual usa series rectas; antes de
  añadir una superserie hace falta acreditar par ordenado concreto, equipo,
  rondas, pausa y desempeño sin perjudicar el esfuerzo prioritario, según
  [C3.8.4](catalogo-v2/contrato-compositor-sintetico-c3.8.4.md).
  Los 10 min de preparación por jornada son una reserva genérica del
  fixture, no series de aproximación ni calentamiento validado. El ensayo
  de [Ribeiro et al.](https://pubmed.ncbi.nlm.nih.gov/32971729/) observó
  respuestas agudas distintas en banca y sentadilla con diferentes
  aproximaciones en hombres entrenados. Justifica estudiar aproximaciones
  específicas al primer esfuerzo exigente y cambios de patrón, sin copiar
  porcentajes ni fijar una duración universal. Separar esas aproximaciones
  de las series de trabajo y comprobar calidad, transiciones y pausas antes
  de introducirlas. Los dos techos dejan margen; no se obliga a consumirlo.

Quedan pendientes de aprobación el énfasis deltoideo para este perfil, el
protocolo específico de preparación y el eventual ensayo de sustituciones
o superseries. Sin cambios en F.2, API, interfaz, V1 o activaciones.

**Verificación:** 10/10 pruebas focalizadas del escenario G.1 y presupuesto
F.2 (una nueva comparación 60/90), typecheck y `git diff --check` correctos.
No se repitieron la suite ordinaria completa, E.4 ni PostgreSQL real.

## G.1.2 — Resolución experimental del déficit deportivo

El [escenario versionado](../backend/src/data/sport-weekly-experiment-g1.ts)
genera Cuerpo griego/intermedio habitual/neutro con las mismas oportunidades,
reglas de recuperación y presupuesto para 4×60 y 4×90. Solo cambia el techo
de tiempo. Se conservan G.1 como control y F.2 original para políticas no
optadas. El [presupuesto F.2 experimental](../backend/src/services/sport-weekly-budget.domain.ts)
usa 40–62 series físicas como rango de exploración, con 12–16 de fuerza y
28–46 de volumen; extremos inferiores de referencia, no obligatorios.
El margen de 22 permite 8 series para lateral y posterior (2×2 por cabeza),
hasta 4 extra de fuerza y hasta 10 extra en volumen compuesto. Se prefieren
7 directas en pecho, dorsales y espalda alta (3+4), y 6 en cuádriceps y
glúteos (2+4), dentro del 4–8 regional de C3.8.3. Se cierra primero la brecha
de hombros, sin trasladar créditos de otro ejercicio ni aumentar por horario:
a igualdad de calidad se prefieren menos series. El margen no se generaliza
a otros objetivos, niveles ni fases; resolverlos sigue usando su F.2.

**Evidencia e hipótesis.** Las referencias ya revisadas en G.1.1 (ACSM y
Pelland) respaldan especificidad y rendimientos decrecientes, no los números
exactos. Las proyecciones EMG orientan la selección de elevación lateral con
mancuernas y pájaros en máquina, sin acreditar hipertrofia individual. La
compatibilidad se declara para las dos tuplas exactas y ordenadas de cada
par, con estaciones contiguas ficticias: lateral + curl de bíceps, y
pájaros + extensión de tríceps. No se empareja fuerza. Las cuatro
superseries son de dos rondas, 20 s entre componentes, 120 s entre rondas
y 45 s tras el bloque. Se conserva la pausa íntegra de 180/150/120/75 s
en trabajo recto. El criterio de recuperación de 48 h es del fixture:
mínimo observado 71 h / 70 h 30 min sobre ventanas reservadas. No se
infiere recuperación individual ni desempeño a partir de esas reglas.

Se estiman 30 s por serie de fuerza y 40 s por serie de volumen de 10
repeticiones; no son cadencias prescritas. La preparación general es de
4 min por jornada más 4:10 antes de cada ancla de fuerza: dos aproximaciones
submáximas en la misma configuración (6 y 3 repeticiones), con pausas y
transición contabilizadas. Se reutiliza Ribeiro como razón para estudiar la
preparación específica, no para trasladar porcentajes. No se sugieren kg
de aproximación, no se cargan al presupuesto físico y hay 5 min de reserva
por jornada. Los kg y RPE objetivo 7 de las ofertas son sintéticos.

| Jornada | 4×60 | 4×90 |
|---|---|---|
| A1 · día 1 | **59:30** · Banca 3×6, jalón 3×6, press sentado 2×10, remo 4×10, dos pares de hombro/brazo | **64:20** · Banca 3×6, jalón 3×6, press sentado 2×6, remo 4×10, dos pares |
| A2 · día 2 | **38:00** · Hip thrust 2×8, prensa 4×10, curl femoral y gemelos 2×10 cada uno, Pallof 2×30 s | **38:00** · Igual |
| A3 · día 4 | **57:50** · Press sentado 2×6, remo 2×6, banca y jalón 4×10 cada uno, dos pares | **56:30** · Remo 3×6, banca y jalón 4×10 cada uno, press sentado 2×10, dos pares |
| A4 · día 6 | **38:30** · Prensa 2×6, hip thrust 4×10, curl femoral y gemelos 2×10 cada uno, Pallof 2×30 s | **38:30** · Igual |

Cada ejercicio de los pares tiene 2×10 por jornada de torso. Ambas semanas
cubren 10/10 grupos D.4, cada uno en dos días, y 4 series directas en dos días
para cada cabeza del deltoides (G.1: 4/0/0). Se satisfacen los seis pares de
complementariedad del escenario; las jornadas inferiores invierten el
énfasis de fuerza entre cadena posterior y rodilla. La semana corta suma
**193:50** (80,8 % del techo; 60 series, 14 de fuerza) y la larga **197:20**
(54,8 %; 61 series, 15 de fuerza). Ambas suman 46 series de volumen y cuatro
unidades técnicas. Confirman +50:20 / +53:50 estimados frente a G.1 (143:30;
59,8 % / 39,9 %). En 60, espalda alta queda en 6 directas de las 7 preferidas;
la serie marginal de remo en 90 cierra esa brecha. El inventario largo suma
**120:50** solo en estaciones de torso, limitadas a dos ventanas: no cabe
en 4×60 con ese equipo y esas pausas aunque se reordene. No se infiere que
toda cartera posible tenga ese límite ni se rellena la holgura inferior.

**Arquitectura y validación.** El selector y el orquestador existentes
eligen inventarios y los pasan al mismo asignador. La
[composición de bloques](../backend/src/services/sport-weekly-delivery.domain.ts)
solo agrupa y prepara ofertas seleccionadas; el validador existente
recuenta tiempo, dosis y días. La recuperación verifica cada componente.
Se observan 8 402/12 000 y 7 201/12 000 unidades de búsqueda global
respectivamente; hay cortes de selección y asignación, sin prueba de
optimalidad. Suite ordinaria backend **699/699** (incluye G.1, D.3, V1 y
3 casos G.1.2), typecheck y `git diff --check` correctos. Sin E.4, PostgreSQL
real ni validación deportiva individual. No cambian README, OpenAPI,
diagramas, contratos HTTP, frontend, persistencia o catálogo operativo.
No se localizó tarjeta específica G.1.2 en Trello; no se modificó el tablero.
Sin commit, push ni activaciones.
