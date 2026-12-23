# Training Engine V1 · Especificación 1.2 · 16/12/2026

Adultos sanos con acceso a gimnasio. Plantillas experimentales pendientes de revisión profesional, sin propósito médico ni garantía de resultados.

## Diseño

El motor TypeScript puro recibe filas de PostgreSQL. El generador conserva las transacciones existentes. El nivel explícito activa V1. Los planes previos y solicitudes antiguas conservan las ocho plantillas de TF-023. Se almacena un calendario inmutable por ejercicio programado, indexado por ciclo deportivo. El cierre confirmado sigue siendo la única fuente de avance. Una migración aditiva amplía las restricciones de frecuencia sin reconstruir datos.

## Referencias

[DOC-07](https://trello.com/c/joh4riXe) documenta en Trello las bases del MVP. Conservamos independencia del calendario, control de fatiga, patrones, calidad técnica y acceso a los datos del propietario. TF-023 concretó el avance parcial. [TF-068](https://trello.com/c/6FWRrUdE) amplía frecuencia, nivel, horizonte y progresión. Los 61 ejercicios históricos conservan dificultad nula. Las dificultades existentes en las 847 adaptaciones se conservan como metadatos de procedencia pendientes de revisión, sin determinar el nivel del usuario. No se encontró un documento científico independiente en el árbol Git. Se contrastaron los títulos y resúmenes disponibles, con acceso alternativo por búsqueda para las tres primeras fichas de PubMed.

- [ACSM](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/) revisa el entrenamiento de resistencia en adultos sanos.
- [Entrenamiento concurrente](https://pubmed.ncbi.nlm.nih.gov/34757594/) señala posible interferencia en la potencia explosiva al combinar estímulos en una sesión.
- [Economía de carrera](https://pubmed.ncbi.nlm.nih.gov/38165636/) estudia fuerza y pliometría en corredores. Los efectos dependen del protocolo y la velocidad.
- [Intervalos y VO₂máx](https://pubmed.ncbi.nlm.nih.gov/30733142/) compara protocolos. Un intervalo breve por sí solo no acredita un estímulo específico de VO₂máx.
- [OMS](https://www.who.int/publications/i/item/9789240015128) aporta orientación poblacional. La portada de [NSCA](https://www.nsca.com/) no es un protocolo deportivo.

Las dosis, descansos, RPE, incrementos, combinaciones y descargas son decisiones de diseño que requieren validación práctica.

## Catálogo y licencias

En `backend/src/data`, `raw/kinetic-es.json` contiene 908 registros originales. En `catalog/`, `selected-exercises.json` reúne 61 slugs en 15 grupos y `exercise-overrides.json` contiene 61 adaptaciones. `exercises-expansion.json` incluye 847 adaptaciones adicionales. Los grupos se solapan con el original en 908 claves. No hay duplicados internos ni coincidencias entre los dos conjuntos adaptados. El maestro anterior conservó sus 61 registros campo a campo al compararlo con HEAD.

Ejecutar `npm run --prefix backend catalog:normalize` desde la raíz. El normalizador asocia por fuente e ID externo, prioriza la selección histórica sobre la ampliación y conserva vídeos de origen si falta el enlace adaptado. Exige cobertura del original y valida estructura, arrays, categorías, tracking y WebP existentes. Si una nueva descarga contiene registros sin adaptar, la regeneración se detiene antes de sustituir el maestro. No se asigna un método a partir de texto libre.

El resultado único `catalog/exercises.json` contiene 908 ejercicios, sin descartes estructurales. 114 tienen imagen según `exercise-images.json`, 794 carecen de ella y hay 906 enlaces de vídeo. `legacy` habilita los 61 para planes sin nivel. `automatic` autoriza 137 en V1. Los otros 771 incluyen motivos en `review`, con 244 patrones ausentes y 771 descripciones nulas entre los motivos superpuestos. Para consultar esos casos desde backend:

```bash
node -e "for (const x of require('./src/data/catalog/exercises.json')) if (!x.automatic) console.log(x.external_id, x.name, x.review)"
```

El [repositorio de Kinetic](https://github.com/kinetic-place/exercises-db) y la [licencia local](../backend/src/data/raw/LICENSE-KINETIC.txt) identifican MIT para el conjunto de datos. Conservar copyright y licencia en copias sustanciales. [Kinetic](https://kinetic.place/) distingue el catálogo de la licencia de vídeos. No se certifican derechos de redistribución de YouTube ni explotación comercial de WebP. Pendiente comprobar recursos individualmente y revisar traducciones, instrucciones y técnica.

Tras añadir un WebP, actualizar su mapa, regenerar y sincronizar en el destino autorizado. Solo ExerciseDetail renderiza imágenes. Una URL nula, ausente, vacía o con espacios omite toda la zona. Un error desmonta también el contenedor. Con URL válida se mantiene el diseño, incluida la reserva durante la carga. Al cambiar la URL se crea una nueva instancia. No hay imágenes sustitutas.

## Motor y contrato

- `POST /api/plans` acepta `level` opcional. Sin nivel se preservan las ocho plantillas de 3/4 días. V1 acepta `strength` o `hybrid` y 60/90 min, con 3–6 días para `beginner` e `intermediate` y 4–6 para `expert`. Son 44 configuraciones sin multiplicar por sexo. Nivel y frecuencia incompatibles dan 400. Falta de material o ejercicio compatible en catálogo da 422 antes de persistir.
- `training-engine/selection.ts` contiene restricciones de identidad, grupo principal, categoría, patrón, material y registro para posiciones de las plantillas. El generador consulta PostgreSQL y mantiene la selección determinista. No carga el maestro en el navegador ni consulta Kinetic.
- `templates.ts` combina días según modalidad y frecuencia. Fuerza alterna trabajo global, inferior y superior con recuperación en frecuencias altas. Híbrido combina técnica y tren inferior, torso y carrera, intervalos y, según frecuencia, fuerza global, base aeróbica y recuperación. Con seis días el orden es técnica/inferior, torso/carrera, base aeróbica, intervalos, fuerza global, recuperación. Los tres días mantienen intervalos suaves. Iniciación excluye saltos, lanzamientos y HIIT. Las sesiones de potencia priorizan ejecución y aterrizaje. Los intervalos de carrera incluyen aceleración y frenada controladas, sin sprints máximos.
- El presupuesto suma diez minutos generales (quince en jornadas de fuerza o mixtas de 90 min), un minuto de transición por ejercicio, esfuerzo por serie y descansos intermedios. Son máximos de tiempo disponible, no una garantía de duración. Varias sesiones de iniciación y recuperación quedan por debajo. Se validan empuje, tracción, sentadilla, bisagra, ausencia de ejercicios repetidos, máximo de 12/20 series con peso en iniciación/resto, hasta 12 contactos de salto programados y separación de días de saltos e intervalos intensos. No se estima cada apoyo de carrera. No hay inventario individual de material ni modelo fisiológico de fatiga.
- `period.ts` separa método y registro. Soporta esfuerzos, recuperaciones, repeticiones, distancia opcional y RPE. Circuitos e intervalos de sprint son tipos reservados. Tres bloques de cuatro semanas. Intermedio de fuerza usa 6, 7, 8, 5 / 7, 7, 8, 5 / 7, 8, 8, 5. Iniciación resta un punto con mínimo 5. Experto suma uno fuera de descarga con máximo 8. Hipertrofia tiene techo 7. El RPE aeróbico expresa esfuerzo cardiovascular. Movilidad, estabilidad y potencia priorizan calidad. El RPE real conserva su contrato independiente.
- Descargas 4, 8 y 12 reducen las series al 60 % redondeado, mínimo una, y reducen la duración al 70 % cuando procede. Los intervalos se suavizan. La última semana no vuelve a la primera. El avance utiliza cierres confirmados con series, incluidos parciales, y excluye pausas, descartes y cierres con solo notas. `GET /api/plans/:id/progress` añade fase, semana, bloque, descarga, RPE de fuerza y aviso informativo por avance en las últimas 24 horas. El tiempo real no cambia el cursor.
- `workout_exercises.schedule` guarda las 12 dosis al crear el plan. La API de sesión devuelve `prescription` según el ciclo persistido. El progreso, las posiciones extra y el historial usan la dosis del ciclo correspondiente. `GET /api/workouts/:id/progress` incorpora la propuesta actual y el ciclo para descartar sugerencias obsoletas. Se mantiene la lectura agrupada de referencias. No hay consultas por ejercicio.
- `load.ts` compara únicamente el mismo ejercicio programado del propietario, con método y repeticiones compatibles, kilos homogéneos y series previstas completas. Excluye extras, sesiones abiertas o descartadas y ciclos de descarga. Sin datos suficientes no hay sugerencia. Se compara el RPE máximo con el menor objetivo anterior/actual. Con margen se permite +2,5 % o +5 % en experto con dos puntos de margen. Con repeticiones insuficientes o exceso de esfuerzo se reduce un 5 %, en descarga un 10 %. En otro caso se mantiene. Se redondea hacia abajo al paso indicado o a la resolución de entrada de 0,05 kg como aproximación. Sin conocer discos reales no se afirma que la carga sea montable. El usuario debe aceptar o escribir un valor.
- `Motivation.tsx` muestra avisos al confirmar una serie o terminar el entrenamiento, con limpieza a los dos o tres segundos. Los avisos de cierre se consumen al navegar. No hay almacenamiento adicional, sonido, vibración ni temporizadores deportivos.

## Ensayo aislado

La migración `20261215190000-training-engine.cjs` añade dos indicadores a exercises, level opcional a training_plans y schedule JSONB a workout_exercises. Amplía los límites de días de plan y entrenamiento y conserva las nueve tablas y once relaciones. No actualiza retrospectivamente sesiones. El down bloquea la retirada si hay programas V1. Antes de activar la creación de planes debe sincronizarse el maestro después de migrar. El UPSERT transaccional conserva UUID y enlaces existentes. El seeder no es una guarda de destino.

1. Preparar PostgreSQL local nuevo en 127.0.0.1, sin datos reales y con credenciales aleatorias de entorno. Usar NODE_ENV=test, DATABASE_URL local sin parámetros, JWT_SECRET temporal y TF023_DISPOSABLE igual al nombre de base `tf023_` seguido de 32 dígitos hexadecimales. El comentario PostgreSQL de esa base debe ser `disposable:` seguido de su nombre exacto. No cargar .env real.
2. Desde backend, ejecutar `node --test tests/workout-session.postgres.js` una sola vez sobre la base vacía. Verifica destino y ejecuta migraciones por interfaz Sequelize y seeder. Después usar `node --test tests/engine.postgres.js` y `npm run test:integration` en la misma base verificada. La suite V1 comprueba UPSERT, 36 avances, cierre terminal, un usuario ajeno y planificación concurrente. La suite ordinaria usa `npm test` y `npm run typecheck`.
3. Para pruebas reales, verificar nuevamente el destino antes de iniciar Express. Usar FRONTEND_URL=http://localhost:5273, PORT=3101 y React con VITE_API_URL=http://localhost:3101/api. Usar TF023_E2E_LOCAL=1 y cuentas ficticias distintas para Playwright. Desde frontend, ejecutar `npm run test:e2e -- workout.spec.ts loading.spec.ts` y, con los usuarios temporales de entorno definidos, `npm run test:e2e -- auth.spec.ts`.
4. Revisar un plan híbrido experto de seis días y otro de fuerza. Iniciar, registrar, recargar, comprobar foco, revisión del peso sugerido y cierre parcial. Comparar el historial durante las descargas y al terminar el ciclo 12. Validar comodidad, intensidad y tiempo con personas cualificadas antes de usarlo como programa deportivo.

### Validación del 16/12/2026

La secuencia comprobada partió de una base vacía con las 11 migraciones. Se revirtió y reaplicó la última sin planes y se verificó la conservación de UUID al repetir el UPSERT. El recorrido de referencia completó 12 semanas con 36 avances parciales. La frecuencia determina cuántos avances requiere cada programa.

Se compararon cinco planes de referencia. En fuerza se probaron intermedio de cinco días (60 min) y experto de seis (90 min). En híbrido se probaron intermedio de cinco días (60 min) y experto de seis (60 y 90 min).

Con Express disponible en el puerto 3101 y el frontend en el 5273, la ejecución completa de `npm run test:e2e` incluyó autenticación real e interfaz simulada. El [SDD](SDD.md#cierre-local-de-tf-068) recoge el total de 340/340 pruebas en cinco ejecuciones independientes, la incidencia de arranque y los límites de la validación.

## Alcance posterior

Quedan fuera entrenamiento funcional, pérdida de grasa, hipertrofia especializada, carreras 5K y 10K, media maratón, maratón, fútbol, esquí, surf, sesiones de 45/75 minutos, cronómetros, dispositivos y recuperación avanzada. Mantener independientes resiliencia e idempotencia, seguridad y preparación de producción.

## Auditoría de variantes y sesiones

La primera implementación tenía un UUID fijo por posición. Los 35 históricos ausentes no habían fallado una prueba deportiva. Faltaban variantes y posiciones para sus métodos y métricas. Se contrastaron los 61 históricos y se filtraron los 847 adicionales por estructura, patrón, material y compatibilidad con las dosis, con revisión dirigida de candidatos. Este filtro no sustituye una revisión profesional individual de 908 fichas. Ninguna ausencia de imagen o descripción por sí sola impide participar.

| Categoría del catálogo | Históricos | Adicionales | V1 | Pendientes |
|---|---:|---:|---:|---:|
| Fuerza | 35 | 62 | 97 | 527 |
| Cardio | 6 | 4 | 10 | 5 |
| Potencia | 6 | 2 | 8 | 117 |
| Agilidad | 4 | 0 | 4 | 13 |
| Movilidad | 5 | 4 | 9 | 37 |
| Flexibilidad | 5 | 4 | 9 | 72 |
| Total | 61 | 76 | 137 | 771 |

De los 137, 73 no tienen imagen. Las 13 fichas adicionales de agilidad carecen de patrón. Entre los casos excluidos hay plancha lateral por repeticiones con instrucciones temporales, remos clasificados como trabajo principal de bíceps y trineos con material impreciso. Las etiquetas de revisión se solapan. Hay 244 patrones ausentes, 21 materiales imprecisos, 57 casos de dificultad avanzada y 514 sin variante confirmada pese a contar con patrón y material concreto.

El motor filtra por nivel y requisitos, ordena por configuración y aparición de cada familia y omite identificadores ya usados ese día. Si falla una variante intenta otra válida. La misma configuración y el mismo catálogo generan la misma propuesta. La aplicación conserva los ejercicios y prescripciones persistidos. Tras la revisión hay que sincronizar el maestro para generar planes nuevos en otro entorno autorizado. La conversión de datos y el seeder no reescriben planes previos.

La agilidad cronometrada sobre cajón se limita a tres aterrizajes por serie en las indicaciones. No se miden los contactos reales. El trineo prescribe metros y peso registrado y el swing unilateral usa repeticiones por lado. No se genera una carga en kilos para trabajo con peso corporal. El trote no ocupa el bloque de intervalos intensos. La escaladora se reserva para base aeróbica. Las sesiones híbridas globales añaden empuje vertical al horizontal del día mixto. La programación advierte del descanso tras intervalos. Los días del programa no son obligatoriamente consecutivos.

### Comprobación individual del grupo histórico

La posición describe el uso previsto. La elegibilidad final depende del nivel y la distribución de cada sesión.

| Ejercicio | Posición | Registro | Estado |
|---|---|---|---|
| Press de hombros en máquina | shoulder | weight_reps | Conservado |
| Press de banca con mancuernas | press | weight_reps | Conservado |
| Aperturas inversas en máquina | raise | weight_reps | Recuperado |
| Hip thrust con barra | glute | weight_reps | Recuperado |
| Remo sentado en polea | row | weight_reps | Conservado |
| Saltos laterales sobre conos | lateral | reps | Recuperado |
| Press inclinado con mancuernas | press | weight_reps | Recuperado |
| Jalón al pecho con agarre neutro | pull | weight_reps | Conservado |
| Elíptica | bike | time | Recuperado |
| Patada de glúteo en polea | hipAssist | weight_reps | Recuperado |
| Estiramiento de isquiotibiales sentado | stretch | time | Recuperado |
| Salto al cajón | jump | reps | Recuperado |
| Remo con mancuerna a una mano | row | weight_reps | Recuperado |
| Peso muerto rumano con mancuernas | hinge | weight_reps | Conservado |
| Sentadilla con salto | jump | reps | Recuperado |
| Bicicleta estática | bike | distance_time | Conservado |
| Flexiones | press | reps | Recuperado |
| Cruce de poleas | fly | weight_reps | Recuperado |
| Círculos de hombros | arms | reps | Conservado |
| Remo inclinado con barra | row | weight_reps | Recuperado |
| Gato-camello | cat | reps | Conservado |
| Curl de bíceps en polea baja | biceps | weight_reps | Recuperado |
| Press francés con barra Z | triceps | weight_reps | Recuperado |
| Crunch abdominal en polea | abs | weight_reps | Recuperado |
| Círculos de cadera de pie | hips | reps | Conservado |
| Lanzamiento de balón medicinal al suelo | throw | weight_reps | Conservado |
| Desplazamiento lateral rápido sobre cajón | lateral | time | Recuperado |
| Caminata en cinta con inclinación | bike | distance_time | Recuperado |
| Prensa de piernas | leg | weight_reps | Conservado |
| Remo ergómetro | bike | distance_time | Recuperado |
| Elevaciones laterales con mancuernas | raise | weight_reps | Conservado |
| Extensión de cuádriceps | quad | weight_reps | Recuperado |
| Press Pallof en polea | pallof | weight_reps | Conservado |
| Curl femoral tumbado | curl | weight_reps | Conservado |
| Swing con kettlebell a un brazo | throw | weight_reps | Recuperado |
| Elevación de talones de pie | calf | weight_reps | Conservado |
| Empuje de trineo | throw | weight_distance | Recuperado |
| Elevación de talones sentado | calf | weight_reps | Recuperado |
| Extensión de tríceps sobre la cabeza en polea | triceps | weight_reps | Recuperado |
| Sentadilla goblet | squat | weight_reps | Conservado |
| Zancadas con mancuernas | lunge | weight_reps | Conservado |
| Salto horizontal | jump | reps | Conservado |
| Press sentado con mancuernas | shoulder | weight_reps | Recuperado |
| Carrera en cinta | run | distance_time | Recuperado |
| Saltos laterales de patinador | lateral | reps | Conservado |
| Estiramiento de gemelos contra la pared | flexor | time | Conservado |
| Estiramiento de pectorales en puerta | chest | time | Conservado |
| Curl femoral sentado | curl | weight_reps | Recuperado |
| Estiramiento de flexores de cadera de rodillas | flexor | time | Conservado |
| Curl de bíceps con barra Z | biceps | weight_reps | Recuperado |
| Abducción de cadera en máquina | hipAssist | weight_reps | Recuperado |
| Press de banca con barra | press | weight_reps | Recuperado |
| Círculos de brazos | arms | reps | Recuperado |
| Skipping rápido | skip | time | Conservado |
| Carrera al aire libre | run | distance_time | Conservado |
| Plancha abdominal | plank | time | Conservado |
| Extensión de tríceps en polea con cuerda | triceps | weight_reps | Recuperado |
| Estiramiento de cuádriceps de pie | stretch | time | Recuperado |
| Jalón al pecho con agarre amplio | pull | weight_reps | Recuperado |
| Círculos de tobillo | ankle | reps | Conservado |
| Curl martillo con mancuernas | biceps | weight_reps | Recuperado |

### Verificación de migración y calendario

Sobre PostgreSQL en 127.0.0.1:55468, con nombre aleatorio, marca del servidor y cero planes, se comprobó la retirada de cuatro columnas y la recuperación de los límites anteriores. Tras reaplicar y sembrar, se conservaron los 908 pares fuente/ID externo y sus UUID. Con programa V1, PostgreSQL devolvió P0001 y «Existen prescripciones V1». Se compararon las filas de su primer entrenamiento antes y después y se verificó la primera prescripción al completar los 36 cierres. Se retiró exclusivamente el contenedor temporal. El ensayo usa la interfaz Sequelize.

La estimación reserva 40 segundos por serie sin duración indicada (70 para ejercicios marcados por lado), más preparación y transiciones. El presupuesto anterior no distinguía el trabajo por lado salvo en zancadas. Ahora incluye descansos de fuerza de 150 segundos en intermedio/experto de 90 minutos y 120 en los de 60. La movilidad, los días suaves y la recuperación tienen menos trabajo efectivo a propósito. La duración mostrada corresponde a la plantilla base, sin recalcularla en descarga. No se midieron sesiones físicas.

Se verificaron las dosis persistidas de las semanas 1, 3, 4, 5, 11 y 12 en los cinco programas. La fuerza intermedia usa RPE 6/8/5/7/8/5 y la experta 7/8/5/8/8/5. La hipertrofia se limita a 7. La descarga convierte los intervalos en carrera suave a RPE 3. La primera referencia de las semanas 5 y 9 procede de las semanas normales 3 y 7 en el ensayo. Con 60 kg, margen de un punto y nivel intermedio se obtuvieron 61,5 kg tras la descarga de 40 kg.

### Cinco programas generados · semana 1

Las series incluyen movilidad y recuperación, por lo que su suma no equivale a tonelaje. La dosis por lado indica repeticiones por cada lado. Los descansos se aplican entre series. Sin RPE objetivo numérico se prioriza el control técnico. El RPE real sigue siendo obligatorio.

#### Fuerza intermedio · 5 días · 60 min

245 min. Series por semana revisada (1, 3, 4, 5, 11, 12) en orden 81 / 81 / 51 / 81 / 81 / 51.

| Día y minutos | Orden | Ejercicio | Dosis | Descanso (s) | RPE | Método |
|---|---:|---|---|---:|---:|---|
| 1 · 42 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 1 · 42 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 1 · 42 min | 3 | Sentadilla goblet | 3 × 8 | 120 | 6 | strength |
| 1 · 42 min | 4 | Peso Muerto Rumano | 3 × 8 | 120 | 6 | strength |
| 1 · 42 min | 5 | Walking Lunge con Peso Corporal | 2 × 8 por lado | 120 | 6 | strength |
| 1 · 42 min | 6 | Elevación de talones sentado | 2 × 10 | 90 | 6 | hypertrophy |
| 1 · 42 min | 7 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 1 · 42 min | 8 | Estiramiento de cuádriceps de pie | 2 × 20 s | 15 | — | recovery |
| 2 · 56 min | 1 | Círculos de brazos | 1 × 10 | 20 | — | mobility |
| 2 · 56 min | 2 | Press Inclinado con Mancuerna Agarre Martillo | 3 × 8 | 120 | 6 | strength |
| 2 · 56 min | 3 | Remo a Un Brazo Sentado con Polea | 3 × 8 por lado | 120 | 6 | strength |
| 2 · 56 min | 4 | Press sentado con mancuernas | 3 × 8 | 120 | 6 | strength |
| 2 · 56 min | 5 | Jalón al pecho con agarre neutro | 3 × 8 | 120 | 6 | strength |
| 2 · 56 min | 6 | Cruce de poleas | 2 × 10 | 90 | 6 | hypertrophy |
| 2 · 56 min | 7 | Curl de Bíceps Alterno con Mancuerna | 2 × 10 por lado | 90 | 6 | hypertrophy |
| 2 · 56 min | 8 | Press Pallof en polea | 2 × 8 por lado | 45 | — | stability |
| 2 · 56 min | 9 | Estiramiento de Tríceps | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 3 | Escaladora | 1 × 1920 s | 0 | 4 | aerobic |
| 3 · 52 min | 4 | Rotación de Torso | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 5 | Estiramiento de Sóleo y Aquiles de Pie | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 6 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
| 4 · 45 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 4 · 45 min | 2 | Peso muerto rumano con mancuernas | 3 × 8 | 120 | 6 | strength |
| 4 · 45 min | 3 | Prensa de piernas | 3 × 8 | 120 | 6 | strength |
| 4 · 45 min | 4 | Puente de Glúteos | 2 × 10 | 90 | 6 | hypertrophy |
| 4 · 45 min | 5 | Curl de Pierna de Pie | 2 × 10 por lado | 90 | 6 | hypertrophy |
| 4 · 45 min | 6 | Press Pallof en polea | 2 × 8 por lado | 45 | — | stability |
| 4 · 45 min | 7 | Prensa de Pantorrilla | 2 × 10 | 90 | 6 | hypertrophy |
| 4 · 45 min | 8 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |
| 5 · 50 min | 1 | Estiramiento Dinámico de Espalda | 1 × 10 | 20 | — | mobility |
| 5 · 50 min | 2 | Jalón al pecho con agarre amplio | 3 × 8 | 120 | 6 | strength |
| 5 · 50 min | 3 | Press de Hombro en Polea | 3 × 8 | 120 | 6 | strength |
| 5 · 50 min | 4 | Remo Inclinado con Mancuernas Palmas Adentro | 3 × 8 | 120 | 6 | strength |
| 5 · 50 min | 5 | Press de banca con mancuernas | 3 × 8 | 120 | 6 | strength |
| 5 · 50 min | 6 | Pushdown de Tríceps | 2 × 10 | 90 | 6 | hypertrophy |
| 5 · 50 min | 7 | Crunch abdominal en polea | 2 × 10 | 90 | 6 | hypertrophy |
| 5 · 50 min | 8 | Estiramiento de pectorales en puerta | 2 × 20 s | 15 | — | recovery |

#### Fuerza experto · 6 días · 90 min

397 min. Series por semana revisada (1, 3, 4, 5, 11, 12) en orden 106 / 106 / 60 / 106 / 106 / 60.

| Día y minutos | Orden | Ejercicio | Dosis | Descanso (s) | RPE | Método |
|---|---:|---|---|---:|---:|---|
| 1 · 64 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 1 · 64 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 1 · 64 min | 3 | Sentadilla en Smith | 4 × 6 | 150 | 7 | strength |
| 1 · 64 min | 4 | Peso Muerto Rumano | 4 × 6 | 150 | 7 | strength |
| 1 · 64 min | 5 | Lunge con Barra | 2 × 6 por lado | 150 | 7 | strength |
| 1 · 64 min | 6 | Prensa de Pantorrilla en Prensa de Pierna | 2 × 10 | 90 | 7 | hypertrophy |
| 1 · 64 min | 7 | Extensión de Pierna a Una Pierna | 2 × 10 por lado | 90 | 7 | hypertrophy |
| 1 · 64 min | 8 | Abducción de cadera en máquina | 2 × 10 | 90 | 7 | hypertrophy |
| 1 · 64 min | 9 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 1 · 64 min | 10 | Postura del Niño | 2 × 20 s | 15 | — | recovery |
| 2 · 75 min | 1 | Círculos de Codo | 1 × 10 | 20 | — | mobility |
| 2 · 75 min | 2 | Press de banca con barra | 4 × 6 | 150 | 7 | strength |
| 2 · 75 min | 3 | Remo con mancuerna a una mano | 4 × 6 por lado | 150 | 7 | strength |
| 2 · 75 min | 4 | Press sentado con mancuernas | 4 × 6 | 150 | 7 | strength |
| 2 · 75 min | 5 | Jalón Dorsal a Un Brazo | 4 × 6 por lado | 150 | 7 | strength |
| 2 · 75 min | 6 | Apertura Posterior en Polea | 2 × 10 | 90 | 7 | hypertrophy |
| 2 · 75 min | 7 | Curl con Barra | 2 × 10 | 90 | 7 | hypertrophy |
| 2 · 75 min | 8 | Estiramiento de Tríceps | 2 × 20 s | 15 | — | recovery |
| 3 · 70 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 3 | Bicicleta Reclinada | 1 × 3000 s | 0 | 4 | aerobic |
| 3 · 70 min | 4 | Rotación de Torso | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 5 | Estiramiento de isquiotibiales sentado | 2 × 20 s | 15 | — | recovery |
| 3 · 70 min | 6 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
| 4 · 58 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 4 · 58 min | 2 | Peso Muerto con Barra Hexagonal | 4 × 6 | 150 | 7 | strength |
| 4 · 58 min | 3 | Prensa de piernas | 4 × 6 | 150 | 7 | strength |
| 4 · 58 min | 4 | Puente de Glúteos | 2 × 10 | 90 | 7 | hypertrophy |
| 4 · 58 min | 5 | Curl de Pierna de Pie | 2 × 10 por lado | 90 | 7 | hypertrophy |
| 4 · 58 min | 6 | Press Pallof en polea | 2 × 8 por lado | 45 | — | stability |
| 4 · 58 min | 7 | Elevación de talones de pie | 2 × 10 | 90 | 7 | hypertrophy |
| 4 · 58 min | 8 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |
| 5 · 71 min | 1 | Círculos de hombros | 1 × 10 | 20 | — | mobility |
| 5 · 71 min | 2 | Dominadas | 4 × 6 | 150 | 7 | strength |
| 5 · 71 min | 3 | Press de Hombro en Polea | 4 × 6 | 150 | 7 | strength |
| 5 · 71 min | 4 | Remo inclinado con barra | 4 × 6 | 150 | 7 | strength |
| 5 · 71 min | 5 | Flexiones | 4 × 6 | 150 | 7 | strength |
| 5 · 71 min | 6 | Mariposa | 2 × 10 | 90 | 7 | hypertrophy |
| 5 · 71 min | 7 | Pushdown de Tríceps Agarre Inverso | 2 × 10 | 90 | 7 | hypertrophy |
| 5 · 71 min | 8 | Estiramiento de pectorales en puerta | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 1 | Gato-camello | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 2 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 3 | Círculos de brazos | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 4 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 5 | Bicicleta estática | 1 × 2100 s | 0 | 2 | recovery |
| 6 · 59 min | 6 | Estiramiento de cuádriceps de pie | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 7 | Estiramiento de Espalda Alta | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 8 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |

#### Híbrido intermedio · 5 días · 60 min

251 min. Series por semana revisada (1, 3, 4, 5, 11, 12) en orden 76 / 76 / 50 / 76 / 76 / 50.

| Día y minutos | Orden | Ejercicio | Dosis | Descanso (s) | RPE | Método |
|---|---:|---|---|---:|---:|---|
| 1 · 51 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 1 · 51 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 1 · 51 min | 3 | Lanzamiento de balón medicinal al suelo | 2 × 3 | 120 | — | power |
| 1 · 51 min | 4 | Salto de Estrella | 2 × 3 | 120 | — | plyometrics |
| 1 · 51 min | 5 | Saltos laterales sobre conos | 2 × 3 | 120 | — | agility |
| 1 · 51 min | 6 | Sentadilla Hack | 3 × 8 | 120 | 6 | strength |
| 1 · 51 min | 7 | Peso Muerto Rumano | 3 × 8 | 120 | 6 | strength |
| 1 · 51 min | 8 | Lunge Trasero con Mancuerna | 2 × 8 por lado | 120 | 6 | strength |
| 1 · 51 min | 9 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 1 · 51 min | 10 | Estiramiento de cuádriceps de pie | 2 × 20 s | 15 | — | recovery |
| 2 · 53 min | 1 | Círculos de brazos | 1 × 10 | 20 | — | mobility |
| 2 · 53 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 2 · 53 min | 3 | Press inclinado con mancuernas | 3 × 8 | 120 | 6 | strength |
| 2 · 53 min | 4 | Remo a Un Brazo Sentado con Polea | 3 × 8 por lado | 120 | 6 | strength |
| 2 · 53 min | 5 | Jalón Frontal Agarre Cerrado | 3 × 8 | 120 | 6 | strength |
| 2 · 53 min | 6 | Carrera en cinta | 1 × 840 s | 0 | 4 | aerobic |
| 2 · 53 min | 7 | Estiramiento de Espalda Alta | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 3 | Escaladora de Pasos | 1 × 1920 s | 0 | 4 | aerobic |
| 3 · 52 min | 4 | Rotación de Torso | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 5 | Estiramiento de Sóleo y Aquiles de Pie | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 6 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
| 4 · 49 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 4 · 49 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 4 · 49 min | 3 | Caminata en cinta con inclinación | 1 × 600 s | 0 | 4 | aerobic |
| 4 · 49 min | 4 | Skipping rápido | 2 × 15 s | 60 | — | agility |
| 4 · 49 min | 5 | Carrera al aire libre | 6 × 60 s | 90 | 7 | hiit |
| 4 · 49 min | 6 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 4 · 49 min | 7 | Postura del Niño | 2 × 20 s | 15 | — | recovery |
| 4 · 49 min | 8 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |
| 5 · 46 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 5 · 46 min | 2 | Sentadilla en Smith | 3 × 8 | 120 | 6 | strength |
| 5 · 46 min | 3 | Press sentado con mancuernas | 3 × 8 | 120 | 6 | strength |
| 5 · 46 min | 4 | Remo Inclinado con Mancuernas Palmas Adentro | 3 × 8 | 120 | 6 | strength |
| 5 · 46 min | 5 | Peso muerto rumano con mancuernas | 3 × 8 | 120 | 6 | strength |
| 5 · 46 min | 6 | Crunches | 2 × 10 | 90 | 6 | hypertrophy |
| 5 · 46 min | 7 | Estiramiento de isquiotibiales sentado | 2 × 20 s | 15 | — | recovery |

#### Híbrido experto · 6 días · 60 min

305 min. Series por semana revisada (1, 3, 4, 5, 11, 12) en orden 89 / 89 / 59 / 89 / 89 / 59.

| Día y minutos | Orden | Ejercicio | Dosis | Descanso (s) | RPE | Método |
|---|---:|---|---|---:|---:|---|
| 1 · 51 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 1 · 51 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 1 · 51 min | 3 | Lanzamiento de balón medicinal al suelo | 2 × 3 | 120 | — | power |
| 1 · 51 min | 4 | Salto de Estrella | 2 × 3 | 120 | — | plyometrics |
| 1 · 51 min | 5 | Saltos laterales de patinador | 2 × 3 | 120 | — | agility |
| 1 · 51 min | 6 | Sentadilla goblet | 3 × 6 | 120 | 7 | strength |
| 1 · 51 min | 7 | Peso Muerto con Barra | 3 × 6 | 120 | 7 | strength |
| 1 · 51 min | 8 | Walking Lunge con Peso Corporal | 2 × 6 por lado | 120 | 7 | strength |
| 1 · 51 min | 9 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 1 · 51 min | 10 | Estiramiento de Sóleo y Aquiles de Pie | 2 × 20 s | 15 | — | recovery |
| 2 · 53 min | 1 | Estiramiento Dinámico de Espalda | 1 × 10 | 20 | — | mobility |
| 2 · 53 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 2 · 53 min | 3 | Press de banca con mancuernas | 3 × 6 | 120 | 7 | strength |
| 2 · 53 min | 4 | Remo Inclinado con Mancuernas Palmas Adentro | 3 × 6 | 120 | 7 | strength |
| 2 · 53 min | 5 | Jalón Dorsal a Un Brazo | 3 × 6 por lado | 120 | 7 | strength |
| 2 · 53 min | 6 | Carrera al aire libre | 1 × 840 s | 0 | 4 | aerobic |
| 2 · 53 min | 7 | Estiramiento de pectorales en puerta | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 3 | Bicicleta Reclinada | 1 × 1920 s | 0 | 4 | aerobic |
| 3 · 52 min | 4 | Gato-camello | 1 × 10 | 20 | — | mobility |
| 3 · 52 min | 5 | Postura del Niño | 2 × 20 s | 15 | — | recovery |
| 3 · 52 min | 6 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |
| 4 · 54 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 4 · 54 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 4 · 54 min | 3 | Bicicleta Reclinada | 1 × 600 s | 0 | 4 | aerobic |
| 4 · 54 min | 4 | Skipping rápido | 2 × 15 s | 60 | — | agility |
| 4 · 54 min | 5 | Carrera en cinta | 8 × 60 s | 90 | 8 | hiit |
| 4 · 54 min | 6 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 4 · 54 min | 7 | Estiramiento de isquiotibiales sentado | 2 × 20 s | 15 | — | recovery |
| 4 · 54 min | 8 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
| 5 · 46 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 5 · 46 min | 2 | Sentadilla con Mancuerna | 3 × 6 | 120 | 7 | strength |
| 5 · 46 min | 3 | Press Militar de Pie | 3 × 6 | 120 | 7 | strength |
| 5 · 46 min | 4 | Remo Iso en Máquina de Palanca | 3 × 6 | 120 | 7 | strength |
| 5 · 46 min | 5 | Peso Muerto Sumo | 3 × 6 | 120 | 7 | strength |
| 5 · 46 min | 6 | Crunches | 2 × 10 | 90 | 7 | hypertrophy |
| 5 · 46 min | 7 | Estiramiento de cuádriceps de pie | 2 × 20 s | 15 | — | recovery |
| 6 · 49 min | 1 | Rotación de Torso | 1 × 10 | 20 | — | mobility |
| 6 · 49 min | 2 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 6 · 49 min | 3 | Círculos de Codo | 1 × 10 | 20 | — | mobility |
| 6 · 49 min | 4 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 6 · 49 min | 5 | Bicicleta estática | 1 × 1500 s | 0 | 2 | recovery |
| 6 · 49 min | 6 | Estiramiento de Sóleo y Aquiles de Pie | 2 × 20 s | 15 | — | recovery |
| 6 · 49 min | 7 | Estiramiento de Espalda Alta | 2 × 20 s | 15 | — | recovery |
| 6 · 49 min | 8 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |

#### Híbrido experto · 6 días · 90 min

417 min. Series por semana revisada (1, 3, 4, 5, 11, 12) en orden 106 / 106 / 63 / 106 / 106 / 63.

| Día y minutos | Orden | Ejercicio | Dosis | Descanso (s) | RPE | Método |
|---|---:|---|---|---:|---:|---|
| 1 · 73 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 1 · 73 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 1 · 73 min | 3 | Swing con kettlebell a un brazo | 2 × 4 por lado | 120 | — | power |
| 1 · 73 min | 4 | Salto Cohete | 2 × 3 | 120 | — | plyometrics |
| 1 · 73 min | 5 | Saltos laterales sobre conos | 2 × 3 | 120 | — | agility |
| 1 · 73 min | 6 | Sentadilla con Mancuerna | 4 × 6 | 150 | 7 | strength |
| 1 · 73 min | 7 | Peso Muerto Sumo | 4 × 6 | 150 | 7 | strength |
| 1 · 73 min | 8 | Lunge con Barra | 2 × 6 por lado | 150 | 7 | strength |
| 1 · 73 min | 9 | Curl femoral sentado | 2 × 10 | 90 | 7 | hypertrophy |
| 1 · 73 min | 10 | Prensa de Pantorrilla en Prensa de Pierna | 2 × 10 | 90 | 7 | hypertrophy |
| 1 · 73 min | 11 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 1 · 73 min | 12 | Postura del Niño | 2 × 20 s | 15 | — | recovery |
| 2 · 81 min | 1 | Círculos de Codo | 1 × 10 | 20 | — | mobility |
| 2 · 81 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 2 · 81 min | 3 | Press inclinado con mancuernas | 4 × 6 | 150 | 7 | strength |
| 2 · 81 min | 4 | Remo Iso en Máquina de Palanca | 4 × 6 | 150 | 7 | strength |
| 2 · 81 min | 5 | Dominadas | 4 × 6 | 150 | 7 | strength |
| 2 · 81 min | 6 | Pushdown de Tríceps | 2 × 10 | 90 | 7 | hypertrophy |
| 2 · 81 min | 7 | Carrera en cinta | 1 × 1320 s | 0 | 4 | aerobic |
| 2 · 81 min | 8 | Estiramiento de Espalda Alta | 2 × 20 s | 15 | — | recovery |
| 3 · 70 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 3 | Escaladora | 1 × 3000 s | 0 | 4 | aerobic |
| 3 · 70 min | 4 | Rotación de Torso | 1 × 10 | 20 | — | mobility |
| 3 · 70 min | 5 | Estiramiento de isquiotibiales sentado | 2 × 20 s | 15 | — | recovery |
| 3 · 70 min | 6 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
| 4 · 62 min | 1 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 4 · 62 min | 2 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 4 · 62 min | 3 | Bicicleta estática | 1 × 600 s | 0 | 4 | aerobic |
| 4 · 62 min | 4 | Skipping rápido | 2 × 15 s | 60 | — | agility |
| 4 · 62 min | 5 | Carrera al aire libre | 8 × 120 s | 90 | 8 | hiit |
| 4 · 62 min | 6 | Plancha abdominal | 2 × 35 s | 45 | — | stability |
| 4 · 62 min | 7 | Estiramiento de cuádriceps de pie | 2 × 20 s | 15 | — | recovery |
| 4 · 62 min | 8 | Estiramiento de flexores de cadera de rodillas | 2 × 20 s | 15 | — | recovery |
| 5 · 72 min | 1 | Círculos de cadera de pie | 1 × 10 | 20 | — | mobility |
| 5 · 72 min | 2 | Sentadilla al Banco con Mancuerna | 4 × 6 | 150 | 7 | strength |
| 5 · 72 min | 3 | Press de Hombro con Mancuerna | 4 × 6 | 150 | 7 | strength |
| 5 · 72 min | 4 | Remo sentado en polea | 4 × 6 | 150 | 7 | strength |
| 5 · 72 min | 5 | Peso muerto rumano con mancuernas | 4 × 6 | 150 | 7 | strength |
| 5 · 72 min | 6 | Curl Martillo Cruzado | 2 × 10 por lado | 90 | 7 | hypertrophy |
| 5 · 72 min | 7 | Crunch en Máquina | 2 × 10 | 90 | 7 | hypertrophy |
| 5 · 72 min | 8 | Estiramiento de Sóleo y Aquiles de Pie | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 1 | Gato-camello | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 2 | Círculos de Cadera Prono | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 3 | Círculos de hombros | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 4 | Círculos de tobillo | 1 × 10 | 20 | — | mobility |
| 6 · 59 min | 5 | Elíptica | 1 × 2100 s | 0 | 2 | recovery |
| 6 · 59 min | 6 | Postura del Niño | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 7 | Estiramiento de Tríceps | 2 × 20 s | 15 | — | recovery |
| 6 · 59 min | 8 | Estiramiento de gemelos contra la pared | 2 × 20 s | 15 | — | recovery |
