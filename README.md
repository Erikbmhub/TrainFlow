# TrainFlow

**Your training. Your progress.**

### [▶ Abrir TrainFlow — Demo en producción](https://trainflow-vs1r.onrender.com/)

https://trainflow-vs1r.onrender.com/

Aplicación web Full Stack para generar planes de fuerza y entrenamiento híbrido, registrar el rendimiento deportivo y seguir la evolución por ciclos.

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

- Generación de planes según sexo, modalidad (fuerza o híbrido), días por ciclo (3/4) y duración (60/90 min). Ocho plantillas deportivas según modalidad, frecuencia y duración; el sexo se registra como parámetro.
- Un único plan activo en el contexto de la demo; posibilidad de pausar y reanudar planes conservando su progreso.
- Entrenamientos ordenados por día y bloques deportivos, con desbloqueo progresivo y avance automático entre ciclos.
- Registro de series con peso, repeticiones, tiempo o distancia según el ejercicio y RPE obligatorio (esfuerzo percibido de 1 a 10).
- Recuperación de sesiones pendientes, registros de la última sesión e historial de planes con consulta de progreso.
- Interfaz responsive y temas claro/oscuro.

## Capturas

<table>
<tr><th>Configuración del plan</th><th>Plan y progreso por ciclos</th></tr>
<tr><td><img src="docs/images/home-create.png" width="360" alt="Formulario de creación de plan"></td><td><img src="docs/images/plan.png" width="360" alt="Plan activo en el ciclo 2"></td></tr>
<tr><th>Registro de series</th><th>Entrenamiento completado</th></tr>
<tr><td><img src="docs/images/exercise-completed.png" width="360" alt="Series con peso, repeticiones y RPE"></td><td><img src="docs/images/workout-completed.png" width="360" alt="Entrenamiento completado al 100 por ciento"></td></tr>
<tr><th>Historial de planes</th><th>Reanudación de planes pausados</th></tr>
<tr><td><img src="docs/images/history.png" width="360" alt="Historial con estados de planes"></td><td><img src="docs/images/paused-plans.png" width="360" alt="Planes pausados disponibles para reanudar"></td></tr>
</table>

## Arquitectura y tecnologías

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
| Seguridad y validación | Helmet, CORS, express-validator, dotenv |
| Testing y API | Node.js test runner, Supertest, Swagger/OpenAPI |
| Despliegue y gestión | Render, Neon, Git, GitHub, Trello |

### Separación de responsabilidades

| Frontend (`frontend/src/`) | Responsabilidad |
|---|---|
| `components/` — Header, Main, Footer | Estructura, navegación y presentación. |
| Pantallas de Inicio, Mi plan, Entrenamiento e Historial | Configurar planes, consultar rutinas, registrar series y visualizar progreso. |
| `services/` | Centralizar peticiones HTTP a la API; `plan.service.js` gestiona operaciones sobre planes. |
| `index.css`, `App.css` y CSS de componentes | Variables globales, temas, layout y estilos locales BEM. |

| Backend (`backend/src/`) | Responsabilidad |
|---|---|
| `routes/`, `validators/` | Endpoints y validación de entradas. |
| `controllers/` | Recibir solicitudes y devolver respuestas HTTP/JSON. |
| `services/` | Generación de planes, transiciones de estado, registro y cálculo del progreso. |
| `models/`, `config/` | Modelos, asociaciones y conexión a PostgreSQL. |
| `data/templates/` | Plantillas de fuerza e híbrido para el generador. |
| `docs/` | Contrato OpenAPI. |

Las migraciones, seeders y pruebas se mantienen en el backend. El frontend no accede directamente a PostgreSQL: consume la API mediante sus servicios.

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

`workout_exercises` resuelve la relación N:M entre entrenamientos y ejercicios del catálogo. `exercise_history.session_uuid` agrupa registros de una ejecución; **no es una FK**. El progreso se calcula a partir de las series registradas, sin una tabla adicional de sesiones o ciclos. Las asociaciones Sequelize declaran `ON UPDATE CASCADE` y `ON DELETE RESTRICT`.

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

Los 13 endpoints, parámetros y respuestas se detallan en [Swagger UI](https://trainflow-backend-piu9.onrender.com/api-docs) y [OpenAPI JSON](https://trainflow-backend-piu9.onrender.com/api-docs.json).

## Instalación local

Requisitos: Git, Node.js 24.21.0, npm y una base PostgreSQL disponible.

```bash
git clone https://github.com/Erikbmhub/TrainFlow.git
cd TrainFlow
npm ci
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Configurar `backend/.env` (valores de ejemplo, no credenciales reales):

```dotenv
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
FRONTEND_URL=http://localhost:5173
```

Configurar `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3001/api
```

Preparar la base de datos con las migraciones y seeders del backend siguiendo sus scripts y configuración (`npm run --prefix backend`). El catálogo de ejercicios debe estar cargado antes de generar planes. No versionar archivos `.env`. Ajustar SSL al servidor PostgreSQL utilizado.

```bash
npm run dev     # frontend y backend simultáneamente
npm test        # pruebas backend
npm run lint    # ESLint frontend
npm run build   # compilación frontend
```

Frontend local: http://localhost:5173 · API local: http://localhost:3001/api · Swagger local: http://localhost:3001/api-docs

## Despliegue y pruebas

| Servicio | Configuración |
|---|---|
| Render Web Service | Raíz `backend`; `npm ci`; `npm start`; health check `/api/health`. |
| Render Static Site | Raíz `frontend`; `npm ci && npm run build`; publicación `dist`. |
| PostgreSQL | Neon, conexión mediante `DATABASE_URL` en el servidor. |

En producción, `VITE_API_URL` apunta a la API pública y `FRONTEND_URL` al dominio público del frontend. La SPA utiliza una reescritura `/*` → `/index.html` para permitir navegación directa a sus rutas.

**Validación:** cuatro pruebas automatizadas de backend superadas (health, UUID inválido, parámetros de plan inválidos y RPE inválido). Pruebas manuales en producción de creación y pausa de planes, registro, persistencia tras recarga, avance de ciclo e historial. La interfaz también se ha probado en móvil. No constituye una cobertura exhaustiva.

## Alcance y evolución

MVP monousuario con datos compartidos. Como mejoras futuras: autenticación y perfiles, finalización/abandono de planes desde la interfaz, historial detallado de series y estadísticas deportivas. El backend ya contempla los estados `active`, `paused`, `completed` y `abandoned`.

**Autor:** [Erik Buitrago Martín — GitHub](https://github.com/Erikbmhub)
