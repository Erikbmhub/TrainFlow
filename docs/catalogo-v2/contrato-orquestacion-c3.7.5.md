# EVORIX — C3.7.5 · Orquestación de una instantánea

El [orquestador de dominio](../../backend/src/services/sport-planning-evaluation.domain.ts) coordina elegibilidad, cobertura, factibilidad, ordenación y vigencia. Solo se ha validado con instantáneas sintéticas controladas. No llama a HTTP, base de datos, catálogo real ni reloj del sistema. Conservar Cuerpo griego como objetivo diferenciado de la primera V2 operativa y la decisión de evolucionar hacia un único motor V2 sin mantener V1 por obligación histórica.

## Entrada y frontera de confianza futura

El paquete contiene un sello de contexto, política y revisiones con horizonte explícito; tres partes identificadas por la misma referencia de instantánea (política, hechos y escenario si existe); y una instantánea actual y un instante suministrados por quien evalúa. El orquestador comprueba el vínculo de las partes, el alcance de la política y la vigencia antes de derivar sus propios dictámenes. No recibe dictámenes externos como fuente de autoridad. Las aprobaciones y evidencias originales siguen pasando por la comprobación de alcance y vigencia de elegibilidad.

| Información | Responsabilidad futura del servidor |
|---|---|
| Contexto del deportista | Resolver identidad y propiedad antes de obtener su contexto. Validar y clasificar declaraciones como tales; una preferencia o dato declarado no acredita por sí solo competencia o seguridad. |
| Catálogo y configuraciones | Obtener la referencia exacta y sus revisiones de la fuente de catálogo autorizada. El cliente puede solicitar una opción, no afirmar su validez, equivalencia ni configuración acreditada. |
| Políticas y prioridad | Resolver la política deportiva aprobada para objetivo, nivel y contexto, incluidos requisitos, estímulos por necesidad, prioridades y comprobaciones exigidas. El cliente no elige las reglas ni atestigua el cumplimiento del escenario. |
| Evidencias y aprobaciones | Obtener de fuentes autorizadas las evidencias aplicables y su ámbito, procedencia, vigencia y revocaciones. La comparabilidad y los datos del escenario requieren acreditación propia. Retirar evidencia revocada del paquete y actualizar la revisión. |
| Exclusiones preventivas | Aplicar el conjunto vigente de exclusiones resuelto por el servidor, sin posibilidad de omisión mediante el cuerpo de una petición. |
| Versiones, referencia de instantánea y vigencias | Ensamblar datos de una misma vista coherente; emitir sus referencias y revisiones desde el servidor. Usar un instante fiable y acotar el horizonte a la próxima invalidación conocida. No aceptar del cliente el sello, las atestaciones ni el instante como prueba de confianza. |

Una referencia compartida no es una firma: si una fuente etiqueta mal un paquete o no incrementa su revisión, el comparador no puede descubrirlo por sí solo. Este bloque no implementa esa fuente ni verifica autenticidad.

## Evaluación y revalidación

1. Rechazar partes de otra instantánea o política fuera de alcance. Comprobar contexto, referencia, equipo, configuración, evidencias, exclusiones, catálogo, política y hora explícita. Los hechos candidatos duplicados para la misma referencia exacta dentro de una necesidad se rechazan, en lugar de mezclar sus pruebas.
2. Evaluar elegibilidad a partir de los hechos, usando el contexto, las exclusiones y la versión de política del paquete. A partir de esos dictámenes calcular cobertura y factibilidad del escenario; ordenar por necesidad con los mismos dictámenes y alcance, usando el estímulo indicado por la política de esa necesidad.
3. Emitir `DIAGNOSTIC_ONLY` cuando falte cobertura, factibilidad o un orden completo para alguna necesidad obligatoria, o si no se ha definido ninguna. `READY_FOR_PRESCRIPTION_REVIEW` exige cobertura suficiente, escenario sintético acreditado y orden completo en todas las obligatorias activas. No significa que exista una selección conjunta viable, un plan ni permiso para prescribir.
4. Usar **la vigencia del resultado global** para la revalidación. El horizonte de salida nunca excede el original y se acorta conservadoramente por los límites temporales futuros presentes en las evidencias evaluadas. El instante es explícito y el vencimiento excluyente. Comparar de nuevo con la vista actual inmediatamente antes de un futuro uso prescriptivo; si hay discrepancia, desechar todo el resultado y recalcular, no reetiquetar sus dictámenes.

Antes de persistir, una integración futura deberá impedir que una actualización concurrente del contexto, catálogo, política, evidencia o exclusiones se interponga entre esa comprobación y el uso del resultado. Deberá definir y probar un mecanismo de consistencia de escritura que la garantice. No existe aquí una transacción, protección frente a concurrencia real ni certificación de factibilidad deportiva.
