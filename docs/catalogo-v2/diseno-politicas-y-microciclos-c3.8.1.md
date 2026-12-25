# EVORIX — C3.8.1 · Diseño de políticas y microciclos de referencia

**Alcance:** propuesta documental para ratificación. Erik aceptó C3.7 con 114/114 pruebas; esa evidencia valida el dominio previo con fixtures, no estas prescripciones ni una planificación real. El [orquestador C3.7](./contrato-orquestacion-c3.7.5.md) se conserva intacto. Los ejemplos no autorizan referencias ni son planes disponibles para usuarios.

## Modelo común

| Componente | Responsabilidad |
|---|---|
| Política de objetivo versionada | Necesidades mínimas y opcionales, prioridad entre estímulos, reglas de dosis/recuperación y procedencia de cada regla. |
| Adaptación por nivel | Complejidad, competencia por tarea, exposición tolerada y calidad de los datos. El nivel no es autorización deportiva: puede diferir en fuerza, carrera y pliometría. |
| Perfil de énfasis elegido | Regiones prioritarias editables, intercambiables o neutras. Actúa después de las necesidades globales y nunca altera elegibilidad, competencia, dosis base o exclusiones por sexo. |
| Contexto y agenda común | Equipo, entorno, disponibilidad, capacidad medida, historial comparable, recuperación y tiempo. Versionado y resuelto por la futura fuente de confianza del servidor. |
| Futuro descriptor de estímulo | Familia/no ejercicio concreto, necesidad, músculo directo o indirecto acreditado, método, demanda mecánica, unidades, descanso y criterio de calidad. Dosis y registro real son objetos separados. |
| Composición y salida futuras | Integrar descriptor y agenda con cobertura, factibilidad, ordenación y vigencia existentes. Emitir justificación y faltantes; una cobertura estructural aislada no acredita viabilidad ni permite producir un plan. |

Orden de resolución propuesto: elegibilidad y seguridad → mínimos del objetivo → viabilidad del calendario y recuperación → énfasis elegido → preferencia por referencia comparable. Reutilizar reglas parametrizadas y verificables en un único motor; una política no es una plantilla distinta por objetivo × nivel × perfil. Preservar el aislamiento del bloque anterior y la posibilidad de reemplazar V1 progresivamente; no hacer coexistir motores indefinidamente por compatibilidad histórica.

## Evidencia científica y aplicación propuesta

Las referencias son publicaciones originales de ensayos o de sus propios análisis y una guía oficial. Sus resultados son poblacionales, no umbrales de elegibilidad, dosis definitivas ni garantías.

| Ref. | Fuente | Uso y límite |
|---|---|---|
| E1 | [ACSM / Currier et al., posición oficial de 2026](https://pubmed.ncbi.nlm.nih.gov/41843416/) | En adultos sanos: cargas altas y múltiples series favorecen la fuerza máxima; mayor volumen favorece hipertrofia; potencia responde a trabajo rápido y de volumen contenido. No deriva una dosis personalizada ni una única combinación óptima. |
| E2 | [Currier et al., BJSM 2023](https://bjsm.bmj.com/content/early/2023/07/06/bjsports-2023-106807?versioned=true), [Schoenfeld et al., ensayo de cargas 2015](https://pubmed.ncbi.nlm.nih.gov/25853914/) | Diferenciar carga y objetivo; el ensayo de cargas con 18 hombres entrenados y trabajo al fallo no permite imponer sus rangos ni su método a todos. |
| E3 | [Schoenfeld et al., ensayo de descansos 2016](https://pubmed.ncbi.nlm.nih.gov/26605807/) | Comparación de descansos de 1 y 3 min en 21 hombres jóvenes entrenados durante ocho semanas; el grupo de descanso largo obtuvo mejores resultados de fuerza y en algunas medidas de tamaño. No demuestra una pausa universal. |
| E4 | [Zourdos et al., escala RIR-RPE](https://doi.org/10.1519/JSC.0000000000001049), [Plotkin et al., ensayo de progresión 2022](https://pubmed.ncbi.nlm.nih.gov/36199287/) | RIR estima repeticiones restantes y se debe calibrar; progresar carga o repeticiones fue viable en sujetos entrenados y con medidas de tren inferior a corto plazo. No avala incrementos automáticos o porcentajes fijos. |
| E5 | [Iversen et al., ensayo de superseries 2024](https://pubmed.ncbi.nlm.nih.gov/39072654/) | Menos tiempo no equivale a mayor adaptación. Probar pares de baja interferencia como opción logística, no comprimir el trabajo prioritario ni presuponer ahorro fijo. |
| E6 | [Refalo et al., análisis de cambios relativos por sexo](https://pubmed.ncbi.nlm.nih.gov/40028215/) | Los aumentos relativos fueron parecidos en adultos sanos de 18–45 años bajo la misma intervención. No justifica asignar músculos, tolerancia, ejercicios o dosis por sexo. |
| E7 | [Schumann et al., análisis concurrente](https://link.springer.com/article/10.1007/s40279-021-01587-7), [Robineau et al., ensayo de separación](https://pubmed.ncbi.nlm.nih.gov/25546450/) | Fuerza máxima e hipertrofia no mostraron perjuicio medio claro en la síntesis, pero la fuerza explosiva sí pudo atenuarse, especialmente al combinarla con resistencia en la misma sesión. El ensayo fue en jugadores de rugby: no fijar horas universales. |
| E8 | [Llanos-Lagos et al., análisis de corredores](https://link.springer.com/article/10.1007/s40279-024-02018-z), [ensayo de índice de fuerza reactiva](https://pubmed.ncbi.nlm.nih.gov/41668958/) | Fuerza y pliometría son opciones específicas, no intercambiables; certeza variable en corredores y ensayo reactivo en atletas varones entrenados. No habilita impactos iniciales ni rellena huecos de catálogo. |
| E9 | [Buist et al., ensayo GRONORUN](https://pubmed.ncbi.nlm.nih.gov/17940147/) | La progresión del 10 % en un programa de 13 semanas no redujo lesiones frente a ocho semanas en principiantes que aspiraban a unas 4 millas. No valida una progresión universal ni una fecha garantizada de llegada. |

## Reglas deportivas propuestas

| Regla | Propuesta de diseño y límites |
|---|---|
| Volumen y frecuencia | Contar series de trabajo planificadas y confirmadas por separado; preparación, calentamiento y técnica no suman por defecto; extras no cambian la dosis prescrita. Guardar una sola serie física con aportes por músculo. Directo = músculo objetivo acreditado; indirecto = contribución secundaria acreditada, no otra serie completa; sin coeficientes automáticos ni doble conteo global. Para hipertrofia, ~10 series semanales por músculo es una referencia poblacional de E1, no un mínimo, arranque ni techo. Mantener el requisito de al menos dos estímulos musculares semanales cuando objetivo, recuperación y agenda lo permitan, en días distintos y para las regiones pertinentes. Registrar exposición directa e indirecta por separado; un indirecto solo satisface frecuencia si una futura regla específica lo acredita. De lo contrario explicar el faltante, no duplicar estímulos sobre el papel. |
| Fuerza: carga, repeticiones y series | Priorizar práctica específica, movimientos estables y bloques de fuerza antes de accesorios. E1 observa mejores resultados de fuerza con cargas altas (≥80 % de 1RM) y 2–3 series en los escenarios pertinentes: ancla comparativa, no requisito inicial ni umbral de seguridad. Elegir repeticiones más bajas en anclas de fuerza cuando sea apropiado, sin exigir un 1RM real ni convertir RPE en kilos. |
| Hipertrofia: carga, repeticiones y series | Series múltiples y rango moderado de repeticiones como opción práctica; 8–12 es un intervalo ensayado en E2, no el único que funciona. Ajustar rango a equipo, tolerancia, técnica y objetivo; la carga baja puede funcionar, pero no es equivalente para fuerza máxima. No imponer fallo sistemático ni trasladar rangos ensayados al fallo como dosis V2. |
| Intensidad percibida | Declarar escala y contexto: RPE objetivo de serie de fuerza anclado a RIR cuando procede; RPE registrado posterior como observación separada en 1–10. La percepción aeróbica y la de sesión tienen significado propio. Potencia y reactividad priorizan velocidad/control y no “alcanzar RPE”. No imputar RPE real desde el objetivo, no comparar escalas distintas ni inferir competencia de la autopercepción. |
| Descansos y métodos | Descansar lo necesario para sostener técnica, ejecución y rendimiento del siguiente esfuerzo; reservar ventanas amplias para fuerza y potencia y ajustarlas en complementos. Usar los 3 min de E3 solo como ancla de un ensayo. Superseries no competidoras, si hay prueba de ahorro, equipo y conservación de calidad; contar descansos y cambios reales dentro y entre pares. Series rectas como primera opción; métodos de densidad avanzada o clústeres pendientes de justificación específica. |
| Sobrecarga, fatiga y recuperación | Conservar referencias y comparar solo series confirmadas con misma variante, base de carga, método y condiciones pertinentes. Si la ejecución se mantiene y existe margen repetidamente, proponer alcanzar el rango de repeticiones o el siguiente incremento disponible, no aumentar volumen, carga y densidad a la vez. Ante datos insuficientes o no comparables, no subir; si cae la calidad o empeora la recuperación, sostener, redistribuir o reducir demanda y reevaluar. No reescribir registros, no recuperar de golpe sesiones perdidas, ni fijar descargas periódicas obligatorias o días de descanso universales. |
| Complementariedad | La práctica de fuerza y el volumen muscular se pueden combinar por papeles y prioridades. Un bloque puede contribuir a ambos si está acreditado, pero sus series, minutos y recuperación son únicos. Si falta tiempo, quitar primero el complemento no esencial, no recortar la pausa necesaria ni omitir un mínimo sin diagnóstico. |

## Objetivos, nivel y perfil

| Objetivo | Inicial | Intermedio | Experto |
|---|---|---|---|
| Fuerza | Aprender patrones estables y registrar referencias repetibles, con margen. | Repetir anclas de empuje, tracción, rodilla y bisagra; diferenciar exposiciones principal y de apoyo. | Mayor especificidad y exposición pesada solo cuando las referencias y la recuperación lo sostienen; no más volumen por defecto. |
| Hipertrofia | Frecuencia global con técnica reproducible y dosis tolerable. | Distribuir series directas por región, añadir complementos solo para huecos reales. | Especialización temporal de regiones cuando sea verificable, preservando equilibrio y capacidad de repetir estímulos. |
| Cuerpo griego | Base de fuerza y volumen global, control de tronco y tareas funcionales accesibles. | Anclas de fuerza + bloques directos de volumen + función; auditoría regional y aeróbico si se justifica. | Mayor individualización del énfasis y de la distribución; ninguna cuota estética, rotación artificial ni complejidad por etiqueta. |
| Híbrido | Base de carrera tolerada, fuerza y preparación de piernas; potencia/reactividad solo si están acreditadas. Si falta un mínimo, no ofrecer modalidad completa. | Separar carrera de calidad de las exposiciones mecánicas de mayor exigencia cuando compitan. | Afinar por prioridad y capacidad por disciplina, conservando recuperación, calidad e impacto compatible. |

Los perfiles **masculino** (énfasis inicial configurable en torso equilibrado: hombros, espalda y pecho, con brazos y tronco según huecos) y **femenino** (énfasis inicial configurable en glúteos y piernas: rodilla, cadera y trabajo unilateral cuando proceda) son elecciones de producto, no inferencias biológicas. Cualquier persona puede elegir uno, intercambiar énfasis o dejarlo neutro. Con ambos se conserva trabajo de empuje, tracción, rodilla, cadena posterior y tronco; las mismas competencias, reglas de exclusión y límites se aplican. Para Cuerpo griego, auditar hombros, espalda, pecho, brazos, tronco, piernas y glúteos en el ciclo; el énfasis redistribuye el margen complementario y no sustituye un mínimo.

## Microciclos sintéticos

V1 documenta 3–6 días para inicial/intermedio, 4–6 para experto y sesiones de 60/90 min (histórico sin nivel: 3/4 días). Sirven de envolvente de ejemplos, no de combinaciones V2 certificadas. Las categorías siguientes son necesidades o familias de referencia, no autorizaciones de ejercicios. Horarios y minutos son supuestos de fixtures, no dosis.

**Comparación controlada:** mismo contexto sintético intermedio, equipo, recuperación, cuatro sesiones de 60 min (lunes, martes, jueves y sábado), mismas restricciones y disponibilidad. Miércoles, viernes y domingo quedan sin sesión planificada. Intervalos entre estímulos se razonan también al repetir el ciclo.

| Política | Lunes | Martes | Jueves | Sábado |
|---|---|---|---|---|
| Fuerza | Torso: anclas de empuje y tracción con prioridad a fuerza. | Piernas: rodilla y bisagra con rodilla prioritaria; tronco. | Torso: mismas anclas comparables, exposición de apoyo. | Piernas: rodilla y bisagra con bisagra prioritaria; tronco. |
| Hipertrofia | Torso: esfuerzo directo en pecho, espalda y hombro; brazos si falta estímulo. | Piernas: rodilla y posterior; glúteos, piernas y tronco según cobertura. | Torso: segunda distribución de volumen; complementos según auditoría de aportes. | Piernas: segunda distribución directa; trabajo unilateral compatible y tronco. |
| Cuerpo griego · perfil masculino | Torso: ancla de fuerza y prioridad complementaria de espalda/hombro. | Piernas: fuerza de rodilla + posterior de apoyo y control de tronco. | Torso: volumen directo de pecho, espalda y hombro; brazos si se acredita hueco. | Piernas: posterior + rodilla, tarea funcional unilateral y segundo tronco. |
| Cuerpo griego · perfil femenino | Torso: conserva ancla de fuerza y trabajo directo de empuje/tracción. | Piernas: ancla de rodilla + estímulo directo glúteo/posterior y tronco. | Torso: volumen global y control escapular; brazo solo si procede. | Piernas: volumen enfocado en glúteos/piernas, rodilla y bisagra, unilateral compatible y tronco. |

En las cuatro filas se reservan dos exposiciones torso y dos de tren inferior/tronco; no se presume que todos los músculos accesorios tengan dos estímulos. En Cuerpo griego se reservan aportes por región y se comprueba su acreditación: por ejemplo, exposición indirecta de brazos por tracción no duplica el volumen ni se acredita como segundo estímulo sin regla. El perfil cambia el destino del complemento, no la base. Si se solicita componente aeróbico compatible, sustituir margen o complemento de baja prioridad por un bloque aeróbico tras comprobar factibilidad; no sumar minutos a los 60 ni convertir ese microciclo en híbrido completo.

| Presupuesto | Límite | Preparación | Trabajo | Descansos | Transiciones | Margen | Total (min) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Fuerza por sesión | 60 | 10 | 17 | 23 | 6 | 4 | 60 |
| Hipertrofia por sesión | 60 | 9 | 25 | 16 | 6 | 4 | 60 |
| Cuerpo griego por sesión, ambos perfiles | 60 | 9 | 22 | 19 | 6 | 4 | 60 |
| Inicial global por sesión | 60 | 10 | 18 | 14 | 6 | 12 | 60 |
| Híbrido Lu · fuerza/potencia | 90 | 12 | 32 | 28 | 8 | 10 | 90 |
| Híbrido Ma · torso/carrera fácil | 90 | 10 | 48 | 18 | 7 | 7 | 90 |
| Híbrido Ju · carrera de calidad | 90 | 12 | 37 | 21 | 8 | 12 | 90 |
| Híbrido Sá · complemento y preparación técnica | 90 | 12 | 24 | 24 | 8 | 22 | 90 |
| Híbrido Do · base aeróbica | 90 | 10 | 48 | 12 | 8 | 12 | 90 |

Desglosar trabajo y descanso en cada bloque; en carrera de intervalos los tramos de recuperación solo se cuentan en descansos (aunque se hagan en movimiento). Ejemplo aritmético no prescriptivo: tres esfuerzos de 30 s, dos pausas de 180 s y 1 min de transición reservan 8,5 min; la preparación ya está en su columna. No hay que consumir el margen, ni se impone el mismo tiempo a cada serie.

**Inicial global (3×60, Lu–Mi–Vi):** A = rodilla, empuje/tracción y tronco; B = bisagra, empuje/tracción y control unilateral compatible; C = rodilla, posterior/bisagra, empuje/tracción y tronco. Mantener margen de aprendizaje y dos oportunidades para las familias principales; si no cabe o no se recupera, indicar el faltante. No convertir dificultad en progreso.

**Híbrido (5×90, intermedio con competencia sintética separada por disciplina):** reservar Lu para fuerza de piernas y un bloque prioritario de potencia/explosividad al inicio solo si hay calidad; Ma combina torso y carrera fácil, Ju reserva carrera de calidad, Sá trabajo secundario y preparación de baja demanda de piernas, Do base aeróbica si la recuperación lo permite. Mi y Vi sin sesión prevista. Revisar la vecindad Sá–Do–Lu al repetir, redistribuir o reducir si compite con el bloque prioritario. La preparación de piernas puede ser frecuente sin saltos intensos diarios; carrera rápida no acredita reactividad, y movilidad no acredita potencia. La reactividad y pliometría específicas quedan reservadas como **necesidades no resueltas** en este ejemplo; el presupuesto es una envolvente de tiempo, no factibilidad deportiva demostrada.

| Brecha de auditoría | Estado y efecto |
|---|---|
| Recepción aislada sin vuelo | Abierta. No deducir control de recepción de generalidades sobre fuerza. |
| Pliometría inicial de baja amplitud, superficie y contactos definidos | Abierta. No introducir saltos ni contar contactos estimados sin protocolo. |
| Frenada horizontal pautada con zona de parada | Abierta. Bajar el ritmo en un intervalo no acredita este requisito. |
| Cambio de dirección o velocidad ante señal externa | Abierta. Una tarea conocida de antemano no acredita respuesta reactiva. |

El híbrido completo requiere fuerza, carrera, potencia, explosividad y reactividad. La pliometría es un método específico cuando corresponda y se acredite, no una obligación de saltos diarios. Una tarea puede contribuir a varios objetivos solo si cada contribución está acreditada; no suma dos veces tiempo/contactos. Si faltan componentes obligatorios, declarar alcance incompleto/no soportado, no «híbrido completo».

## Preparación para Running

| Contrato conceptual | Campos o decisiones futuras |
|---|---|
| Objetivo | Modalidad autónoma o combinada; 5 000, 10 000 o 20 000 m (20 km no es media maratón); completar distancia frente a tiempo objetivo como metas distintas. Horizonte configurable y 12 semanas como opción no validada para todos. |
| Capacidad inicial | Nivel propio de carrera, exposición reciente, distancia y duración sostenibles observadas, modo/terreno, recuperación y limitaciones. Si no se acredita la base, sin pronóstico ni programa específico. Nivel de fuerza no acredita capacidad de carrera. |
| Medición y progresión | Distancia en metros, duración en segundos con tiempo activo y pausas, ritmo derivado si hay distancia válida y comparable (s/km), RPE aeróbico y otros indicadores solo si están disponibles y validados. Separar fases de trabajo/recuperación, previsto/real, exterior/cinta. |
| Calendario multisemana | Reutilizar agenda, políticas y control de vigencia. Mantener, ampliar, redistribuir o posponer según tolerancia observada y coordinación con fuerza y otras disciplinas; sin regla fija del 10 %, sin programas 5/10/20 km y sin garantía de 12 semanas. |

## Aceptación y primer bloque programable propuesto

| ID | Criterio de aceptación para la fase posterior |
|---|---|
| PD-01 | Mismas entradas de nivel, agenda y entorno con fuerza, hipertrofia y Cuerpo griego cambian el papel y orden de al menos un bloque, no solo el nombre. |
| PD-02 | Cambiar el perfil elegido redistribuye un complemento sin modificar elegibilidad ni mínimos; una contribución indirecta no infla series o frecuencia. |
| PD-03 | Verificar dos exposiciones cuando sean compatibles o informar el faltante, y contar preparación, esfuerzo, recuperación, transiciones y margen sin duplicados. |
| PD-04 | RPE objetivo distinto del registrado, sin progresar con datos no comparables. Al exceder los minutos o la recuperación no recortar la calidad ni dar una viabilidad falsa. |
| PD-05 | Mantener abiertas las cuatro brechas y no declarar híbrido completo sin evidencia de cada componente obligatorio. Running representa distancia, base y horizonte sin generar programas o prometer fechas. |
| PD-06 | Una política o un contexto obsoletos, evidencia ausente, cobertura insuficiente o una factibilidad pendiente impiden ofrecer un plan. |

**Pendiente de ratificación:** rangos por objetivo, nivel y método; cómo validar aportes indirectos relevantes, señales de recuperación y umbrales de ajuste; mínimos y escenarios soportados para híbrido; aceptación de énfasis editables; y protocolos de medición y validación de Running. Las referencias no resuelven esas decisiones por sí solas.

**Primera implementación programable sugerida:** contratos TypeScript versionados y un validador puro de políticas y descriptores con fixtures sintéticos: unidades, clasificación de aportes, reglas de exposición y cómputo temporal sin duplicar, rechazos de políticas incompletas e integración descriptiva con la necesidad de C3.7. No programar sesiones, progresar cargas, integrar, conectar catálogo o activar ejercicios. Esperar ratificación.
