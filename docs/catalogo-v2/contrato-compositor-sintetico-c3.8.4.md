# EVORIX — C3.8.4 · Políticas experimentales y composición inicial

Erik aceptó [C3.8.3](./diseno-cuantitativo-prescripcion-c3.8.3.md) como hipótesis cuantitativa para validación con fixtures, no como autorización deportiva. Se admiten rangos altos para necesidades principales o complementarias si el contexto acredita el método. Los porcentajes, repeticiones y RPE son bandas de cribado, no extremos combinables.

| Dimensión | Regla |
|---|---|
| Hipótesis numérica | [Datos versionados](../../backend/src/services/sport-quantitative-bands.ts) con objetivo, método, nivel, fase, condiciones y referencias procedentes de C3.8.3. Guardan por separado las referencias de volumen semanal y la heurística de 48–72 h, que no certifica recuperación. |
| Ratificación sintética | El compositor exige esquema y versión previstos, referencia de ratificación, estado exclusivamente sintético y una política de prescripción en borrador. La recuperación entra como no evaluada. El estado declarado no autentica la procedencia. |
| Tupla de dosis | Una oferta presenta junta la dosis específica para la identidad, configuración, necesidad y contexto del fixture, con referencia de combinación. Comprueba límites de la banda, pero no genera, cruza ni extrapola series, repeticiones, carga o RPE. Un % opcional es metadato de la combinación, no un cálculo de kg. |
| Validez estructural | C3.8.2 valida tanto la política como las sesiones tentativas y el resultado final. Controla unidades, tiempos de preparación/trabajo/pausas/transición/reserva, series físicas únicas y frecuencia por días exactos. |
| Autorización operativa | Incluso un resultado sintético indica que no está autorizado ni destinado a persistirse como plan. No existe una ruta de escritura o activación. Los kg de los fixtures no son recomendaciones. |

El [compositor histórico, conservado como fixture desde C.4](../../backend/tests/fixtures/sport-microcycle-laboratory.fixture.ts) toma la instantánea, su versión actual, tiempo explícito, calendario, política cuantitativa y ofertas sintéticas. Reutiliza C3.7 para elegibilidad, exclusiones, cobertura, ordenación y continuidad. No admite una cobertura estructural insuficiente ni un escenario suministrado que ya se sabe inviable. Los candidatos necesitan además una oferta disponible y una combinación válida para su necesidad; no se rescatan candidatos descartados.

Se colocan primero las exposiciones obligatorias en orden de política, por rango de C3.7, disponibilidad y dispersión semanal. Una misma configuración puede repetirse en días distintos, pero no se duplica como dos exposiciones en el mismo día. El intento prueba los minutos completos y mantiene pausas. Si no coloca todas las exposiciones obligatorias, devuelve diagnóstico sin borrador. Es una búsqueda voraz inicial, no exhaustiva: un diagnóstico de colocación no demuestra que ningún otro orden sea viable.

Los complementos ocupan un **cupo fijo de series**, no uno añadido por el perfil. El énfasis reordena las necesidades complementarias sin cambiar el rango de candidatos dentro de una necesidad. Si el cupo no cabe, se deja sin usar. Se conservan las regiones exactas de los aportes; el resultado señala carencias de frecuencia del validador y regiones de énfasis sin trabajo directo, sin inferir que un hombro genérico cubra deltoides posteriores. Dos exposiciones comparables solo permitirían revisar una futura progresión; este bloque no la calcula.

La superserie se forma solo entre bloques adyacentes de volumen y con evidencia para la **pareja ordenada, contexto y configuraciones exactas** de la instantánea. Requiere rondas compatibles, transición explícita y una pausa de ronda no inferior a la de ninguno de los componentes; si no coincide conserva series rectas. C3.8.2 contabiliza las series físicas y el tiempo del resultado. Un par compatible en código sigue siendo sintético, no evidencia clínica ni deportiva.

## Ejemplos generados por las pruebas

Intermedio, misma agenda Lu–Ma–Ju–Sá y tope de 3600 s por sesión. Nombres abreviados de necesidades sintéticas. Los intervalos de las ofertas de estos ejemplos son fuerza 3×4–6, volumen 2×8–12, alto rango 2×15–20 y función 2×40 s. No son consignas para entrenamiento real.

| Objetivo / énfasis | Lunes y jueves | Martes y sábado | Series semana | Total por día, Lu/Ma/Ju/Sá (s) |
|---|---|---|---:|---|
| Fuerza | Empuje fuerza + deltoides anteriores | Bisagra fuerza | 16 | 1665/1395/1665/1395 |
| Hipertrofia | Empuje volumen + deltoides anteriores | Bisagra volumen | 12 | 1400/1130/1400/1130 |
| Cuerpo griego / masculino | Empuje fuerza + bisagra volumen + control | Bisagra fuerza + empuje volumen + deltoides anteriores | 28 | 1855/1895/1855/1895 |
| Cuerpo griego / femenino | Empuje fuerza + bisagra volumen + control | Bisagra fuerza + empuje volumen + glúteos | 28 | 1855/1855/1855/1855 |
| Cuerpo griego / personalizado | Empuje fuerza + bisagra volumen + control | Bisagra fuerza + empuje volumen + espalda alta | 28 | 1855/1855/1855/1855 |

Los tres énfasis usan cuatro series complementarias y no aumentan el volumen semanal de 28. No son réplicas de los cuatro microciclos documentales de C3.8.3 ni ejemplos de cobertura global de todas las regiones. Las variantes de prueba muestran salidas diferentes cuando cambian disponibilidad, exclusión, calendario o referencia comparable. Tiempo suficiente no acredita recuperación ni factibilidad deportiva.

Híbrido conserva fuerza, carrera, potencia, explosividad y reactividad y sus cuatro brechas abiertas. Running mantiene 5/10/20 km y horizonte configurable en C3.8.2. Ambos se rechazan explícitamente en este compositor inicial; no se sustituyen por fuerza o hipertrofia y no se generan programas.

## Evolución C3.12.1 — completitud del laboratorio

El compositor mantiene la búsqueda con retroceso acotado de C3.8.5,
sin nueva asignación semanal ni traslado de ventanas regionales al
dominio. Sigue materializando una necesidad por colocación. El
contrato admite trabajo compartido entre necesidades en el validador;
la selección conjunta de esos casos no se implementa en este bloque.

En esquema 2 cada necesidad obligatoria del orquestador debe aparecer
como criterio obligatorio. El compositor une asignación, borrador e
informe por ID de ocurrencia y exige completitud al validar la semana
final. `INCOMPLETE_DRAFT` devuelve diagnóstico y avisos, no el borrador
ni su asignación consumible. No afirma que no exista otra solución.
El límite de búsqueda conserva su diagnóstico específico previo.

El informe de catálogo C3.10.4–C3.11.3 muestra los avisos de ambas
capas y las preferencias pendientes. Mantiene 44/56/67/67/63 series
físicas y los tiempos de referencia. Los perfiles masculino y
femenino de cuerpo griego añaden cuatro series frente al neutro con
el mismo consumo del cupo complementario. La redistribución pura de
los ejemplos sintéticos originales de este documento es otro caso;
no se atribuye al informe de catálogo.

**C3.12.2.** La [resolución de políticas y candidatos](./contrato-resolucion-politicas-y-candidatos-c3.12.2.md)
prepara demanda y ofertas trazables antes de asignar sesiones. Comparte
el cribado de tuplas experimentales con el compositor, sin cambiar su
búsqueda ni conectar la política nueva a las ventanas de C3.11.
