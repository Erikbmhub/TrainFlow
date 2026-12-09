
# TrainFlow

**Your training. Your progress.**

### [▶ Abrir TrainFlow — Demo en producción](https://trainflow-vs1r.onrender.com/)

https://trainflow-vs1r.onrender.com/

Aplicación web Full Stack para generar planes de fuerza y entrenamiento híbrido, registrar el rendimiento deportivo, consultar información detallada de los ejercicios y seguir la evolución por ciclos.

**Erik Buitrago Martín · The Bridge · Prueba técnica Full Stack · Diciembre de 2026**

## Demo y enlaces

| Recurso | Acceso |
|---|---|
| Aplicación | [TrainFlow en producción](https://trainflow-vs1r.onrender.com) |
| API REST | [Backend — planes](https://trainflow-backend-piu9.onrender.com/api/plans) |
| Swagger | [Documentación interactiva](https://trainflow-backend-piu9.onrender.com/api-docs) |
| Health check | [Estado de la API](https://trainflow-backend-piu9.onrender.com/api/health) |
| Código fuente | [GitHub](https://github.com/Erikbmhub/TrainFlow) |

> Demo compartida, sin autenticación: los cambios afectan a los datos comunes. El backend gratuito puede tardar en responder al primer acceso.

## Funcionalidades

### Planificación deportiva

- Generación de planes según sexo, modalidad (fuerza o híbrido), días por ciclo (3/4) y duración (60/90 min).
- Ocho plantillas deportivas según modalidad, frecuencia y duración; el sexo se registra como parámetro.
- Un único plan activo en el contexto de la demo.
- Posibilidad de pausar y reanudar planes conservando su progreso.
- Entrenamientos ordenados por día y bloques deportivos.
- Desbloqueo progresivo de entrenamientos y avance automático entre ciclos.

### Registro y seguimiento

- Registro de series con peso, repeticiones, tiempo o distancia según el ejercicio.
- RPE obligatorio (esfuerzo percibido de 1 a 10).
- Recuperación de sesiones pendientes.
- Consulta de registros de la última sesión.
- Historial de planes y seguimiento del progreso.

### Catálogo y detalle de ejercicios

- Catálogo inicial de 61 ejercicios seleccionados y adaptados.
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
    A[React: componentes y estado] --> B[Servicios frontend / Axios]
    B -->|HTTP / JSON| C[Express: rutas y validadores]
    C --> D[Controladores]
    D --> E[Servicios: lógica de negocio]
    E --> F[Modelos y asociaciones Sequelize]
    F --> G[(PostgreSQL / Neon)]
```

| Capa | Tecnologías |
|---|---|
| Frontend | React, Vite, JavaScript, CSS, Axios, React Router, Lucide React |
| Backend | Node.js 24, Express, Sequelize, pg |
| Base de datos | PostgreSQL, Neon |
| Seguridad y validación | Helmet, CORS, express-validator, dotenv |
| Testing y API | Node.js test runner, Supertest, Swagger/OpenAPI |
| Recursos gráficos | WebP, ilustraciones anatómicas generadas mediante IA |
| Despliegue y gestión | Render, Neon, Git, GitHub, Trello |

### Separación de responsabilidades

| Frontend (`frontend/src/`) | Responsabilidad |
|---|---|
| `components/` — Header, Main, Footer | Estructura, navegación y presentación. |
| Pantallas de Inicio, Mi plan, Entrenamiento e Historial | Configurar planes, consultar rutinas, registrar series y visualizar progreso. |
| `ExerciseCard` | Presentación y registro del ejercicio programado. |
| `ExerciseDetail` | Visualización de la ficha detallada del ejercicio mediante ventana modal. |
| `services/` | Centralizar peticiones HTTP a la API; `plan.service.js` gestiona operaciones sobre planes. |
| `utils/exerciseLabels.js` | Diccionario de traducciones de etiquetas deportivas. |
| `index.css`, `App.css` y CSS de componentes | Variables globales, temas, layout y estilos locales BEM. |

| Recursos estáticos | Responsabilidad |
|---|---|
| `frontend/public/images/exercises/` | Almacenamiento de las ilustraciones de ejercicios en formato WebP. |

| Backend (`backend/src/`) | Responsabilidad |
|---|---|
| `routes/`, `validators/` | Endpoints y validación de entradas. |
| `controllers/` | Recibir solicitudes y devolver respuestas HTTP/JSON. |
| `services/` | Generación de planes, transiciones de estado, registro y cálculo del progreso. |
| `models/`, `config/` | Modelos, asociaciones y conexión a PostgreSQL. |
| `data/templates/` | Plantillas de fuerza e híbrido para el generador. |
| `data/catalog/` | Selección, adaptación y catálogo normalizado de ejercicios. |
| `data/raw/` | Datos originales del proveedor externo. |
| `scripts/` | Normalización, transformación y validación del catálogo. |
| `docs/` | Contrato OpenAPI. |

Las migraciones, seeders y pruebas se mantienen en el backend. El frontend no accede directamente a PostgreSQL: consume la API mediante sus servicios.

## Gestión del catálogo de ejercicios

TrainFlow dispone de un catálogo inicial de 61 ejercicios seleccionados de Kinetic, adaptados y normalizados según las necesidades deportivas de la aplicación.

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
    D[exercise-images.json] --> E
    L[Archivos WebP del frontend] --> F
    E --> F[Validación de datos e imágenes]
    F --> G[exercises.json]
    G --> H[Seeder: UPSERT]
    H --> I[(PostgreSQL / Neon)]
    I --> J[API REST]
    J --> M[Workout / ExerciseCard]
    M --> K[ExerciseDetail]
    L --> K
```

### Responsabilidades de los archivos

| Archivo | Responsabilidad |
|---|---|
| `kinetic-es.json` | Catálogo original de ejercicios procedente de Kinetic. |
| `selected-exercises.json` | Selección de ejercicios utilizados en TrainFlow. |
| `exercise-overrides.json` | Adaptación de los datos al modelo deportivo de TrainFlow. |
| `exercise-images.json` | Asociación de imágenes mediante el identificador externo del ejercicio. |
| `normalize-exercise-catalog.js` | Selección, normalización, asignación de imágenes y validación. |
| `exercises.json` | Catálogo normalizado utilizado por el seeder. |
| `20261203161434-import-exercise-catalog.cjs` | Inserción y actualización de ejercicios en PostgreSQL. |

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

Desde la raíz del proyecto:

```bash
# Normalizar y validar el catálogo
npm run --prefix backend catalog:normalize

# Importar o actualizar el catálogo en PostgreSQL
npm run --prefix backend catalog:seed

# Ejecutar el proceso completo
npm run --prefix backend catalog:sync
```

El comando `catalog:sync` ejecuta primero la normalización y, únicamente si finaliza correctamente, sincroniza el catálogo con PostgreSQL.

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

El seeder utiliza la combinación única de `source` y `external_id` para identificar los ejercicios.

La operación UPSERT permite:

- Insertar nuevos ejercicios.
- Actualizar los ejercicios existentes.
- Evitar registros duplicados.
- Conservar los identificadores internos UUID.
- Mantener las relaciones con los entrenamientos.
- Conservar los historiales deportivos.
- Actualizar imágenes y vídeos.

Los campos multimedia existentes se protegen frente a nuevos valores nulos mediante `COALESCE`.

La importación se ejecuta dentro de una transacción de PostgreSQL. Si se produce un error durante la operación, la transacción se revierte.

Este sistema permite ampliar el catálogo progresivamente sin eliminar ni recrear tablas.

Antes de ejecutar una sincronización, comprobar que `DATABASE_URL` apunta a la base de datos que se desea actualizar.

### Recursos multimedia

El catálogo cuenta con 61 ilustraciones anatómicas generadas mediante inteligencia artificial.

Características:

- Formato WebP.
- Nomenclatura de archivos en inglés.
- Almacenamiento estático en el frontend.
- Asociación mediante `external_id`.
- Visualización mediante `image_url`.
- Representación visual de los músculos implicados.
- Enlaces a vídeos demostrativos externos.

Ejemplo de asociación:

```json
{
  "d586b5aa-c2f4-4cb5-8038-d10b03c3b763": "barbell-bench-press.webp"
}
```

Ejemplo de ruta normalizada:

```text
/images/exercises/barbell-bench-press.webp
```

Las imágenes se almacenan en:

```text
frontend/public/images/exercises/
```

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

El componente `Workout` recupera los datos necesarios del entrenamiento mediante la API.

La información del ejercicio se transmite a los componentes hijos mediante props.

Al abrir `ExerciseDetail`, se reutilizan los datos que ya están disponibles en el frontend, evitando una nueva petición a la API REST o una consulta adicional a PostgreSQL.

El navegador carga la imagen como recurso estático y los vídeos se consultan mediante enlaces externos.

## Modelo entidad-relación

![Diagrama entidad-relación de TrainFlow: cinco tablas y cuatro relaciones](docs/images/er-diagram.svg)

**5 tablas · 5 claves primarias UUID · 4 relaciones de uno a muchos.**

| Tabla | PK | FK → tabla referenciada | Función |
|---|---|---|---|
| `training_plans` | `id` | — | Parámetros y estado del plan. |
| `workouts` | `id` | `plan_id` → `training_plans.id` | Entrenamientos del ciclo. |
| `exercises` | `id` | — | Catálogo reutilizable de ejercicios. |
| `workout_exercises` | `id` | `workout_id` → `workouts.id`; `exercise_id` → `exercises.id` | Ejercicios programados, orden, bloques, series y objetivos. |
| `exercise_history` | `id` | `workout_exercise_id` → `workout_exercises.id` | Series realizadas, métricas y RPE. |

`workout_exercises` resuelve la relación N:M entre entrenamientos y ejercicios del catálogo.

`exercise_history.session_uuid` agrupa registros de una ejecución; **no es una FK**.

El progreso se calcula a partir de las series registradas, sin una tabla adicional de sesiones o ciclos.

Las asociaciones Sequelize declaran `ON UPDATE CASCADE` y `ON DELETE RESTRICT`.

El campo `image_url` de la tabla `exercises` almacena la ruta de la ilustración correspondiente, mientras que `video_url` almacena el enlace al vídeo demostrativo.

La sincronización del catálogo no modifica las claves primarias de los ejercicios existentes.

## API REST

| Recurso | Operaciones |
|---|---|
| `/api/health` | GET: estado de la API. |
| `/api/plans` | GET / POST: listar y generar planes. |
| `/api/plans/active` | GET: plan activo. |
| `/api/plans/:id` | GET: detalle. |
| `/api/plans/:id/progress` | GET: progreso del plan. |
| `/api/plans/:id/status` | PATCH: cambiar estado. |
| `/api/workouts/:id` y `/progress` | GET: entrenamiento y progreso. |
| `/api/workout-exercises/:id` | GET: ejercicio programado. |
| `/api/workout-exercises/:id/sets` | POST: registrar serie. |
| `/api/workout-exercises/:id/history` | GET: historial del ejercicio programado. |
| `/api/exercises/:id/history` | GET: historial global del ejercicio. |

Los 13 endpoints, parámetros y respuestas se detallan en:

- [Swagger UI](https://trainflow-backend-piu9.onrender.com/api-docs)
- [OpenAPI JSON](https://trainflow-backend-piu9.onrender.com/api-docs.json)

La incorporación del detalle de ejercicios no requiere nuevos endpoints, ya que reutiliza los datos incluidos en la respuesta del entrenamiento.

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

Configurar `backend/.env` con los datos correspondientes.

Valores de ejemplo, no credenciales reales:

```dotenv
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
FRONTEND_URL=http://localhost:5173
```

### Variables de entorno del frontend

Configurar `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3001/api
```

No versionar archivos `.env`.

Ajustar la configuración SSL al servidor PostgreSQL utilizado.

### Preparar la base de datos

Ejecutar las migraciones:

```bash
cd backend

npx sequelize-cli db:migrate --config src/config/sequelize-cli.cjs --env development

cd ..
```

Una vez creadas las tablas, sincronizar el catálogo de ejercicios:

```bash
npm run --prefix backend catalog:sync
```

El catálogo debe estar cargado antes de generar planes de entrenamiento.

### Arrancar la aplicación

Desde la raíz del proyecto:

```bash
npm run dev
```

### Comandos disponibles

| Comando | Función |
|---|---|
| `npm run install:all` | Instalar dependencias del frontend y backend. |
| `npm run dev` | Arrancar frontend y backend simultáneamente. |
| `npm test` | Ejecutar las pruebas del backend. |
| `npm run lint` | Ejecutar ESLint en el frontend. |
| `npm run build` | Compilar el frontend. |
| `npm run --prefix backend catalog:normalize` | Normalizar y validar el catálogo. |
| `npm run --prefix backend catalog:seed` | Insertar o actualizar ejercicios en PostgreSQL. |
| `npm run --prefix backend catalog:sync` | Ejecutar el proceso completo de sincronización. |

### Accesos locales

| Recurso | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API REST | http://localhost:3001/api |
| Swagger | http://localhost:3001/api-docs |

## Despliegue

| Servicio | Configuración |
|---|---|
| Render Web Service | Raíz `backend`; `npm ci`; `npm start`; health check `/api/health`. |
| Render Static Site | Raíz `frontend`; `npm ci && npm run build`; publicación `dist`. |
| PostgreSQL | Neon, conexión mediante `DATABASE_URL` en el servidor. |

En producción, `VITE_API_URL` apunta a la API pública y `FRONTEND_URL` al dominio público del frontend.

La SPA utiliza una reescritura `/*` → `/index.html` para permitir navegación directa a sus rutas.

Los recursos multimedia almacenados en `frontend/public/` se incorporan a la compilación de producción de Vite.

Las actualizaciones del catálogo deben coordinarse con el despliegue de las imágenes correspondientes en el frontend.

## Testing y validaciones

### Pruebas automatizadas

El backend utiliza Node.js test runner y Supertest.

Pruebas implementadas:

| Prueba | Validación |
|---|---|
| Health check | Disponibilidad de la API. |
| UUID inválido | Rechazo de identificadores incorrectos. |
| Parámetros de plan inválidos | Validación de los datos de generación. |
| RPE inválido | Rechazo de valores de esfuerzo incorrectos. |

Ejecutar las pruebas:

```bash
npm test
```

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

### Validación del catálogo

Resultado de la normalización actual:

| Indicador | Resultado |
|---|---:|
| Ejercicios normalizados | 61 |
| Ejercicios con imagen | 61 |
| Ejercicios sin imagen | 0 |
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

### Próximas mejoras

- Autenticación y registro de usuarios.
- Perfiles individuales.
- Planes y entrenamientos asociados a cada usuario.
- Historial deportivo individual.
- Finalización y abandono de planes desde la interfaz.
- Historial detallado de series.
- Estadísticas y métricas deportivas.
- Ampliación del catálogo de ejercicios.
- Revisión anatómica y técnica de las ilustraciones.
- Revisión de licencias de recursos externos.
- Internacionalización completa.
- Ampliación de las pruebas automatizadas.
- Optimización de la experiencia móvil.

El backend ya contempla los estados `active`, `paused`, `completed` y `abandoned`.

## Fuentes y recursos

- [Kinetic](https://kinetic.place/) — Fuente original del catálogo de ejercicios.
- YouTube — Enlaces externos a vídeos demostrativos.
- Lucide React — Iconografía de la interfaz.
- Ilustraciones anatómicas generadas mediante inteligencia artificial para el catálogo de TrainFlow.

La utilización comercial de recursos de terceros queda sujeta a la revisión de sus correspondientes licencias y condiciones de uso.

## Autor

**Erik Buitrago Martín**

Desarrollador Full Stack.

Proyecto desarrollado inicialmente como prueba técnica Full Stack en The Bridge y ampliado posteriormente como proyecto personal.

[GitHub — Erikbmhub](https://github.com/Erikbmhub)

---

**TrainFlow — Your training. Your progress.**
