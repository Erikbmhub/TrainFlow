# TrainFlow

**Versión documental 1.3 · 16/12/2026**

Your training. Your progress.
[Abrir TrainFlow — Demo en producción](https://trainflow-vs1r.onrender.com)
Aplicación web Full Stack para generar planes de fuerza y entrenamiento híbrido, registrar el rendimiento deportivo, consultar información detallada de los ejercicios y seguir la evolución por ciclos.

Erik Buitrago Martín · The Bridge · Prueba técnica Full Stack · Diciembre de 2026

## Demo y enlaces

| Recurso | Acceso |
| --- | --- |
| Aplicación | [TrainFlow en producción](https://trainflow-vs1r.onrender.com) |
| API REST | [Backend — planes](https://trainflow-backend-piu9.onrender.com/api/plans) |
| Swagger | [Documentación interactiva](https://trainflow-backend-piu9.onrender.com/api-docs) |
| Health check | [Estado de la API](https://trainflow-backend-piu9.onrender.com/api/health) |
| Código fuente | [GitHub](https://github.com/Erikbmhub/TrainFlow) |

Demo compartida, sin autenticación: los cambios afectan a los datos comunes. No introducir datos personales reales. El backend gratuito puede tardar en responder al primer acceso.

## Estado del proyecto

Desde TF-016, React recupera la sesión al recargar, renueva el acceso y protege las rutas deportivas. El backend comprueba la identidad y la propiedad de los datos en cada operación protegida.

| Entorno | Alcance |
| --- | --- |
| Producción (main) | Demo deportiva compartida, sin autenticación. |
| Desarrollo (`develop`) | TF-016 y TF-067 integradas mediante PR #34 y #35. |
| TF-023 | Integrada en develop por PR #36 (`cd79b23`). |
| `feature/TF-068-training-engine` | [Training Engine V1](docs/TRAINING_ENGINE.md) local. Requiere migración 11 y sincronización del catálogo en entorno aislado. |

## Documentación del proyecto

| Documento | Finalidad |
| --- | --- |
| [README.md](README.md) | Uso, instalación, arquitectura y funcionalidades. |
| [AGENTS.md](AGENTS.md) | Directrices de colaboración con asistentes de IA, prioridades y estrategia de producto. |
| [SDD.md](docs/SDD.md) | Especificación técnica, reglas de negocio, decisiones, criterios de aceptación y roadmap. |

La evolución se organiza mediante tarjetas Trello y ramas Git por objetivo, aplicando Spec-Driven Development (SDD).

## Funcionalidades

### Registro e inicio de sesión en desarrollo

1. Abre [Registro local](http://localhost:5173/register) e introduce nombre de usuario, correo, contraseña y confirmación. Puedes mostrar u ocultar las contraseñas.
2. Al crear la cuenta, la sesión comienza automáticamente. Si ya tienes cuenta, abre [Inicio de sesión local](http://localhost:5173/login) y usa tu nombre de usuario o correo y tu contraseña.
3. Tras el acceso vuelves a Inicio, donde puedes generar un plan o recuperar el activo.
4. Al recargar, espera a que se compruebe la sesión. Si falla la conexión, pulsa **Reintentar**. Sin sesión, Inicio, plan, entrenamiento e historial te llevan al login. Si ya tienes sesión, registro y login te llevan a Inicio.
5. En la cabecera verás tu nombre de usuario y la opción de cerrar sesión. El cierre se comunica a las demás pestañas. Si cambias de cuenta, la pestaña anterior invalida la identidad previa.

Los formularios muestran errores de validación y de la API, y bloquean envíos simultáneos. Mientras esperas, los botones e Inicio muestran un indicador deportivo que respeta el tema y la preferencia de movimiento reducido. Consulta el [README del frontend](frontend/README.md) para conocer las reglas y los comandos.

### Indicadores de carga y recuperación (TF-067)

La mancuerna señala la operación en curso. Al generar, pausar o reanudar un plan, guardar una serie o cerrar sesión, el botón indica la espera. El historial y el progreso se consultan por separado. En un entrenamiento puedes registrar series mientras se carga el historial de cada ejercicio. La ficha muestra los datos disponibles aunque la imagen tarde o falle.

Si el servidor confirmó el cambio y falla la consulta posterior, usa **Reintentar consulta** para actualizar los datos. Si pierdes la conexión durante el envío, el servidor podría haber guardado el cambio aunque aparezca un error. Recupera la conexión y comprueba el plan, la sesión o las series registradas antes de repetir la acción.

### Planificación deportiva

- Elige fuerza o híbrido, iniciación o intermedio (3–6 días) o experto (4–6). Las sesiones se diseñan dentro de un máximo de 60 o 90 minutos. El sexo se registra sin determinar capacidades.
- El programa dura 12 semanas deportivas. Cada una termina al avanzar todos sus días. Las semanas 4, 8 y 12 reducen volumen y esfuerzo. El último cierre completa el programa. Los planes previos conservan su funcionamiento.
- En fuerza, si hay series comparables, puedes aceptar el peso orientativo o escribir el tuyo. Ver una sugerencia deja el campo vacío. Registra siempre tu RPE real. En intervalos registra el esfuerzo realizado en cada repetición.
- Los planes son experimentales para adultos sanos y presuponen acceso al material indicado. Revisa las fichas antes de entrenar y adapta los descansos a tu recuperación.
- En TF-056 cada usuario puede tener un único plan activo. La demo pública mantiene el límite global.
- Posibilidad de pausar y reanudar planes conservando su progreso.
- Entrenamientos ordenados por día y bloques deportivos.
- Desbloqueo progresivo de entrenamientos y avance automático entre ciclos.

### Registro y seguimiento

- Registro de series con peso, repeticiones, tiempo o distancia según el ejercicio.
- RPE obligatorio (esfuerzo percibido de 1 a 10).
- En TF-023, inicia explícitamente el entrenamiento. Puedes recargar y retomar la ejecución abierta.
- El progreso cuenta series planificadas confirmadas. Tras completarlas puedes añadir hasta diez más por ejercicio sin aumentar el porcentaje.
- Corrige o elimina series y guarda un comentario privado debajo de cada ejercicio. Las referencias muestran las últimas series y el último comentario de entrenamientos propios finalizados, cada uno con su fecha.
- Finaliza al completar la sesión o confirma el cierre parcial. Si hay series, el cierre avanza al siguiente día o ciclo. Con solo comentarios se conserva el texto sin avanzar. Si la ejecución está vacía, puedes descartarla con confirmación.
- Consulta el historial desde tu cuenta. Eliminar una serie histórica conserva los avances anteriores.

### Catálogo y detalle de ejercicios

- Catálogo maestro de 908 ejercicios, con selección automática restringida.
- Ficha detallada de cada ejercicio mediante ventana modal.
- Ilustraciones anatómicas generadas mediante IA en formato WebP.
- Descripción e instrucciones de ejecución.
- Información sobre músculos principales y secundarios.
- Información sobre equipamiento, categoría y tipo de movimiento.
- Acceso a vídeos demostrativos de YouTube.
- Diccionario de traducciones de etiquetas deportivas en español e inglés.
- Consulta del detalle sin realizar peticiones adicionales a la API REST.
- Sistema reutilizable de normalización y sincronización del catálogo.

### Experiencia de usuario

- Interfaz responsive.
- Temas claro y oscuro.
- Componentes reutilizables.
- Iconografía mediante Lucide React.

## Capturas

<table>
<tr>
  <th>Configuración del plan</th>
  <th>Plan y progreso por ciclos</th>
</tr>
<tr>
  <td><img src="docs/images/home-create.png" width="360" alt="Formulario de creación de plan"></td>
  <td><img src="docs/images/plan.png" width="360" alt="Plan activo en el ciclo 2"></td>
</tr>
<tr>
  <th>Registro de series</th>
  <th>Entrenamiento completado</th>
</tr>
<tr>
  <td><img src="docs/images/exercise-completed.png" width="360" alt="Series con peso, repeticiones y RPE"></td>
  <td><img src="docs/images/workout-completed.png" width="360" alt="Entrenamiento completado al 100 por ciento"></td>
</tr>
<tr>
  <th>Historial de planes</th>
  <th>Reanudación de planes pausados</th>
</tr>
<tr>
  <td><img src="docs/images/history.png" width="360" alt="Historial con estados de planes"></td>
  <td><img src="docs/images/paused-plans.png" width="360" alt="Planes pausados disponibles para reanudar"></td>
</tr>
</table>

## Arquitectura y tecnologías

TrainFlow utiliza una arquitectura Full Stack con separación de responsabilidades entre presentación, comunicación HTTP, lógica de negocio y persistencia de datos.
```mermaid
flowchart LR
    A[React Router / Main] --> R[Registro y login]
    R --> V[Validación local y auth.service.ts]
    V --> B[api.js / Axios]
    A --> P[Pantallas y servicios deportivos]
    P --> B
    B -->|HTTP / JSON y cookies| C[Express: rutas y validadores]
    C --> D[Controladores]
    D --> E[Servicios: lógica de negocio]
    E --> F[Modelos y asociaciones Sequelize]
    F --> G[(PostgreSQL / Neon)]
```

| Capa | Tecnologías |
| --- | --- |
| Frontend | React, Vite, JavaScript, TypeScript incremental, CSS, Axios, React Router, Lucide React |
| Backend | Node.js 24, Express 5, Sequelize 6, pg, JavaScript y TypeScript incremental, Argon2id, jsonwebtoken y express-rate-limit |
| Base de datos | PostgreSQL, Neon |
| Seguridad y validación | Helmet, CORS, express-validator, dotenv |
| Testing y API | Node.js test runner, Supertest, Playwright (Chrome), Swagger/OpenAPI |
| Recursos gráficos | WebP, ilustraciones anatómicas generadas mediante IA |
| Despliegue y gestión | Render, Neon, Git, GitHub, Trello |

### Separación de responsabilidades

| Frontend (frontend/src/) | Responsabilidad |
| --- | --- |
| components/ — Header, Main, Footer | Estructura, navegación y presentación. |
| Pantallas de Inicio, Mi plan, Entrenamiento e Historial | Configurar planes, consultar rutinas, registrar series y visualizar progreso. |
| Register y Login | Formularios de acceso, validación local y navegación a Inicio. |
| LoadingIndicator | Estado de carga reutilizable en Inicio y formularios. |
| ExerciseCard | Presentación y registro del ejercicio programado. |
| ExerciseDetail | Visualización de la ficha detallada del ejercicio mediante ventana modal. |
| services/ | Centralizar peticiones HTTP a la API; plan.service.js gestiona operaciones sobre planes. |
| utils/exerciseLabels.js | Diccionario de traducciones de etiquetas deportivas. |
| index.css, App.css y CSS de componentes | Variables globales, temas, layout y estilos locales BEM. |

| Recursos estáticos | Responsabilidad |
| --- | --- |
| frontend/public/images/exercises/ | Almacenamiento de las ilustraciones de ejercicios en formato WebP. |

| Backend (backend/src/) | Responsabilidad |
| --- | --- |
| routes/, validators/ | Endpoints y validación de entradas. |
| middlewares/, types/ | Autenticación, autorización, CSRF y tipos de identidad para Express. |
| services/auth.service.js | Credenciales, firma de JWT y ciclo de vida de sesiones. |
| controllers/ | Recibir solicitudes y devolver respuestas HTTP/JSON. |
| services/ | Generación de planes, transiciones de estado, registro y cálculo del progreso. |
| models/, config/ | Modelos, asociaciones y conexión a PostgreSQL. |
| data/templates/ | Plantillas de fuerza e híbrido para el generador. |
| data/catalog/ | Selección, adaptación y catálogo normalizado de ejercicios. |
| data/raw/ | Datos originales del proveedor externo. |
| scripts/ | Normalización, transformación y validación del catálogo. |
| docs/ | Contrato OpenAPI. |

Las migraciones, seeders y pruebas se mantienen en el backend. El frontend no accede directamente a PostgreSQL: consume la API mediante sus servicios.

### Flujo de la sesión deportiva

1. React coordina inicio, recuperación, progreso y cierre mediante `useWorkoutExecution.ts`. El cliente `workout-session.service.ts` comunica las acciones a Express. Ante una respuesta incierta se consulta el estado antes de repetir una escritura.
2. `workout.routes.js` aplica autenticación, CSRF en escrituras y validación. `workout-session.controller.ts` traduce las solicitudes y respuestas HTTP. El servidor obtiene el propietario de `req.user.id`.
3. `workout-session.service.js` coordina transacciones, propiedad, versión y referencias. `workout-session.domain.ts` calcula progreso, cierre y avance. `workout.service.js` gestiona las series. React envía versión al editar y borrar. La edición requiere ejecución abierta y plan activo.
4. PostgreSQL permite una ejecución activa por plan. Completar las series no cierra automáticamente el entrenamiento. El cierre registra el avance una sola vez por plan, ciclo y entrenamiento. Cerrar la sesión de autenticación deja intacta la ejecución deportiva.

## Gestión del catálogo de ejercicios

La fuente Kinetic contiene 908 identificadores. Las 61 adaptaciones históricas y las 847 de la ampliación cubren esa misma descarga. El único maestro es `backend/src/data/catalog/exercises.json`. La interfaz recibe solo los ejercicios del plan. Las consultas de V1 filtran `automatic` en PostgreSQL y comprueban la identidad y los requisitos de cada posición. Los clientes sin nivel conservan la selección `legacy`.

El catálogo se almacena en PostgreSQL y se consulta mediante el backend, evitando depender de solicitudes en tiempo real a un proveedor externo de ejercicios.

### Información de los ejercicios

Cada ejercicio puede contener:

- Nombre.
- Descripción.
- Instrucciones de ejecución.
- Categoría deportiva.
- Músculo principal.
- Músculos secundarios.
- Equipamiento.
- Nivel de dificultad.
- Tipo de movimiento.
- Tipo de registro.
- Ruta de la imagen.
- URL del vídeo.
- Fuente de origen.
- Identificador externo.

### Flujo de normalización e importación

```mermaid
flowchart TD
    A[kinetic-es.json] --> E[Normalizador]
    B[selected-exercises.json] --> E
    C[exercise-overrides.json] --> E
    N[exercises-expansion.json] --> E
    D[exercise-images.json] --> E
    L[Archivos WebP del frontend] --> F
    E --> F[Validación de datos e imágenes]
    F --> G[exercises.json]
    G --> H[Seeder: UPSERT]
    H --> I[(PostgreSQL)]
    I --> J[API REST]
    J --> M[Workout / ExerciseCard]
    M --> K[ExerciseDetail]
    L --> K
```

### Responsabilidades de los archivos

| Archivo | Responsabilidad |
| --- | --- |
| kinetic-es.json | Catálogo original de ejercicios procedente de Kinetic. |
| selected-exercises.json | Selección histórica de 61 ejercicios. |
| exercises-expansion.json | Fuente adicional de 847 adaptaciones, pendiente de revisión deportiva. |
| exercise-overrides.json | Adaptación de los datos al modelo deportivo de TrainFlow. |
| exercise-images.json | Asociación de imágenes mediante el identificador externo del ejercicio. |
| normalize-exercise-catalog.js | Selección, normalización, asignación de imágenes y validación. |
| exercises.json | Catálogo normalizado utilizado por el seeder. |
| 20261203161434-import-exercise-catalog.cjs | Inserción y actualización de ejercicios en PostgreSQL. |

### Validaciones del normalizador

El proceso de normalización comprueba:

- Existencia de los archivos de imágenes asociados.
- Formato de los nombres de las imágenes.
- Ausencia de slugs duplicados.
- Integridad de los ejercicios seleccionados.
- Existencia de las adaptaciones deportivas.
- Número de ejercicios normalizados.
- Ausencia de identificadores externos duplicados.
- Campos obligatorios.
- Categorías deportivas permitidas.
- Tipos de registro permitidos.
- Músculos y equipamiento.
- Estructura de los ejercicios.
- Campos opcionales.

Si alguna validación falla, el proceso se detiene antes de generar el catálogo actualizado.

### Sincronización del catálogo

**TF-068** permite ejecutar `catalog:normalize` sin base de datos. El seeder requiere el esquema 11. Los comandos de CLI siguientes son la referencia general del proyecto y pueden apuntar a Neon. Para ensayos de esta rama usa únicamente el [procedimiento aislado](docs/TRAINING_ENGINE.md#ensayo-aislado).

Desde la raíz del proyecto:

```bash
# Normalizar y validar el catálogo
npm run --prefix backend catalog:normalize

# Importar o actualizar el catálogo en PostgreSQL
npm run --prefix backend catalog:seed

# Ejecutar el proceso completo
npm run --prefix backend catalog:sync
```

El comando catalog:sync ejecuta primero la normalización y, únicamente si finaliza correctamente, sincroniza el catálogo con PostgreSQL.
```mermaid
flowchart TD
    A[npm run catalog:sync] --> B[catalog:normalize]
    B --> C{Validaciones correctas}
    C -->|No| D[Detener proceso]
    C -->|Sí| E[Generar exercises.json]
    E --> F[catalog:seed]
    F --> G[Transacción PostgreSQL]
    G --> H{Existe source + external_id}
    H -->|No| I[INSERT]
    H -->|Sí| J[UPDATE]
    I --> K[(Catálogo sincronizado)]
    J --> K
```

### Importación mediante UPSERT

El seeder utiliza la combinación única de source y external_id para identificar los ejercicios.

La operación UPSERT permite:

- Insertar nuevos ejercicios.
- Actualizar los ejercicios existentes.
- Evitar registros duplicados.
- Conservar los identificadores internos UUID.
- Mantener las relaciones con los entrenamientos.
- Conservar los historiales deportivos.
- Actualizar imágenes y vídeos.

Los campos multimedia existentes se protegen frente a nuevos valores nulos mediante COALESCE.

La importación se ejecuta dentro de una transacción de PostgreSQL. Si se produce un error durante la operación, la transacción se revierte.

Este sistema permite ampliar el catálogo progresivamente sin eliminar ni recrear tablas.

Para TF-068 no se autoriza sincronizar Neon. La CLI de desarrollo y sus guardas son independientes del ensayo desechable. La sincronización de producción requiere un procedimiento específico.

### Recursos multimedia

Hay 114 WebP locales. Si falta la URL o falla la carga, la ficha omite la imagen y su contenedor. Al incorporar un WebP, actualiza el mapa por identificador y regenera y sincroniza el maestro en el entorno autorizado. La siguiente lectura mostrará la imagen sin cambiar React.

Características:

- Formato WebP.
- Nomenclatura de archivos en inglés.
- Almacenamiento estático en el frontend.
- Asociación mediante external_id.
- Visualización mediante image_url.
- Representación visual de los músculos implicados.
- Enlaces a vídeos demostrativos externos.

Ejemplo de asociación:

```json
{
  "d586b5aa-c2f4-4cb5-8038-d10b03c3b763": "barbell-bench-press.webp"
}
```

Ejemplo de ruta normalizada:
/images/exercises/barbell-bench-press.webp
Las imágenes se almacenan en:
frontend/public/images/exercises/
Las ilustraciones están pendientes de una revisión anatómica y técnica exhaustiva. Su objetivo es servir como referencia visual complementaria a las instrucciones del ejercicio.

### Visualización del detalle

```mermaid
flowchart LR
    A[(PostgreSQL)] --> B[API REST]
    B --> C[Workout]
    C --> D[ExerciseCard]
    D -->|Abrir detalle| E[ExerciseDetail]
    F[exerciseLabels.js] --> E
    G[Imágenes WebP] --> E
    E --> H[Ventana modal]
```
El componente Workout recupera los datos necesarios del entrenamiento mediante la API.

La información del ejercicio se transmite a los componentes hijos mediante props.

Al abrir ExerciseDetail, se reutilizan los datos que ya están disponibles en el frontend, evitando una nueva petición a la API REST o una consulta adicional a PostgreSQL.

El navegador carga la imagen como recurso estático y los vídeos se consultan mediante enlaces externos.

## Modelo entidad-relación

### Esquema local de TF-068 · ER v3

![Relaciones entre usuarios, sesiones y datos deportivos](docs/images/er-diagram.svg)

### Relaciones y claves

9 tablas de negocio · 9 claves primarias UUID · 11 relaciones de uno a muchos.
```mermaid
erDiagram
    USERS ||--o{ USER_SESSIONS : mantiene
    USERS ||--o{ TRAINING_PLANS : posee
    TRAINING_PLANS {
        uuid id PK
        uuid user_id FK
        varchar status
        varchar level
    }
    TRAINING_PLANS ||--o{ WORKOUTS : contiene
    WORKOUTS ||--o{ WORKOUT_EXERCISES : programa
    EXERCISES ||--o{ WORKOUT_EXERCISES : referencia
    WORKOUT_EXERCISES ||--o{ EXERCISE_HISTORY : registra
    TRAINING_PLANS ||--o{ WORKOUT_SESSIONS : delimita
    WORKOUTS ||--o{ WORKOUT_SESSIONS : ejecuta
    WORKOUT_SESSIONS ||--o{ EXERCISE_HISTORY : agrupa
    WORKOUT_SESSIONS ||--o{ EXERCISE_SESSION_NOTES : contiene
    WORKOUT_EXERCISES ||--o{ EXERCISE_SESSION_NOTES : contextualiza
    USERS {
        uuid id PK
        varchar username
        varchar email UK
        varchar password_hash
        varchar google_id UK
        varchar profile_image_url
        varchar role
        varchar subscription_type
        boolean is_active
        boolean email_verified
        timestamptz created_at
        timestamptz updated_at
    }
```
Cada sesión de autenticación y cada plan pertenecen a un usuario. El índice único parcial `training_plans_user_active_idx` limita los planes activos por propietario. Se excluye la tabla técnica `SequelizeMeta`.

| Tabla | PK | FK → tabla referenciada | Función |
| --- | --- | --- | --- |
| training_plans | id | user_id → users.id | Parámetros, nivel opcional y estado del plan. |
| workouts | id | plan_id → training_plans.id | Entrenamientos del ciclo. |
| exercises | id | — | Catálogo con indicadores legacy y automatic. |
| workout_exercises | id | workout_id → workouts.id; exercise_id → exercises.id | Orden, bloques y objetivos. schedule conserva las 12 prescripciones de V1. |
| workout_sessions | id | (plan_id, user_id) → training_plans · (workout_id, plan_id) → workouts | Estado, ciclo, versión y avance. |
| exercise_history | id | (workout_session_id, workout_id) → workout_sessions · (workout_exercise_id, workout_id) → workout_exercises | Serie, métricas y RPE. |
| exercise_session_notes | id | Las mismas dos FK compuestas que exercise_history | Un comentario por ejecución y ejercicio programado. |
| users | id | — | Identidad, perfil, rol y suscripción. |
| user_sessions | id | user_id → users.id | Hash de renovación, vigencia, revocación y metadatos. |

workout_exercises resuelve la relación N:M entre entrenamientos y ejercicios del catálogo.

El UUID deportivo `workout_sessions.session_uuid` es único por propietario. Las series y comentarios enlazan con la ejecución por su ID interno. Las claves compuestas comprueban que ambos pertenecen al mismo entrenamiento y restringen actualizaciones y borrados de las claves referenciadas. Cada número de serie es único por ejecución y ejercicio programado.

El campo image_url de la tabla exercises almacena la ruta de la ilustración correspondiente, mientras que video_url almacena el enlace al vídeo demostrativo.

La sincronización del catálogo no modifica las claves primarias de los ejercicios existentes.

### Modelo de usuarios (TF-036)

La migración backend/migrations/20261210164026-create-users.cjs crea la tabla users de forma transaccional. El modelo backend/src/models/user.model.js está incorporado a backend/src/models/associations.js, con asociaciones a sesiones y planes.

| Campo | Tipo PostgreSQL | Nulabilidad / valor predeterminado |
| --- | --- | --- |
| id | UUID | PK, obligatorio, gen_random_uuid() |
| username | VARCHAR(12) | Obligatorio, único sin distinguir mayúsculas |
| email | VARCHAR(255) | Obligatorio, único y normalizado |
| password_hash | VARCHAR(255) | Opcional según método de autenticación |
| google_id | VARCHAR(255) | Opcional, único |
| profile_image_url | VARCHAR(2048) | Opcional, NULL |
| role | VARCHAR(20) | Obligatorio, user |
| subscription_type | VARCHAR(20) | Obligatorio, free |
| is_active | BOOLEAN | Obligatorio, true |
| email_verified | BOOLEAN | Obligatorio, false |
| created_at | TIMESTAMPTZ | Obligatorio, CURRENT_TIMESTAMP |
| updated_at | TIMESTAMPTZ | Obligatorio, CURRENT_TIMESTAMP |

#### Reglas de integridad

- Username de 3 a 12 caracteres ASCII en total, con al menos tres letras. Admite mayúsculas, minúsculas, números, guiones y guiones bajos. Conserva la capitalización original.
- Índice único funcional users_username_lower_unique_idx sobre LOWER(username).
- El setter del email elimina espacios exteriores y convierte a minúsculas; el ORM valida su formato. PostgreSQL exige un valor no vacío y normalizado, además de unicidad.
- Debe existir al menos un método de autenticación (password_hash o google_id); los valores presentes no pueden ser vacíos ni contener únicamente espacios convencionales. La restricción no verifica criptográficamente el hash ni la identidad de Google.
- Roles admitidos: user y admin. Suscripciones admitidas: free y premium.
- Fotografía opcional mediante URL. El almacenamiento y la subida de archivos se implementarán posteriormente.
- Sequelize gestiona updated_at en las actualizaciones mediante el ORM; no se ha creado un trigger SQL para actualizarlo automáticamente en consultas directas.

Se han comprobado 17 restricciones (9 NOT NULL, 5 CHECK, 2 UNIQUE y 1 PRIMARY KEY) y cuatro índices únicos de tipo B-tree: users_pkey, users_email_key, users_google_id_key y users_username_lower_unique_idx.

#### Protección de atributos sensibles

| Mecanismo | Comportamiento |
| --- | --- |
| defaultScope | Excluye password_hash y google_id de las consultas ordinarias. |
| withPassword | Permite recuperar el hash en operaciones internas y excluye google_id. |
| toJSON() | Elimina ambos atributos de la representación serializada del modelo. |

Estas medidas reducen exposiciones accidentales, pero no sustituyen la autenticación, autorización, selección explícita de campos de respuesta ni revisión de consultas raw o sin scope. No se deben devolver hashes en respuestas HTTP ni registrarlos en logs.

## Autenticación del backend

Los validadores y los nuevos middlewares de identidad y roles usan TypeScript. Las rutas, los controladores, los servicios y las pruebas siguen en JavaScript. El registro crea usuario y sesión en una transacción. Las contraseñas se protegen con Argon2id.

| Operación | Contrato |
| --- | --- |
| POST `/api/auth/register` | `username`, `email`, `password`. Crea cuenta user/free y sesión (201). Límite de 5 solicitudes por hora e IP. |
| POST `/api/auth/login` | `identifier` (usuario o correo) y `password`. Acepta `email` si falta `identifier`. Crea sesión (200). Límite de 10 solicitudes por 15 minutos e IP. |
| POST `/api/auth/refresh` | Con CSRF y renovación válida, rota sesión y cookies (200). |
| POST `/api/auth/logout` | Con CSRF, revoca la sesión si recibe su refresh token y expira las tres cookies al completar la operación (204). Si falla la revocación, devuelve 500 en JSON y conserva las cookies. |
| GET `/api/auth/me` | Con acceso vigente, devuelve `user` con `id`, `username`, `role` y `subscription_type` (200, `Cache-Control: no-store`). |

Registro, login y renovación devuelven `message` y un `user` más amplio con correo, imagen, estado, verificación y fechas. Ninguna respuesta JSON incluye tokens, hash de contraseña, Google ID ni identificador de sesión.

React mantiene la identidad en memoria. Axios usa `api` con interceptores para las peticiones protegidas y `authApi` para gestionar la sesión sin encadenar renovaciones. Web Locks coordina las operaciones entre pestañas y BroadcastChannel comunica los cambios de sesión.

En `/api/auth/me`, refresh, logout y rutas deportivas, la cabecera opcional `x-expected-user-id` permite detectar un cambio de cuenta. No es una credencial ni concede permisos. Un HTTP 409 con `code: SESSION_IDENTITY_CHANGED` indica que la identidad ya no coincide. El servidor comprueba la identidad antes de rotar o revocar la sesión. Los conflictos deportivos conservan sus respuestas 409.

Las tres cookies usan `Path=/`, `SameSite=Lax` y `Secure` solo en producción. `trainflow_access` contiene un JWT HS256 HttpOnly de 15 minutos. `trainflow_refresh` es opaca, HttpOnly y dura siete días. PostgreSQL conserva su hash SHA-256. `trainflow_csrf` dura siete días y Axios copia su valor en `x-csrf-token` cuando puede leerla. Se exige en renovación, logout y escrituras deportivas. No guardar credenciales ni tokens en almacenamiento web.

```mermaid
flowchart TD
    R[React valida el formulario] --> A[Registro o login correcto]
    A --> B[Sesión persistente y tres cookies]
    B -->|TF-015| M[Inicio consulta el plan activo]
    B -->|Al recargar| C[GET /api/auth/me]
    C --> D{Firma, expiración, sub y sid válidos}
    D -->|Sí| E{Sesión propia vigente y usuario activo}
    D -->|No| F[401]
    E -->|No| F
    E -->|Sí| G[Leer rol y suscripción actuales]
    G -->|Válidos| H[200 con identidad]
    G -->|Inválidos| I[403]
    B -->|Renovación automática| J[Refresh con CSRF y bloqueo de fila]
    J -->|Rotación confirmada| B
    B -->|Desde la cabecera| K[Logout con CSRF y refresh]
    K --> L[Revocar sesión y expirar cookies]
```

Tras la rotación o revocación, `requireAuth` rechaza el JWT anterior en la siguiente petición protegida. `requireRole` comprueba uno o varios roles (401 sin identidad, 403 sin permiso). Premium no concede administración. La ruta administrativa de prueba solo existe en integración. Consulta [OpenAPI](backend/src/docs/openapi.yaml) para los errores y esquemas.

## API REST

Las 22 operaciones deportivas requieren la cookie HttpOnly `trainflow_access`. Para las 11 escrituras (POST, PUT, PATCH y DELETE), envía también la cookie `trainflow_csrf` y copia su valor en la cabecera `x-csrf-token`. El servidor usa exclusivamente `req.user.id` para determinar la propiedad, incluso para administradores. El rol y la suscripción son independientes.

Una sesión inválida devuelve 401. Un CSRF incorrecto devuelve 403. Los recursos personales ajenos o inexistentes devuelven 404. El catálogo es compartido y el historial de un ejercicio existente sin series propias devuelve una lista vacía. Ambos DELETE devuelven 204 sin cuerpo y conservan el catálogo y los datos de otros usuarios.

| Recurso | Operaciones |
| --- | --- |
| /api/health | GET: estado de la API. |
| /api/plans | GET / POST: listar y generar planes. |
| /api/plans/active | GET: plan activo. |
| /api/plans/:id | GET detalle. DELETE elimina en una transacción historial, ejercicios programados, entrenamientos y plan, en ese orden. |
| /api/plans/:id/progress | GET: progreso del plan. |
| /api/plans/:id/status | PATCH: cambiar estado. |
| /api/workouts/:id y /progress | GET: entrenamiento y progreso. |
| /api/workout-exercises/:id | GET: ejercicio programado. |
| /api/workout-exercises/:id/sets | POST: registrar serie. |
| /api/workout-exercises/:id/history | GET: historial del ejercicio programado. |
| /api/exercises/:id/history | GET historial del ejercicio en los planes propios. |
| /api/exercise-history/:id | PATCH corrige una serie. DELETE la elimina. |
| /api/workouts/:id/sessions | POST inicia una ejecución. |
| /api/workout-sessions/:workoutSessionId | GET consulta el estado persistido. |
| /api/workout-sessions/:workoutSessionId/finish | POST finaliza la ejecución. |
| /api/workout-sessions/:workoutSessionId/discard | POST descarta una ejecución vacía. |
| /api/workout-sessions/:workoutSessionId/exercises/:workoutExerciseId/note | PUT guarda o actualiza el comentario. DELETE lo elimina. |
| /api/workouts/:id/references | GET agrupa las referencias anteriores por ejercicio. |

En `POST /api/plans`, `session_minutes` indica la duración planificada de una sesión y admite 60 o 90 minutos. Al registrar una serie, `duration_seconds` mide el tiempo realizado cuando el ejercicio lo requiere.

Los endpoints, parámetros y respuestas se detallan en:

- [Swagger UI](https://trainflow-backend-piu9.onrender.com/api-docs)
- [OpenAPI JSON](https://trainflow-backend-piu9.onrender.com/api-docs.json)

La incorporación del detalle de ejercicios no requiere nuevos endpoints, ya que reutiliza los datos incluidos en la respuesta del entrenamiento.

Los enlaces públicos corresponden al despliegue. En esta rama, `src/config/swagger.js` lee el [YAML de OpenAPI](backend/src/docs/openapi.yaml) con `js-yaml` como fuente única para Swagger UI (`/api-docs`) y `/api-docs.json`.

## Instalación local

### Requisitos

- Git.
- Node.js 24.21.0.
- npm.
- Una base de datos PostgreSQL disponible.

### Clonar e instalar

```bash
git clone https://github.com/Erikbmhub/TrainFlow.git
cd TrainFlow

npm ci
npm run install:all

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Variables de entorno del backend

Configurar backend/.env con los datos correspondientes al entorno de desarrollo.

Valores de ejemplo, no credenciales reales:

```dotenv
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
FRONTEND_URL=http://localhost:5173
```

Configura también `JWT_SECRET` con un secreto de al menos 32 caracteres fuera del repositorio.

La variable DATABASE_URL debe apuntar a la rama development de PostgreSQL Neon cuando se trabaja en local. Se recomienda el parámetro explícito sslmode=verify-full para requerir cifrado y verificar el certificado y la identidad del servidor. La conexión local mediante Sequelize CLI y ORM se ha validado con esta configuración.

En producción, la cadena de conexión se configura directamente mediante las variables de entorno del servidor de Render.

Los archivos .env contienen información confidencial y no deben versionarse ni compartirse.

### Variables de entorno del frontend

Configurar frontend/.env:

```dotenv
VITE_API_URL=http://localhost:3001/api
```

En producción, esta variable debe apuntar a la URL pública de la API REST.

Los archivos .env no deben versionarse.

### Preparar la base de datos

**TF-023 se ensayó en PostgreSQL desechable identificado mediante marca de seguridad.** Verifica el destino antes de usar los comandos. La novena migración exige que `training_plans`, `workouts`, `workout_exercises` y `exercise_history` estén vacías. Si existen datos, detente y consulta el SDD 2B.2. La migración de Neon requiere autorización independiente.

Desde la raíz del proyecto:

```bash
npm run --prefix backend db:status
```

Ejecutar las migraciones pendientes:

```bash
npm run --prefix backend db:migrate
```

Una vez creadas las tablas, sincronizar el catálogo de ejercicios:

```bash
npm run --prefix backend catalog:sync
```

El catálogo debe estar cargado antes de generar planes de entrenamiento.

La configuración de Sequelize CLI incorpora una validación del servidor autorizado para impedir operaciones accidentales sobre la base de datos de producción. Si se utiliza otro servidor de desarrollo, será necesario adaptar el host autorizado en backend/src/config/sequelize-cli.cjs.

### Arrancar la aplicación

Desde la raíz del proyecto:

```bash
npm run dev
```

### Comandos disponibles

| Comando | Función |
| --- | --- |
| `npm run install:all` | Instalar dependencias del frontend y backend. |
| `npm run dev` | Arrancar frontend y backend simultáneamente. |
| `npm test` | Ejecutar las pruebas ordinarias del backend. |
| `npm run --prefix backend typecheck` | Comprobar tipos del backend sin generar JavaScript. |
| `npm run --prefix backend test` | Ejecutar las pruebas ordinarias directamente. |
| `npm run --prefix backend test:integration` | Ejecutar las pruebas de integración solo en development autorizado. |
| `npm run --prefix frontend typecheck` | Comprobar TypeScript y TSX sin emitir archivos. |
| `npm run lint` | Ejecutar ESLint en el frontend. |
| `npm run build` | Compilar el frontend. |
| `npm run --prefix backend db:status` | Consultar el estado de las migraciones. |
| `npm run --prefix backend db:migrate` | Aplicar las migraciones pendientes en desarrollo. |
| `npm run --prefix backend db:rollback` | Revertir la última migración aplicada en desarrollo. |
| `npm run --prefix backend catalog:normalize` | Normalizar y validar el catálogo. |
| `npm run --prefix backend catalog:seed` | Insertar o actualizar ejercicios en PostgreSQL. |
| `npm run --prefix backend catalog:sync` | Ejecutar el proceso completo de sincronización. |

Precaución: el comando db:rollback puede eliminar tablas o registros, dependiendo de las operaciones definidas en la migración.

### Accesos locales

| Recurso | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| API REST | http://localhost:3001/api |
| Swagger | http://localhost:3001/api-docs |

## Gestión de entornos de desarrollo y producción

TrainFlow utiliza PostgreSQL Neon con dos ramas independientes dentro del mismo proyecto.

| Característica | Desarrollo | Producción |
| --- | --- | --- |
| Rama de Neon | development | production |
| Finalidad | Desarrollo y pruebas | Aplicación publicada |
| Configuración | Archivo .env local | Variables de entorno de Render |
| Datos | Datos de prueba | Datos de la aplicación publicada |
| Migraciones locales | Permitidas | Bloqueadas por la configuración de desarrollo |

### Arquitectura de entornos

```mermaid
flowchart TD
    A[Proyecto TrainFlow] --> B[Desarrollo local]
    A --> C[Aplicación publicada]
    B --> D[Backend Express local]
    C --> E[Backend Express en Render]
    D --> F[Neon development]
    E --> G[Neon production]
```
Ambos entornos comparten la arquitectura y el repositorio, pero pueden ejecutar versiones distintas del código y del esquema. Disponen de cadenas de conexión independientes.

Las ramas de Git no determinan automáticamente la conexión a PostgreSQL. La selección depende de la variable de entorno DATABASE_URL.

### Protección de las migraciones

El archivo backend/src/config/sequelize-cli.cjs comprueba que la cadena de conexión corresponde al servidor autorizado de desarrollo.

Si el servidor no coincide, la operación se interrumpe antes de establecer una conexión con PostgreSQL.

Esta protección se aplica a los comandos que utilizan dicha configuración de Sequelize CLI.

Las pruebas de integración incorporan además una comprobación independiente del host de desarrollo autorizado, ya que utilizan Sequelize ORM directamente. Si el host no coincide, se bloquea la ejecución antes de realizar las pruebas. Esta protección no debe confundirse con un control global de todas las conexiones del backend.

### Flujo de trabajo

1. Crear una rama de desarrollo desde develop.
2. Implementar la funcionalidad correspondiente.
3. Ejecutar las migraciones necesarias en Neon development.
4. Realizar pruebas funcionales y de integridad.
5. Crear un commit y una Pull Request.
6. Integrar los cambios validados en develop.
7. Preparar la integración en main para una nueva versión estable.
8. Coordinar las migraciones de producción con el despliegue.

Las bases de datos no se fusionan mediante Git. Los cambios estructurales se trasladan mediante los archivos de migración de Sequelize.

Los datos de prueba no deben trasladarse a producción.

El procedimiento automatizado de migraciones en producción queda pendiente de implementación.

## Despliegue

| Servicio | Configuración |
| --- | --- |
| Render Web Service | Raíz backend; npm ci; npm start; health check /api/health. |
| Render Static Site | Raíz frontend; npm ci && npm run build; publicación dist. |
| PostgreSQL | Neon, conexión mediante DATABASE_URL en el servidor. |

En producción, VITE_API_URL apunta a la API pública y FRONTEND_URL al dominio público del frontend.

La SPA utiliza una reescritura `/*` → `/index.html` para permitir navegación directa a sus rutas.

Los recursos multimedia almacenados en frontend/public/ se incorporan a la compilación de producción de Vite.

Las actualizaciones del catálogo deben coordinarse con el despliegue de las imágenes correspondientes en el frontend.

### Empaquetado de alfa de un solo origen

El Web Service puede servir la API y el build de la SPA sin un Static Site adicional. Desde la raíz del repositorio, el build instala ambas aplicaciones (`npm --prefix frontend ci --include=dev` y `npm --prefix backend ci`) y ejecuta `npm --prefix frontend run build` con `VITE_API_URL=/api`. Para arrancar, `npm --prefix backend start`, `ALPHA_WEB_DIR=../frontend/dist` (relativo al directorio de trabajo de backend) y `FRONTEND_URL` igual al origen HTTPS público, sin ruta ni barra final. Configurar una réplica y conservar `/api/health`. Swagger permanece en `/api-docs` y el documento en `/api-docs.json`.

Sin `ALPHA_WEB_DIR` se conserva el funcionamiento local y de servicios separados. En modo alfa las escrituras de `/api` exigen un `Origin` exacto; las operaciones que ya requieren CSRF conservan cookie y cabecera, también desde Swagger. Las cookies son seguras y host-only. La migración 13 vincula CSRF en familias nuevas y permite que las preexistentes se vinculen con su primera renovación legítima.

Según la [validación real del despliegue](docs/SDD.md#tf-075--validación-real-del-despliegue), Render sirve desde un origen HTTPS único, con health 200, uso móvil correcto y flujos de renovación, CSRF, entrenamiento y logout verificados. Neon registra 13/13 migraciones en ambos entornos. TF-075 sigue abierta: la compatibilidad histórica se retirará solo tras verificar expiraciones y drenar operaciones D5 elegibles.

### Cuotas de autenticación en Render (H4)

`AUTH_RENDER_CLIENT_IP=true` habilita el modo solo cuando Render proporciona `RENDER=true`. Está desactivado por defecto: activarlo únicamente tras acreditar la protección de `CF-Connecting-IP` en todas las entradas públicas. Se mantiene `trust proxy=false` y no se usan cabeceras `X-Forwarded-*` para identificar al cliente.

Las cuotas son por IP (IPv6 agrupada por /56 en este modo): login 10/15 min y registro 5/60 min, en almacenes separados en memoria que se reinician al reiniciar el servicio. Sin IP válida, login y registro responden 400; refresh conserva su comportamiento y puede guardar un metadato de IP nulo. [H4 aceptado](docs/SDD.md#tf-075--aceptación-h4-y-preparación-del-cierre) en Render Live `706ca68`, con el modo activo y un único dominio `onrender.com`; IPv6 validado solo localmente. Auto-Deploy On Commit activo en `main`.

### Estrategia de despliegue

La arquitectura objetivo establece la rama main como versión estable de producción y la rama develop como punto de integración de nuevas funcionalidades.

Git confirma la integración de TF-053 en `main` mediante la PR #21 (`83882eb`). Durante TF-053, Erik confirmó el cambio de ambos servicios de Render a `main` y el funcionamiento visual. Queda pendiente reconfirmar en Render las ramas configuradas y el host de Neon de producción sin exponer credenciales.

**Antes de desplegar TF-056**, definir y aprobar qué hacer con los planes de producción sin propietario. La migración exige `user_id` desde el primer momento. La limpieza autorizada de datos de prueba en Neon development solo se aplica a ese entorno. Consulta el [SDD](docs/SDD.md) para las condiciones de migración y reversión.

Las futuras migraciones de producción deberán ejecutarse de forma controlada y coordinada con la publicación de nuevas versiones.

## Testing y validaciones

### TF-068 · Validación local

El 16/12/2026 pasaron 340 de 340 pruebas sin fallos ni omisiones en cinco ejecuciones independientes. El backend superó las 175 pruebas ordinarias. Sesiones (7), motor (5) e integración (89) usaron PostgreSQL desechable en Docker. Playwright (64) combinó autenticación contra Express y pruebas de interfaz con API simulada. La rama sigue pendiente de aprobación e integración.

Consulta el [ensayo aislado](docs/TRAINING_ENGINE.md#ensayo-aislado) y la [evidencia de cierre](docs/SDD.md#cierre-local-de-tf-068).

### TF-023 · Validación local

273/273 acumuladas en ejecuciones independientes (118 ordinarias, 89 de integración PostgreSQL, 7 de sesiones deportivas, 9 de autenticación real en dos ejecuciones y 50 WORK/LOAD con API simulada). Erik comprobó el recorrido completo con dos cuentas ficticias. La restauración en otra base desechable igualó los recuentos de diez tablas. Véase el [SDD, sección 14](docs/SDD.md) para incidencias, procedencia y límites.

### Frontend y sesión (TF-016 y TF-067)

Con Chrome instalado y Vite en `http://localhost:5173`, ejecuta desde `frontend/` el comando de la suite que quieras validar.

| Comando | Uso |
| --- | --- |
| `npm run test:e2e -- loading.spec.ts` | LOAD-01 a LOAD-15 con respuestas simuladas, sin cuentas reales. |
| `npm run test:e2e -- auth.spec.ts` | Nueve pruebas de autenticación con backend local, dos cuentas de desarrollo y escritura de sesiones. |
| `npm run test:e2e` | Ambas suites, con los requisitos de autenticación real. |
| `npm run test:e2e:headed` | Ejecutar con el navegador visible. |
| `npm run test:e2e:report` | Abrir el informe HTML de la última ejecución. |

Para la autenticación real, comprueba el destino de desarrollo antes de arrancar la API en `http://localhost:3001`. Define temporalmente `E2E_USER_A`, `E2E_PASSWORD_A`, `E2E_USER_B` y `E2E_PASSWORD_B` en la terminal. Usa cuentas distintas y evita guardar las credenciales en el repositorio. La suite puede consumir los 10 intentos de login por IP cada 15 minutos. Playwright usa un trabajador y desactiva reintentos, trazas, capturas y vídeo. Git ignora informes y resultados.

**TF-067 superó 120/120 pruebas en tres suites independientes.** Pasaron 96/96 pruebas ordinarias de backend, 15/15 de indicadores con API simulada y 9/9 de autenticación real en una única ejecución de 24,5 s. Erik también completó satisfactoriamente la validación visual local.

Quedan pendientes la integración exhaustiva con PostgreSQL y la verificación en otros navegadores y lectores de pantalla. Una futura tarjeta de resiliencia de red e idempotencia, pendiente de creación en Trello, abordará las escrituras de resultado incierto por pérdida de conexión y las peticiones sin tiempo máximo explícito. Consulta la sección 14 del [SDD](docs/SDD.md) para conocer la evidencia.

### Pruebas automatizadas del backend

Erik confirmó **178/178** en TF-056, sin fallos, cancelaciones ni omisiones.

| Suite | Superadas |
| --- | ---: |
| Ordinarias, incluidas cinco de Swagger | 89 |
| Integración de usuarios | 18 |
| Integración de autenticación | 12 |
| Integración deportiva | 51 |
| Concurrencia y rollback | 8 |

TF-023 se validó con PostgreSQL desechable. Las suites deportivas comparten las comprobaciones del entorno, la preparación de sesiones y la limpieza de usuarios temporales en `backend/tests/helpers/sports.helpers.js`. Los resultados de la base de datos figuran en la sección 11 del [SDD](docs/SDD.md).

#### Base histórica de TF-036 (28 ordinarias)

- API (4): health check, UUID inválido, parámetros de plan incorrectos y RPE inválido.
- Username (14): formatos permitidos y rechazados, mínimo de tres letras y límites de longitud.
- Email (2): normalización y rechazo de formato incorrecto.
- Valores predeterminados (1).
- Roles y suscripciones (2).
- Fotografía opcional y URL (3).
- Serialización sin atributos sensibles (2).

#### Integración histórica de TF-036 (17)

- Conexión a Neon development y creación de usuario válido (2).
- Unicidad de username, username con diferente capitalización, email y Google ID (4).
- Restricciones CHECK de PostgreSQL (7).
- Scopes y serialización de registros recuperados (3).
- Comprobación de rollback de datos (1).

Estas 17 pruebas de usuarios utilizan datos ficticios y transacciones que se revierten mediante ROLLBACK. Para verificar las restricciones de la base de datos se desactivan intencionadamente determinadas validaciones del ORM y se comprueban los códigos SQLSTATE 23505 (unicidad) y 23514 (CHECK), junto con el nombre exacto de la restricción. Una consulta SQL parametrizada permite comprobar la normalización del email sin pasar por su setter.

#### Ejecución

Desde la raíz del repositorio:

```bash
npm run --prefix backend typecheck
# Pruebas ordinarias
npm test

# Pruebas de integración: verificar destino autorizado y migraciones aplicadas
npm run --prefix backend test:integration
```

Desde `backend/`, usa `npm run typecheck` y `npm test` (`node --test tests/*.test.js`). Por separado, `npm run test:integration` ejecuta `node --test --test-concurrency=1 tests/integration/*.integration.js` y requiere autorización de escritura en development.

El script raíz delega en el paquete `backend`, cuyo directorio de trabajo permite que `dotenv` cargue `backend/.env`. Una invocación directa de `node --test` desde la raíz puede fallar al importar el modelo `User` si `DATABASE_URL` no está definida, porque en ese caso `dotenv` busca `.env` en la raíz.

Resultado histórico de TF-036: 28/28 pruebas ordinarias y 17/17 de integración. Para TF-037, el resultado histórico fue 52/52 pruebas ordinarias; la integración 18/18 consta como evidencia previa y no se repitió por falta de `backend/.env`.

### Pruebas manuales

- Creación de planes.
- Pausa y reanudación de planes.
- Registro de series.
- Persistencia tras recargar la página.
- Avance de ciclos.
- Consulta del historial.
- Visualización de la interfaz en dispositivos móviles.
- Apertura de la ficha detallada de ejercicios.
- Visualización de las ilustraciones anatómicas.
- Sincronización del catálogo con PostgreSQL.

### Validación de infraestructura y entornos

Durante la separación de los entornos se han realizado las siguientes comprobaciones:

| Comprobación | Resultado |
| --- | --- |
| Conexión a Neon development | Correcta |
| Consulta del estado de las migraciones | Correcta |
| Conservación de las cinco migraciones existentes | Correcta |
| Bloqueo simulado de una conexión a producción desde Sequelize CLI | Correcto |
| Automatización de la consulta de migraciones | Correcta |
| Pruebas automatizadas del backend (TF-036) | 45 superadas, 0 fallidas |
| Conexión con sslmode=verify-full mediante CLI y ORM | Correcta |
| Creación de users y comprobación de columnas, restricciones e índices | Correcta |
| Reversión de la migración de usuarios (down) | Correcta |
| Reaplicación funcional del esquema y tests posteriores | Correcta (17/17) |
| Bloqueo de tests de integración con URL ficticia de producción | Correcto |

La reversión de una migración de esquema es diferente del rollback de una transacción de datos. down() de la migración de usuarios elimina la tabla y sus registros; solo se ha probado en desarrollo. La integración de TF-036 está verificada en Git.

### Validación del catálogo

Resultado de la normalización actual:

| Indicador | Resultado |
| --- | --- |
| Ejercicios normalizados | 908 |
| Ejercicios con imagen | 114 |
| Ejercicios sin imagen | 794 |
| Seleccionables por V1 | 137 |
| Pendientes de revisión para V1 | 771 |
| Errores de normalización | 0 |

La sincronización mediante el seeder se ha ejecutado correctamente y se ha comprobado el funcionamiento de la ficha de ejercicios en el entorno local.

Las pruebas implementadas no constituyen una cobertura exhaustiva de la aplicación.

## Alcance y evolución

TrainFlow parte de un MVP monousuario con datos compartidos y una arquitectura preparada para evolucionar progresivamente.

### Mejoras implementadas

- Planificación deportiva automatizada.
- Registro del rendimiento.
- Persistencia de datos.
- Seguimiento por ciclos.
- Historial de planes.
- Documentación de la API REST.
- Detalle de ejercicios.
- Catálogo de ilustraciones anatómicas.
- Diccionario de traducciones de etiquetas deportivas.
- Normalización y sincronización reutilizable del catálogo.
- Actualización de ejercicios mediante UPSERT.

### Base de usuarios integrada (TF-036)

- Modelo y migración de usuarios, perfil opcional, roles y suscripciones.
- Validaciones en Sequelize y restricciones de PostgreSQL.
- Protección de atributos sensibles mediante scopes y serialización.
- Pruebas unitarias e integración independientes, con bloqueo de ejecución contra producción.
- Documentación de especificaciones y directrices de desarrollo en docs/SDD.md y AGENTS.md.

### Próximas mejoras

- Resiliencia de red con timeout e idempotencia.
- Auditoría previa al despliegue y migración controlada de Neon antes de la Alpha 0.1 privada.
- TF-057 (perfil, fotografía opcional y menú avanzado de usuario).
- Verificación de correo y recuperación de cuenta (TF-051).
- Adopción gradual de TypeScript en los módulos que se amplíen o modifiquen (TF-055).
- Acceso con Google y refuerzo de seguridad.
- Finalización y abandono de planes desde la interfaz.
- Historial detallado de series.
- Sustitución de ejercicios y estadísticas avanzadas (aplazadas).
- Revisión deportiva de las candidaturas restantes del catálogo.
- Revisión anatómica y técnica de las ilustraciones.
- Revisión de licencias de recursos externos.
- Internacionalización completa.
- Ampliación de las pruebas automatizadas.
- Optimización de la experiencia móvil, navegación, dashboard, diseño y coherencia visual.
- Demo aislada sin cuenta, modalidad free, propuesta premium y gestión administrativa.
- Definición y validación comercial de funcionalidades, precios y costes antes de implementar pagos.
- Rebranding propuesto, pendiente de comprobar disponibilidad y aprobar el cambio de marca.

El backend ya contempla los estados active, paused, completed y abandoned.

## Fuentes y recursos

- [Kinetic](https://kinetic.place/) — Fuente original del catálogo de ejercicios.

- YouTube — Enlaces externos a vídeos demostrativos.
- Lucide React — Iconografía de la interfaz.
- Ilustraciones anatómicas generadas mediante inteligencia artificial para el catálogo de TrainFlow.

## Nota de cierre TF-037 (12/12/2026)

TF-037 se integró en tres pasos mediante las PR #27 (`00f6266`), #28 (`2c0a6b8`, sesiones y CSRF) y #30 (`40195c7`, consolidación). Los validadores usan `matchedData` con adaptador JavaScript. `npm run --prefix backend create:admin` es interactivo y exclusivo de Neon development. Véase el [SDD](docs/SDD.md) para las evidencias históricas.

La utilización comercial de recursos de terceros queda sujeta a la revisión de sus correspondientes licencias y condiciones de uso.

## Autor

Erik Buitrago Martín

Desarrollador Full Stack.

Proyecto desarrollado inicialmente como prueba técnica Full Stack en The Bridge y ampliado posteriormente como proyecto personal.

[GitHub — Erikbmhub](https://github.com/Erikbmhub)

---

**TrainFlow — Your training. Your progress.**
