# EVORIX — C.1 · Diseño de asignación semanal dinámica V2

**Estado:** arquitectura y mínimo deportivo ratificados en C.1.1; aplicación detallada a C.2 propuesta y no implementada. C3.12.2 fue aceptado técnicamente por Erik y consta en `7f95f375ec082ea22da44b7dbd3b0638dc45cd6d`. La referencia aceptada es 640/640 pruebas ordinarias, 288 configuraciones y 576 resoluciones. No se acredita factibilidad real ni se activa V2.

## 1. Auditoría y punto de partida

| Componente actual | Reutilizar | Límite o cambio necesario |
|---|---|---|
| [Resolución de políticas](../../backend/src/services/sport-policy-resolution.domain.ts) y [contrato C3.12.2](./contrato-resolucion-politicas-y-candidatos-c3.12.2.md) | Necesidades, objetivos, niveles, fases, perfiles, criterios versionados, 3–6 sesiones exactas y techo de 60/90 min. | La política describe demanda y bandas, no una dosis semanal completa ni una agenda. C.1 no cambia sus mínimos. |
| [Preparación de candidatos](../../backend/src/services/sport-candidate-preparation.domain.ts), [orquestador](../../backend/src/services/sport-planning-evaluation.domain.ts), [elegibilidad](../../backend/src/services/exercise-eligibility.domain.ts) y [selector](../../backend/src/services/exercise-selection.domain.ts) | Identidad, configuración y contexto exactos; vetos, vigencia, adecuación, continuidad y ofertas por relación. | Tener una oferta por necesidad no prueba que las ofertas puedan coexistir. Las proyecciones regionales son documentales; no acreditan aportes ni recuperación. Una selección incompleta no demuestra ausencia definitiva de opciones. |
| [Prescripción](../../backend/src/services/sport-prescription.types.ts), [validador](../../backend/src/services/sport-prescription-validation.domain.ts) y [completitud](../../backend/src/services/sport-prescription-completeness.domain.ts) | Ocurrencia con varias necesidades, ID único por serie, canales regionales, frecuencia por día, contabilidad de tiempo y mínimos frente a preferencias. Usar el esquema 2 para C. | El validador comprueba el borrador suministrado, no busca alternativas ni verifica por sí solo vigencia de las ofertas o recuperación real. Compartir su cálculo de tiempos y aportes con la búsqueda si hace falta extraerlo; no crear un segundo cálculo normativo. |
| [Bandas](../../backend/src/services/sport-quantitative-bands.ts) y [cribado de dosis](../../backend/src/services/sport-experimental-dose.domain.ts) | Tuplas experimentales completas por contexto, método, nivel y fase. | No inferir kilos, fabricar combinaciones ni añadir series para ocupar huecos. |
| [Compositor histórico (fixture desde C.4)](../../backend/tests/fixtures/sport-microcycle-laboratory.fixture.ts) | Patrones de retroceso, materialización de bloques, comprobación de tiempo y diagnóstico de límite de búsqueda. | Explora ventanas indicadas por oferta, ordena por distancia circular y cantidad de bloques, coloca complementos de forma voraz y evalúa completitud al final. No generalizar copiando esta segunda ruta; evolucionar el punto de composición V2 y conservar el laboratorio histórico como caracterización, no como oráculo de reparto. |
| [Factibilidad de ciclo](../../backend/src/services/cycle-feasibility.domain.ts) | Distinción entre controles cumplidos, incumplidos y desconocidos. | Evalúa un escenario fijo, con controles suministrados en parte por el fixture. No prueba inviabilidad del espacio de búsqueda. Reutilizar el diagnóstico pertinente sin replicar la validación de calendario ni dar por confirmados sus hechos. |

**Discrepancia verificada.** C3.12.2 declara los dos días como **preferencia sintética** para doce regiones musculares y tronco funcional; abductores quedan pendientes. Por tanto, su completitud puede ser positiva con una sola exposición. En C.1.1 Erik ratificó el mínimo de **dos estímulos semanales por grupo muscular aplicable**. Una solución futura no puede aprobarlo por puntuación, sin datos ni mediante una excepción automática. El código vigente no cambia aquí: C.2 deberá materializar la regla como criterio obligatorio de grupo en una política versionada, no reinterpretar globalmente las preferencias regionales existentes.

## 2. Arquitectura y contratos propuestos

**Flujo:** política resuelta + alternativas preparadas + contexto temporal y de recuperación → normalizar problema y comprobar vigencia → buscar y puntuar → materializar un borrador de esquema 2 → validar → diagnóstico no operativo. La fuente de datos suministra hechos y revisiones; el dominio no lee el calendario externo, la base de datos, el reloj ni el catálogo original. La coordinación reúne resultados; no repite elegibilidad, ranking, contabilidad ni prescripción. No crear capas para compatibilidad con V1.

| Contrato propuesto | Datos y reglas |
|---|---|
| `WeeklyAssignmentInput` | `ResolvedSportPolicy`, resultado contextual de preparación, agenda normalizada, evaluación de recuperación con procedencia, opciones de dosis completas y alcance/budget de búsqueda. El número de sesiones y el techo de duración se leen de la política, no de parámetros duplicados. Desconocido no equivale a lista vacía. |
| `AvailabilityWindow` | ID, día local de la semana y capacidad en segundos; intervalo real cuando existan datos horarios, equipo disponible y revisión asociada. Normalizar con zona y anclaje explícitos fuera del buscador. Se elige a lo sumo una ventana por día y exactamente 3–6 sesiones no vacías; las ventanas alternativas de un día no son sesiones adicionales. El límite efectivo es el menor entre la ventana y el techo de política. Si se desconoce el intervalo, no inventar horas para certificar separaciones. |
| `AssignmentAlternative` | Clave estable de oferta, identidad/configuración versionadas, dosis completa, relaciones de necesidad y estímulo justificadas, proyección muscular acreditada por canal, procedencia y compatibilidad temporal/equipo. En C.2 usar solo ofertas finitas declaradas; cuando no existe evidencia de un aporte se distingue de un aporte confirmado nulo. |
| `WeeklyDoseEnvelope` | Inventario sintético finito y cerrado, con ocurrencias de dosis indivisible, unidades por método y totales derivados. Independiente del número de sesiones; ver el fixture propuesto en C.1.1. C3.12.2 no suministra ese total. |
| `RecoveryAssessment` | Hechos y reglas versionados, exigencias por patrón/región o modalidad, procedencia, restricciones explícitas y estado conocido o desconocido. Registrar último esfuerzo relevante de la semana anterior y, cuando se conozca, primera carga de la siguiente. Distinguir estimación de fatiga de un veto; no sumar como equivalentes RPE, minutos, series, distancia o impactos. |
| `AssignmentTrace` | Versiones de política, contexto y modelo, ventanas y ofertas elegidas, ocurrencias, criterios satisfechos y brechas, desglose de tiempo, razones de poda y métricas de búsqueda. IDs derivados de claves canónicas, no de la posición accidental del array, azar o reloj. Separar hechos de puntuaciones. |
| `WeeklyAssignmentResult` | Unión discriminada: `FEASIBLE`, `PROVEN_INFEASIBLE`, `INSUFFICIENT_CONTEXT`, `SEARCH_INCONCLUSIVE`; `INVALID_INPUT` para contrato inconsistente o petición fuera de alcance. Solo `FEASIBLE` entrega borrador sintético validado. Todos los resultados: `operationallyAuthorized: false`, `persistableAsPlan: false`. |

Una ocurrencia puede cubrir varias necesidades si la **misma tupla completa** y sus relaciones exactas son compatibles, vigentes y justificadas en el contexto de la colocación. Agrupar ofertas por identidad no acredita esa coexistencia. Usar una ocurrencia y sus series únicas; el tiempo y la recuperación se calculan sobre el trabajo físico, no una vez por necesidad. La exposición muscular se agrega por región y día; solo el secundario acreditado por la regla aplicable puede completar frecuencia y nunca se convierte automáticamente en volumen directo. La técnica y la función se contabilizan aparte.

## 3. Restricciones, preferencias y puntuación

| Clase | Ejemplos y tratamiento |
|---|---|
| Obligatoria | Vigencia, exclusiones, elegibilidad y competencia acreditada; objetivo y método admitidos; agenda/equipo confirmados; dosis y descansos íntegros; sesiones exactas, techo efectivo, mínimos y vetos de recuperación explícitos. Una alternativa no puede ganar por puntuación si incumple uno. |
| Preferencia deportiva | Segunda exposición allí donde sea preferente; énfasis del perfil, complementariedad de fuerza y volumen, continuidad comparable y dispersión razonable de carga. El énfasis edita prioridades, no elegibilidad. Redistribuir primero dentro del trabajo disponible y preservar cobertura base; no añadir series automáticamente. |
| Optimización | Solo después de comprobar mínimos y vetos, aplicar el vector lexicográfico propuesto en C.1.1. No puntuar por llenar minutos ni premiar fatiga desconocida. |
| Desempate | Comparar claves canónicas de ventana, candidato versionado, tupla y posición de bloque; preservar el orden semántico de énfasis, no el orden accidental de candidatos. El ranking contextual ordena alternativas admisibles para una necesidad; no sustituye la evaluación de la semana. |

**Reglas deportivas a preservar:** niveles principiante/intermedio/experto y fases determinan las bandas y métodos disponibles, no autorizan por sí mismos una técnica más exigente. Fuerza prioriza práctica y referencias adecuadas; hipertrofia conserva el estímulo de volumen; cuerpo griego combina fuerza, volumen y función. Los presets masculino y femenino son editables, con énfasis de torso/hombros o glúteos/piernas cuando corresponda; neutro no añade preferencia y personalizado explicita su orden. Mantener el trabajo base con cualquier perfil. Repetir un ejercicio puede ser apropiado por continuidad; buscar complementariedad no obliga a cambiar de ejercicio.

**Recuperación y precedencia:** comprobar la interacción por carga, patrón, región, impacto y calidad, incluidos secundarios relevantes y el borde entre semanas. Separar, si los hechos lo exigen, estímulos exigentes que interfieren aunque cumplan sus propios mínimos. La referencia de 48–72 h del diseño anterior es una heurística, no un veto universal ni una garantía. Para modalidades futuras, representar precedencias dentro de ventana, impacto y recuperación por disciplina: tras la preparación, colocar el trabajo explosivo prioritario antes de la fuerza fatigante si comparten sesión y son compatibles; separarlos si la calidad no se puede sostener. No hacer de ese orden una regla universal ajena al objetivo. Carrera, híbrido, potencia y pliometría se mantienen fuera de activación. Superseries futuras son una alternativa explícita con evidencia del par y su orden, pausas, transiciones, material y conservación de calidad; no se usan como descuento fijo de tiempo ni para rescatar una agenda inviable.

## 4. Alternativas de búsqueda y recomendación

| Alternativa | A favor | Límite y uso |
|---|---|---|
| Voraz determinista | Barato, explicable, útil para ordenar o encontrar rápido una solución inicial. | Puede ocupar la única ventana de una necesidad más restringida. Si falla no demuestra inviabilidad. |
| Haz de anchura fija o mejora local | Explora varias semanas plausibles con coste controlado. | Descarta ramas de forma heurística; no permite certificar inviabilidad. Posponer hasta medir necesidad. |
| Retroceso determinista acotado con propagación y poda | Reutiliza el conocimiento del compositor; representa decisiones de ventana y dosis y puede distinguir agotamiento real de corte. | Espacio combinatorio; exige límites y pruebas de podas. **Recomendado** para el primer alcance finito. |
| Solver CSP/CP-SAT externo | Modelo declarativo y posible prueba de inviabilidad para modelos mayores. | Dependencia y complejidad de empaquetado, depuración y reproducibilidad. Evaluarlo solo si los datos de C.2/C.3 justifican la sustitución; no añadirlo ahora. |

**Recorrido propuesto:**

1. Normalizar alternativas y ventanas; verificar instantánea, alcance, evidencia y unidades. Separar incompatibilidades confirmadas de datos faltantes. Preparar alternativas por necesidad y ventana, sin recortar el dominio silenciosamente.
2. Detectar contradicciones baratas: menos **días confirmados** que sesiones solicitadas cuando la disponibilidad es completa; ningún candidato conocido capaz de cubrir un mínimo con un inventario cerrado; una dosis obligatoria y todas sus alternativas exceden sus techos efectivos. Considerar ofertas compartidas antes de acotar recursos o crédito.
3. Buscar primero la obligación con menos alternativas restantes; desempatar con prioridad de política y clave estable. Ordenar alternativas y días por adecuación, interferencia y capacidad. Mantener estado reversible por sesión/semana. Podar solo con una contradicción o una cota conservadora, por ejemplo cuando el máximo alcanzable de días cualificados es inferior al mínimo. No podar a partir de una estimación parcial de tiempo si una alternativa o reordenación válida podría reducirla.
4. Evaluar completitud semanal en cada solución candidata, no solo colocación de necesidades. Comparar planes factibles por el vector explícito. Usar un presupuesto determinista de nodos/alternativas; medir tiempos aparte, sin prometer un óptimo. Si ya hay una solución validada y se alcanza el límite, devolverla indicando que la optimización no terminó. Sin solución validada, devolver un diagnóstico, no un plan parcial.
5. Materializar y validar con el único cálculo de preparación, trabajo, descansos, transiciones, reserva y aportes. Una discrepancia entre la búsqueda y la validación final es un error de coherencia del modelo, no una prueba de inviabilidad. Conservar causas por ventana, criterio y alternativa.

## 5. Factibilidad y diagnóstico

| Resultado | Evidencia necesaria | Ejemplo |
|---|---|---|
| `FEASIBLE` | Un testigo completo cumple las restricciones modeladas con evidencia suficiente para las decisiones que lo componen. Incluir preferencias incumplidas y si terminó la optimización. | Cuatro ventanas confirmadas contienen todas las dosis, acreditan los mínimos y respetan las restricciones de recuperación suministradas. Sigue siendo sintético, no una autorización. |
| `PROVEN_INFEASIBLE` | Contradicción verificable independiente de datos desconocidos o exploración exhaustiva de un espacio finito, cerrado, versionado y con podas válidas. Identificar alcance y causa. | Se solicitan seis sesiones y la agenda completa confirma solo cinco días distintos; dos ventanas el viernes no solucionan el conflicto. |
| `INSUFFICIENT_CONTEXT` | Un dato requerido falta, ha caducado o no se acredita para las alternativas de las que depende una conclusión. Señalar dato y alcance. | Se conocen los días, pero no la hora o restricción necesaria para decidir si dos cargas exigentes son compatibles; o hay una candidatura documental sin evidencia contextual. |
| `SEARCH_INCONCLUSIVE` | Hay alternativas sin explorar por presupuesto, corte, truncamiento o recurso agotado, y no hay testigo validado ni contradicción suficiente. | Se agota el presupuesto después de descartar las primeras asignaciones; queda una rama posible. Si además faltan datos, conservar ambos bloqueos en el diagnóstico. |

Si una rama conocida demuestra factibilidad, la incertidumbre de alternativas no elegidas no bloquea el testigo; puede limitar la afirmación de optimalidad. Si hay una contradicción concluyente independiente, un dato faltante no impide comunicarla. De lo contrario, declarar los bloqueos: agotamiento de búsqueda cuando el modelo aún no fue explorado; insuficiencia contextual cuando la exploración no puede cerrar la conclusión por falta de hechos. No presentar ausencia de ofertas preparadas como prueba global: primero distinguir veto completo, falta de evidencia, ranking pendiente, falta de dosis y universo truncado. La no factibilidad de un escenario fijo solo descarta ese escenario.

## 6. Ejemplos abstractos y conflictos

Se redistribuyen los mismos ocho bloques indivisibles: U1/U2 (dos estímulos de torso), L1/L2 (dos de tren inferior), G1/G2 (complementos regionales) y F1/F2 (función). Los índices identifican bloques, no dosis. Cada fila es una **asignación hipotética** para una disponibilidad distinta; no impone agendas ni acredita recuperación, aportes o tiempo para el usuario.

| Sesiones | Ejemplo de ventanas ocupadas |
|---|---|
| 3 | Lu: U1, L2, F1 · Mi: U2, G1 · Sá: L1, G2, F2 |
| 4 | Lu: U1, G1 · Ma: L1, F1 · Ju: U2, G2 · Sá: L2, F2 |
| 5 | Lu: U1, F1 · Ma: L1 · Ju: U2, G1 · Vi: F2 · Do: L2, G2 |
| 6 | Lu: U1 · Ma: L1 · Mi: F1, G1 · Ju: U2 · Vi: L2, F2 · Do: G2 |

El trabajo y la intensidad no cambian entre filas; el coste total puede cambiar por preparación y transiciones. El mismo conjunto podría caber en una ventana de 90 min y no en una de 60 min: una dosis de 61 min con su pausa real no cabe en 60 min, y una ventana de 90 min tampoco sirve si solo hay 55 min disponibles.

| Conflicto | Respuesta esperada |
|---|---|
| Recuperación insuficiente | Si L2 y G2 solapan exigencia bajo una restricción explícita, probar otra ventana o alternativa igualmente válida; comprobar el salto al lunes. Sin información necesaria, marcarlo como desconocido. No usar 48 h como certificado. |
| Disponibilidad temporal | Diferenciar día cerrado de agenda faltante y resolver entre horas alternativas sin contar dos sesiones en un día. Si solo constan cinco días posibles y se exigen seis, demostrar la contradicción dentro de esa agenda. |
| Solapamiento de estímulos | Si U1 cubre dos necesidades con la misma dosis acreditada, cuenta una vez. Si una relación precisa otra tupla incompatible, no asignar crédito compartido. Dos bloques el mismo día no simulan dos días regionales. |
| Preferencia regional | Si el énfasis de glúteos desplaza una obligación, conservar el mínimo; probar redistribución, y si no cabe dejar la preferencia pendiente. No sumar dosis por perfil. |
| Dosis incompatible con la ventana | Probar otra oferta completa admisible o ventana, o retirar un complemento. No reducir descansos obligatorios ni recortar una dosis por debajo del mínimo. |
| Nivel o falta de elegibles | No elevar dificultad ni sustituir identidad, configuración o técnica sin evidencia. Si no existen alternativas en un conjunto cerrado, explicar por qué; con datos faltantes, diagnosticar insuficiencia. |

## 7. Matriz de pruebas prevista (no ejecutada en C.1)

| Área | Criterio observable |
|---|---|
| Contrato e invariantes | 3, 4, 5 y 6 sesiones distintas y no vacías; 60/90 como techos; agenda variable y ventanas alternativas; trabajo físico y dosis invariantes al cambiar frecuencia con el mismo inventario; 288 configuraciones/576 resoluciones de política sin regresión. |
| Mínimos y preferencias | Dos días cualificados exigidos solo por política aplicable; preferencia ausente no invalida un mínimo satisfecho; canal funcional separado, secundarios acreditados y perfil sin incremento automático. |
| Trazabilidad y tiempo | Una tupla compatible acredita varias necesidades con un solo conjunto de series; tuplas incompatibles no comparten crédito; mismos tiempos en evaluación de búsqueda y validación final; descansos y transiciones reales. |
| Búsqueda y pruebas de inviabilidad | Caso donde voraz falla y retroceso encuentra solución; caso con solución pequeña comprobada por enumeración de referencia solo en pruebas; contradicción probada; límite sin testigo; límite con testigo no óptimo. |
| Datos y determinismo | Disponibilidad desconocida frente a vacía; recuperación faltante en el borde semanal; instantánea caducada; veto de material/evidencia/exclusión; permisos operativos siempre falsos; permutar entradas equivalentes no cambia borrador ni diagnóstico y no muta entradas. |
| Regresiones | Cinco referencias del laboratorio y sus conteos, sin imponer sus días al asignador. Validar que el catálogo y las exclusiones no cambian. Pruebas conceptuales de precedencia, impacto y pares exactos sin activar disciplinas ni métodos nuevos. |

## 8. Riesgos y decisiones pendientes

- **Alcance deportivo:** el mínimo de dos días por grupo aplicable está ratificado. Queda aprobar la tabla de grupos y el crédito de prueba propuestos en C.1.1; no deducir umbrales de entrenamiento real de ese fixture.
- **Presupuesto y cobertura del espacio:** usar como propuesta inicial el inventario sintético fijo de C.1.1. Antes de declarar una contradicción o agotamiento exhaustivo, identificar el alcance cerrado; no eliminar alternativas desconocidas como si fueran incompatibles.
- **Recuperación e interferencia:** acordar fuentes y vigencia, precedencias, fronteras entre semanas y distinción entre veto y coste. No adoptar una puntuación escalar universal ni umbrales de fatiga sin validación.
- **Rendimiento:** medir nodos, podas, coste y casos de corte con escenarios comparables de 3–6 días. El límite histórico de intentos no es un objetivo de rendimiento ni prueba de exhaustividad. No optimizar a costa de perder diagnósticos.
- **Transición:** conservar un único camino de asignación V2 al evolucionar el compositor; las regresiones antiguas son evidencia de comportamiento, no deuda de compatibilidad permanente. No retirar V1 ni cambiar persistencia en este diseño.

## 9. Subbloques recomendados, no autorizados

1. **C.2 — Contrato de asignación y primera búsqueda sintética.** Aplicar, previa autorización, la propuesta C.1.1: inventario fijo, disponibilidad, mínimos y vetos. Evolucionar la composición V2 con retroceso determinista, testigo validado, certificados simples y resultados diferenciados. Probar los casos básicos de 3–6 días y pureza.
2. **C.3 — Puntuación y conflictos.** Añadir preferencias, énfasis por redistribución, trabajo compartido acreditado y reglas sintéticas de interacción y borde semanal según ratificación. Validar límites y estabilidad de desempates. Medir antes de decidir podas adicionales u otra técnica.
3. **C.4 — Consolidación y revisión deportiva.** Comparar laboratorios y diagnósticos, revisar reglas y costes y retirar rutas V2 redundantes cuando ya no sean necesarias. Sin activaciones ni cambios operativos por defecto. Proponer aparte cualquier integración, migración o disciplina nueva.

## 10. C.1.1 — Aplicación propuesta del mínimo y complementariedad

| Alcance | Propuesta para una política versionada |
|---|---|
| Fuerza, hipertrofia y cuerpo griego, en los tres niveles | Base común de diez grupos: pecho; dorsales; espalda alta; hombros; flexores y extensores del codo por separado; cuádriceps; isquiosurales; glúteos; gemelos. No inferir cobertura de un patrón o un ejercicio. |
| Regiones y énfasis | Los tres haces del deltoides son subregiones de hombros, no tres mínimos adicionales por defecto. Abductores no adquieren mínimo propio sin definición de aplicabilidad. El perfil ordena preferencias, nunca crea ni elimina mínimos. |
| Tronco y otras modalidades | Los dos días funcionales de tronco siguen como preferencia diferenciada en la política actual; un mínimo funcional sería otro criterio explícito, no el mínimo muscular. No extender créditos a carrera, híbrido, potencia o pliometría en C.2. |

Un estímulo cuenta si una ocurrencia con trabajo efectivo e íntegro aporta al grupo con una relación explícita y vigente para su **dosis, identidad, configuración, contexto y canal**. Un directo acreditado cuenta en su grupo. Un secundario solo con regla expresa de crédito **para frecuencia**, sin convertirse en volumen directo ni recibir una fracción automática. El funcional cuenta únicamente en su canal y la preparación no acredita frecuencia. En C.2 se proponen directos declarados en el inventario; los secundarios no acreditan el mínimo salvo casos de prueba con regla explícita. No fijar una cantidad universal de series o intensidad: la unidad de prueba es la ocurrencia de dosis explícitamente acreditada.

Agregar por **grupo, canal y día local de la semana**. Dos subregiones de hombros o dos ocurrencias del grupo el mismo día dan un día, no dos. Una ocurrencia puede acreditar grupos distintos solo si cada aporte consta; no se duplica su trabajo físico. No deducir aportes del nombre, familia o coincidencia regional documental.

Ante un veto de seguridad, recuperación o disponibilidad, buscar otra oferta o ventana válida. Si una contradicción queda demostrada dentro de un modelo cerrado, informar `PROVEN_INFEASIBLE` con grupo, días logrables y restricción. Si faltan hechos decisivos, `INSUFFICIENT_CONTEXT`; si quedan ramas sin explorar al agotar el presupuesto, `SEARCH_INCONCLUSIVE`. Ninguno entrega un borrador incompleto ni rebaja el mínimo. Una nueva disponibilidad o una política aplicable distinta exige resolver de nuevo.

**La complementariedad se evalúa aparte.** Dos exposiciones de volumen pueden cumplir frecuencia sin implicar una exposición de fuerza. Fuerza conserva los estímulos principales de fuerza y admite volumen de apoyo según política; hipertrofia prioriza volumen y no añade fuerza obligatoria por defecto; cuerpo griego conserva sus estímulos obligatorios de fuerza, volumen y función. Cualquier requisito explícito de variedad se comprueba por separado. Nivel y fase gobiernan métodos y bandas; el perfil no cambia la mezcla obligatoria ni fuerza a alternar ejercicios.

## 11. C.1.1 — Inventario semanal finito para C.2

El sobre fija IDs, dosis y unidades físicas por método, y conserva aportes, intensidad objetivo y procedencia por separado. Las bandas validan ofertas: no son presupuesto ni indican cuántas veces repetir una dosis. El volumen directo y los secundarios se proyectan por grupo/canal y no se suman para calcular el total físico. La intensidad pertenece a la tupla. La agenda solo distribuye las ocurrencias; preparación y transiciones pueden cambiar el coste temporal. Las preferencias regionales no añaden trabajo. C.2 mueve ocurrencias completas del mismo inventario, sin sustituir sus dosis ni crear relleno.

**Fixture representativo propuesto** (cuerpo griego, etiquetas sintéticas, no prescripción ni acreditación anatómica). Cada ID aparece una sola vez, con una única tupla de prueba que contiene dos series de resistencia o dos unidades técnicas según la fila. Los aportes de la tabla son hechos ficticios explícitos. Las tuplas, sus segundos y las ventanas se declaran como datos del fixture y pasan por el cribado existente.

| IDs | Método sintético | Crédito explícito por ID |
|---|---|---|
| `U1`, `U2` | Fuerza, volumen respectivamente | Pecho, hombros y extensores del codo |
| `T1`, `T2` | Fuerza, volumen respectivamente | Dorsales, espalda alta y flexores del codo |
| `L1`, `L2` | Volumen | Cuádriceps y gemelos |
| `P1`, `P2` | Volumen | Isquiosurales y glúteos |
| `F1`, `F2` | Función | Tronco únicamente en su canal |

Total fijo: **10 ocurrencias, 16 series de resistencia y 4 unidades técnicas**. Comparar 3–6 días con los mismos IDs, dosis y aportes. Para el caso positivo, ofrecer agenda suficiente y pares en días distintos. Como negativos, usar cinco ocurrencias indivisibles para seis sesiones o forzar que las dos ofertas de un grupo solo puedan colocarse en el mismo día, incluso con varias ventanas. No repetir trabajo para salvar el caso ni proponer una dosis real.

## 12. C.1.1 — Recuperación y orden lexicográfico

- **Datos:** intervalo real, día local y zona si la regla depende del tiempo; última carga relevante anterior y primera posterior si se conoce; método, patrón, regiones, esfuerzo/impacto, tolerancia o limitación declarada, procedencia, versión y vigencia. Distinguir ausencia confirmada de carga de carga desconocida, también en el borde entre microciclos.
- **Veto obligatorio:** incompatibilidad explícita y vigente, condición de elegibilidad o restricción de recuperación aplicable. Evaluar también domingo→lunes; con una regla dependiente de la hora y solo días conocidos, el resultado es desconocido, no compatible. Una regla sintética puede expresar separación o incompatibilidad entre dos bloques concretos; no extrapolarla a un número universal de horas.
- **Preferencia:** dispersar cargas de alta exigencia o evitar concentraciones conocidas cuando varias soluciones ya son válidas. Si falta un hecho preferente, informar incertidumbre sin premiarla; comparar ese criterio solo sobre un conjunto común de datos conocidos. Un dato obligatorio desconocido que afecta al testigo impide acreditarlo.

**Orden propuesto.** Después de demostrar mínimos y vetos, minimizar sucesivamente:

1. Déficits de adecuación en los papeles prioritarios declarados.
2. Penalizaciones de concentración o interferencia residual **conocida**, sin relajar vetos.
3. Déficits de complementariedad preferente según objetivo, nivel y fase.
4. Déficits de énfasis regional en orden explícito de preferencia, sin variar el inventario ni dejar caer la base.
5. Pérdidas de continuidad comparable confirmada.
6. Coste logístico estimado de preparaciones y transiciones, sin puntuar minutos ocupados.
7. Clave canónica de la asignación para desempate técnico reproducible.

Cada componente registra unidades, criterio y razón; se compara solo cuando empatan los anteriores. No sumar RPE, tiempo, volumen y énfasis en un número. C.2 fija la comparación con datos sintéticos sin inventar señales de fatiga; los casos deportivos avanzados quedan para C.3.

## 13. C.1.1 — Aceptación propuesta de C.2

1. Una política versionada formula el mínimo por grupo aplicable sin cambiar el significado histórico de C3.12.2. Se prueban segundo día válido, duplicado en un día, subregiones del mismo grupo, secundario acreditado y no acreditado y función separada.
2. El fixture fijo conserva IDs, unidades, dosis e intensidad con 3–6 sesiones no vacías y dentro del techo efectivo. Con menos ocurrencias que sesiones no se fabrica relleno. La complementariedad se informa separada de frecuencia.
3. Un veto explícito, incluido uno entre semanas, nunca se supera con puntuación. Un dato obligatorio desconocido que afecta al testigo bloquea la acreditación, y uno preferente desconocido no da ventaja.
4. Cada estado tiene prueba propia: testigo completo, contradicción verificable, información insuficiente y presupuesto agotado con ramas pendientes; si ya hay testigo, el corte solo impide afirmar optimización completa. No se emiten borradores parciales.
5. El orden lexicográfico se comprueba con empates, prioridades en conflicto y permutaciones de entrada. Borrador, dosis y motivos coinciden para entradas equivalentes y no se mutan los hechos ni se duplican cálculos del validador.
6. Las regresiones de política y catálogo se mantienen; todos los resultados conservan `operationallyAuthorized: false` y `persistableAsPlan: false`. Ningún cambio operativo.
