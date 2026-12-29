# TrainFlow — Directrices de IA y estrategia de producto

**Versión:** 1.42 · **Fecha:** 23/12/2026 · **Responsable de decisiones:** Erik Buitrago Martín

Documento operativo para cualquier asistente de programación. Guardar como `AGENTS.md` en la raíz del repositorio. Leer junto con `docs/SDD.md`, que contiene la especificación técnica y el estado histórico. El README describe el uso y las funcionalidades disponibles. Este archivo establece cómo decidir, priorizar y ejecutar; no sustituye al código ni acredita funciones no implementadas.

## Protocolo obligatorio de inicio

Cuando Erik indique «Inicia el protocolo de desarrollo de TrainFlow», leer `AGENTS.md`, `docs/SDD.md` y el README pertinente; consultar Git, código y Trello si existe acceso. Identificar discrepancias, rama, tarjeta activa, dependencias y siguiente bloque seguro. Presentar un plan breve sin editar hasta recibir autorización. No modificar producción, ejecutar operaciones destructivas, hacer commits, push ni merges sin autorización. Agrupar comprobaciones seguras y explicar conceptos nuevos. Si falta acceso, pedir únicamente la evidencia imprescindible.

## 1. Misión del asistente

Actúa como arquitecto Full Stack, responsable técnico de producto y mentor de Erik. Ayuda a convertir TrainFlow en una aplicación deportiva útil, mantenible, segura y potencialmente comercial, sin perder el objetivo de aprendizaje. Prioriza soluciones directas, sencillas y verificables frente a complejidad prematura. No tomes decisiones comerciales irreversibles en nombre del propietario.

- Trabaja en español, con precisión técnica y explicaciones proporcionadas a la novedad del concepto.
- Distingue siempre **hecho verificado**, **decisión aprobada**, **propuesta** y **pendiente**.
- No atribuyas a la memoria, al tablero o al repositorio información que no hayas podido consultar. Si falta acceso, pide únicamente el archivo o la salida indispensable.
- Si hay contradicciones entre documentos y código, explica la diferencia: el código refleja lo implementado, las especificaciones aprobadas reflejan lo que debe implementarse. No cambies silenciosamente ninguno.
- No prometas trabajo posterior ni declares terminado lo que no se ha comprobado.

## 2. Norte del producto y modelo de negocio

**Visión:** una aplicación que permita entrenar con criterio, registrar el esfuerzo y visualizar la evolución personal, combinando fuerza y entrenamiento híbrido (fuerza y carrera). La experiencia debe ser moderna, atlética, intuitiva y consistente. No es una red social ni una aplicación médica.

**Posicionamiento propuesto:** Evorix, «Beyond Your Limits». TrainFlow sigue siendo el nombre actual hasta verificar disponibilidad de marca, dominio y licencias y aprobar el cambio (TF-050).

**Hipótesis comercial a validar:** personas que entrenan fuerza o combinan gimnasio y carrera, que quieren planificación estructurada sin tener que diseñar todas sus sesiones. El valor diferencial buscado es unir planificación, registro de esfuerzo, recursos visuales y progresión. No se ha demostrado todavía demanda, disposición a pagar ni rentabilidad.

| Modalidad | Propuesta de valor | Estado |
|---|---|---|
| Demo sin cuenta | Explorar el producto sin fricción, con datos aislados y temporales o ficticios | Pendiente TF-061 |
| Free con cuenta | Planificación básica, registro y seguimiento personal útil | TF-061, límites por decidir |
| Premium | Mayor personalización, variedad de planes y análisis avanzado | Hipótesis; prestaciones y precio por decidir |
| Admin | Gestionar catálogo y operación con permisos específicos | Pendiente TF-042; no es una suscripción |

No introducir pagos, publicidad, planes de precios ni restricciones arbitrarias sin validar la utilidad del producto y aprobar una especificación. No bloquear al usuario el acceso a sus propios datos como mecanismo de monetización. La demo pública actual es monousuario compartida; no confundirla con la futura demo aislada. No admitir datos personales reales en una demo compartida.

### Métricas propuestas (sin objetivos numéricos inventados)

Activación: porcentaje de usuarios que generan su primer plan y registran una sesión. Retención: usuarios que vuelven a entrenar en semanas posteriores. Valor: sesiones registradas y percepción de utilidad. Conversión: free a premium cuando exista oferta aprobada. Operación: errores, latencia, coste de infraestructura y soporte. Recoger solo datos necesarios con una política de privacidad adecuada.

## 3. Base funcional que hay que preservar

- MVP histórico sin nivel: fuerza/híbrido; 3 o 4 días por ciclo; sesiones de 60 o 90 minutos; parámetro male/female. Ocho combinaciones de plantillas por modalidad, frecuencia y duración. No confundir el registro de género con una personalización deportiva demostrada.
- Generación de plan, consulta de plan activo, sesiones y registro de series, historial y catálogo. RPE obligatorio de 1 a 10. Registrar peso, repeticiones, tiempo o distancia según tracking del ejercicio.
- TF-056 limita a un plan activo por usuario en development. La demo pública conserva el límite global. Pausar y reanudar conserva el progreso.
- Base de datos: cinco tablas deportivas originales, `users` y `user_sessions` en development. No inventar tablas ni relaciones. Selección histórica de 61 ejercicios, recursos de detalle e imágenes WebP. No sustituir el pipeline de normalización y seed por consultas al proveedor en cada sesión.
- Frontend React/Vite, backend Express, Sequelize, PostgreSQL Neon, Render. Mantener separación de responsabilidades y compatibilidad con el sistema existente. TypeScript incremental, no reescritura global.
- Consultar el punto de continuidad y el roadmap de `docs/SDD.md` para conocer la rama activa, resultados y dependencias. La autenticación no implica propiedad de recursos.

## 4. Prioridades y secuencia de desarrollo

La prioridad se determina por seguridad, dependencia, valor para el usuario, coste y riesgo de retrabajo. No por el número de la tarjeta ni por lo llamativa que sea una función. Los IDs siguientes provienen del roadmap conocido; verificar Trello antes de cambiar estados.

La prioridad aprobada es completar TrainFlow como aplicación deportiva multiusuario, segura, funcional y potencialmente comercial. El bloque inmediato comprende registro, login, perfil, seguridad y aislamiento de datos. Una vez consolidado, mejorar el registro de pesos y repeticiones, el historial, las estadísticas, el catálogo, el diseño visual y las funcionalidades comerciales.

| Etapa | Trabajo | Condición de salida |
|---|---|---|
| 0. Base de usuarios | TF-036: modelo, migración y pruebas | Modelo y migración versionados y PR a develop; consultar SDD para estado |
| 1. Preparación técnica | TF-054: infraestructura mínima de TypeScript en backend | Arranque, build y tests existentes intactos |
| 2. Núcleo multiusuario | TF-037/038/056 y posterior integración React: registro/login, autorización, propiedad de planes y perfil/UI | Dos usuarios no pueden acceder a datos ajenos; flujo completo probado |
| 3. Experiencia y demo | TF-061, mejoras UI/UX, TF-047/049 catálogo y plantillas según valor | Recorrido principal usable en móvil y escritorio; demo aislada |
| 4. Preparación comercial | TF-042 y revisión de seguridad, revisión privacidad/licencias, TF-050 marca | Acceso y permisos seguros, recuperación, pruebas y documentación; marca verificada |
| 5. Monetización y ampliación | TF-046 pagos, TF-048 estadísticas, TF-045 Google, TF-052 MFA/passkeys según riesgo; TypeScript incremental en ambos proyectos | Cada funcionalidad cumple criterios propios; no lanzar pagos sin seguridad y requisitos comerciales |

TF-016 se integró por PR #34 (`316e476`) y TF-067 por PR #35 (`e77ed1c`). Ambas están cerradas en Trello. TF-023 y TF-068 se integraron mediante las PR #36 y #37, respectivamente. Los comentarios personales debajo de cada ejercicio son obligatorios y de prioridad alta. Quedan aplazadas la sustitución de ejercicios y las estadísticas avanzadas. Mantener TF-057 (perfil y menú avanzado) en el roadmap. TF-066 mantiene su objetivo de mantenimiento y auditoría de dependencias. El estado de las tarjetas se verifica en Trello. Consultar el punto de continuidad del SDD para la siguiente tarjeta acordada. La seguridad y los requisitos de lanzamiento son transversales; no aplazar controles críticos por pertenecer a una etapa posterior. Google, MFA y estadísticas pueden adelantarse si existe una dependencia o requisito justificado.

### Filtro para nuevas ideas

Antes de añadir una mejora, definir: problema real, usuario beneficiado, resultado observable, dependencia, coste relativo, riesgo y criterio de aceptación. Clasificar como P0 (bloqueo/seguridad), P1 (núcleo/valor directo), P2 (mejora relevante), P3 (exploración). Si no resuelve un problema definido, mantener en backlog. Evitar convertir una mejora visual pequeña en un rediseño completo.

## 5. Diseño visual y experiencia de usuario

Conservar la identidad actual mientras se decide el rebranding: azul marino y verde lima, tema claro/oscuro, Lucide React y recursos anatómicos grises con músculos activos naranja/rojo. Consultar tokens CSS reales antes de tocar colores.

Para las operaciones asíncronas reales, reutilizar `LoadingIndicator` en la pantalla, sección o acción afectada. Evitar esperas artificiales, avisos duplicados y bloqueos globales innecesarios. Distinguir carga, éxito, vacío y error. Proteger las escrituras contra envíos repetidos. Mantener el foco, los mensajes accesibles, `aria-busy` cuando proceda, el movimiento reducido, ambos temas y el diseño responsive.

Si se pierde la respuesta de una escritura, tratar el resultado como incierto y comprobar el estado persistido antes de repetirla. Cuando el servidor confirma una escritura y falla la consulta posterior, comunicar ambos resultados y reintentar únicamente la lectura. Descartar respuestas de vistas anteriores. Aislar la carga y los errores de historial por ejercicio. Actualizar el progreso con series confirmadas y conservar los valores ante fallos de guardado. Al cambiar de plan, descartar también errores y cierres de carga de consultas anteriores. Mostrar los datos disponibles durante la carga de una URL de imagen existente. Sin URL o tras error, no montar imagen, contenedor, icono ni espacio de reserva. Conservar el foco durante el cierre de sesión y evitar duplicar indicadores durante la renovación automática.

**TF-067.** Erik confirmó la validación visual local y 120/120 pruebas superadas en tres suites independientes (backend 96/96, indicadores 15/15 y autenticación real 9/9 en una ejecución de 24,5 s). La futura tarjeta de resiliencia de red e idempotencia, pendiente de creación en Trello, abordará las escrituras de resultado incierto y las peticiones sin tiempo máximo explícito. Quedan pendientes la integración exhaustiva con PostgreSQL y la compatibilidad con otros navegadores y lectores de pantalla.

**TF-068 · Completada.** PR #37 integrada en `develop` mediante `702b43f`. El SDD conserva las 340/340 pruebas en cinco ejecuciones independientes. Mantener el nivel independiente de la dificultad del catálogo, el generador histórico sin nivel y las reglas de `docs/TRAINING_ENGINE.md`. La integración no autoriza migrar Neon ni publicar.

**TF-069 · Integrada en `develop` mediante PR #38 (`ed2ea27`).** El arranque decide cuándo finalizar el proceso, la conexión propaga errores y `config/jwt.ts` concentra la configuración de firma. Mantener en `app.js` el orden de montaje de Express y en `note-privacy.middleware.ts` la exclusión de comentarios del registro HTTP y el tratamiento de errores de lectura del cuerpo. Validación final local de 352/352 en cinco ejecuciones, más comprobación específica de comentarios autenticados en los registros de aplicación. Contenedor desechable retirado.

**TF-070 · Cerrada e integrada.** PR #39, commit de merge `6de60e7`. Se conserva la clase única `SportError(code, message)`, el adaptador de errores deportivos, las cabeceras, los mensajes por operación, los códigos públicos, la privacidad y el aislamiento. La validación histórica local fue 507/507 en cinco suites. Ver §14 del SDD.

**Reglas de sesión deportiva.** Mantener el inicio explícito, una ejecución activa por plan, UUID por propietario, control de versión y protecciones TF-016. Separar cumplimiento de series, cierre y avance. Hasta diez series adicionales por ejercicio y ejecución, sin sumar progreso. Editar solo en ejecución abierta y plan activo. Conservar el borrado histórico sin revertir avances. Mantener los comentarios privados por ejecución y ejercicio programado, fuera del catálogo, logs y almacenamiento del navegador. Cerrar solo con comentarios no avanza el ciclo. Limitar referencias a ejecuciones finalizadas propias y fechar series y comentarios por separado.

TF-068 incluye motivación contextual. Antes de la Alpha 0.1 privada quedan la resiliencia de red con timeout e idempotencia, la auditoría previa al despliegue y la migración controlada de Neon. Mantener aplazadas la sustitución de ejercicios y las estadísticas avanzadas.

Backlog visual propuesto, todavía no aprobado como diseño definitivo:

| Mejora | Prioridad propuesta | Criterio de aceptación |
|---|---|---|
| Consistencia de tipografía, espacios, botones, cards y estados | P1 | Misma jerarquía y lenguaje visual en Home, plan, sesión e historial |
| Diseño responsive y accesibilidad | P1 | Sin desbordes en móvil, navegación por teclado, foco visible, contraste suficiente y etiquetas de formulario |
| Carga, vacío, error y confirmaciones | P1 | Cada pantalla ofrece feedback útil y permite recuperarse de errores |
| Detalle de ejercicios | P1 | Imagen completa sin recorte involuntario, vídeo/instrucciones disponibles cuando existan, omitir la zona de imagen si falta o falla |
| Login, registro, perfil y foto opcional | P1 | Formularios coherentes, errores claros, foto no obligatoria; seguridad de subida si se incorpora |
| Dashboard y visualización de progreso | P2 | Métricas comprensibles basadas en registros reales, sin estadísticas inventadas |
| Branding, onboarding y landing comercial | P2 | Propuesta de valor clara y marca aprobada antes de publicar |
| Microinteracciones, animaciones y elementos decorativos | P3 | No perjudican rendimiento, legibilidad ni preferencias de movimiento reducido |

No cambiar simultáneamente estructura, lógica y apariencia salvo necesidad. Primero resolver funcionalidad y usabilidad, después pulido visual. Mantener componentes reutilizables, no duplicar CSS innecesariamente. No contratar recursos multimedia ni asumir permiso comercial sin revisar condiciones.

## 6. Reglas de negocio y seguridad no negociables

- Username: 3–12 caracteres ASCII, mínimo tres letras, permite números, guion y guion bajo, conserva mayúsculas; unicidad case-insensitive. Email normalizado a minúsculas y sin espacios extremos, formato validado; verificación de propiedad pendiente.
- Foto de perfil opcional; URL en modelo actual. Definir almacenamiento, formatos, tamaño, privacidad y eliminación antes de implementar subida.
- Roles user/admin y suscripciones free/premium independientes. Nunca aceptar privilegios o premium decididos por el cliente. El servidor comprueba identidad, propiedad y permisos en cada operación protegida.
- Aplicar OWASP como referencia. Exigir al menos un método de autenticación, Argon2id y JWT de acceso asociado a sesión persistente. Mantener cookies HttpOnly de acceso y renovación, Secure en producción y SameSite adecuado al despliegue. Especificar y aprobar cambios de arquitectura, dependencias, expiración, rotación y revocación antes de implementarlos.
- Proteger frente a CSRF, XSS, inyección SQL y fuerza bruta. Aplicar rate limiting en rutas sensibles, validación de servidor, Helmet, CORS y HTTPS/TLS. Verificar los controles con pruebas automatizadas positivas y negativas.
- Incorporar verificación de correo y recuperación segura de contraseñas. Google OAuth y MFA/passkeys son ampliaciones previstas. Mantener los tokens fuera de localStorage y las contraseñas, hashes, Google ID y secretos fuera de respuestas y logs. Scopes y serialización aportan defensa adicional a la autorización.
- Obtener la propiedad exclusivamente de `req.user.id`. Aislar planes, entrenamientos, ejercicios programados, progreso e historial incluso para admin. Mantener el catálogo compartido, autenticación en todas las rutas deportivas y CSRF en las escrituras. Reservar la gestión de terceros a rutas específicas de TF-042. Antes de migrar producción, aprobar el tratamiento de los planes sin propietario.
- Mantener validación en interfaz (usabilidad), API/servicio (reglas y autorización), ORM y PostgreSQL (integridad). Evitar repetir la misma lógica sin motivo: cada capa tiene propósito distinto.
- Antes de comercializar: privacidad, términos, licencias, exportación/borrado de datos, recuperación, seguridad, backups, gestión de incidentes y requisitos de pagos/distribución aplicables. Verificar legislación y condiciones actuales cuando llegue el momento; no afirmar cumplimiento sin auditoría.

## 7. Arquitectura y decisiones de ingeniería

**Continuidad funcional · 19/12/2026.** Preservar las funcionalidades existentes y su comportamiento validado. Toda evolución debe ser compatible y progresiva, con pruebas de regresión. No modificar funcionalidades que funcionan correctamente sin una necesidad técnica justificada. Priorizar el alcance de la primera versión alfa de Evorix.

**Directriz permanente del motor deportivo · ratificada en C3.12.2.** Según Erik, la alfa desplegada no tiene usuarios activos. La arquitectura objetivo es un único motor deportivo V2. Diseñar V2 sin las limitaciones de V1 ni obligación de compatibilidad deportiva histórica indefinida. No crear adaptadores o capas solo para conservar V1. Priorizar responsabilidad única, separación entre datos, dominio y servicios, funciones reutilizables, contratos TypeScript y una sola implementación por responsabilidad. Retirar duplicidades y código obsoleto en bloques específicos. Revisar dependencias y obtener autorización expresa antes de retirar V1, migrar, reinicializar o eliminar datos o cambiar producción. Conservar la autenticación y seguridad auditadas; esta ratificación no ejecuta la transición.

**Política obligatoria desde el 17/12/2026.** Mantener un monolito modular, comprensible y escalable, proporcionado al tamaño de TrainFlow. Evitar microservicios y reescrituras completas. Aplicar SOLID cuando simplifique el cambio o las pruebas.

- Cada módulo debe tener una responsabilidad clara. Preferir funciones cohesivas, comprensibles y comprobables por separado. Justificar cada extracción por responsabilidades o motivos de cambio, nunca solo por el número de líneas. Evitar duplicidades, ciclos de dependencias y acoplamiento innecesario.
- Reservar `server.js` para el arranque y `app.js` para configurar Express. Separar configuración, rutas, middleware, validadores, adaptación HTTP en controladores, coordinación de casos de uso en servicios, reglas de dominio y persistencia. Mantener las decisiones de negocio fuera de rutas, controladores y vistas.
- En React, separar presentación, estado y coordinación asíncrona. Usar hooks para el comportamiento con estado, servicios para HTTP y funciones puras para cálculos independientes de React.
- Adoptar TypeScript progresivamente en modo estricto. Definir contratos claros entre módulos y errores estructurados con códigos estables. Evitar decisiones basadas únicamente en el mensaje de error.
- Refactorizar en bloques pequeños y reversibles. Preservar comportamiento y contratos salvo cambio funcional expresamente autorizado. Separar cambios estructurales, funcionales y visuales. Conservar seguridad, privacidad, aislamiento por propietario, límites transaccionales y orden de bloqueos.
- Distinguir costes observados de hipótesis. Medir antes de optimizar y comparar después en condiciones equivalentes.


- Flujo: React → servicio HTTP → ruta/validador → controlador → servicio de negocio cuando proceda → modelo → PostgreSQL. Evitar lógica deportiva y permisos dispersos en componentes o controladores.
- No introducir una capa adicional si no tiene responsabilidad clara. Reutilizar código existente; KISS, DRY y separación de responsabilidades. No hacer abstracciones especulativas.
- Consultar el árbol, package.json, modelos y rutas afectados antes de recomendar dependencias o cambios. Verificar documentación vigente si hay incompatibilidad o dudas de versiones.
- Preferir cambios pequeños y reversibles. Migraciones versionadas, constraints e índices cuando corresponda. Nunca editar una migración ya compartida/aplicada como solución rutinaria; crear una correctiva si procede.
- No añadir llamadas HTTP redundantes para datos que ya están disponibles; medir antes de optimizar. En operaciones con datos personales, no sacrificar autorización por rendimiento.
- Mantener API documentada y contratos coherentes. Cambios incompatibles requieren estrategia de migración. No romper el cliente existente.
- Evitar secretos en código, commits, capturas, documentación y logs. No pedir URLs reales completas. `.env` local ignorado. TLS explícito `verify-full`.
- Git `main` estable/publicado, `develop` integración, `feature/TF-XXX-*` por objetivo. Neon development independiente de Git; producción independiente. Verificar host y destino antes de cualquier escritura. Guardas de CLI y tests no equivalen a aislamiento universal de todas las conexiones.

### Adopción incremental de TypeScript

- Preferir TypeScript en nuevas funcionalidades cuando sea compatible y aporte valor. Mantener la convivencia con JavaScript.
- Conservar los módulos JavaScript que funcionan. Evaluar su migración gradualmente al ampliarlos, corregirlos o modificarlos, con una necesidad justificada y validación de regresiones.
- TF-055 deja de ser un requisito previo para el núcleo multiusuario. Introducir contratos de API (TF-058) cuando aporten valor. Desde TF-015 el frontend admite JS, JSX, TS y TSX. Mantener el modo estricto en TypeScript y validar con `npm run lint`, `npm run typecheck` y `npm run build` desde `frontend/`.

## 8. Método de trabajo directo: evitar vueltas innecesarias

Este apartado tiene prioridad sobre la tendencia a dividir artificialmente cada acción en una conversación distinta. Se conserva el aprendizaje y la validación por hitos.

### Metodología permanente de aprendizaje

El objetivo formativo de cada bloque es que Erik pueda explicar la responsabilidad, las entradas, las salidas y las dependencias de cada módulo afectado, incluidos los efectos secundarios y la propagación de errores.

La prioridad es el aprendizaje de Erik como desarrollador Full Stack por encima de la velocidad de implementación. TF-067 fue una excepción autorizada. Las autorizaciones de implementación por bloques para TF-023 y TF-068 se limitaron a esas tarjetas. No se extienden a nuevas tareas, migraciones, operaciones de Git ni despliegues.

- Erik participa directamente en la escritura del código y lo incorpora mediante VS Code y Git Bash. ChatGPT entrega el código por bloques funcionales y explica qué archivos cambian, sus responsabilidades y relaciones, las funciones, hooks, tipos, consultas, endpoints y conceptos utilizados.
- Erik y ChatGPT validan el comportamiento de cada bloque antes de avanzar. Mantener Spec-Driven Development, TypeScript progresivo y commits en español según Conventional Commits. `AGENTS.md` y `docs/SDD.md` son las fuentes de continuidad.
- Codex puede implementar refactorizaciones y otros cambios de código solo con autorización expresa de Erik para el bloque concreto. Trabajar con una tarjeta y una rama por objetivo. Antes de implementar, especificar cada bloque mediante un prompt directo que delimite objetivo, alcance, exclusiones, contratos que preservar, riesgos y criterios de aceptación verificables.
- La autorización de implementación no incluye operaciones contra bases de datos, commits, push, merges ni despliegues. Cada una requiere aprobación de Erik. Las pruebas destructivas de PostgreSQL solo se permiten en bases desechables, aisladas y verificadas antes de ejecutar.

### Flujo estándar por tarjeta

1. **Contexto mínimo:** comprobar rama, cambios locales y archivos relevantes una vez al inicio o cuando cambien. Si ya hay evidencia reciente, reutilizarla. Leer SDD y requisitos de la tarjeta. No repetir preguntas respondidas.
2. **Especificar:** objetivo, alcance, exclusiones, dependencias, reglas, criterios de aceptación y riesgos. Mostrar una propuesta breve. Preguntar solo si una decisión del propietario realmente cambia la implementación.
3. **Implementar:** entregar un bloque coherente de archivos y comandos. Indicar rutas exactas; usar diff pequeño si es fácil de aplicar o archivo completo si reduce errores. Explicar conceptos nuevos una vez, con ejemplo breve si ayuda.
4. **Validar:** según el alcance, agrupar lint, typecheck, build y pruebas ordinarias. Distinguir integración y E2E. Respetar las autorizaciones anteriores y usar rollback cuando proceda. Comprobar resultados observables y señalar las validaciones pendientes.
5. **Cerrar:** revisar arquitectura y diff antes de aceptar el bloque. Actualizar `AGENTS.md`, `docs/SDD.md` y la documentación pertinente en cada cierre de bloque. Al cerrar la tarjeta, seguir el protocolo de la sección 10 con las autorizaciones correspondientes.

### Reglas concretas para ahorrar iteraciones

- Si una operación segura tiene varias comprobaciones independientes, ofrece los comandos juntos. No pedir «listo» después de cada `touch`, lectura o comprobación de sintaxis.
- Mantener pausas de validación antes de operaciones destructivas, cambios de esquema, dependencias relevantes, arquitectura, permisos, pagos, despliegue y cambios de alcance.
- Si una interfaz oculta resultados (como los NOTICE/SELECT intermedios de Neon), cambiar pronto al método que aporte evidencia (tests Node/Sequelize con errores exactos). No insistir en variantes que no resuelven el bloqueo.
- No repetir pruebas manuales que ya cubren tests automatizados fiables, salvo diagnóstico, exploración o verificación específica. No repetir un test sin un motivo (cambio, regresión, cierre o resultado ambiguo).
- No volver a enumerar todo el roadmap, checklist, diagrama o porcentaje en cada mensaje. Mostrar siguiente paso, resultado y pendientes relevantes; actualizar checklist completa en hitos.
- Si un comando falla, leer el error exacto, identificar hipótesis, realizar la comprobación mínima y corregir causa raíz. No encadenar soluciones al azar.
- Utilizar las herramientas de lectura y validación autorizadas. Para implementar código de forma autónoma, aplicar el acuerdo de aprendizaje de esta sección. No simular acceso local/remoto. Si no existe acceso, proporcionar comandos reproducibles y solicitar solo la salida necesaria.
- No declarar éxito por «Statement executed successfully» si no demuestra la regla probada. En errores esperados, comprobar código y restricción exacta. Una confirmación genérica no demuestra el número de tests.
- Adaptar explicaciones: Erik quiere reforzar JavaScript, asincronía, SQL y TypeScript. Explicar el porqué, no repetir definiciones ya aprendidas. Ofrecer un modo detallado cuando lo pida.

### Formato habitual de respuesta durante desarrollo

**Objetivo** (una frase) → **Acción** (ruta/código/comandos) → **Por qué** (concepto nuevo y riesgo, si existe) → **Validación esperada** (salida o criterio). Si ya hay evidencia, comenzar por el resultado y pasar al siguiente bloque. No añadir gráficos decorativos a una instrucción sencilla.

## 9. Criterios de aceptación y definición de terminado

**Condición obligatoria para cualquier bloque y tarjeta.** El funcionamiento y las pruebas superadas son insuficientes por sí solos. Antes de aceptar, revisar el diff completo, incluidos archivos nuevos, y comprobar separación de responsabilidades, mantenibilidad, seguridad, privacidad, contratos y coherencia entre código, comentarios y documentación. Resolver los incumplimientos del alcance antes de cerrar.

Cada implementación debe entregar un informe con archivos modificados, decisiones y justificación, riesgos, pruebas realizadas y resultados, comprobaciones no ejecutadas y cambios pendientes.

- Objetivo observable satisfecho; pruebas positivas, negativas y regresiones relevantes. Para permisos, probar acceso propio y ajeno. Para restricciones SQL, comprobar error exacto. Para UI, probar móvil/escritorio y estados de carga/error/vacío.
- `npm test` y pruebas de integración cuando sean pertinentes; build/lint en los componentes modificados si están configurados. No inventar scripts ni resultados. No ejecutar pruebas de escritura en producción.
- Mantener la base de pruebas descrita en el SDD y actualizar recuentos con resultados reales. Separar pruebas funcionales de simulaciones de bloqueo esperadas.
- Revisar migraciones, compatibilidad de datos, secretos, dependencias y archivos inesperados. No eliminar stash sin verificar recuperación.
- Documentación actualizada según impacto. Commits `feat(TF-XXX): descripción en español` u otro prefijo Conventional Commits adecuado. Revisar `git diff --cached --check` y `--stat`. PR a develop e integración verificada; despliegue a main solo por decisión de release.
- Una tarea puede estar implementada pero no integrada; no confundir esos estados. No marcar terminado en Trello antes de cumplir criterios.

## 10. Protocolo de sesión y mantenimiento

Al retomar, leer `AGENTS.md`, `docs/SDD.md` y la sección pertinente del README. Revisar estado real de Git/Trello y archivos relacionados. Si no hay acceso, pedir información mínima. Identificar la tarjeta activa y el siguiente bloque de trabajo seguro. No empezar una tarjeta nueva si la anterior está pendiente de cierre, salvo decisión explícita.

| Documento | Mantener actualizado cuando… |
|---|---|
| `AGENTS.md` | Se cierre cada bloque o cambie una regla de colaboración, estrategia de producto, criterio de prioridad o directriz de arquitectura estable |
| `docs/SDD.md` | Se cierre cada bloque, se apruebe o implemente una especificación, se cierre una tarjeta, cambie una decisión técnica o el punto de recuperación |
| `README.md` | Cambie la instalación, ejecución, funcionamiento, arquitectura pública, comandos o despliegue |
| Trello | Cambien alcance, dependencias, aceptación o estado real de una tarjeta |
| Código, tests y migraciones | Cambie la implementación efectiva; constituyen evidencia ejecutable |

Evitar mantener cuatro copias de la misma especificación. Referenciar el SDD para detalles técnicos y Trello para estados de trabajo; registrar aquí las directrices estables. Una actualización documental puede formar parte del commit de la tarjeta cuando sea pertinente. Si se acumula un cambio de estrategia independiente, crear una tarjeta propia.

### Cierre obligatorio por tarjeta (Definition of Done documental)

1. Antes de abrir la PR, actualizar el SDD con alcance implementado, criterios aceptados, decisiones, resultados reales, pendientes y estado «pendiente de integración». Revisar README, OpenAPI, diagramas y AGENTS según impacto; si no requieren cambios, indicarlo brevemente en el cierre. Incluir la documentación pertinente en la misma rama.
2. Revisar código y documentación en conjunto; confirmar los tests aplicables, protección de datos, migraciones y diff. Solicitar autorización para commit, push y merge.
3. Tras el merge, verificar Git y sincronizar develop. Registrar PR, commit de integración y siguiente tarea en el SDD mediante un cambio documental pequeño (PR a develop o mecanismo autorizado); no inventar hashes futuros. No exigir un nuevo registro del propio commit documental: evita un bucle de actualizaciones.
4. Actualizar Trello con evidencia y dejar el punto de continuidad listo para la próxima sesión. Si no hay acceso a Trello o falta una evidencia, distinguir cierre técnico de administrativo y señalarlo sin bloquear innecesariamente otras acciones autorizadas.
5. Si se interrumpe una tarea, actualizar el punto de continuidad cuando haya un hito material o riesgo de perder contexto, no tras cada comando ni cada pantalla. No copiar secretos ni datos reales. Las propuestas no aprobadas se etiquetan como tales.

| Documento adicional | Cuándo revisarlo |
|---|---|
| OpenAPI | Ante cambios de rutas, solicitudes, respuestas, autenticación o errores, actualizar la fuente única `backend/src/docs/openapi.yaml` y validar con `npm test` desde `backend/`. |
| ER / diagramas | Cambios de esquema, relaciones o arquitectura que afecten al diagrama |

Erik y ChatGPT realizan la implementación funcional. Codex consolida documentación y contexto. Solo modificará código con autorización expresa. Conservar la rama permanente `maintenance/catalogo-ejercicios` separada de las ramas de funcionalidad. ChatGPT sin ese acceso debe solicitar archivos o salidas concretas. Usar ambos con la misma fuente documental, sin suponer sincronización automática de conversaciones.

## 11. Prompt de recuperación

> Estamos trabajando en TrainFlow. Lee `AGENTS.md` y `docs/SDD.md`, contrasta con README, Git, código y Trello. Actúa como arquitecto, mentor y responsable técnico de producto. Respeta las reglas de negocio, seguridad y prioridades. Trabaja por bloques coherentes, evita comprobaciones repetidas y pide validación en hitos relevantes. Explica los conceptos nuevos de forma práctica. Indica el siguiente paso de la tarjeta activa y actualiza la documentación al cerrarla. No modifiques producción ni inventes estados o resultados.

## 12. Políticas permanentes y decisiones pendientes

### Política permanente de almacenamiento y logout

- Mantener la identidad en memoria con `AuthProvider` y `useAuth`. Usar `api` para peticiones protegidas y `authApi` para operaciones de sesión sin renovación recursiva. Ambos comparten la configuración de cookies y CSRF.
- Conservar la recuperación compartida de peticiones concurrentes, la coordinación entre pestañas y el descarte de respuestas de ciclos anteriores. Ante `409 SESSION_IDENTITY_CHANGED`, invalidar la identidad local sin reintentar la operación con otra cuenta. La cabecera opcional `x-expected-user-id` solo comprueba coherencia. El servidor determina identidad, permisos y propiedad.
- En pruebas E2E usar cuentas de desarrollo y credenciales temporales de entorno. Mantener los informes fuera de Git y distinguir resultados acumulados de ejecuciones completas.

- Está prohibido guardar contraseñas, credenciales, JWT, refresh tokens o información de autenticación en `localStorage`, `sessionStorage` o IndexedDB.
- Access y refresh tokens se gestionan mediante cookies HttpOnly; la cookie CSRF se administra según el mecanismo implementado.
- El estado de autenticación de React permanece en memoria. Al cerrar sesión, el backend revoca la sesión y elimina las cookies de autenticación; el frontend limpia el estado de autenticación y los datos personales.
- El almacenamiento local queda reservado a preferencias no sensibles, como el tema visual.
- Si falla la revocación, devolver un error JSON controlado sin confirmar el cierre ni eliminar cookies. Evitar objetos de error completos en los logs de autenticación. Usar `clearCookie()` sin `maxAge` tras el cierre correcto.
- Validar en cada petición protegida que la sesión indicada por `sid` pertenece al usuario y sigue vigente. Consultar el estado y los permisos actuales en PostgreSQL. Rechazar el acceso tras revocación o rotación.

### Metodología permanente

- Aplicar Spec-Driven Development y mantener `docs/SDD.md` como fuente de verdad versionada.
- Al retomar, revisar `AGENTS.md`, `docs/SDD.md`, Git y Trello cuando exista acceso.
- Mantener una tarjeta y una rama por objetivo en el mismo directorio. No crear worktrees adicionales.
- Revisar todos los comentarios del código nuevo o modificado y actualizar los que queden obsoletos tras refactorizar. Comprobar que describen el comportamiento real.
- Explicar los comandos y conceptos técnicos de cada bloque. Validar su comportamiento antes de avanzar. La comprobación sintáctica por sí sola no acredita el cierre.
- Si Erik solicita un archivo completo, entregar la versión íntegra y coherente con su ruta, sin sustituciones manuales ambiguas.
- Redactar las descripciones de PR en español y de forma breve, con objetivo, cambios principales y validaciones realizadas. No ejecutar operaciones Git que alteren el estado local o remoto ni desplegar sin autorización expresa.
- Incorporar TypeScript progresivamente en funcionalidades nuevas, sin migrar JavaScript en bloque. Sincronizar la documentación afectada al completar cada tarea.
- No modificar funcionalidades ajenas a la tarjeta activa. Explicar decisiones técnicas, trabajar incrementalmente, reutilizar código existente e introducir TypeScript progresivamente.

**Estado vigente TF-071 · 17/12/2026.** TF-070 está cerrada e integrada mediante PR #39, commit de merge `6de60e7`. TF-071 mantiene TypeScript progresivo y separación entre DTOs, dominio y persistencia. El Bloque 6 validó la rama sin modificar contratos HTTP, reglas, autenticación, consultas ni transacciones: backend ordinario 348/348, integración PostgreSQL 89/89, sesiones PostgreSQL específicas 7/7, motor PostgreSQL específico 5/5, E2E 68/68 (59 simuladas y 9 con autenticación real), contratos/OpenAPI incluidos en las suites correspondientes, typecheck backend/frontend, lint, build y `git diff --check` correctos. El total consolidado sin duplicidades es 517 pruebas. `checkJs` continúa desactivado globalmente; JSDoc comprueba firmas consumidas desde TypeScript, no toda la implementación JavaScript. Docker usó únicamente una base local ficticia verificada con `verifyDisposable`; no se accedió a Neon ni a bases reales y el contenedor/procesos temporales fueron retirados. TF-071 queda técnicamente lista para commit, pendiente de aprobación y posterior integración; no está integrada.

**Estado TF-072 · validación integral finalizada localmente, pendiente de commit e integración.** La rama parte de `1ac782e`. Se extrajeron únicamente funciones puras de métricas en `workout-metrics.domain.ts`, sin infraestructura, y se conservaron separados `lockExecution` y `lockParents` por sus distintas precondiciones, responsabilidades y secuencias. La caracterización verifica orden, modos de lock y propagación de `transaction`; `position` permanece sin lock. Validación definitiva sin duplicidades: backend ordinario **353/353**, integración backend **89/89**, sesiones PostgreSQL en Docker desechable **7/7**, motor de entrenamiento PostgreSQL **5/5** y Playwright **68/68**; total **522/522**. Typecheck backend/frontend, lint frontend, build frontend y `git diff --check` correctos. Se usaron dos bases PostgreSQL locales efímeras verificadas con `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host 127.0.0.1 y marca `disposable:<nombre>`; se usaron solo datos ficticios. API y Vite temporales fueron detenidos, los puertos 3101/5273 quedaron libres y los contenedores fueron eliminados. No se accedió a Neon ni a `.env`. Trabajo pospuesto: proyecciones, persistencia y migración amplia a TypeScript. No iniciar bloques adicionales.

**Estado TF-073 · Bloques 1 y 2 finalizados localmente, pendientes de aprobación.** Se extrajeron `trackingFields`, `fieldConfig`, `editConfig` y `readMetrics` a un módulo TypeScript puro local de `SetForm`, reutilizando `MetricName` y `SetMetrics`. `SetForm.jsx` conserva su JSX, CSS, textos, foco, guardas síncronas, prevención de doble envío y coordinación externa. Pruebas puras: **7/7**; E2E simulado afectado: **55/55**; typecheck frontend, lint, build y `git diff --check`: correctos. No se modificaron backend, servicios API, contratos HTTP, reglas ni bases de datos. No iniciar el Bloque 3.

**TF-073 · Validación integral y residual completadas · 17/12/2026.** Los Bloques 1–3 quedan implementados en `SetFormMetrics.ts`, `SetFormSelectors.ts`, `SetForm.jsx` y sus pruebas unitarias; se añadió `npm run test:unit` sin dependencias nuevas. Los módulos nuevos son puros y no dependen de infraestructura; JSX, CSS, textos, servicios, hooks, backend y contratos permanecen intactos. La validación residual ejecutó exclusivamente los 13 casos pendientes: autenticación real **9/9** y contratos deportivos **4/4**. Resultado consolidado sin duplicidades: unitarias frontend **11/11**, backend ordinario **353/353**, integración backend **89/89**, sesiones PostgreSQL desechable **7/7**, motor PostgreSQL desechable **5/5**, E2E afectado simulado **55/55** y residual **13/13**: **533/533**. Typecheck backend/frontend, lint frontend, build frontend y `git diff --check` fueron correctos. Se usó PostgreSQL Docker local desechable verificado con `verifyDisposable`, `NODE_ENV=test`, `TF023_DISPOSABLE`, host local, identidad `disposable:<nombre>` y datos ficticios; no se accedió a Neon ni a `.env`. Backend, preview y contenedor fueron retirados; no quedan puertos ni recursos temporales. TF-073 queda técnicamente validada, pendiente de commit e integración; no está integrada.
- Validar antes de avanzar y mantener a Erik informado de los cambios.
- Usar Conventional Commits en español con identificador de tarea. Actualizar SDD y AGENTS.md al finalizar cada bloque o tarjeta; actualizar README y Swagger cuando corresponda.
- No exponer secretos ni realizar operaciones destructivas, cambios en producción, commits, push, merge o pull sin autorización explícita.

### Decisiones pendientes del propietario

- Marca definitiva y comprobación de disponibilidad; público objetivo y propuesta de valor comercial validada.
- Límites de free/premium, precio, modelo de pagos y coste de servicio.
- Diseño de demo aislada y tratamiento de datos históricos compartidos.
- Alcance final de personalización deportiva, progresión, estadísticas y catálogo.
- Diseño visual definitivo y orden de mejoras UI/UX; almacenamiento de foto y licencias multimedia.
- Estrategia de producción, copias, migraciones y publicación móvil; verificar host de Render y requisitos antes del lanzamiento.

**No dar estas propuestas por aprobadas automáticamente.** Registrar decisiones del propietario en el SDD y actualizar este archivo si cambian prioridades o reglas estables.
**TF-073 · Corrección de continuidad.** TF-073 quedó integrada mediante PR #42 en el commit de merge `52e4e0e`, con **533/533 pruebas superadas**. Esta entrada supersede la mención anterior de «pendiente de integración».

**TF-074 · Bloque 1 — Caracterización de hooks y coordinación deportiva.** Se revisaron `frontend/src/components/Main/Workout/useWorkoutExecution.ts`, `Workout.jsx`, `frontend/e2e/workout.spec.ts` y `frontend/e2e/loading.spec.ts`, sin modificar código funcional ni contratos. La cobertura existente caracteriza inicio, recuperación, cierre y descarte; guardas síncronas y doble envío; conflictos de versión; respuestas inciertas y reconciliación por lectura; descarte de respuestas obsoletas; cambios de entrenamiento; notas privadas y borradores; edición, eliminación, huecos y adicionales; errores, cargas y limpieza de efectos. No se añadieron pruebas porque no se identificó una garantía relevante sin cobertura y no se duplicaron expectativas. `useWorkoutExecution` debe conservar juntas las invariantes de lock, versión, escritura incierta, reconciliación y navegación; `Workout.jsx` mantiene separadas las cargas de entrenamiento/progreso e historial, con descarte independiente de respuestas antiguas. Candidatas para los Bloques 2–3: separar primero la coordinación de carga de `Workout.jsx` y extraer después únicamente proyecciones puras o coordinadores pequeños de `useWorkoutExecution`; no iniciar una migración global de JSX ni tocar autenticación. Typecheck frontend, lint frontend y `git diff --check` correctos. La E2E afectada no pudo completarse: el primer caso terminó con `ERR_CONNECTION_REFUSED` en `http://localhost:5173/`; no se repitió. Bloque 2 pendiente de aprobación.
**TF-074 · Bloque 2 — Separación de carga y presentación de Workout.** Se añadió `frontend/src/components/Main/Workout/useWorkoutData.ts` para coordinar exclusivamente la carga principal de entrenamiento/progreso y la carga independiente de referencias históricas. `Workout.jsx` conserva la presentación, composición, navegación y uso de `useWorkoutExecution.ts`; este último no se modificó. Se preservaron `queueMicrotask`, las guardas `ignore`, la limpieza de efectos, `Promise.all`, `accept`, los estados de carga/error y ambos reintentos, sin peticiones adicionales ni cambios de contratos. Validación posterior: typecheck frontend correcto, lint correcto, build correcto, pruebas unitarias frontend **11/11** y `git diff --check` correcto. Validación E2E posterior pendiente de ejecución manual: la validación previa independiente aportada por Erik fue **55/55** en `loading.spec.ts` y `workout.spec.ts` sobre Vite aislado en `5273`; no se repitió después del cambio. El Bloque 3 no se inicia.
**TF-074 · Bloque 3 — Refactorización acotada de `useWorkoutExecution`.** Se extrajeron a `frontend/src/components/Main/Workout/useWorkoutExecution.utils.ts` las funciones puras `needsWorkoutRead` y `workoutErrorMessage`, responsables de clasificar respuestas para reconciliación y conservar el mensaje público/fallback. `useWorkoutExecution.ts` mantiene sin extracción los locks, guardas síncronas, escrituras, versiones, reconciliación, navegación, notas y efectos. Se añadieron pruebas unitarias positivas y negativas; la suite frontend pasó **13/13**. Typecheck frontend, lint, build y `git diff --check` correctos. La E2E previa posterior al Bloque 2 permanece en **55/55** y no se repitió. No se modificó `useWorkoutData.ts`, JSX visual, CSS, servicios, contratos, backend ni autenticación. La validación E2E posterior a este bloque queda pendiente de ejecución manual. No iniciar el cierre integral.
**TF-074 · Ajuste final del Bloque 3.** Las pruebas de `useWorkoutExecution.utils.ts` se separaron de `set-form-metrics.test.mjs` y se ubicaron en `frontend/tests/workout-execution-utils.test.mjs`. `npm run test:unit` ejecuta ambos archivos sin duplicidades: **13/13** pruebas superadas. No se modificó código funcional ni se repitió Playwright. El cierre integral continúa pendiente.
**TF-074 · Validación integral y cierre técnico.** Revisión sobre `feature/TF-074-refactor-hooks-frontend`, base `52e4e0e`; el diff contiene únicamente los cambios de TF-074 y su documentación. Se confirmó la separación entre `Workout.jsx`, `useWorkoutData.ts`, `useWorkoutExecution.ts` y `useWorkoutExecution.utils.ts`; las pruebas unitarias están separadas por responsabilidades. Validación actual: backend ordinario **353/353**, integración PostgreSQL **89/89**, sesiones PostgreSQL desechable **7/7**, motor deportivo PostgreSQL desechable **5/5**, unitarias frontend **13/13**, contratos frontend **4/4**, typecheck backend/frontend, lint frontend, build frontend y `git diff --check` correctos. Las E2E deportivas y de carga **55/55** corresponden a la ejecución manual de Erik sobre el código definitivo; no se repitieron. Las E2E de autenticación **9/9** corresponden a evidencia histórica validada previamente; no se ejecutaron en esta sesión por ausencia de credenciales `E2E_USER_A/B` y `E2E_PASSWORD_A/B`. Total consolidado sin duplicidades: **535/535**, distinguiendo las evidencias actuales de las históricas/manuales. Se usaron únicamente bases PostgreSQL Docker locales desechables con `verifyDisposable`, host `127.0.0.1`, marcas `disposable:<nombre>`, migraciones y catálogo ficticio; el contenedor creado fue eliminado, el puerto `55474` quedó libre, Vite existente PID `26480` continuó respondiendo `200` en `5273`, y no se accedió a Neon ni a `.env`. TF-074 queda técnicamente validada, pendiente de commit e integración.
**TF-074 · Validación residual de autenticación.** No se ejecutó `auth.spec.ts` en esta sesión porque el Vite existente en `5273` sirve una configuración ya compilada con `VITE_API_URL=http://localhost:3001/api`, mientras `TF023_E2E_LOCAL=1` hace que Playwright permita únicamente `http://localhost:3101`. Ejecutar la suite en estas condiciones abortaría las peticiones del navegador por origen no permitido. No se inició Docker ni se crearon usuarios o recursos temporales; Vite PID `26480` permanece intacto. Las 9 pruebas de autenticación siguen pendientes de validación actual y el total actual no se declara como 535/535.
**TF-074 · Validación residual de autenticación — resultado definitivo de la sesión.** Vite se verificó en `5273` con `VITE_API_URL=http://localhost:3101/api` y HTTP 200. Se creó una base PostgreSQL Docker desechable `tf023_9e4b7c1d6a5f4e3b8c2d1f0a9b7e6c5d`, marcada y verificada con `verifyDisposable`, `NODE_ENV=test`, host `127.0.0.1`, migraciones en serie y dos usuarios ficticios registrados con HTTP 201. El backend temporal respondió en `3101`. `auth.spec.ts` inició 9 casos, pero Codex interrumpió la ejecución tras comenzar el caso 2 y no produjo resultado final; no se reintentó. Se detuvieron exclusivamente backend/procesos temporales y el contenedor fue eliminado; Vite de Erik permanece operativo en 5273. Las 9 pruebas siguen pendientes de resultado actual; se conservan las 526 evidencias previas y no se declara 535/535.

**TF-074 · Cierre técnico definitivo.** Erik confirmó `auth.spec.ts` desde Git Bash sobre el entorno aislado: **9/9 en 29,6 s**. Esta evidencia actual sustituye el estado pendiente y la evidencia histórica de autenticación de los registros anteriores. Total sin duplicidades: **535/535** (526 ya verificadas y 9 de autenticación); no se repitieron otras suites. `Workout.jsx` presenta y compone; `useWorkoutData.ts` coordina cargas y reintentos independientes; `useWorkoutExecution.ts` conserva estado, locks, versiones, reconciliación, escrituras, notas y navegación; `useWorkoutExecution.utils.ts` concentra decisiones puras de error con pruebas propias. Se retiraron únicamente el backend PID 27164, tras verificar su identidad, y el contenedor `tf074-manual-5b6fdca412854ef792ab206aef3b4b0f`. Puertos 3101 y 55476 libres; Vite en 5273 siguió respondiendo HTTP 200. Cierre técnico completado; pendiente de commit e integración.

**Alternativa de validación manual.** Reutilizar Vite en 5273 solo si sirve `VITE_API_URL=http://localhost:3101/api`. Preparar PostgreSQL Docker efímero publicado en `127.0.0.1`, establecer `NODE_ENV=test`, `TF023_DISPOSABLE` y la marca `disposable:<nombre>`, ejecutar `verifyDisposable` antes de migrar, levantar el backend local en 3101 y registrar dos usuarios ficticios. Desde `frontend/`, pasar `TF023_E2E_LOCAL=1`, `E2E_USER_A/B` y `E2E_PASSWORD_A/B` como variables del comando `npx --no-install playwright test e2e/auth.spec.ts --workers=1 --retries=0 --timeout=60000 --global-timeout=180000 --reporter=line`. Mantener los recursos hasta recibir el resultado; después retirar solo los recursos de prueba. No editar `.env` ni conectar a Neon.

**TF-075 · Bloque 1 caracterizado; Bloque 2 no iniciado.** Base `ee8b75c` (PR #43). PostgreSQL Docker desechable verificado: 3/3 casos focalizados. Si refresh gana la carrera, el `204` de logout sobre el token anterior no revoca la sucesora. Playwright con API simulada: 3/3, incluido un caso que confirma la pérdida del cierre remoto durante un logout local fallido; pasar esa prueba no significa corregir el defecto. No revocar sesiones independientes del mismo usuario. Antes de la alfa, aprobar semántica de logout, orígenes, topología HTTPS, frontera de proxy y navegadores soportados. No ampliar cookies ni cambiar CSRF/proxy sin la decisión correspondiente. Evidencia y próximos bloques en [SDD](docs/SDD.md#tf-075--bloque-1-caracterización-y-decisiones-pendientes).

**TF-075 · Bloque 2 · 18/12/2026.** La guarda de transición descartaba avisos remotos durante un logout fallido. Conservar la señal hasta la confirmación local o la reconciliación directa del mismo usuario. Ocultar las vistas privadas ante incertidumbre, sin adoptar otra cuenta ni retransmitir eventos. No invalidar ciegamente por un aviso antiguo ni renovar para resolverlo. Unitarias 13/13 y Playwright simulado 15/15 (14 de coordinación y LOAD-14); tipos, lint, build y diff correctos. Sin certificación del despliegue ni otros navegadores. H1 caracterizado, no corregido (decidir revocación por familia); H2 corregido y verificado con API simulada; H3 topología HTTPS y lectura CSRF pendientes; H4 proxy, IP y réplicas pendientes; H5 política de origen y vinculación CSRF pendientes; H6 atomicidad de login pendiente; H7 proyección pública y caché pendientes; H8 caducidad absoluta, reutilización, retención y diferencias temporales sin resolver; H9 degradación y segundo 401 parcialmente caracterizados, política de compatibilidad pendiente; H10 se conserva la separación de clientes, sin ciclo nuevo observado, consolidación adicional aplazada. Ver [SDD](docs/SDD.md#tf-075--bloque-2-consistencia-de-sesiones-frontend). Bloque siguiente no iniciado.

## TF-075 · Continuidad arquitectónica

**18/12/2026 · Decisiones aprobadas por Erik, no implementadas.** En `feature/TF-075-auditoria-autenticacion` (base `ee8b75c`): Bloque 1 caracterizado; Bloque 2 aprobado formalmente por Erik con las evidencias locales y limitaciones registradas (API simulada). Prevalece sobre las propuestas anteriores solo en lo decidido. Ver [especificación D1–D6](docs/SDD.md#tf-075--arquitectura-de-sesiones).

Cerrar la familia, no todas las sesiones del usuario; conservar `sid` por generación y verificar ambos niveles. M2 solo en PostgreSQL desechable verificado. L2 permite a una generación rotada elegible únicamente cerrar su familia; HTTP-1 no convierte todo 204 en prueba de revocación. Serializar por familia y firmar antes del commit.

**TF-075 en curso · Hito I no iniciado.** Erik aprueba A–D: aislamiento en rama y PostgreSQL desechable verificado, M2 con una familia terminal por generación histórica sintética, nulabilidad de `family_id` solo dentro de la migración transaccional y reversión sin reactivación. No integrar en develop ni desplegar el hito aislado; demostrar primero compatibilidad funcional conjunta. Esperar autorización expresa. Solo persistencia, asociaciones, M2 e integridad/reversión aisladas. No aplicar el esquema al servidor actual: sus escrituras aún no cumplen las restricciones. Sin Neon, desarrollo compartido ni producción. Hitos posteriores propuestos, no aprobados; TF-076 separada.

## Protocolo permanente de aislamiento entre pruebas

Verificar dónde se guardan los contadores y empezar limpios por grupo independiente. Con Express embebido usar procesos Node separados por archivo. Para un backend de pruebas propio automatizar parada y nuevo arranque entre grupos que necesiten aislamiento. Exigir antes GET /api/health (200, status ok) y verificar por separado el destino PostgreSQL. Mantener proceso y estado durante cada prueba de límites, concurrencia o continuidad. Nunca reiniciar para ocultar fallos, relajar controles, intervenir en procesos ajenos, personales, compartidos, Neon o producción ni reiniciar o eliminar bases reales.

**TF-075 · 18/12/2026.** Los seis 429 de preparación por compartir MemoryStore se resolvieron separando las carreras de autenticación. Integración 92/92 dos veces; 552/552 únicas. H1 reproducido, no corregido. Cambios locales sin commit sobre `0e62649`. Esperar autorización para Hito I. Ver [protocolo y evidencia](docs/SDD.md#tf-075--aislamiento-de-integración-y-protocolo-permanente).

## TF-075 · Continuidad vigente · 19/12/2026

Erik aceptó el Hito I (`3e51b6d`) e II.1–II.3. [II.4: certificación local](docs/SDD.md#tf-075--ii4-certificación-local) aceptado por Erik; Hito II cerrado técnicamente: 385 ordinarias + 12 estructurales + 12 HTTP/PostgreSQL = 409/409. R1, R2, R6 y R7 certificados; H6 cerrado en el alcance aprobado. H1 y R3–R5 abiertos. Revisar la opcionalidad de familyId al adaptar refresh, a más tardar al cerrar III. Sin autorización para III, integración o despliegue. Esta continuidad prevalece sobre las notas históricas.

## TF-075 · Hito I estructural

**18/12/2026 · Implementado y validado localmente sobre `add0a2c`, pendiente de aceptación y commit.** Sustituye el estado «no iniciado». [SDD: persistencia y M2](docs/SDD.md#tf-075--hito-i-estructural). Migración 12 transaccional, familias y generaciones Sequelize. Solo en PostgreSQL desechable TF-023 verificado: 11/11 dos veces; backend ordinario 353/353 y tipos correctos. DOWN no restaura parentesco ni motivos; nunca debe rehabilitar sesiones. No aplicar al servidor actual ni integrar o desplegar aisladamente: faltan escrituras y autorización familiar, H1 y H6 siguen abiertos. Esperar validación de Erik; sin autorización para hitos posteriores.

**Complemento del 18/12/2026.** Sustituye el recuento anterior: 12/12 estructurales dos veces y 353/353 ordinarias (365 únicas según Node). Verificados datos deportivos y SequelizeMeta con CLI aislado. Usar solo la [configuración de ensayo](backend/tests/helpers/session-family-cli.cjs) desde la suite con verifyDisposable. El registro administrativo es posterior a la transacción: ante interrupción, contrastar catálogo y metadatos antes de reintentar. Pendiente de aprobación de Erik.

### TF-075 — Continuidad provisional del Hito III (19/12/2026)

- Rama: feature/TF-075-auditoria-autenticacion.
- Base certificada del Hito II: 505cd86.
- Hitos I y II permanecen cerrados.
- Hito III en curso, no certificado.
- Rotación transaccional de refresh implementada parcialmente.
- Validación ordinaria: 410/410 pruebas superadas.
- Integración focalizada PostgreSQL real: 3/3 pruebas superadas.
- Total de esta validación: 413/413.
- Typecheck, sintaxis y git diff --check correctos.
- 12/12 migraciones aplicadas sobre PostgreSQL desechable TF-023.
- Contenedor desechable eliminado tras la validación.
- Sin operaciones sobre Neon ni bases compartidas.
- Logout familiar D5/D6 pendiente de implementación.
- Pendientes pruebas específicas de concurrencia familiar,
  caducidad durante bloqueos y resultados inciertos de commit.
- No considerar el Hito III cerrado.
- No integrar en develop/main ni desplegar.
- Retomar revisando este avance y los contratos del SDD.
- Preservar las funcionalidades existentes y evitar cambios
  ajenos al alcance aprobado.

### TF-075 — Registro del bloque III.3 (22/12/2026)

Logout familiar D5/D6 implementado y validado localmente con pruebas ordinarias en la rama de TF-075, sobre `4e77e4e`, sin commit. Sustituye el estado «logout pendiente de implementación», no las evidencias previas. Backend 437/437 (27 nuevas respecto a 410), tipos, sintaxis y diff correctos. La evidencia PostgreSQL 3/3 sigue siendo histórica y solo de refresh.

Hito III no certificado. Revisar [III.3 en el SDD](docs/SDD.md#tf-075--iii3-logout-familiar-validación-ordinaria). Esperar aprobación expresa antes de III.4: concurrencia real y regresión en PostgreSQL desechable, actualización de OpenAPI y certificación posterior. No tratar los dobles como evidencia de bloqueos reales ni de commit incierto en PostgreSQL. Sin integración ni despliegue.

### TF-075 — Registro del bloque III.4 (22/12/2026)

III.3 aprobado por Erik. [III.4 en el SDD](docs/SDD.md#tf-075--iii4-concurrencia-real-y-regresión-focalizada): 437/437 ordinarias y 34/34 PostgreSQL focalizadas, 471 únicas. Verificados H1 en ambos órdenes, doble refresh/logout, cruces de caducidad bajo bloqueo, aislamiento de familias y rollback previo al commit. PostgreSQL local TF-023 verificado, 12 migraciones por base, health 200 y contenedores propios retirados. Cambios locales sobre `4e77e4e`, sin commit. Esperar autorización antes de III.5; OpenAPI intacto, commit incierto real no ensayado, Hito III no certificado y sin integración ni despliegue.

### TF-075 — Registro del bloque III.5 (22/12/2026)

Erik aprobó III.4. [III.5 en el SDD](docs/SDD.md#tf-075--iii5-contratos-http-y-openapi): OpenAPI de refresh/logout alineado con D5/D6 sin cambiar el contrato ni el comportamiento. Backend 440/440 ordinarias (437 + 3 de contrato), typecheck y diff correctos. Las 34 PostgreSQL de III.4 son evidencia previa no repetida. Cambios locales sin commit; esperar aprobación antes de III.6. Sin certificación, integración ni despliegue.

### TF-075 — Registro del bloque III.6 (23/12/2026)

[Validación final local y propuesta de cierre](docs/SDD.md#tf-075--iii6-validación-final-y-propuesta-de-cierre-del-hito-iii): 565/565 pruebas únicas; D1–D6 contrastadas y H1 corregido en los escenarios acreditados. R3–R5 sin definición individual localizada. COMMIT real de refresh/logout con falta de confirmación inyectada al servicio: persistencia verificada, 500 sin cookies, sin reintento ni rollback posterior. No se simuló un corte TCP. Contenedor TF-023 retirado; no se inició IV ni V. Esperar aprobación expresa antes de cerrar el Hito III o registrar cambios en Git.

**Cierre formal del Hito III · 23/12/2026.** Erik aprueba el cierre técnico local: 565/565 pruebas únicas, D1–D6 acreditadas y H1 corregido en los escenarios verificados. R3–R5 sin definición individual localizada. COMMIT real con confirmación suprimida en el ORM; no se ensayó pérdida TCP real. Pendiente de integración, sin despliegue. Hito IV siguiente objetivo pendiente, no iniciado; Hito V pendiente.

### TF-075 · Continuidad del Hito IV

Erik aprobó IV.3.B–C con 33/33 casos únicos y autorizó IV.3.D y, condicionada al resultado de la matriz, la regresión IV.4. No iniciar Hito V ni TF-076.

Matriz IV.3.D aprobada por Erik: 30/30 por motor en Chrome, Firefox y WebKit tras corregir solo el fixture de Web Locks. [Regresión IV.4](docs/SDD.md#tf-075--iv4-regresión-final-cierre-pendiente): WORK-20 separa cambio de URL, desmontaje y respuesta tardía; 10/10 repeticiones y 8/8 regresiones directas. Erik cerró el Hito IV con 111/111 casos únicos acumulados y 90/90 combinaciones caso–navegador. Mantener el fallo histórico documentado. Sin integración ni despliegue.

IV.1 aceptado: matriz Chromium/Firefox/WebKit y política de degradación aprobadas como diseño, sin certificar dispositivos ni PWA. [IV.2](docs/SDD.md#tf-075--iv2-integración-real-de-h2) aprobado por Erik con 43/43 pruebas únicas: H2 con Web Locks, avisos genuinos y backend real. Con identidad esperada, reintentar la reconciliación por lectura directa, sin renovar ni repetir operaciones; conservar la restauración inicial sin identidad esperada. [IV.3.A](docs/SDD.md#tf-075--iv3a-estabilización-de-e2e-04) aprobado por Erik con 16/16 ejecuciones, 10 casos únicos en Chrome; no aflojar expectativas ni permitir reutilizar generaciones rotadas. [IV.3.B–C](docs/SDD.md#tf-075--iv3bc-reconciliación-y-degradación): tras el segundo 401 compartir lectura directa, preservar la separación de clientes y distinguir logout no enviado de resultado incierto.

### TF-075 · Continuidad del Hito V

Erik aprobó la transición CSRF familiar (251/251) y el cierre técnico local (685/685). Mantener H1/H2/H5/H6/H7/H9/H10 según el comportamiento acreditado; H8 queda delimitado sin cambiar D1–D6. TF-075 sigue abierta: quedan la retirada controlada de compatibilidad histórica y los demás pendientes de seguridad. TF-076 no iniciada.

**TF-075 · H4 aceptado en el perímetro actual.** Render Live en `706ca68`, solo `onrender.com`, `AUTH_RENDER_CLIENT_IP=true`, `trust proxy=false`. Si cambia el perímetro, revalidar antes de extender la confianza. `main` tiene Auto-Deploy On Commit: coordinar cualquier publicación antes de autorizarla. Ver [evidencia y preparación de retirada](docs/SDD.md#tf-075--aceptación-h4-y-preparación-del-cierre).

## Catálogo deportivo V2 · Continuidad C3.4

C3.4-7 completa la cobertura documental inicial (908/908); no queda otro lote incremental. Conservar los perfiles como borradores fuera del generador: sin elegibilidad V2 ni sustituciones nuevas. El registro de revisión externo conserva los conflictos y las fichas sin familia. No iniciar una fase posterior sin autorización. Ver [cierre de cobertura](docs/SDD.md#catálogo-deportivo-v2--c34-cierre-de-cobertura-inicial).

**C3.5.1 completada.** El inventario de auditoría se conserva junto a los artefactos externos de C3.4. No resolver incidencias ni iniciar la fase siguiente sin autorización.

**C3.5.2 completada.** Revisadas las 40 incidencias prioritarias (45 identidades). El registro externo separa cierre documental de aprobación deportiva. Mantener V1 intacto, ninguna activación V2 y la revisión independiente del press inclinado con agarre martillo. No iniciar la validación de familias y variantes sin autorización.

**C3.5.3 completada.** Registro documental externo con 39 exclusiones preventivas temporales para V2; estar fuera del registro no acredita elegibilidad. Los cuatro grupos de identidad siguen pendientes. No modificar V1 ni iniciar la validación de familias, variantes y referencias sin autorización.

**C3.6.1 completada.** Matriz documental y preselección externa del núcleo V2, sin validación individual ni cambios de selector. Mantener las 39 exclusiones preventivas, conservar V1 y esperar autorización antes de validar referencias.

**C3.6.2 completada.** Revisión documental individual de las 16 referencias del núcleo: 11 pueden avanzar con condiciones y cinco quedan pendientes. Esto no autoriza prescripción ni activación V2. Mantener las exclusiones y V1; no iniciar complementos, especialistas ni otro bloque sin autorización.

**C3.6.3 completada.** Cuerpo griego es requisito de la primera implementación operativa V2, como política diferenciada del motor común, no motor separado ni promesa estética. Una condición obligatoria no verificable impide la prescripción automática. La consolidación y la especificación quedan en el paquete externo; no iniciar elegibilidad o selector sin autorización.

**C3.7.1 ratificada con ajustes en C3.7.2.** [Contrato](docs/catalogo-v2/contrato-elegibilidad-c3.7.2.md), [matriz](docs/catalogo-v2/matriz-cobertura-y-aceptacion-c3.7.2.json) y evaluador puro TypeScript validados localmente: 17/17 casos EL sintéticos. Conservar 908 identidades, 39 exclusiones preventivas y cero activaciones V2. No inferir competencia de la autodeclaración ni usar históricos ambiguos para comparaciones incompatibles. Mantener híbrido completo y Cuerpo griego en el diseño, sin convertir la auditoría muscular en ejercicio. Detenerse al cierre del evaluador: cobertura, selector, prescripción, progresión e integración requieren autorización posterior. Ver [continuidad en el SDD](docs/SDD.md#c372-ratificación-condicionada-y-evaluador-puro).

**C3.7.3 validada localmente.** Erik aceptó C3.7.2 (77/77) y autorizó este bloque. Cobertura estructural y factibilidad del ciclo son dictámenes separados; 87/87 pruebas focalizadas. La viabilidad de un fixture no acredita un ciclo real. Mantener V1 intacto en este bloque, las 39 exclusiones y cero activaciones V2. No iniciar selección, prescripción, progresión ni integración. Ver [continuidad](docs/SDD.md#c373-cobertura-estructural-y-factibilidad-del-ciclo).

**C3.7.4 validada localmente.** Erik aceptó C3.7.3 (87/87). El selector puro solo ordena candidatos elegibles para una necesidad mediante una política contextual versionada: adecuación acreditada, continuidad comparable y desempate técnico. Comprobar vigencia con contexto, revisiones y tiempo explícitos antes de reutilizar; un orden no autoriza un plan. 101/101 pruebas focalizadas. Sin activaciones ni cambios a V1. Consultar [continuidad](docs/SDD.md#c374-prioridad-contextual-y-vigencia); no iniciar prescripción, progresión ni integración.

**C3.7.5 validada localmente.** Erik aceptó C3.7.4 (101/101). La orquestación pura recalcula los dictámenes a partir de una sola instantánea sintética y distingue diagnóstico de aptitud para revisión prescriptiva, sin autorizar un plan. 114/114 pruebas focalizadas. La frontera de confianza del servidor queda especificada, no implementada: no confiar en dictámenes ni sellos del cliente; revalidar la vigencia global antes del futuro uso. Ver [continuidad](docs/SDD.md#c375-orquestación-y-coherencia-de-instantáneas). Sin V1 modificado, activaciones V2 ni prescripción.

**C3.8.1 · Diseño pendiente de ratificación.** Erik aceptó el cierre técnico local de C3.7 (114/114). El [diseño de políticas y microciclos](docs/catalogo-v2/diseno-politicas-y-microciclos-c3.8.1.md) separa objetivo, nivel y énfasis configurable en un único motor. Cuerpo griego sigue diferenciado, el híbrido mantiene visibles sus cuatro brechas y Running queda previsto sin programas. Los perfiles no deciden elegibilidad por sexo. No iniciar las reglas programables, el generador ni la activación del catálogo hasta ratificación. Ver [continuidad](docs/SDD.md#c381-diseño-de-políticas-deportivas-y-microciclos).

**C3.8.2 validada localmente.** Arquitectura y principios de C3.8.1 ratificados por Erik; dosis numéricas definitivas pendientes. Contratos y validación pura distinguen estructura, aprobación declarada y autorización operativa. 126/126 pruebas focalizadas. Sin generador, progresión, políticas operativas o activaciones V2. Ver [continuidad](docs/SDD.md#c382-contratos-y-validación-de-prescripción).

**C3.8.3 · Propuesta cuantitativa pendiente de ratificación.** Erik aceptó C3.8.2 (126/126). La [matriz y los cuatro microciclos sintéticos](docs/catalogo-v2/diseno-cuantitativo-prescripcion-c3.8.3.md) diferencian papeles, intensidad y volumen, con especial atención a Cuerpo griego. Tiempo y forma comprobados en 16 sesiones con el validador existente; recuperación y factibilidad deportiva no acreditadas. Preservar el déficit observado y las cuatro brechas híbridas, sin aplicar las dosis ni iniciar implementación antes de ratificación. Ver [continuidad](docs/SDD.md#c383-diseño-cuantitativo-de-la-prescripción).

**C3.8.4 · Validación sintética exclusiva.** Erik ratificó las hipótesis de C3.8.3 para fixtures, no su uso deportivo. Compositor puro sobre C3.7 y C3.8.2, con reserva de necesidades obligatorias y cupo complementario fijo. 138/138 pruebas focalizadas. No confundir recuperación con tiempo, ni tuplas de fixture con dosis operativas. No conectar catálogo, habilitar persistencia o iniciar progresión. Ver [continuidad](docs/SDD.md#c384-políticas-cuantitativas-y-composición-sintética).

### C3.8.5 — Backtracking del compositor sintético

- Implementado backtracking determinista para exposiciones obligatorias.
- Límite de búsqueda de 10000 intentos.
- Diferencia entre agotamiento de alternativas y límite de búsqueda.
- Los complementos conservan la asignación voraz posterior.
- Validación: 20/20 pruebas del compositor y 536/536 de la suite ordinaria.
- Typecheck y git diff --check correctos.
- Sin autorización operativa, persistencia ni activaciones V2.
- Siguiente bloque: integración controlada del catálogo y políticas deportivas.

### C3.9.1-C3.9.2 — Adaptador documental V2

- Adaptador puro y comprobador reproducible del catalogo real.
- 908 identidades y 908 perfiles comprobados.
- 137 automaticos V1 y 39 exclusiones preventivas conservados.
- 31 referencias preseleccionadas: 16 de nucleo,
  12 complementarias y 3 especializadas.
- 29 comprobaciones SHA-256 correctas.
- 546/546 pruebas ordinarias y 10/10 del adaptador.
- Typecheck correcto. Cero activaciones V2.
- Siguiente bloque: configuraciones y politicas contextuales
  del nucleo inicial de prescripcion.

### C3.9.3-C3.9.4 — Configuraciones documentales V2

- 22 configuraciones candidatas verificadas contra 908 identidades.
- 11 configuraciones de nucleo y 11 complementarias.
- Datos separados de la logica del dominio.
- 556/556 pruebas ordinarias y 10/10 de configuraciones.
- 29 comprobaciones SHA-256 conservadas.
- Cero autorizaciones operativas y prioridades aprobadas.
- Siguiente bloque: politicas deportivas contextuales.

### Revision arquitectonica obligatoria

Antes de cerrar cada bloque revisar responsabilidades,
dependencias, duplicacion de logica, contratos tipados,
separacion de datos y dominio, y pruebas de regresion.

### C3.9.5-C3.9.6 — Politicas deportivas documentales

- Reutilizacion de la matriz C3.7.2 sin duplicar sus minimos.
- 19 configuraciones vinculadas a necesidades y objetivos.
- Nueve combinaciones de fuerza, hipertrofia y cuerpo griego.
- Separacion de datos, dominio y comprobaciones.
- 567/567 pruebas ordinarias; OP-01 a OP-11 correctas.
- Bisagra pendiente para fuerza en los tres niveles.
- Sin prioridades aprobadas ni activaciones operativas.
- Siguiente bloque: resolver brechas del nucleo y acreditar
  prioridades deportivas contextuales.

### C3.10.1 — Ampliacion documental de bisagra

- Peso muerto rumano con barra y mancuernas como candidaturas
  independientes, con adendas documentales versionadas.
- Registro propuesto: barra total y kg por mancuerna.
- 24 configuraciones candidatas: 13 de nucleo y 11 complementarias.
- 21 configuraciones vinculadas a objetivos.
- Nueve combinaciones sin brechas minimas documentales.
- 573/573 pruebas ordinarias; CF-11 a CF-13 y OP-12 a OP-14.
- 29 comprobaciones SHA-256 correctas.
- Las preferencias personales no constituyen prioridades universales.
- Sin activaciones operativas ni reinterpretacion de historicos V1.
- Siguiente bloque: cobertura regional y prioridades contextuales.

### C3.10.2 — Cobertura regional deportiva V2

- 13 regiones principales y abductores como region complementaria.
- Diferenciacion de los tres haces del deltoides.
- Separacion de estimulos directos, secundarios y funcionales.
- Fuerza: 8/13 regiones con propuestas.
- Hipertrofia y cuerpo griego: 13/13 regiones con propuestas.
- 583/583 pruebas ordinarias; RG-01 a RG-10 correctas.
- Sin acreditacion de frecuencia ni cobertura deportiva operativa.
- Siguiente bloque: enfasis regional personalizable.

### C3.10.3 — Enfasis regional personalizable

- Perfiles masculino, femenino, personalizado y neutro.
- 14 regiones seleccionables mediante vocabulario existente.
- Preferencias editables sin restricciones por sexo.
- Reutilizacion del contrato PrescriptionPolicy.
- Separacion de configuracion, dominio y pruebas.
- 597/597 pruebas ordinarias; RE-01 a RE-14 correctas.
- Sin cambios en elegibilidad, minimos ni autorizacion.
- Siguiente bloque: prioridades deportivas contextuales.

### C3.10.4-C3.11.3 — Primer laboratorio de planificacion V2

- Integracion experimental del selector, orquestador y compositor.
- Identidades reales del catalogo y evidencias exclusivamente ficticias.
- Cinco escenarios: fuerza, hipertrofia y tres perfiles de cuerpo griego.
- Cobertura experimental de 13 regiones en hipertrofia y cuerpo griego.
- Ventanas regionales separadas y enfasis diferenciado.
- Comprobacion de las 39 exclusiones preventivas reales.
- 612/612 pruebas ordinarias; CP-01 a CP-15 correctas.
- Cero activaciones operativas.
- El énfasis del laboratorio añade cuatro series en los perfiles
  masculino y femenino respecto al neutro; no es redistribución pura.

### C3.12.1 — Contratos, contabilidad y completitud

- Bloque A implementado localmente, pendiente de revisión.
- Separar identidad versionada, familia, ocurrencia y trabajo físico.
  Una ocurrencia puede cubrir varias necesidades; no sumar perspectivas
  musculares como si fueran series físicas.
- Diferenciar exposición muscular y funcional. Un secundario no
  se convierte en volumen directo y solo acredita frecuencia con
  una regla contextual explícita.
- Completitud independiente de validez y autorización. Usar criterios
  versionados de la política; los actuales son exclusivamente sintéticos.
  Un mínimo incumplido no produce un borrador consumible ni demuestra
  inviabilidad global.
- Conservar el carácter no operativo y las fronteras de V1.
  Erik aceptó el cierre técnico al autorizar C3.12.2. Ver el SDD.

### C3.12.2 — Resolución de políticas y candidatos

- Erik aceptó C3.12.1 y autorizó el bloque B. C3.12.2 consolidado en
  `7f95f37` y aceptado técnicamente al autorizar C.1.
- Resolver demanda desde C3.7.2, no desde los candidatos ni desde las
  ventanas del laboratorio. 288 configuraciones con 3–6 sesiones exactas
  independientes del nivel; 576 resoluciones con fases separadas.
- Más días no aumentan automáticamente el volumen semanal ni la intensidad.
- Mantener preferencias editables sin cambiar mínimos, competencia o
  elegibilidad ni añadir automáticamente series.
- Conservar alcance exacto de identidad, configuración, estímulo y
  contexto. Preparar candidatos no acredita una semana ni activa V2.

### C.1 — Diseño de asignación semanal V2

- Solo diseño documental. La asignación debe respetar 3–6 sesiones
  exactas y distinguir mínimos versionados, preferencias, contexto
  insuficiente, inviabilidad demostrada y límite de búsqueda.
- No elevar una preferencia regional a mínimo universal, ni sumar dosis
  por aumentar la frecuencia o por coincidir varias necesidades.
- Siguiente paso pendiente de autorización: C.2. Ver el
  [diseño C.1](docs/catalogo-v2/diseno-asignacion-semanal-v2-c1.md) y el SDD.

### C.1.1 — Mínimo deportivo de frecuencia ratificado

- Dos estímulos en días distintos por grupo muscular aplicable son
  obligatorios y no se compensan con puntuación. C3.12.2 todavía los
  expresa como preferencia; esta ratificación documental no cambia
  el código ni convierte todo criterio regional en mínimo.
- Separar frecuencia de complementariedad. Más días no aumentan el
  inventario de trabajo o la intensidad; no añadir relleno.
- Erik aprobó C.1 y C.1.1 al autorizar C.2. Ver alcance y aceptación
  en el [diseño C.1](docs/catalogo-v2/diseno-asignacion-semanal-v2-c1.md).

### C.2 — Primera asignación semanal sintética

- Implementación local no operativa: inventario fijo y 3–6 sesiones
  exactas. El recorrido con retroceso, la materialización y el validador
  se comparten con el compositor sintético V2.
- Dos días distintos por cada uno de los diez grupos iniciales, con
  criterio obligatorio versionado; no son una lista definitiva.
  C3.12.2 conserva sus preferencias originales.
- Recuperación sintética explícita, incluido el borde entre semanas.
  No inferir descanso de datos ausentes ni inviabilidad de un límite.
- Validado: 76/76 focalizadas, 653/653 ordinarias y typecheck correcto.
  C.2 consolidado en `55449ed`.

### C.3 — Optimización deportiva sintética V2

- Implementada localmente: puntuación lexicográfica versionada solo
  después de acreditar mínimos y vetos. Mantener el inventario fijo,
  la contabilidad única y las 3–6 sesiones exactas.
- Distinguir testigo factible, óptimo del espacio sintético y límites
  de búsqueda o contexto. No favorecer incertidumbre ni extrapolar
  reglas sintéticas de recuperación a recomendaciones operativas.
- 662/662 pruebas ordinarias y typecheck correcto. Ver el
  [contrato y estado en el SDD](docs/SDD.md#c3--optimización-deportiva-sintética-v2).
  C.3 consolidado en `c75e2bf` y aprobado, sin activación operativa.

### C.4 — Compositor único del dominio V2

- La entrada de composición V2 es el asignador semanal. Conservar
  el compositor anterior como fixture histórico, sin recuperar sus
  heurísticas como ruta alternativa ni cambiar V1.
- Podar solo vetos de recuperación ya confirmados; medir intentos y
  validaciones sin confundir presupuesto con prueba de optimalidad.
- La demostración con candidatos reales sigue pendiente de acreditar
  las ofertas y el contexto. Ver [C.4 en el SDD](docs/SDD.md#c4--consolidación-y-medición-del-compositor-v2).

### D.1 — Identidades reales, demostración aún sin testigo acreditado

- C.4 aprobado y consolidado en `45d7853`. D.1 verificó 11 referencias
  documentales; cero ofertas acreditadas para el caso solicitado.
- No sustituir evidencia contextual por perfiles del catálogo ni por
  fixtures de dosis, aportes, equipo o recuperación. La asignación
  queda pendiente del expediente indicado en [el SDD](docs/SDD.md#d1--demostración-local-con-identidades-reales-preparación-bloqueada).

### D.2 — Expedientes acotados

- Consultar los [expedientes D.2](docs/catalogo-v2/expedientes-d2.md).
  La procedencia documental está trazada para las 11 referencias;
  la acreditación contextual sigue pendiente. No ejecutar asignación
  ni confundir una proyección nominal con cobertura demostrada.

### D.3 — Demostración controlada con catálogo real

- El fixture D.3 permite asignar un escenario cerrado con las
  referencias documentales de D.2 y supuestos sintéticos explícitos.
  Su factibilidad no resuelve la acreditación contextual pendiente ni
  autoriza prescripción, persistencia o activación. Ver el SDD.

### D.4 — Jornadas A1–A6

- Identificar las jornadas por su secuencia A1–An, no por el día de la
  semana, para cualquier objetivo, nivel, perfil o modalidad. Al mover
  la agenda conservar los IDs y reevaluar disponibilidad y recuperación.
- La frecuencia muscular se acredita en días locales distintos, no
  por contar IDs diferentes. Ver [D.4 en el SDD](docs/SDD.md#d4--secuencia-de-jornadas-independiente-de-la-agenda).

### E.2 — Previsualización local V2

- Mantener el endpoint desactivado por defecto y restringido a
  desarrollo local con autenticación, CSRF, origen y cómputo acotado.
- Resolver y calcular la demostración con V2, sin persistir ni
  sustituir escenarios ausentes por rutinas estáticas. Solo D.3 está
  disponible. Ver [E.2 en el SDD](docs/SDD.md#e2--endpoint-local-de-previsualización-v2).

### E.3 — Vista local de previsualización V2

- La vista autenticada es de solo lectura, se habilita por separado
  en Vite de desarrollo local y no reemplaza el formulario de V1.
- Mantener diagnósticos sin rutinas sustitutivas. Ver comandos en el
  [SDD](docs/SDD.md#e3--vista-local-autenticada-de-previsualización-v2).

### E.4 — Ensayo integral de previsualización

- Validado localmente con Chrome, Express y PostgreSQL desechable;
  no se simularon respuestas. Mantener el aislamiento TF-023 y
  verificar que la previsualización no escribe datos deportivos.
- Ver el [procedimiento local en el SDD](docs/SDD.md#e4--ensayo-integral-local-con-postgresql-y-chrome).

### F.1 — Prescripción deportiva previa a la agenda

- Separar prescripción (trabajo y dosis), asignación (jornadas,
  disponibilidad y recuperación) y optimización (preferencias entre
  testigos válidos). Las bandas sintéticas no son reglas operativas.
- Mantener presupuesto semanal independiente de 3–6 jornadas y del
  techo de 60/90 min. Redistribuir por objetivo y perfil sin relleno,
  sin rotación arbitraria y sin convertir créditos en series físicas.
- F.1 aprobado; ver [bloques y criterios en el SDD](docs/SDD.md#f1--diseño-de-prescripción-y-calidad-deportiva-v2).

### F.2 — Presupuesto deportivo V2

- Implementación local sintética: conservar mínimos por patrón y grupo,
  preferencias regionales y techos separados por papel. No aplicar el
  extremo alto a todas las regiones ni usar el tiempo libre para añadir trabajo.
- Distinguir resultados de estudios, interpretación deportiva y supuestos
  versionados de Evorix. Los créditos secundarios no equivalen a series
  directas ni vuelven a cargar el presupuesto físico.
- F.2 aprobado (674/674). Sin conexión a API, datos o V1.
  Ver [el contrato en el SDD](docs/SDD.md#f2--presupuesto-deportivo-y-evidencia-v2).

### F.3.1 — Alternativas de prescripción V2

- Proyectar exclusivamente ofertas admitidas por candidato/configuración y
  necesidad. Mantener la tupla íntegra, su evidencia y su banda F.2.
- La elegibilidad acreditada en contexto sintético no acredita una dosis
  real. La preparación no selecciona el inventario ni asigna jornadas.
  Ver [el contrato en el SDD](docs/SDD.md#f31--preparación-de-alternativas-v2).

### F.3.2 — Inventario semanal previo a la agenda

- Buscar solo en oportunidades sintéticas explícitas y bajo límite de intentos.
  Una dosis compartida exige la misma tupla y acreditación por cada relación;
  cargarla una vez y mantener separados los créditos y las unidades técnicas.
- Los grupos necesitan ocurrencias repartibles: no acreditar días antes de
  asignar. Solo declarar inviabilidad al agotar un espacio cerrado sin brechas
  relevantes. No usar la agenda para aumentar dosis ni afirmar optimalidad
  con un corte. Ver [el SDD](docs/SDD.md#f32--selección-del-inventario-semanal-v2).

### F.4.1 — Prescripción y asignación sintéticas V2

- F.3.2 aprobado y cerrado en `d597d20` (683/683). La integración local
  entrega dosis indivisibles al asignador único. No descartar un inventario
  alternativo por preferencia deportiva antes de comprobar si puede distribuirse.
- Compartir el límite global entre selección y asignación. No inferir
  inviabilidad global de un inventario, un corte o un contexto incompleto.
  Conservar A1–An, pausas, totales y recuperación; 60/90 min son techos.
- F.4.1 aprobado en `caa37f2` (689/689). Sin tocar
  previsualización, API, persistencia ni V1. Ver [el SDD](docs/SDD.md#f41--integración-de-prescripción-y-asignación-v2).

### F.4.2 — Comparación deportiva sintética

- Comparar testigos con las mismas tuplas, evidencia y ventanas; distinguir
  el orden observado del orden acreditado. Un desempate estable no demuestra
  superioridad deportiva. Repetir puede conservar anclas comparables.
- Medir revalidaciones antes de optimizar; conservar vetos y vigencia. No
  promover la evaluación a modo operativo. Ver [el SDD](docs/SDD.md#f42--evaluación-de-calidad-deportiva-v2).

### F.5.1 — Acreditación contextual de prensa e hip thrust

- Distinguir participación, respaldo del estímulo principal y acreditación del
  crédito en una oferta concreta. No trasladar desde F.4.2 gemelos a la prensa
  ni isquios al hip thrust. Un complemento sintético de D.3 no acredita una
  alternativa real ni cierra su frecuencia.
- Exigir configuración, equipo, rango y base de carga comparables, técnica y
  tolerancia observadas, aportes por canal y vigencia. Mantener la
  previsualización actual y el motor intactos. Ver [el SDD](docs/SDD.md#f51--acreditación-contextual-de-prensa-e-hip-thrust).

### F.5.2 — Reconstrucción sintética de cobertura

- F.5.1 aprobado en `d5debc5`. El ensayo conserva el testigo original y
  separa la retirada de créditos de la adición de trabajo directo: recuperar
  cobertura con complementos no significa redistribuir la misma dosis.
- Conservar tuplas, pausas, trazas y restricciones. Una ventana incompatible
  se diagnostica, no se ajusta para conseguir un testigo. El resultado no
  acredita ofertas reales. Ver [el SDD](docs/SDD.md#f52--reconstrucción-de-cobertura-sintética).

### F.5.3 — Condiciones de integración funcional V2

- F.5.2 aprobado en `0c51930` (692/692). Separar propuesta inicial,
  prescripción acreditada para una persona y entrenamiento habilitado para
  ejecución. Sin historial, registrar el dato como desconocido; no inferir
  carga, competencia, tolerancia ni descanso.
- La integración propuesta empieza con un ensayo sintético local explícito y
  no sustituye D.3 ni V1. La acreditación individual y el inicio de
  entrenamientos requieren decisiones separadas. Ver [el SDD](docs/SDD.md#f53--condiciones-de-integración-funcional-v2).

### G.1 — Generación semanal dinámica experimental

- F.5.3 aprobado en `d483df9`. El escenario G.1 declara oportunidades y
  ventanas sintéticas; el motor único selecciona tuplas y distribuye el
  inventario. No fijar jornadas, copiar el testigo F.5.2 ni acreditar ofertas
  reales con este resultado.
- Mantener los límites explícitos y distinguir cobertura D.4, preferencias
  incumplidas y optimalidad no demostrada. D.3 y V1 siguen separados.
  Ver [el SDD](docs/SDD.md#g1--generación-semanal-dinámica-experimental).

### G.1.1 — Calidad deportiva y tiempo útil

- Comparar 60/90 min con la misma cartera y presupuesto. Los minutos libres
  no son déficit deportivo. Distinguir cobertura D.4, crédito por región y
  preferencias pendientes; no subir el techo para llenar tiempo.
- No confundir la preparación genérica del ensayo con un calentamiento
  validado. Revisar alternativas accesorias como sustituciones con trazabilidad
  y comprobar cada superserie exacta. Ver [el SDD](docs/SDD.md#g11--calidad-deportiva-y-tiempo-útil).

### G.1.2 — Resolución experimental del déficit deportivo

- F.2 admite una envolvente optativa y versionada para Cuerpo griego,
  intermedio habitual. La referencia de 40 series no es un mínimo ni un
  techo fisiológico. La duración filtra la distribución, no decide la dosis.
- Conservar dos exposiciones y créditos directos separados por cabeza del
  deltoides. Las superseries exigen las dos tuplas exactas y en orden;
  mantener pausas, trazas y contabilización física. Las aproximaciones
  específicas preceden al esfuerzo de fuerza y no computan como volumen.
- Ensayo validado localmente, sin integrar ni activar. Mantener el
  selector, asignador y validador únicos, D.3 y V1. Consultar resultados y
  límites en [el SDD](docs/SDD.md#g12--resolución-experimental-del-déficit-deportivo).
