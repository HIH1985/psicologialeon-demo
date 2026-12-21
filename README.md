# PsicologíaLeón · Gestión del centro (demo)

Aplicación de gestión para el centro, **controlada por voz**: agenda, pacientes, historia clínica y facturación.
Se abre en el navegador, sin instalar nada.

> **Es una demostración.** El equipo y los datos del centro son reales; los **pacientes, citas y facturas son ficticios**.
> Todo lo que hagas se guarda solo en tu navegador y puedes volver al principio con «Reiniciar datos de ejemplo» (al pie de la página).

## Cómo probarla

1. Abre el enlace de la demo en **Chrome o Edge** (ordenador o móvil Android).
2. **Entra con tu usuario y contraseña** (te los facilita el centro): `secretaria`, `anamaria`, `esther`, `maria`, `raquel` o `sara`.
   Deja marcada la casilla **«Mantener la sesión iniciada en este dispositivo»** y no tendrás que volver a escribirla durante 30 días (salvo que pulses **Salir**). El navegador también ofrecerá **guardar la contraseña**. En ordenadores compartidos, desmárcala.
   Cada persona entra directamente en su perfil; para cambiar de persona, pulsa **Salir** arriba a la derecha.
3. Pulsa el **micrófono** (abajo a la derecha) o **Ctrl+M**, habla con naturalidad y calla un segundo.
   La primera vez el navegador te pedirá permiso para usar el micrófono.
4. Aparece una **tarjeta con lo que ha entendido**. Nada se guarda hasta que pulsas **Confirmar** (o Intro).

En la pestaña **Ayuda** tienes todas las frases de ejemplo: haz clic en cualquiera para lanzarla sin hablar.

## Qué se puede hacer por voz

| Tarea | Ejemplo |
|---|---|
| Dar una cita | «Nueva cita con Laura Martínez mañana a las 17:00 en el Despacho 2» |
| Cita sin hora: propone huecos | «Nueva cita con Carlos el viernes» |
| Mover una cita | «Mueve la cita de Andrés del jueves al viernes a las 18» |
| Cancelar / confirmar / no asistió | «Cancela la cita de Rosa del miércoles» · «Diego no vino el viernes» |
| Consultar agenda | «¿Qué citas tiene hoy Esther?» · «¿Cuándo tiene cita Laura?» |
| Despachos y huecos libres | «¿Está libre el despacho 2 mañana a las 5?» · «¿Qué huecos tiene Sara mañana?» |
| Cobrar y facturar | «Marca como pagada por Bizum la sesión de hoy de Laura y genera la factura» |
| Pendientes de cobro | «¿Qué hay pendiente de cobro?» |
| Facturación del mes | «¿Cuánto ha facturado cada psicóloga este mes?» · «¿Cuánto hemos facturado en noviembre?» |
| Nota clínica (como psicóloga) | «Añade nota de sesión para Laura: trabajamos respiración diafragmática» |
| Resumen del día (lo dice en voz alta) | «Buenos días, ¿cómo va el día?» · «Resumen de mañana» · «Resumen de la semana» |
| Recordatorios por WhatsApp | «Prepara los recordatorios de mañana» → un botón por paciente con el mensaje ya escrito, y «Marcar todas como confirmadas» |
| Alta de paciente | «Da de alta a Lucía Pérez Gómez, teléfono 600 111 222, con Esther» · «Alta de un niño, Hugo Díaz Vega, con María, su madre es Elena Vega…» |
| Paciente que no encuentra | Si el nombre no está o está mal dictado («Paola Herero»), propone los **parecidos** («Paula Herrero Sanz») y la opción **➕ Es nuevo**: da de alta al paciente y le pone la cita a la vez (pregunta con qué psicóloga si no se ha dicho) |
| Abrir pantallas | «Abre la agenda de Raquel» · «Abre la ficha de Laura» · «Abre el banco» |
| Cierre de caja *(Dirección)* | «¿Cuánto hemos cobrado hoy?» · «Cierre de caja de ayer» (desglosado por Bizum, efectivo, tarjeta…) |
| Facturar todo lo cobrado *(Dirección)* | «Factura todas las cobradas» (tarjeta con número de facturas, importe y numeración) |
| Descargas *(Dirección)* | «Descarga la liquidación del mes pasado» · «Exporta las facturas de este mes a Excel» · «Descarga la factura de Carlos» |
| No sé qué decir | «¿Qué puedo decir?» |
| Lista de espera | «Apunta en lista de espera a Elena Soto Prieto, teléfono 699 888 777, los lunes por la tarde» · «Apunta a Laura en lista de espera por las mañanas» · «¿Quién hay en lista de espera?» · «Quita a Jorge Prieto de la lista de espera» |
| Urgencias | «Laura necesita una cita urgente» · «¿Qué huecos de urgencia quedan?» |

## Asistente telefónico (simulación)

En la pestaña **Teléfono** se puede «llamar al centro» y hablar con el asistente virtual: por defecto usa la voz **«Google español»** (masculina) y se presenta como **Lucas**; si se elige una voz femenina en el selector, se presenta como **Lucía**. La voz exacta depende del navegador y del ordenador. Es una **simulación dentro de la demo**: todavía no hay un número de teléfono real conectado.
- Se presenta como asistente automática y recuerda desde el principio el **112** y el **024**.
- Reconoce si quien llama es paciente del centro.
- Ofrece y **reserva huecos de urgencia**, **anula citas**, recoge **peticiones de primera cita** y **mensajes**.
- Si detecta **riesgo** (ideas de suicidio, autolesión, violencia), no conversa sobre ello: deriva al 024 o al 112 y deja un **aviso prioritario** a su psicóloga.
- No hace terapia ni da consejos clínicos.
- Cada llamada deja un aviso en **Inicio** y en el **resumen del día**, con un botón para devolver la llamada y otro para marcarla como atendida.

## Cierres de agenda

Para vacaciones, asuntos personales, formación o bajas, por días completos o por horas, de una profesional o de todo el centro. Se pueden poner en **Equipo** o por voz:
- «Cierra mi agenda del 28 de diciembre al 2 de enero por vacaciones»
- «Cierra el centro el 31 de diciembre»
- «¿Quién está de vacaciones?»

Mientras una agenda está cerrada no se pueden dar citas en ella, ni desde la lista de espera ni como urgencia. Si ya había citas en esas fechas, la aplicación las enseña con un botón de WhatsApp para avisar a cada paciente y otro para moverlas; no se cancela nada solo. Cada profesional cierra su propia agenda; Dirección y Secretaría, cualquiera. El motivo «asuntos personales» o «baja» solo lo ven la propia profesional y Dirección.

## Lista de espera y huecos de urgencia

- **Huecos de urgencia.** **Cada profesional elige sus propios huecos de urgencia** (en «Equipo», en su ficha, o por voz: «Pon mi hueco de urgencia los martes a las 13»). La demo arranca con dos por psicóloga como ejemplo. Se ven **rayados** en la agenda y en la ficha de cada una en «Equipo».
  - Las citas normales y la lista de espera **no los ocupan**. Si alguien intenta usarlos, la tarjeta avisa.
  - «Cita urgente para X» busca primero el hueco de urgencia de su psicóloga. Si el primero está a más de 48 h, propone el de otra psicóloga con esa especialidad.
  - La tarjeta recuerda el **112** y el **024** (línea de atención a la conducta suicida).
  - Los días y horas de estos huecos se ajustan con el centro.
- **Lista de espera.** Se puede apuntar a pacientes del centro (por ejemplo, para cambiar de horario) o a personas nuevas aún sin ficha. Para cada una se guarda la psicóloga preferida (o cualquiera con esa especialidad), los días y si prefiere mañana o tarde.
  - **Cuando se cancela o se mueve una cita**, la aplicación dice al momento quién de la lista encaja en el hueco que queda libre, por orden de llegada. Al lado aparecen un botón para **ofrecérselo por WhatsApp** (mensaje ya escrito) y otro para **darle la cita** (si es nueva, se le abre la ficha automáticamente).
  - Al darle cita, sale sola de la lista.
- Los **festivos** aparecen marcados en la agenda.

Si una cita cae en **festivo de León** (nacional, autonómico o local) avisa antes de confirmar.
Si hay **choque de horario** (despacho ocupado o la psicóloga ya tiene cita) no deja confirmar y ofrece, con un clic, otros despachos u horas libres.

## Cambios de cita

- **Por voz**: «Mueve la cita de Andrés del jueves al viernes a las 18». Si choca, propone los huecos libres más cercanos.
- **Desde la agenda**: pulsa la cita › «Cambiar día, hora o despacho», con aviso de choques en el momento.
- Una cita confirmada que se mueve vuelve a «Programada». Las canceladas quedan en el historial y liberan el hueco.

## Cobros y conciliación bancaria

En **Facturación › Conciliación bancaria** se importa el extracto del banco en CSV (fecha; concepto; importe).
La aplicación casa cada Bizum, transferencia o liquidación de TPV con su sesión pendiente por **importe + nombre del paciente o tutor**
(o por nº de factura) y, con un clic, la marca como cobrada y emite la factura. Lo que no encaja queda señalado para revisarlo a mano.
Prueba con «Cargar movimientos de ejemplo».

## Privacidad entre perfiles

- **Ana María (directora)**: es la **única que ve la facturación de todo el centro** (liquidación por psicóloga, todas las facturas, CSV y conciliación con el banco). Las notas clínicas, solo las de sus pacientes.
- **Secretaría**: agenda de todo el centro, datos administrativos y cobros (al cobrar puede emitir y entregar la factura de esa sesión). **No ve la facturación del centro ni las notas clínicas.**
- **Cada psicóloga**: sus pacientes y los compartidos con ella, sus notas clínicas privadas y su propia facturación.
  De las citas de compañeras solo ve el hueco ocupado, sin nombre.
- Los pacientes se pueden **derivar o compartir** desde su ficha.

## Facturas

- **Numeración correlativa** por año: 2026-001, 2026-002…
- **Exentas de IVA** por defecto (art. 20.Uno.3º Ley 37/1992). Para servicios no sanitarios se marca «+IVA» (21%).
- **Cuándo se emiten**: al registrar el cobro (opción por defecto), al conciliar con el banco o al cierre de mes con «Facturar todas las cobradas». Nunca antes de cobrar.
  Para menores, la factura va a nombre del **tutor legal**.
- **PDF A4** con el membrete del centro: NIF, domicilio, registro mercantil y sanitario, nº de colegiada, mención de exención y cláusula RGPD.
- Pagos: Bizum, efectivo, transferencia y tarjeta. Exportación **CSV** (Excel) de facturas y de la **liquidación por psicóloga**.
- **Bonos**: se venden desde la ficha del paciente («Vender bono de 10»), se cobran y se **facturan en ese momento** (una factura por el bono).
  Cada sesión realizada descuenta una del bono y **no se vuelve a cobrar ni a facturar**. Cuando se acaba, las sesiones vuelven a cobrarse sueltas.
- **Facturas rectificativas** (serie R2026-001…): una factura emitida nunca se borra. Si hay un error o se anula una sesión ya facturada,
  Dirección abre la factura y pulsa **«Rectificar»**: se emite la rectificativa en negativo y la sesión queda libre para refacturar o anular.
  Mientras tenga factura, el programa **no deja cancelar** esa sesión.

## Ciclo completo de un paciente (comprobado de principio a fin)

1. **Llama** al centro: el asistente toma nombre, motivo y teléfono, y deja un **aviso** a Secretaría.
2. Secretaría le **da de alta** y le **da cita** (por voz o a mano). El aviso de la llamada **se cierra solo** al darle la cita; si estaba en lista de espera, pasa a «citada».
3. **Recordatorio** por WhatsApp y **confirmación** de la cita.
4. La psicóloga hace la sesión, dicta su **nota clínica privada** (nadie más la ve: ni Secretaría, ni Dirección, ni otras psicólogas) y la marca como **realizada**.
5. **Cobro**: en el momento (Bizum, efectivo, tarjeta) con su **factura** correlativa, o por **transferencia**, que se casa sola al importar el extracto del banco (**conciliación**) y emite la factura.
   Si tiene bono, no se cobra: se descuenta del bono.
6. **Control**: Facturación (producción, cobrado, pendiente y facturado por psicóloga), **cierre de caja** del día (sesiones + bonos vendidos), CSV para la gestoría y PDF de cada factura.
7. **Excepciones**: cancelar una sesión ya cobrada avisa de que hay que devolver el importe; si ya estaba facturada, primero la rectificativa.

## Detalles técnicos

Página estática (HTML + JavaScript, sin servidor) publicada con GitHub Pages.
El dictado usa el reconocimiento de voz del navegador en español. Los datos de la demo se guardan en el almacenamiento local del navegador.
La versión definitiva para el centro está preparada con Next.js y base de datos (SQLite / PostgreSQL).
