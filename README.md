TrainFlow
Your training. Your progress.
▶ Abrir TrainFlow — Demo en producción
Aplicación web Full Stack para generar planes de fuerza y entrenamiento híbrido, registrar el rendimiento deportivo, consultar información detallada de los ejercicios y seguir la evolución por ciclos.

Erik Buitrago Martín · The Bridge · Prueba técnica Full Stack · Diciembre de 2026
Demo y enlaces
Recurso	Acceso
Aplicación	TrainFlow en producción
API REST	Backend — planes
Swagger	Documentación interactiva
Health check	Estado de la API
Código fuente	GitHub


Demo compartida, sin autenticación: los cambios afectan a los datos comunes. No introducir datos personales reales. El backend gratuito puede tardar en responder al primer acceso.

Estado del proyecto
La versión pública corresponde al MVP monousuario. El desarrollo de la TF-036 incorpora el modelo de usuarios, su migración y pruebas de integridad en Neon development. Esta ampliación todavía está pendiente de integración en develop y publicación; no añade registro, login ni aislamiento de datos por usuario.
Entorno	Alcance
Producción (main)	Demo deportiva compartida, sin autenticación.
Desarrollo (TF-036)	MVP + estructura de usuarios y pruebas automatizadas (45 superadas).


Documentación del proyecto
Documento	Finalidad
[README.md](README.md)	Uso, instalación, arquitectura y funcionalidades.
[AGENTS.md](AGENTS.md)	Directrices de colaboración con asistentes de IA, prioridades y estrategia de producto.
[SDD.md](docs/SDD.md)	Especificación técnica, reglas de negocio, decisiones, criterios de aceptación y roadmap.


La evolución se organiza mediante tarjetas Trello y ramas Git por objetivo, aplicando Spec-Driven Development (SDD).
Funcionalidades
Planificación deportiva
- Generación de planes según sexo, modalidad (fuerza o híbrido), días por ciclo (3/4) y duración (60/90 min).
- Ocho plantillas deportivas según modalidad, frecuencia y duración; el sexo se registra como parámetro.
- Un único plan activo en el contexto de la demo.
- Posibilidad de pausar y reanudar planes conservando su progreso.
- Entrenamientos ordenados por día y bloques deportivos.
- Desbloqueo progresivo de entrenamientos y avance automático entre ciclos.
Registro y seguimiento
- Registro de series con peso, repeticiones, tiempo o distancia según el ejercicio.
- RPE obligatorio (esfuerzo percibido de 1 a 10).
- Recuperación de sesiones pendientes.
- Consulta de registros de la última sesión.
- Historial de planes y seguimiento del progreso.
Catálogo y detalle de ejercicios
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
Experiencia de usuario
- Interfaz responsive.
- Temas claro y oscuro.
- Componentes reutilizables.
- Iconografía mediante Lucide React.
Capturas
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
</table>Arquitectura y tecnologías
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
Capa	Tecnologías
Frontend	React, Vite, JavaScript, CSS, Axios, React Router, Lucide React
Backend	Node.js 24, Express, Sequelize, pg
Base de datos	PostgreSQL, Neon
Seguridad y validación	Helmet, CORS, express-validator, dotenv
Testing y API	Node.js test runner, Supertest, Swagger/OpenAPI
Recursos gráficos	WebP, ilustraciones anatómicas generadas mediante IA
Despliegue y gestión	Render, Neon, Git, GitHub, Trello


Separación de responsabilidades
Frontend (frontend/src/)	Responsabilidad
components/ — Header, Main, Footer	Estructura, navegación y presentación.
Pantallas de Inicio, Mi plan, Entrenamiento e Historial	Configurar planes, consultar rutinas, registrar series y visualizar progreso.
ExerciseCard	Presentación y registro del ejercicio programado.
ExerciseDetail	Visualización de la ficha detallada del ejercicio mediante ventana modal.
services/	Centralizar peticiones HTTP a la API; plan.service.js gestiona operaciones sobre planes.
utils/exerciseLabels.js	Diccionario de traducciones de etiquetas deportivas.
index.css, App.css y CSS de componentes	Variables globales, temas, layout y estilos locales BEM.


Recursos estáticos	Responsabilidad
frontend/public/images/exercises/	Almacenamiento de las ilustraciones de ejercicios en formato WebP.


Backend (backend/src/)	Responsabilidad
routes/, validators/	Endpoints y validación de entradas.
controllers/	Recibir solicitudes y devolver respuestas HTTP/JSON.
services/	Generación de planes, transiciones de estado, registro y cálculo del progreso.
models/, config/	Modelos, asociaciones y conexión a PostgreSQL.
data/templates/	Plantillas de fuerza e híbrido para el generador.
data/catalog/	Selección, adaptación y catálogo normalizado de ejercicios.
data/raw/	Datos originales del proveedor externo.
scripts/	Normalización, transformación y validación del catálogo.
docs/	Contrato OpenAPI.


Las migraciones, seeders y pruebas se mantienen en el backend. El frontend no accede directamente a PostgreSQL: consume la API mediante sus servicios.
Gestión del catálogo de ejercicios
TrainFlow dispone de un catálogo inicial de 61 ejercicios seleccionados de Kinetic, adaptados y normalizados según las necesidades deportivas de la aplicación.

El catálogo se almacena en PostgreSQL y se consulta mediante el backend, evitando depender de solicitudes en tiempo real a un proveedor externo de ejercicios.
Información de los ejercicios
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
Flujo de normalización e importación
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
Responsabilidades de los archivos
Archivo	Responsabilidad
kinetic-es.json	Catálogo original de ejercicios procedente de Kinetic.
selected-exercises.json	Selección de ejercicios utilizados en TrainFlow.
exercise-overrides.json	Adaptación de los datos al modelo deportivo de TrainFlow.
exercise-images.json	Asociación de imágenes mediante el identificador externo del ejercicio.
normalize-exercise-catalog.js	Selección, normalización, asignación de imágenes y validación.
exercises.json	Catálogo normalizado utilizado por el seeder.
20261203161434-import-exercise-catalog.cjs	Inserción y actualización de ejercicios en PostgreSQL.


Validaciones del normalizador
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
Sincronización del catálogo
Desde la raíz del proyecto:
# Normalizar y validar el catálogo
npm run --prefix backend catalog:normalize

# Importar o actualizar el catálogo en PostgreSQL
npm run --prefix backend catalog:seed

# Ejecutar el proceso completo
npm run --prefix backend catalog:sync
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
Importación mediante UPSERT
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

Antes de ejecutar una sincronización local, comprobar que DATABASE_URL apunta a Neon development. El seeder utiliza la configuración protegida de Sequelize CLI; la sincronización de producción requiere un procedimiento independiente.
Recursos multimedia
El catálogo cuenta con 61 ilustraciones anatómicas generadas mediante inteligencia artificial.

Características:
- Formato WebP.
- Nomenclatura de archivos en inglés.
- Almacenamiento estático en el frontend.
- Asociación mediante external_id.
- Visualización mediante image_url.
- Representación visual de los músculos implicados.
- Enlaces a vídeos demostrativos externos.
Ejemplo de asociación:
{
  "d586b5aa-c2f4-4cb5-8038-d10b03c3b763": "barbell-bench-press.webp"
}
Ejemplo de ruta normalizada:
/images/exercises/barbell-bench-press.webp
Las imágenes se almacenan en:
frontend/public/images/exercises/
Las ilustraciones están pendientes de una revisión anatómica y técnica exhaustiva. Su objetivo es servir como referencia visual complementaria a las instrucciones del ejercicio.
Visualización del detalle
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
Modelo entidad-relación
Modelo original del MVP

Modelo ampliado en desarrollo (TF-036)
6 tablas de negocio · 6 claves primarias UUID · 4 relaciones de uno a muchos.
```mermaid
erDiagram
    TRAINING_PLANS ||--o{ WORKOUTS : contiene
    WORKOUTS ||--o{ WORKOUT_EXERCISES : programa
    EXERCISES ||--o{ WORKOUT_EXERCISES : referencia
    WORKOUT_EXERCISES ||--o{ EXERCISE_HISTORY : registra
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
La tabla users se incorpora en development y todavía no tiene claves foráneas. El diagrama SVG anterior se conserva como referencia del MVP original. SequelizeMeta es una tabla técnica de seguimiento de migraciones y no se incluye en el recuento de tablas de negocio.
Tabla	PK	FK → tabla referenciada	Función
training_plans	id	—	Parámetros y estado del plan.
workouts	id	plan_id → training_plans.id	Entrenamientos del ciclo.
exercises	id	—	Catálogo reutilizable de ejercicios.
workout_exercises	id	workout_id → workouts.id; exercise_id → exercises.id	Ejercicios programados, orden, bloques, series y objetivos.
exercise_history	id	workout_exercise_id → workout_exercises.id	Series realizadas, métricas y RPE.
users	id	— (pendiente TF-039)	Identidad, perfil, rol y suscripción.


workout_exercises resuelve la relación N:M entre entrenamientos y ejercicios del catálogo.

exercise_history.session_uuid agrupa registros de una ejecución; no es una FK.

El progreso se calcula a partir de las series registradas, sin una tabla adicional de sesiones o ciclos.

Las asociaciones Sequelize declaran ON UPDATE CASCADE y ON DELETE RESTRICT.

El campo image_url de la tabla exercises almacena la ruta de la ilustración correspondiente, mientras que video_url almacena el enlace al vídeo demostrativo.

La sincronización del catálogo no modifica las claves primarias de los ejercicios existentes.
Modelo de usuarios (TF-036)
La migración backend/migrations/20261210164026-create-users.cjs crea la tabla users de forma transaccional. El modelo backend/src/models/user.model.js está incorporado a backend/src/models/associations.js, aún sin asociaciones con los planes.
Campo	Tipo PostgreSQL	Nulabilidad / valor predeterminado
id	UUID	PK, obligatorio, gen_random_uuid()
username	VARCHAR(12)	Obligatorio, único sin distinguir mayúsculas
email	VARCHAR(255)	Obligatorio, único y normalizado
password_hash	VARCHAR(255)	Opcional según método de autenticación
google_id	VARCHAR(255)	Opcional, único
profile_image_url	VARCHAR(2048)	Opcional, NULL
role	VARCHAR(20)	Obligatorio, user
subscription_type	VARCHAR(20)	Obligatorio, free
is_active	BOOLEAN	Obligatorio, true
email_verified	BOOLEAN	Obligatorio, false
created_at	TIMESTAMPTZ	Obligatorio, CURRENT_TIMESTAMP
updated_at	TIMESTAMPTZ	Obligatorio, CURRENT_TIMESTAMP


Reglas de integridad
- Username de 3 a 12 caracteres ASCII en total, con al menos tres letras. Admite mayúsculas, minúsculas, números, guiones y guiones bajos. Conserva la capitalización original.
- Índice único funcional users_username_lower_unique_idx sobre LOWER(username).
- El setter del email elimina espacios exteriores y convierte a minúsculas; el ORM valida su formato. PostgreSQL exige un valor no vacío y normalizado, además de unicidad.
- Debe existir al menos un método de autenticación (password_hash o google_id); los valores presentes no pueden ser vacíos ni contener únicamente espacios convencionales. La restricción no verifica criptográficamente el hash ni la identidad de Google.
- Roles admitidos: user y admin. Suscripciones admitidas: free y premium.
- Fotografía opcional mediante URL. El almacenamiento y la subida de archivos se implementarán posteriormente.
- Sequelize gestiona updated_at en las actualizaciones mediante el ORM; no se ha creado un trigger SQL para actualizarlo automáticamente en consultas directas.
Se han comprobado 17 restricciones (9 NOT NULL, 5 CHECK, 2 UNIQUE y 1 PRIMARY KEY) y cuatro índices únicos de tipo B-tree: users_pkey, users_email_key, users_google_id_key y users_username_lower_unique_idx.
Protección de atributos sensibles
Mecanismo	Comportamiento
defaultScope	Excluye password_hash y google_id de las consultas ordinarias.
withPassword	Permite recuperar el hash en operaciones internas y excluye google_id.
toJSON()	Elimina ambos atributos de la representación serializada del modelo.


Estas medidas reducen exposiciones accidentales, pero no sustituyen la autenticación, autorización, selección explícita de campos de respuesta ni revisión de consultas raw o sin scope. No se deben devolver hashes en respuestas HTTP ni registrarlos en logs.

Límite de alcance: la TF-036 prepara el esquema y el modelo. El registro, login, Argon2id, JWT, Google OAuth, permisos, gestión de suscripciones y aislamiento de planes e historiales quedan pendientes. Los campos de rol y suscripción no conceden por sí mismos ningún permiso. La regla de un único plan activo sigue siendo global en la demo hasta TF-039.
API REST
Recurso	Operaciones
/api/health	GET: estado de la API.
/api/plans	GET / POST: listar y generar planes.
/api/plans/active	GET: plan activo.
/api/plans/:id	GET: detalle.
/api/plans/:id/progress	GET: progreso del plan.
/api/plans/:id/status	PATCH: cambiar estado.
/api/workouts/:id y /progress	GET: entrenamiento y progreso.
/api/workout-exercises/:id	GET: ejercicio programado.
/api/workout-exercises/:id/sets	POST: registrar serie.
/api/workout-exercises/:id/history	GET: historial del ejercicio programado.
/api/exercises/:id/history	GET: historial global del ejercicio.


Los 13 endpoints, parámetros y respuestas se detallan en:
- Swagger UI
- OpenAPI JSON
La incorporación del detalle de ejercicios no requiere nuevos endpoints, ya que reutiliza los datos incluidos en la respuesta del entrenamiento.

La TF-036 tampoco introduce endpoints nuevos: los contratos de autenticación y gestión de usuarios se definirán en tarjetas posteriores.
Instalación local
Requisitos
- Git.
- Node.js 24.21.0.
- npm.
- Una base de datos PostgreSQL disponible.
Clonar e instalar
git clone https://github.com/Erikbmhub/TrainFlow.git
cd TrainFlow

npm ci
npm run install:all

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
Variables de entorno del backend
Configurar backend/.env con los datos correspondientes al entorno de desarrollo.

Valores de ejemplo, no credenciales reales:
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
FRONTEND_URL=http://localhost:5173
La variable DATABASE_URL debe apuntar a la rama development de PostgreSQL Neon cuando se trabaja en local. Se recomienda el parámetro explícito sslmode=verify-full para requerir cifrado y verificar el certificado y la identidad del servidor. La conexión local mediante Sequelize CLI y ORM se ha validado con esta configuración.

En producción, la cadena de conexión se configura directamente mediante las variables de entorno del servidor de Render.

Los archivos .env contienen información confidencial y no deben versionarse ni compartirse.
Variables de entorno del frontend
Configurar frontend/.env:
VITE_API_URL=http://localhost:3001/api
En producción, esta variable debe apuntar a la URL pública de la API REST.

Los archivos .env no deben versionarse.
Preparar la base de datos
Antes de ejecutar las migraciones, comprobar que la conexión corresponde al entorno de desarrollo.

Desde la raíz del proyecto:
npm run --prefix backend db:status
Ejecutar las migraciones pendientes:
npm run --prefix backend db:migrate
Una vez creadas las tablas, sincronizar el catálogo de ejercicios:
npm run --prefix backend catalog:sync
El catálogo debe estar cargado antes de generar planes de entrenamiento.

La configuración de Sequelize CLI incorpora una validación del servidor autorizado para impedir operaciones accidentales sobre la base de datos de producción. Si se utiliza otro servidor de desarrollo, será necesario adaptar el host autorizado en backend/src/config/sequelize-cli.cjs.
Arrancar la aplicación
Desde la raíz del proyecto:
npm run dev
Comandos disponibles
Comando	Función
npm run install:all	Instalar dependencias del frontend y backend.
npm run dev	Arrancar frontend y backend simultáneamente.
npm test	Ejecutar las pruebas ordinarias del backend.
npm run --prefix backend test	Ejecutar los 28 tests ordinarios directamente.
npm run --prefix backend test:integration	Ejecutar los 17 tests de integración en development.
npm run lint	Ejecutar ESLint en el frontend.
npm run build	Compilar el frontend.
npm run --prefix backend db:status	Consultar el estado de las migraciones.
npm run --prefix backend db:migrate	Aplicar las migraciones pendientes en desarrollo.
npm run --prefix backend db:rollback	Revertir la última migración aplicada en desarrollo.
npm run --prefix backend catalog:normalize	Normalizar y validar el catálogo.
npm run --prefix backend catalog:seed	Insertar o actualizar ejercicios en PostgreSQL.
npm run --prefix backend catalog:sync	Ejecutar el proceso completo de sincronización.


Precaución: el comando db:rollback puede eliminar tablas o registros, dependiendo de las operaciones definidas en la migración.
Accesos locales
Recurso	URL
Frontend	http://localhost:5173
API REST	http://localhost:3001/api
Swagger	http://localhost:3001/api-docs


Gestión de entornos de desarrollo y producción
TrainFlow utiliza PostgreSQL Neon con dos ramas independientes dentro del mismo proyecto.
Característica	Desarrollo	Producción
Rama de Neon	development	production
Finalidad	Desarrollo y pruebas	Aplicación publicada
Configuración	Archivo .env local	Variables de entorno de Render
Datos	Datos de prueba	Datos de la aplicación publicada
Migraciones locales	Permitidas	Bloqueadas por la configuración de desarrollo


Arquitectura de entornos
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
Protección de las migraciones
El archivo backend/src/config/sequelize-cli.cjs comprueba que la cadena de conexión corresponde al servidor autorizado de desarrollo.

Si el servidor no coincide, la operación se interrumpe antes de establecer una conexión con PostgreSQL.

Esta protección se aplica a los comandos que utilizan dicha configuración de Sequelize CLI.

Las pruebas de integración incorporan además una comprobación independiente del host de desarrollo autorizado, ya que utilizan Sequelize ORM directamente. Si el host no coincide, se bloquea la ejecución antes de realizar las pruebas. Esta protección no debe confundirse con un control global de todas las conexiones del backend.
Flujo de trabajo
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
Despliegue
Servicio	Configuración
Render Web Service	Raíz backend; npm ci; npm start; health check /api/health.
Render Static Site	Raíz frontend; npm ci && npm run build; publicación dist.
PostgreSQL	Neon, conexión mediante DATABASE_URL en el servidor.


En producción, VITE_API_URL apunta a la API pública y FRONTEND_URL al dominio público del frontend.

La SPA utiliza una reescritura /* → /index.html para permitir navegación directa a sus rutas.

Los recursos multimedia almacenados en frontend/public/ se incorporan a la compilación de producción de Vite.

Las actualizaciones del catálogo deben coordinarse con el despliegue de las imágenes correspondientes en el frontend.
Estrategia de despliegue
La arquitectura objetivo establece la rama main como versión estable de producción y la rama develop como punto de integración de nuevas funcionalidades.

Los servicios de frontend y backend en Render se han configurado para publicar desde main, según la comprobación realizada durante la reorganización de entornos. develop integra las funcionalidades antes de preparar una nueva versión estable.

La base de datos de producción debe permanecer independiente del entorno de desarrollo. Queda pendiente reconfirmar el host configurado en Render sin exponer credenciales. La migración de usuarios TF-036 se ha probado únicamente en development y no debe aplicarse a producción hasta coordinar su publicación.

Las futuras migraciones de producción deberán ejecutarse de forma controlada y coordinada con la publicación de nuevas versiones.
Testing y validaciones
Pruebas automatizadas
El backend utiliza Node.js test runner, node:assert/strict y Supertest. No se han añadido dependencias para las pruebas de usuarios.
Archivo (relativo a backend/)	Tipo	Superadas	Fallidas
tests/app.test.js	Endpoints de la API	4	0
tests/user.model.test.js	Modelo User, sin consultas a PostgreSQL	24	0
tests/integration/user.integration.js	Integración con PostgreSQL (development)	17	0
Total validado en TF-036		45	0


Pruebas ordinarias (28)
- API (4): health check, UUID inválido, parámetros de plan incorrectos y RPE inválido.
- Username (14): formatos permitidos y rechazados, mínimo de tres letras y límites de longitud.
- Email (2): normalización y rechazo de formato incorrecto.
- Valores predeterminados (1).
- Roles y suscripciones (2).
- Fotografía opcional y URL (3).
- Serialización sin atributos sensibles (2).
Pruebas de integración (17)
- Conexión a Neon development y creación de usuario válido (2).
- Unicidad de username, username con diferente capitalización, email y Google ID (4).
- Restricciones CHECK de PostgreSQL (7).
- Scopes y serialización de registros recuperados (3).
- Comprobación de rollback de datos (1).
Los tests de integración utilizan datos ficticios y transacciones que se revierten mediante ROLLBACK. Para verificar las restricciones de la base de datos se desactivan intencionadamente determinadas validaciones del ORM y se comprueban los códigos SQLSTATE 23505 (unicidad) y 23514 (CHECK), junto con el nombre exacto de la restricción. Una consulta SQL parametrizada permite comprobar la normalización del email sin pasar por su setter.
Ejecución
Desde backend/:
# Pruebas ordinarias: endpoints y modelo
npm test

# Pruebas de integración: requiere Neon development y migraciones aplicadas
npm run test:integration
El primer comando ejecuta node --test tests/*.test.js y el segundo node --test tests/integration/user.integration.js. Se mantienen separados para que las pruebas ordinarias no ejecuten las pruebas de escritura en Neon.

Resultado observado: 28/28 pruebas ordinarias y 17/17 de integración, sin fallos, en aproximadamente 3,95 segundos de ejecución combinada. La prueba adicional de bloqueo con URL ficticia de producción devuelve un error deliberado y no forma parte de las 45 pruebas funcionales.
Pruebas manuales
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
Validación de infraestructura y entornos
Durante la separación de los entornos se han realizado las siguientes comprobaciones:
Comprobación	Resultado
Conexión a Neon development	Correcta
Consulta del estado de las migraciones	Correcta
Conservación de las cinco migraciones existentes	Correcta
Bloqueo simulado de una conexión a producción desde Sequelize CLI	Correcto
Automatización de la consulta de migraciones	Correcta
Pruebas automatizadas del backend (TF-036)	45 superadas, 0 fallidas
Conexión con sslmode=verify-full mediante CLI y ORM	Correcta
Creación de users y comprobación de columnas, restricciones e índices	Correcta
Reversión de la migración de usuarios (down)	Correcta
Reaplicación funcional del esquema y tests posteriores	Correcta (17/17)
Bloqueo de tests de integración con URL ficticia de producción	Correcto


La reversión de una migración de esquema es diferente del rollback de una transacción de datos. down() de la migración de usuarios elimina la tabla y sus registros; solo se ha probado en desarrollo. Antes de cerrar la TF-036 debe confirmarse de nuevo el estado de las seis migraciones y el recuento de usuarios, así como el estado de Git.
Validación del catálogo
Resultado de la normalización actual:
Indicador	Resultado
Ejercicios normalizados	61
Ejercicios con imagen	61
Ejercicios sin imagen	0
Errores de normalización	0


La sincronización mediante el seeder se ha ejecutado correctamente y se ha comprobado el funcionamiento de la ficha de ejercicios en el entorno local.

Las pruebas implementadas no constituyen una cobertura exhaustiva de la aplicación.
Alcance y evolución
TrainFlow parte de un MVP monousuario con datos compartidos y una arquitectura preparada para evolucionar progresivamente.
Mejoras implementadas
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
Ampliación implementada en la rama TF-036 (pendiente de integración)
- Modelo y migración de usuarios, perfil opcional, roles y suscripciones.
- Validaciones en Sequelize y restricciones de PostgreSQL.
- Protección de atributos sensibles mediante scopes y serialización.
- Pruebas unitarias e integración independientes, con bloqueo de ejecución contra producción.
- Documentación de especificaciones y directrices de desarrollo en docs/SDD.md y AGENTS.md.
Próximas mejoras
- Configuración de TypeScript en backend y migración progresiva de JavaScript (TF-054 y TF-055).
- Autenticación y registro de usuarios (TF-037), autorización (TF-038) y recuperación/verificación de cuenta.
- Acceso con Google y refuerzo de seguridad.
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
- Optimización de la experiencia móvil, navegación, dashboard, diseño y coherencia visual.
- Demo aislada sin cuenta, modalidad free, propuesta premium y gestión administrativa.
- Definición y validación comercial de funcionalidades, precios y costes antes de implementar pagos.
- Rebranding propuesto, pendiente de comprobar disponibilidad y aprobar el cambio de marca.
El backend ya contempla los estados active, paused, completed y abandoned.
Fuentes y recursos
- Kinetic — Fuente original del catálogo de ejercicios.
- YouTube — Enlaces externos a vídeos demostrativos.
- Lucide React — Iconografía de la interfaz.
- Ilustraciones anatómicas generadas mediante inteligencia artificial para el catálogo de TrainFlow.
La utilización comercial de recursos de terceros queda sujeta a la revisión de sus correspondientes licencias y condiciones de uso.
Autor
Erik Buitrago Martín

Desarrollador Full Stack.

Proyecto desarrollado inicialmente como prueba técnica Full Stack en The Bridge y ampliado posteriormente como proyecto personal.

GitHub — Erikbmhub              | Parámetros y estado del plan.                               |
| `workouts`          | `id` | `plan_id` → `training_plans.id`                              | Entrenamientos del ciclo.                                   |
| `exercises`         | `id` | —                                                            | Catálogo reutilizable de ejercicios.                        |
| `workout_exercises` | `id` | `workout_id` → `workouts.id`; `exercise_id` → `exercises.id` | Ejercicios programados, orden, bloques, series y objetivos. |
| `exercise_history`  | `id` | `workout_exercise_id` → `workout_exercises.id`               | Series realizadas, métricas y RPE.                          |

`workout_exercises` resuelve la relación N:M entre entrenamientos y ejercicios del catálogo.

`exercise_history.session_uuid` agrupa registros de una ejecución; **no es una FK**.

El progreso se calcula a partir de las series registradas, sin una tabla adicional de sesiones o ciclos.

Las asociaciones Sequelize declaran `ON UPDATE CASCADE` y `ON DELETE RESTRICT`.

El campo `image_url` de la tabla `exercises` almacena la ruta de la ilustración correspondiente, mientras que `video_url` almacena el enlace al vídeo demostrativo.

La sincronización del catálogo no modifica las claves primarias de los ejercicios existentes.

## API REST

| Recurso                              | Operaciones                              |
| ------------------------------------ | ---------------------------------------- |
| `/api/health`                        | GET: estado de la API.                   |
| `/api/plans`                         | GET / POST: listar y generar planes.     |
| `/api/plans/active`                  | GET: plan activo.                        |
| `/api/plans/:id`                     | GET: detalle.                            |
| `/api/plans/:id/progress`            | GET: progreso del plan.                  |
| `/api/plans/:id/status`              | PATCH: cambiar estado.                   |
| `/api/workouts/:id` y `/progress`    | GET: entrenamiento y progreso.           |
| `/api/workout-exercises/:id`         | GET: ejercicio programado.               |
| `/api/workout-exercises/:id/sets`    | POST: registrar serie.                   |
| `/api/workout-exercises/:id/history` | GET: historial del ejercicio programado. |
| `/api/exercises/:id/history`         | GET: historial global del ejercicio.     |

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

Configurar `backend/.env` con los datos correspondientes al entorno de desarrollo.

Valores de ejemplo, no credenciales reales:

```dotenv
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
FRONTEND_URL=http://localhost:5173
```

La variable `DATABASE_URL` debe apuntar a la rama `development` de PostgreSQL Neon cuando se trabaja en local.

En producción, la cadena de conexión se configura directamente mediante las variables de entorno del servidor de Render.

Los archivos `.env` contienen información confidencial y no deben versionarse ni compartirse.

### Variables de entorno del frontend

Configurar `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3001/api
```

En producción, esta variable debe apuntar a la URL pública de la API REST.

Los archivos `.env` no deben versionarse.

### Preparar la base de datos

Antes de ejecutar las migraciones, comprobar que la conexión corresponde al entorno de desarrollo.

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

La configuración de Sequelize CLI incorpora una validación del servidor autorizado para impedir operaciones accidentales sobre la base de datos de producción. Si se utiliza otro servidor de desarrollo, será necesario adaptar el host autorizado en `backend/src/config/sequelize-cli.cjs`.

### Arrancar la aplicación

Desde la raíz del proyecto:

```bash
npm run dev
```

### Comandos disponibles

| Comando                                      | Función                                              |
| -------------------------------------------- | ---------------------------------------------------- |
| `npm run install:all`                        | Instalar dependencias del frontend y backend.        |
| `npm run dev`                                | Arrancar frontend y backend simultáneamente.         |
| `npm test`                                   | Ejecutar las pruebas del backend.                    |
| `npm run lint`                               | Ejecutar ESLint en el frontend.                      |
| `npm run build`                              | Compilar el frontend.                                |
| `npm run --prefix backend db:status`         | Consultar el estado de las migraciones.              |
| `npm run --prefix backend db:migrate`        | Aplicar las migraciones pendientes en desarrollo.    |
| `npm run --prefix backend db:rollback`       | Revertir la última migración aplicada en desarrollo. |
| `npm run --prefix backend catalog:normalize` | Normalizar y validar el catálogo.                    |
| `npm run --prefix backend catalog:seed`      | Insertar o actualizar ejercicios en PostgreSQL.      |
| `npm run --prefix backend catalog:sync`      | Ejecutar el proceso completo de sincronización.      |

**Precaución:** el comando `db:rollback` puede eliminar tablas o registros, dependiendo de las operaciones definidas en la migración.

### Accesos locales

| Recurso  | URL                            |
| -------- | ------------------------------ |
| Frontend | http://localhost:5173          |
| API REST | http://localhost:3001/api      |
| Swagger  | http://localhost:3001/api-docs |

## Gestión de entornos de desarrollo y producción

TrainFlow utiliza PostgreSQL Neon con dos ramas independientes dentro del mismo proyecto.

| Característica      | Desarrollo           | Producción                                    |
| ------------------- | -------------------- | --------------------------------------------- |
| Rama de Neon        | `development`        | `production`                                  |
| Finalidad           | Desarrollo y pruebas | Aplicación publicada                          |
| Configuración       | Archivo `.env` local | Variables de entorno de Render                |
| Datos               | Datos de prueba      | Datos de la aplicación publicada              |
| Migraciones locales | Permitidas           | Bloqueadas por la configuración de desarrollo |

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

Ambos entornos utilizan el mismo código y los mismos modelos Sequelize, pero disponen de cadenas de conexión independientes.

Las ramas de Git no determinan automáticamente la conexión a PostgreSQL. La selección depende de la variable de entorno `DATABASE_URL`.

### Protección de las migraciones

El archivo `backend/src/config/sequelize-cli.cjs` comprueba que la cadena de conexión corresponde al servidor autorizado de desarrollo.

Si el servidor no coincide, la operación se interrumpe antes de establecer una conexión con PostgreSQL.

Esta protección se aplica a los comandos que utilizan dicha configuración de Sequelize CLI.

### Flujo de trabajo

1. Crear una rama de desarrollo desde `develop`.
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

| Servicio           | Configuración                                                      |
| ------------------ | ------------------------------------------------------------------ |
| Render Web Service | Raíz `backend`; `npm ci`; `npm start`; health check `/api/health`. |
| Render Static Site | Raíz `frontend`; `npm ci && npm run build`; publicación `dist`.    |
| PostgreSQL         | Neon, conexión mediante `DATABASE_URL` en el servidor.             |

En producción, `VITE_API_URL` apunta a la API pública y `FRONTEND_URL` al dominio público del frontend.

La SPA utiliza una reescritura `/*` → `/index.html` para permitir navegación directa a sus rutas.

Los recursos multimedia almacenados en `frontend/public/` se incorporan a la compilación de producción de Vite.

Las actualizaciones del catálogo deben coordinarse con el despliegue de las imágenes correspondientes en el frontend.

### Estrategia de despliegue

La arquitectura objetivo establece la rama `main` como versión estable de producción y la rama `develop` como punto de integración de nuevas funcionalidades.

Actualmente, el despliegue utiliza la rama `develop`. Queda pendiente reorganizar el servicio de Render para publicar desde `main`.

La base de datos de producción debe permanecer independiente del entorno de desarrollo.

Las futuras migraciones de producción deberán ejecutarse de forma controlada y coordinada con la publicación de nuevas versiones.

## Testing y validaciones

### Pruebas automatizadas

El backend utiliza Node.js test runner y Supertest.

Pruebas implementadas:

| Prueba                       | Validación                                  |
| ---------------------------- | ------------------------------------------- |
| Health check                 | Disponibilidad de la API.                   |
| UUID inválido                | Rechazo de identificadores incorrectos.     |
| Parámetros de plan inválidos | Validación de los datos de generación.      |
| RPE inválido                 | Rechazo de valores de esfuerzo incorrectos. |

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

### Validación de infraestructura y entornos

Durante la separación de los entornos se han realizado las siguientes comprobaciones:

| Comprobación                                                      | Resultado               |
| ----------------------------------------------------------------- | ----------------------- |
| Conexión a Neon development                                       | Correcta                |
| Consulta del estado de las migraciones                            | Correcta                |
| Conservación de las cinco migraciones existentes                  | Correcta                |
| Bloqueo simulado de una conexión a producción desde Sequelize CLI | Correcto                |
| Automatización de la consulta de migraciones                      | Correcta                |
| Pruebas automatizadas del backend                                 | 4 superadas, 0 fallidas |

La ejecución y reversión de nuevas migraciones mediante los scripts automatizados se validarán durante las siguientes ampliaciones del modelo de datos.

### Validación del catálogo

Resultado de la normalización actual:

| Indicador                | Resultado |
| ------------------------ | --------: |
| Ejercicios normalizados  |        61 |
| Ejercicios con imagen    |        61 |
| Ejercicios sin imagen    |         0 |
| Errores de normalización |         0 |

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
