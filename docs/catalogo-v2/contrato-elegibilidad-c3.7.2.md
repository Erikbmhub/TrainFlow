# EVORIX — C3.7.2 · Ratificación condicionada de la elegibilidad V2

Este contrato sucede a la propuesta C3.7.1, conservada en el paquete externo sin modificar. Ratifica la arquitectura y fija las correcciones de este bloque. La [matriz versionada](./matriz-cobertura-y-aceptacion-c3.7.2.json) conserva las fuentes y los casos de fases posteriores. No es un contrato HTTP ni habilita ninguna referencia real.

## Decisión aprobada: evolución del motor

Según Erik, la alfa desplegada no tiene uso real por parte de usuarios. V2 podrá evolucionar o reemplazar V1 sin mantener dos motores de forma permanente. La compatibilidad histórica deportiva no es una obligación absoluta: se admiten futuras modificaciones justificadas de contratos, esquemas y modelos deportivos para mantener una arquitectura clara y escalable, preservando las funcionalidades útiles y la autenticación y seguridad ya auditadas. Reinicializar o eliminar datos requiere verificación y autorización expresas antes de ejecutar. Este bloque no cambia V1, los contratos públicos ni los datos; tampoco autoriza migraciones, despliegues o un retorno silencioso a V1 cuando un escenario V2 no está soportado.

## Entrada y frontera de confianza

El [evaluador puro](../../backend/src/services/exercise-eligibility.domain.ts) evalúa identidad y configuración con sus revisiones, necesidad concreta, contexto y política con su versión. La política entrega el conjunto completo de requisitos con claves estables y criterios observables definidos para esa versión; el contexto se identifica con una referencia opaca a una instantánea del deportista/sesión. Los cambios relevantes de variante, equipo, entorno, competencia o restricciones requieren una instantánea nueva y otra evaluación. La aprobación y la evidencia se vinculan al mismo alcance exacto, incluida la necesidad y la versión de política. La exclusión preventiva se aplica por identidad, con independencia de la versión.

El futuro adaptador debe resolver la política, la aprobación, el estado de exclusiones y la procedencia de la evidencia de fuentes de confianza. Ni las decisiones ni la clasificación de las fuentes se aceptarán del cliente. El evaluador no autentica, valida firmas ni accede a catálogos: decide únicamente sobre entradas de dominio ya preparadas. No se transmite PII, texto libre, vídeos, diagnósticos ni identificadores personales en los campos de salida; las referencias de evidencia son claves opacas sin datos personales.

| Clase | Fuentes que la política puede admitir por requisito | Qué no confirma |
|---|---|---|
| Declarable | Declaración explícita de una disponibilidad de bajo riesgo, accesorio o límite operativo. Una restricción declarada puede vetar la actividad. | Un vacío no significa «sin restricciones»; declarar equipo disponible no acredita estabilidad, montaje ni competencia. |
| Contextual | Comprobación del ajuste, soporte, superficie o entorno real; revisión de demanda de catálogo contextualizada; comprobación del contrato y método de captura nueva para la configuración. | Una comprobación de otro aparato, configuración o contexto no es transferible. Un registro V1 ambiguo no demuestra capacidad de captura nueva. |
| Competencia | Evaluación acreditada, observación documentada por quien esté autorizado según el criterio o registro supervisado verificable, clasificados como `accredited_assessment`. | Nivel, antigüedad, historial, familia, selección automática V1 y autodeclaración no certifican técnica. No se exige supervisión profesional indiscriminada. |

Cada requisito especifica obligatoriedad y fuentes admisibles; la política puede exigir caducidad. La competencia no se confirma por una fuente no acreditada aunque aparezca indebidamente en la lista. Cuando haya límites temporales se exige un instante explícito en milisegundos desde época Unix: `validFrom` es inclusivo y `expiresAt` exclusivo; no se consulta el reloj. Si hay evidencia admisible en ambos sentidos, el resultado del requisito es desconocido por contradicción. La evidencia vencida, de otra configuración o contexto, no admisible o sin vigencia demostrable no confirma ni contradice evidencia vigente admisible.

## Dictamen

| Situación | Resultado |
|---|---|
| Identidad excluida | `PREVENTIVE_EXCLUSION`, incluso si lo demás se confirma. |
| Aprobación ausente, fuera de alcance o revocada | `VALIDATION_MISSING_OR_OUT_OF_SCOPE` o `VALIDATION_REVOKED`. |
| Requisito obligatorio sin evidencia que lo confirme | `REQUIRED_UNKNOWN` con causa de ausencia, ninguna evidencia admisible o contradicción. |
| Requisito obligatorio con evidencia admisible incompatible | `REQUIRED_INCOMPATIBLE`. |
| Condición marcada no aplicable | Solo se acepta si la política justifica la excepción para esa necesidad y ese contexto; en otro caso, `NOT_APPLICABLE_UNJUSTIFIED`. No se considera confirmada. |
| Preferencia opcional desconocida | No bloquea. Si una regla convierte la preferencia en condición vinculante del contexto, debe declararla obligatoria para esa política. |

El resultado contiene dictamen, identidad, configuración, necesidad, política y motivos independientes. Se emiten primero las puertas de exclusión y aprobación, luego los motivos por clave de requisito y, aparte, las referencias deduplicadas y ordenadas de evidencia admisible examinada para los requisitos obligatorios (también las de un conflicto). No se incluyen los datos probatorios, ni el contexto privado. No hay puntuaciones, dosis, sustituciones, selección ni cambios persistidos.

## Registro de carga: EL-05

Se evalúa si **una nueva serie** puede registrar la unidad, base de peso/lateralidad y configuración exigidas. Si se demuestra que no puede, es incompatible; si no se acredita la capacidad, es desconocida. Los kg V1 sin base son un histórico independiente: ni confirman ni impiden el registro nuevo explícito. No se convierten, se reasignan ni se usan para comparaciones que requieran una base conocida. La comparación futura distinguirá peso por implemento o total, lectura de máquina, repeticiones por lado, fuente de tiempo/distancia y protocolo de contactos cuando sean pertinentes, sin equiparar métricas ni alterar el RPE.

## Fases posteriores: cobertura y políticas deportivas

- **Cobertura estructural**: demostrar qué necesidades cuentan con referencias elegibles y aportes acreditados. **Factibilidad del ciclo**: comprobar que las necesidades y controles de planificación pueden cumplirse conjuntamente con el calendario, el tiempo, las restricciones y la recuperación. Si faltan hechos solicitables se distingue contexto incompleto de contexto no soportado o inviable. Un diagnóstico parcial no genera un plan completo.
- **Híbrido completo**: necesita fuerza, carrera en el entorno acordado, potencia, explosividad y reactividad a escala del ciclo. No requiere impacto diario, ni introducir saltos o exigencia técnica por defecto. No convertir bici en carrera ni cinta en carrera exterior. Si falta un componente, declarar alcance parcial o no soportado; no presentar el resultado como híbrido completo. Las cuatro brechas de pliometría y reactividad no quedan resueltas.
- **Cuerpo griego**: requisito de la primera implementación operativa, como política del motor común. Diferenciar distribución de fuerza, hipertrofia, equilibrio muscular y trabajo funcional; preservar mínimo de dos estímulos musculares semanales cuando sea viable, énfasis individualizado, complementariedad y progresión. Revisar aportes directos e indirectos, recuperación y carencias sin cuotas de aislamiento ni promesas estéticas. La auditoría de equilibrio muscular es una comprobación de planificación, no una necesidad que se cubra seleccionando un ejercicio.

Los 12 escenarios de planificación de la matriz siguen siendo especificaciones, no escenarios operativos certificados. CO, PO y RE quedan pendientes; RE-01 y RE-02 verifican que este bloque no altera V1, no obligan a mantenerlo indefinidamente. Antes de integrar un motor futuro deben verificarse procedencia de la evidencia, aptitud del registro y vigencia del contexto antes de prescribir, así como la conservación de las funciones útiles y la frontera de autenticación auditada.
