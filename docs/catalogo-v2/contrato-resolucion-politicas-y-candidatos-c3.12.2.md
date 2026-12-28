# EVORIX — C3.12.2 · Políticas deportivas y candidatos sintéticos

Bloque B de la generalización de V2. No compone sesiones, acredita
recuperación ni concede autorización. Base técnica: C3.12.1.

## Demanda antes del catálogo

El [resolutor](../../backend/src/services/sport-policy-resolution.domain.ts)
recibe objetivo, nivel, fase, sesiones, duración, perfil y contextuales
solicitados con la [matriz C3.7.2](./matriz-cobertura-y-aceptacion-c3.7.2.json).
Compone 3 objetivos × 3 niveles × 4 frecuencias × 2 duraciones × 4 perfiles:
288 configuraciones. Entrada y habitual producen 576 resoluciones sin
duplicar configuraciones. Se admiten 3, 4, 5 y 6 sesiones en todos los
niveles. Cambiar solo esa frecuencia afecta al recuento exacto exigido,
sin aumentar volumen o intensidad ni fijar la asignación semanal.
El catálogo no interviene en la construcción de mínimos.

| Objetivo | Necesidades obligatorias y estímulo principal sintético |
|---|---|
| Fuerza | Empuje, tracción, rodilla y bisagra en fuerza. |
| Hipertrofia | Empuje, tracción, rodilla y posterior en volumen; bisagra es contextual. |
| Cuerpo griego | Empuje y tracción en fuerza; rodilla y posterior en volumen; tronco funcional. Los estímulos alternativos de los patrones se conservan como preferencias. |

La clasificación documental es compartida con la revisión por nivel y
objetivo. El estímulo asignado a cada necesidad es una hipótesis de
C3.12.2, no una dosis, una jerarquía universal ni una agenda. Se conservan
complementos y necesidades contextuales; una contextual admitida es
obligatoria si se solicita. Carrera exterior y aeróbico reservado se
diagnostican si se solicitan aquí; no se sustituyen por fuerza o técnica.

La prescripción de esquema 2 exige las necesidades obligatorias, el
número exacto de sesiones no vacías y el techo de 3600/5400 segundos.
Los dos días de exposición son preferencias sintéticas para las 13 regiones
de referencia, con tronco funcional y abductores pendientes de
aplicabilidad; ninguna región ni cruce región-estímulo genera otra
necesidad obligatoria. No se declaran recuperación ni mínimos universales
de volumen. Las bandas admitidas dependen del objetivo, nivel, fase y
estímulo; no se deducen kilos ni se combinan extremos para fabricar dosis.

Masculino y femenino reutilizan preferencias editables; neutro conserva
su etiqueta de producto y se representa como énfasis vacío. Personalizado
requiere una lista explícita, que puede estar vacía. La estrategia
`REDISTRIBUTE_FIRST` es un dato para la asignación posterior: no modifica
series, mínimos, elegibilidad, competencia ni seguridad. El identificador
de política contextual depende de objetivo, nivel y fase, no del perfil.

## Preparación contextual

El [preparador](../../backend/src/services/sport-candidate-preparation.domain.ts)
cruza el registro documental y los vínculos por objetivo con hechos
ligados a una instantánea sintética. Exige identidad con versión
declarada en el contexto, configuración documental exacta,
disponibilidad de equipo y coincidencia de necesidad, estímulo, política
y contexto. Las exclusiones del registro y de la instantánea no se
convierten en alternativas.

1. **Documental:** una propuesta aporta configuración y verificaciones
   requeridas; sus proyecciones regionales son indicios, no créditos
   musculares acreditados.
2. **Elegibilidad:** el orquestador existente aplica aprobación
   sintética, evidencias en alcance, vetos y vigencia. Se conservan las
   referencias admitidas y los motivos de rechazo. Ver
   [orquestación](./contrato-orquestacion-c3.7.5.md).
3. **Adecuación:** el selector existente ordena las relaciones
   elegibles; no se fabrica una prioridad por nombre, región, familia
   o orden de entrada.
4. **Oferta:** familia contextual con procedencia y dosis completa
   suministrada para esa relación. El cribado, compartido con el
   compositor, valida método, versión de hipótesis y tupla. No calcula
   una dosis sustitutiva ni convierte cargas entre variantes.
5. **Agrupación:** una opción agrupa relaciones independientes de una
   misma identidad/configuración versionada. Cada relación conserva
   su necesidad, estímulo, métodos, adecuación, evidencias y dosis. La
   agrupación no certifica que cualquier par de dosis sea compatible
   ni crea series. La atribución de varias necesidades a un mismo
   trabajo se valida con el contrato C3.12.1.

`CANDIDATES_PREPARED` significa que hay al menos una oferta sintética
por necesidad obligatoria, no que exista una semana factible.
`CANDIDATES_DIAGNOSTIC_ONLY` expone brechas de catálogo, equipo, evidencia,
adecuación o dosis; un contexto vencido o incoherente no prepara ofertas.
Todos los resultados mantienen `operationallyAuthorized: false` y
`persistableAsPlan: false`. No se añade backtracking, calendario
regional, prescripción operativa, Running, híbrido ni progresión.

## Referencia histórica

El fixture de C3.11 se conserva como caracterización explícita; sus
ventanas y expansiones regionales no alimentan la resolución B. Usa el
constructor común del registro con datos de prueba. Los cinco escenarios
mantienen las series 44/56/67/67/63, sus tiempos y avisos. Las cuatro
series adicionales de masculino y femenino frente al neutro pertenecen solo a
ese experimento histórico, no a la política de C3.12.2.

La integración futura con agenda y búsqueda se especifica como propuesta
en el [diseño C.1](./diseno-asignacion-semanal-v2-c1.md). No cambia
los criterios vigentes de la política C3.12.2.

C.1.1 ratifica dos estímulos en días distintos por grupo muscular
aplicable como mínimo deportivo para la evolución de V2. La preferencia
regional descrita aquí sigue siendo el comportamiento implementado y no
satisface por sí sola el nuevo mínimo. La clasificación obligatoria
por grupo y canal se propone para C.2, no se activa en C.1.1.
