/* Gestión del centro de psicología — versión web (todo en el navegador).
   Misma lógica que la app Next.js: agenda, pacientes, facturación y asistente de voz. */
{
// ---------------------------------------------------------------- utilidades
const pad = n => String(n).padStart(2, "0");
const toYMD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => toYMD(new Date());
const parseYMD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYMD(s); d.setDate(d.getDate() + n); return toYMD(d); };
const startOfWeek = s => { const d = parseYMD(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return toYMD(d); };
const nowISO = () => { const d = new Date(); return `${toYMD(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const t2m = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const m2t = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const monthOf = s => s.slice(0, 7);
const monthRange = ym => { const [y, m] = ym.split("-").map(Number); return { from: `${ym}-01`, to: `${ym}-${pad(new Date(y, m, 0).getDate())}` }; };
const shiftMonth = (ym, n) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_C = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fLarga = s => { const d = parseYMD(s); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fCorta = s => s.slice(0, 10).split("-").reverse().join("/");
const fMes = ym => `${MESES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fHumana = s => { const t = today(); return s === t ? "hoy" : s === addDays(t, 1) ? "mañana" : s === addDays(t, -1) ? "ayer" : fLarga(s); };
const eur = n => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;]/g, " ").replace(/\s+/g, " ").trim();
const $ = s => document.querySelector(s);

const DESPACHOS = ["D1", "D2", "D3", "D4", "ONLINE"];
const DESP = { D1: "Despacho 1", D2: "Despacho 2", D3: "Despacho 3", D4: "Despacho 4", ONLINE: "Online" };
// Servicios del centro (como en la web): las de menores exigen tutor legal; Formación se factura con IVA.
const TERAPIAS = ["ADULTOS", "NINOS", "ADOLESCENTES", "PAREJAS_FAMILIAS", "CONSAGRADOS", "EMDR", "FORMACION"];
const TER = { ADULTOS: "Adultos", NINOS: "Niños", ADOLESCENTES: "Adolescentes", INFANTOJUVENIL: "Niños y adolescentes", PAREJAS_FAMILIAS: "Pareja y familia", CONSAGRADOS: "Vida consagrada", EMDR: "EMDR", FORMACION: "Formación / talleres" };
const MENORES = ["NINOS", "ADOLESCENTES", "INFANTOJUVENIL"];
const durDe = t => t === "PAREJAS_FAMILIAS" ? 60 : t === "FORMACION" ? 120 : 50;
const DATA_V = 5;
const ESTADOS = ["PROGRAMADA", "CONFIRMADA", "REALIZADA", "CANCELADA", "NO_ASISTIO"];
const EST = { PROGRAMADA: "Programada", CONFIRMADA: "Confirmada", REALIZADA: "Realizada", CANCELADA: "Cancelada", NO_ASISTIO: "No asistió" };
const METODOS = ["BIZUM", "EFECTIVO", "TRANSFERENCIA", "TARJETA"];
const MET = { BIZUM: "Bizum", EFECTIVO: "Efectivo", TRANSFERENCIA: "Transferencia", TARJETA: "Tarjeta", BONO: "Bono" };
// Datos del centro para cabecera y facturas. brand.js (opcional) los sustituye por los reales.
const CENTRO = Object.assign({ nombre: "Centro de Psicología", lugar: "León", razon: "Centro de Psicología (datos fiscales de ejemplo)", nif: "B00000000",
  dir: "C/ Ejemplo, 1", cp: "24001 León", tel: "987 000 000", email: "info@centro-ejemplo.es", web: "", color: "#4F7A6B", logo: null, iban: "ES00 0000 0000 0000 0000 0000", registro: "" }, window.BRAND || {}, {
  exencion: "Operación exenta de IVA conforme al art. 20.Uno.3º de la Ley 37/1992, del Impuesto sobre el Valor Añadido (asistencia sanitaria prestada por profesionales de la psicología)." });
const sp = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const nom = p => `${p.nombre} ${p.apellidos}`.trim();
const ini = p => `${p.nombre[0] || ""}${p.apellidos[0] || ""}`.toUpperCase();

// ---------------------------------------------------------------- datos de ejemplo
function seed() {
  const hoy = today(), creado = nowISO();
  const staff = [
    { id: 1, nombre: "Dirección", apellidos: "", etiqueta: "Dirección / Administración", rol: "direccion", color: "#78716C", esp: "Gestión, agenda y facturación" },
    { id: 2, nombre: "Elena", apellidos: "García Robles", etiqueta: "Elena García", rol: "psicologo", color: "#6E9E7E", esp: "Adultos · EMDR · Ansiedad", col: "CL-01234" },
    { id: 3, nombre: "Marta", apellidos: "Fernández Prieto", etiqueta: "Marta Fernández", rol: "psicologo", color: "#D98E68", esp: "Niños y Adolescentes", col: "CL-02345" },
    { id: 4, nombre: "Javier", apellidos: "López Campos", etiqueta: "Javier López", rol: "psicologo", color: "#6F93C0", esp: "Parejas y Familias", col: "CL-03456" },
    { id: 5, nombre: "Lucía", apellidos: "Álvarez Mier", etiqueta: "Lucía Álvarez", rol: "psicologo", color: "#9E86C4", esp: "Consagrados · Adultos", col: "CL-04567" },
    { id: 6, nombre: "Pablo", apellidos: "Santos Rey", etiqueta: "Pablo Santos", rol: "psicologo", color: "#C9A243", esp: "Adultos · EMDR · Trauma", col: "CL-05678" },
  ];
  // Huecos reservados para urgencias (día de la semana 1=lunes … 5=viernes, hora de inicio, 50 min). Cada día hay dos.
  const URG = { 2: [[1, "13:00"], [4, "19:00"]], 3: [[2, "13:00"], [5, "12:00"]], 4: [[3, "13:00"], [1, "19:00"]], 5: [[4, "13:00"], [2, "19:00"]], 6: [[5, "13:00"], [3, "19:00"]] };
  staff.forEach(x => { if (URG[x.id]) x.urg = URG[x.id].map(([d, h]) => ({ d, h })); });
  // brand.js puede poner el equipo real: BRAND.equipo = [{ id, nombre, apellidos, etiqueta, esp, col, color }]
  for (const e of window.BRAND?.equipo || []) { const s0 = staff.find(x => x.id === e.id); if (s0) Object.assign(s0, e); }
  const P = (id, o) => ({ id, dni: null, telefono: null, email: null, nac: null, dir: null, tutor: null, tutorTel: null, compartido: [], consent: false, consentFecha: null, precio: 60, bonoTotal: 0, bonoRest: 0, notasAdmin: null, creado, ...o });
  const patients = [
    P(1, { nombre: "Laura", apellidos: "Martínez Ortega", dni: "71456789K", telefono: "612 345 678", email: "laura.martinez@example.com", nac: "1988-04-12", dir: "C/ Ancha 12, León", terapia: "ADULTOS", psi: 2, consent: true, consentFecha: addDays(hoy, -90) }),
    P(2, { nombre: "Carlos", apellidos: "Ruiz Blanco", dni: "09876543H", telefono: "623 456 789", email: "carlos.ruiz@example.com", nac: "1979-11-03", dir: "Av. Ordoño II 30, León", terapia: "ADULTOS", psi: 6, consent: true, consentFecha: addDays(hoy, -40) }),
    P(3, { nombre: "Sofía", apellidos: "Pérez Llamas", nac: "2017-06-21", telefono: "634 567 890", terapia: "NINOS", tutor: "Ana Llamas Díez (madre)", tutorTel: "634 567 890", psi: 3, consent: true, consentFecha: addDays(hoy, -60), precio: 55, bonoTotal: 8, bonoRest: 3 }),
    P(4, { nombre: "Diego", apellidos: "Moreno Alonso", nac: "2010-02-14", telefono: "645 678 901", terapia: "ADOLESCENTES", tutor: "Luis Moreno Gil (padre)", tutorTel: "645 678 901", psi: 3, precio: 55 }),
    P(5, { nombre: "Andrés", apellidos: "Gil Prieto", dni: "71234567B", telefono: "656 789 012", nac: "1985-08-30", terapia: "PAREJAS_FAMILIAS", psi: 4, consent: true, consentFecha: addDays(hoy, -20), precio: 75, notasAdmin: "Terapia de pareja junto a Nuria Torres." }),
    P(6, { nombre: "Rosa", apellidos: "Rodríguez Vega", dni: "09765432M", telefono: "667 890 123", terapia: "PAREJAS_FAMILIAS", psi: 4, consent: true, consentFecha: addDays(hoy, -75), precio: 75, notasAdmin: "Terapia familiar (acuden madre e hijos)." }),
    P(7, { nombre: "Teresa", apellidos: "Navarro Gutiérrez", telefono: "678 901 234", nac: "1972-01-09", terapia: "CONSAGRADOS", psi: 5, consent: true, consentFecha: addDays(hoy, -120), notasAdmin: "Religiosa. Factura a nombre de la congregación." }),
    P(8, { nombre: "Miguel", apellidos: "Ramos Fuertes", telefono: "689 012 345", nac: "1968-07-17", terapia: "CONSAGRADOS", psi: 5 }),
    P(9, { nombre: "Isabel", apellidos: "Castro Díez", dni: "71987654R", telefono: "690 123 456", nac: "1993-03-25", terapia: "EMDR", psi: 6, consent: true, consentFecha: addDays(hoy, -30), precio: 70, bonoTotal: 5, bonoRest: 1 }),
    P(10, { nombre: "Paula", apellidos: "Herrero Sanz", dni: "71345678Z", telefono: "601 234 567", nac: "1999-12-02", terapia: "ADULTOS", psi: 2, compartido: [6], consent: true, consentFecha: addDays(hoy, -15), notasAdmin: "Caso compartido en co-terapia EMDR." }),
  ];
  patients.push(P(11, { nombre: "Taller", apellidos: "Aprender a cuidarnos", terapia: "FORMACION", psi: 4, compartido: [5], consent: true, precio: 300, telefono: "987 000 111",
    facturarA: "Comunidad religiosa (cliente de ejemplo)", facturarNif: "R2400000J", dir: "León", notasAdmin: "Taller para personas de vida consagrada (afectividad, soledad y emociones). Se factura con IVA 21%." }));
  const byName = Object.fromEntries(patients.map(p => [p.nombre, p]));
  const plantilla = [
    [0,0,"10:00","Laura","D1"],[0,0,"11:00","Sofía","D3"],[0,0,"17:00","Andrés","D2"],[0,0,"18:00","Teresa","D4"],
    [0,1,"09:30","Isabel","D1"],[0,1,"16:00","Diego","D3"],[0,1,"19:00","Carlos","ONLINE"],[0,1,"12:00","Miguel","D4"],
    [0,2,"10:00","Paula","D1"],[0,2,"17:00","Rosa","D2"],[0,2,"18:00","Sofía","D3"],
    [0,3,"11:00","Carlos","D1"],[0,3,"16:30","Teresa","ONLINE"],[0,3,"18:00","Andrés","D2"],
    [0,4,"10:00","Laura","D1"],[0,4,"11:00","Isabel","D2"],[0,4,"12:00","Diego","D3"],[0,4,"17:00","Paula","D1"],[0,4,"18:00","Miguel","D4"],[0,4,"19:00","Rosa","D2"],
    [1,0,"10:00","Laura","D1"],[1,0,"17:00","Sofía","D3"],[1,1,"11:00","Carlos","D1"],[1,1,"18:00","Andrés","D2"],[1,2,"16:00","Teresa","D4"],[1,2,"19:00","Isabel","ONLINE"],
    [-1,0,"10:00","Laura","D1"],[-1,1,"09:30","Isabel","D1"],[-1,1,"17:00","Andrés","D2"],[-1,2,"18:00","Sofía","D3"],[-1,3,"11:00","Carlos","D1"],[-1,3,"16:30","Teresa","D4"],[-1,4,"12:00","Diego","D3"],[-1,4,"17:00","Rosa","D2"],
    [-1,3,"09:00","Taller","D4"],[1,3,"10:00","Taller","D4"],
    [-2,0,"10:00","Laura","D1"],[-2,1,"09:30","Isabel","D1"],[-2,2,"10:00","Paula","D1"],[-2,3,"11:00","Carlos","ONLINE"],[-2,3,"18:00","Andrés","D2"],
  ];
  // Histórico: 8 semanas anteriores con la misma rutina semanal (todas realizadas; Miguel falta a veces).
  const rutina = plantilla.filter(r => r[0] === 0);
  for (let sem = -10; sem <= -3; sem++) rutina.forEach(([, dia, hora, n, desp], k) => { if ((k + sem) % 7 !== 0) plantilla.push([sem, dia, hora, n, desp]); });
  const lunes = startOfWeek(hoy), ahora = nowISO();
  // La cita de Laura de hoy (o la más reciente) queda realizada y sin cobrar para probar el pago por voz.
  let i = 0;
  const appts = plantilla.map(([sem, dia, hora, n, desp]) => {
    const p = byName[n]; const fecha = addDays(lunes, sem * 7 + dia); const inicio = `${fecha}T${hora}`; const pasada = inicio < ahora; i++;
    let estado = pasada ? "REALIZADA" : i % 3 === 0 ? "CONFIRMADA" : "PROGRAMADA";
    if (pasada && n === "Miguel") estado = "NO_ASISTIO";
    if (n === "Rosa" && sem === 1) estado = "CANCELADA";
    const pagado = estado === "REALIZADA" && (sem <= -3 || i % 4 !== 0 || n === "Taller");
    return { id: i, patientId: p.id, psi: p.psi, inicio, dur: durDe(p.terapia), desp, terapia: p.terapia, estado, precio: p.precio, pagado, metodo: pagado ? (n === "Taller" ? "TRANSFERENCIA" : METODOS[i % 4]) : null, usaBono: false, invoiceId: null };
  });
  // Cita de hoy de Laura para el ejemplo "la sesión de hoy de Laura"
  if (!appts.some(a => a.patientId === 1 && a.inicio.startsWith(hoy))) {
    const libre = ["09:00", "13:00", "14:00", "15:00", "20:00"].find(h => !appts.some(a => a.desp === "D1" && a.inicio === `${hoy}T${h}`)) || "13:00";
    appts.push({ id: ++i, patientId: 1, psi: 2, inicio: `${hoy}T${libre}`, dur: 50, desp: "D1", terapia: "ADULTOS", estado: "REALIZADA", precio: 60, pagado: false, metodo: null, usaBono: false, invoiceId: null });
  } else appts.filter(a => a.patientId === 1 && a.inicio.startsWith(hoy)).forEach(a => { a.estado = "REALIZADA"; a.pagado = false; a.metodo = null; });
  const nota = (n, txt, off, id) => ({ id, patientId: byName[n].id, autor: byName[n].psi, fecha: `${addDays(hoy, off)}T20:00`, texto: txt });
  const notes = [
    nota("Laura", "Primera sesión de EMDR (fase de preparación). Se instala lugar seguro. Buena alianza terapéutica.", -14, 1),
    nota("Laura", "Desensibilización de recuerdo diana. SUD inicial 8 → final 4. Tolera bien la estimulación bilateral.", -7, 2),
    nota("Sofía", "Juego simbólico con la casa de muñecas. Aparecen temas de separación. Pautas a la madre para la rutina de sueño.", -9, 3),
    nota("Andrés", "Sesión conjunta. Trabajamos comunicación no violenta; tarea: 15 min diarios de escucha activa.", -10, 4),
    nota("Teresa", "Explora el cansancio vocacional y la carga comunitaria. Se acuerda revisar tiempos de descanso.", -3, 5),
    nota("Isabel", "Fase 4 EMDR sobre accidente de tráfico. VOC 3 → 5. Continuar la próxima semana.", -9, 6),
    nota("Paula", "Ansiedad anticipatoria ante exámenes. Respiración diafragmática y reestructuración cognitiva.", -16, 7),
  ];
  const E = (id, o) => ({ id, patientId: null, nombre: null, telefono: null, terapia: null, tutor: null, psi: null, dias: null, franja: null, nota: "", estado: "ACTIVA", desde: addDays(hoy, -o.hace), ...o });
  const espera = [
    E(1, { nombre: "Marina Gutiérrez Sáez", telefono: "655 444 333", terapia: "ADULTOS", psi: 2, dias: [2, 4], franja: "tarde", nota: "Derivada por su médico de cabecera. Ansiedad.", hace: 12 }),
    E(2, { nombre: "Jorge Prieto Alonso", telefono: "677 123 456", terapia: "PAREJAS_FAMILIAS", franja: "tarde", nota: "Terapia de pareja; cualquier psicóloga.", hace: 6 }),
    E(3, { patientId: 2, psi: 6, dias: [1, 3], franja: "manana", nota: "Quiere pasar sus sesiones a horario de mañana.", hace: 4 }),
    E(4, { nombre: "Nora Fernández Gil", telefono: "666 777 888", terapia: "NINOS", tutor: "Pilar Gil (madre)", psi: 3, franja: "tarde", nota: "8 años. Problemas de sueño.", hace: 2 }),
  ];
  const cierres = [
    { id: 1, psi: 4, desde: addDays(hoy, 8), hasta: addDays(hoy, 12), hIni: null, hFin: null, motivo: "VACACIONES", nota: "" },
    { id: 2, psi: 6, desde: addDays(hoy, 3), hasta: addDays(hoy, 3), hIni: "15:00", hFin: "21:00", motivo: "FORMACION", nota: "Curso de supervisión EMDR" },
  ];
  const S = { v: DATA_V, staff, patients, appts, notes, invoices: [], espera, cierres, llamadas: [], nextId: { appt: i + 1, note: 8, inv: 1, pat: patients.length + 1, esp: espera.length + 1, cie: 3, lla: 1 } };
  // Meses cerrados: todo lo cobrado está facturado. Mes en curso: 5 facturas emitidas y el resto pendiente.
  // Bonos: se venden (y facturan) por adelantado; las últimas sesiones realizadas salen del bono y no se cobran aparte.
  const ventas = [];
  patients.filter(p => p.bonoTotal > 0).forEach(p => {
    const hechas = appts.filter(a => a.patientId === p.id && a.estado === "REALIZADA").sort((a, b) => a.inicio.localeCompare(b.inicio));
    const usadas = Math.min(p.bonoTotal - p.bonoRest, hechas.length); p.bonoRest = p.bonoTotal - usadas;
    const delBono = hechas.slice(hechas.length - usadas); delBono.forEach(a => { a.usaBono = true; a.pagado = true; a.metodo = "BONO"; });
    ventas.push({ fecha: addDays((delBono[0] || hechas.at(-1) || { inicio: hoy }).inicio.slice(0, 10), -1), p });
  });
  const mesActual = `${monthOf(hoy)}-01`, cobradas = appts.filter(a => a.estado === "REALIZADA" && a.pagado && !a.usaBono).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const aFacturar = new Set([...cobradas.filter(a => a.inicio < mesActual), ...cobradas.filter(a => a.inicio >= mesActual).slice(0, 5), ...cobradas.filter(a => a.terapia === "FORMACION")]);
  [...cobradas.filter(a => aFacturar.has(a)).map(a => ({ fecha: a.inicio.slice(0, 10), go: () => createInvoice(S, a.id, { fecha: a.inicio.slice(0, 10) }) })),
   ...ventas.map(v => ({ fecha: v.fecha, go: () => { const r = v.p.bonoRest; venderBono(S, v.p, v.p.bonoTotal, "TRANSFERENCIA", v.fecha); v.p.bonoRest = r; } }))]
    .sort((x, y) => x.fecha.localeCompare(y.fecha)).forEach(x => x.go());
  return S;
}

// ---------------------------------------------------------------- lógica de negocio
let S = seed();
const staffById = id => S.staff.find(s => s.id === id);
const patById = id => S.patients.find(p => p.id === id);
const apptById = id => S.appts.find(a => a.id === id);
const psicologos = () => S.staff.filter(s => s.rol === "psicologo");
const endOf = (inicio, dur) => `${inicio.slice(0, 10)}T${m2t(t2m(inicio.slice(11)) + dur)}`;
const between = (from, to, psi) => S.appts.filter(a => a.inicio >= `${from}T00:00` && a.inicio <= `${to}T23:59` && (!psi || a.psi === psi)).sort((a, b) => a.inicio.localeCompare(b.inicio));
const ofPatient = pid => S.appts.filter(a => a.patientId === pid).sort((a, b) => b.inicio.localeCompare(a.inicio));

function conflicts({ inicio, dur, desp, psi, excl }) {
  const day = inicio.slice(0, 10), fin = endOf(inicio, dur);
  const same = between(day, day).filter(a => a.estado !== "CANCELADA" && a.id !== excl && a.inicio < fin && endOf(a.inicio, a.dur) > inicio);
  return { desp: desp === "ONLINE" ? null : same.find(a => a.desp === desp), psi: same.find(a => a.psi === psi), cierre: psi ? cierreDe(psi, inicio, dur) : null };
}
// ---------------------------------------------------------------- cierres de agenda (vacaciones, asuntos propios…)
const MOTIVOS = { CIERRE: "Centro cerrado", VACACIONES: "Vacaciones", PERSONAL: "Asuntos personales", FORMACION: "Formación / congreso", BAJA: "Baja médica", OTRO: "Otro motivo" };
const MOT_ICO = { CIERRE: "🏢", VACACIONES: "🌴", PERSONAL: "🔒", FORMACION: "🎓", BAJA: "🩺", OTRO: "⛔" };
function cierreDe(psi, inicio, dur = 50) {
  const day = inicio.slice(0, 10), a = t2m(inicio.slice(11)), b = a + dur;
  return (S.cierres || []).find(c => (c.psi == null || c.psi === psi) && c.desde <= day && day <= c.hasta && (!c.hIni || (a < t2m(c.hFin) && t2m(c.hIni) < b))) || null;
}
const cierresDia = (fecha, psi) => (S.cierres || []).filter(c => c.desde <= fecha && fecha <= c.hasta && (psi === undefined || c.psi == null || c.psi === psi));
const verMotivo = (c, u = me()) => c.psi == null || isDir(u) || c.psi === u.id || c.motivo === "VACACIONES" || c.motivo === "FORMACION";
const cierreQuien = c => c.psi == null ? "Todo el centro" : staffById(c.psi).nombre;
const cierreRango = c => `${c.desde === c.hasta ? `el ${fLarga(c.desde)}` : `del ${fLarga(c.desde)} al ${fLarga(c.hasta)}`}${c.hIni ? ` de ${c.hIni} a ${c.hFin}` : ""}`;
const cierreTxt = c => `${cierreQuien(c)}: ${verMotivo(c) ? MOTIVOS[c.motivo].toLowerCase() : "no disponible"} ${cierreRango(c)}`;
function citasAfectadas(c) {
  return S.appts.filter(a => a.estado !== "CANCELADA" && a.estado !== "REALIZADA" && a.inicio >= nowISO() && (c.psi == null || a.psi === c.psi) && a.inicio.slice(0, 10) >= c.desde && a.inicio.slice(0, 10) <= c.hasta
    && (!c.hIni || (t2m(a.inicio.slice(11)) < t2m(c.hFin) && t2m(c.hIni) < t2m(a.inicio.slice(11)) + a.dur))).sort((x, y) => x.inicio.localeCompare(y.inicio));
}
function avisoCambio(a, c) {
  const p = patById(a.patientId), s = staffById(a.psi), tel = (MENORES.includes(p.terapia) && p.tutorTel) || p.telefono, quien = p.tutor && MENORES.includes(p.terapia) ? p.tutor.replace(/\s*\(.*\)/, "").split(" ")[0] : p.nombre;
  const txt = `Hola ${quien}, te escribimos de ${CENTRO.nombre}. ${c.psi == null ? "El centro estará cerrado" : `${s.nombre} no podrá pasar consulta`} el ${fLarga(a.inicio.slice(0, 10))}, así que tenemos que cambiar ${p.tutor && MENORES.includes(p.terapia) ? `la cita de ${p.nombre}` : "tu cita"} de las ${a.inicio.slice(11)}. ¿Qué otro día te viene bien? Perdona las molestias.`;
  const num = tel ? tel.replace(/\D/g, "") : ""; return num ? `https://wa.me/${num.length === 9 ? "34" + num : num}?text=${encodeURIComponent(txt)}` : null;
}
function afectadasHTML(c) {
  const af = citasAfectadas(c).filter(a => canSeeAppt(me(), a, patById(a.patientId)));
  if (!af.length) return `<p class="small muted" style="margin:6px 0 0">No había citas en esas fechas.</p>`;
  return `<div class="card" style="padding:12px 14px;margin-top:8px"><b>${sp(af.length, "cita queda", "citas quedan")} dentro del cierre.</b> <span class="muted small">No se cancelan solas: avisa a cada paciente y muévelas.</span>
    <ul class="list" style="margin-top:6px">${af.map(a => { const p = patById(a.patientId), s = staffById(a.psi), wa = avisoCambio(a, c); return `<li>${dotc(s.color)}<div style="flex:1"><b>${esc(nom(p))}</b><div class="muted small">${esc(citaCorta(a))} · ${esc(s.nombre)}</div></div>${wa ? `<a class="btn sm sec" href="${esc(wa)}" target="_blank" rel="noopener" title="Avisar por WhatsApp">📲</a>` : ""}<button class="btn sm out" data-goto="${a.id}">Mover</button></li>`; }).join("")}</ul></div>`;
}
const freeOffices = x => DESPACHOS.filter(d => d !== "ONLINE" && !conflicts({ ...x, desp: d }).desp);
function usualOffice(psi) {
  const c = {}; S.appts.filter(a => a.psi === psi && a.desp !== "ONLINE").forEach(a => c[a.desp] = (c[a.desp] || 0) + 1);
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || "D1";
}
function conflictMsgs(c) {
  const out = [];
  if (c.desp) out.push(`${DESP[c.desp.desp]} ocupado de ${c.desp.inicio.slice(11)} a ${endOf(c.desp.inicio, c.desp.dur).slice(11)} por ${staffById(c.desp.psi).nombre}.`);
  if (c.psi) out.push(`${staffById(c.psi.psi).nombre} ya tiene otra cita a las ${c.psi.inicio.slice(11)}.`);
  if (c.cierre) out.push(`Agenda cerrada: ${cierreTxt(c.cierre)}.`);
  return out;
}
class DomainError extends Error {}
function createAppt({ patientId, psi, inicio, dur, desp, urgente }) {
  const p = patById(patientId); if (!p) throw new DomainError("Elige un paciente.");
  const s = staffById(psi); if (!s || s.rol !== "psicologo") throw new DomainError("Psicólogo no válido.");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio)) throw new DomainError("Fecha u hora no válidas.");
  const c = conflicts({ inicio, dur, desp, psi }); if (c.desp || c.psi || c.cierre) throw new DomainError(conflictMsgs(c).join(" "));
  const a = { id: S.nextId.appt++, patientId, psi, inicio, dur, desp, terapia: p.terapia, estado: "PROGRAMADA", precio: p.precio, pagado: false, metodo: null, usaBono: false, invoiceId: null, urgente: !!urgente };
  S.appts.push(a); (S.espera || []).filter(e => e.patientId === patientId && e.estado === "ACTIVA").forEach(e => { e.estado = "CITADA"; e.citada = a.id; });
  // La llamada en la que pidió cita queda atendida al dársela.
  const dig = t => String(t || "").replace(/\D/g, "");
  (S.llamadas || []).filter(l => !l.atendida && l.tipo === "CITA" && (l.patientId === patientId || (dig(l.telefono) && [p.telefono, p.tutorTel].some(t => dig(t) === dig(l.telefono))) || norm(l.nombre) === norm(nom(p))))
    .forEach(l => { l.atendida = true; l.patientId = patientId; l.resumen += ` → Cita dada: ${fCorta(inicio)} ${inicio.slice(11)}.`; });
  return a;
}
function setStatus(id, estado) {
  const a = apptById(id); if (!a) throw new DomainError("Cita no encontrada.");
  const p = patById(a.patientId), f = a.invoiceId && S.invoices.find(x => x.id === a.invoiceId);
  if (f && !["REALIZADA", "NO_ASISTIO"].includes(estado)) throw new DomainError(bloqueoFactura(f));
  if (estado === "REALIZADA" && a.estado !== "REALIZADA" && !a.pagado && p.bonoRest > 0) { p.bonoRest--; a.usaBono = true; a.pagado = true; a.metodo = "BONO"; }
  else if (a.estado === "REALIZADA" && estado !== "REALIZADA" && a.usaBono) { if (p.bonoTotal > 0) p.bonoRest = Math.min(p.bonoTotal, p.bonoRest + 1); a.usaBono = false; a.pagado = false; a.metodo = null; }
  a.estado = estado; return a;
}
// mode: "pago" (sesiones ya ocurridas, primero las no cobradas), "pasada", "futura" (aún por hacer) o nada.
function findPatientAppt(pid, fecha, mode) {
  const all = ofPatient(pid).filter(a => a.estado !== "CANCELADA"), now = nowISO();
  const ok = a => mode === "pago" ? a.inicio <= `${today()}T23:59` : mode === "pasada" ? a.inicio <= now : mode === "futura" ? !["REALIZADA", "NO_ASISTIO"].includes(a.estado) : true;
  if (fecha) {
    const on = f => all.find(a => a.inicio.startsWith(f) && ok(a));
    return on(fecha) || (mode === "futura" ? on(addDays(fecha, 7)) : mode === "pasada" || mode === "pago" ? on(addDays(fecha, -7)) : null) || all.find(a => a.inicio.startsWith(fecha));
  }
  if (mode === "pago") return all.find(a => !a.pagado && ok(a)) || all.find(ok);
  if (mode === "pasada") return all.find(ok);
  return [...all].reverse().find(a => a.inicio >= now && ok(a)) || all[0];
}
function freeSlots(psi, fecha, dur, n = 4, cerca = null, conUrg = false) {
  const out = [], hab = usualOffice(psi), ahora = nowISO();
  for (let m = 9 * 60; m <= 20 * 60; m += 30) {
    const inicio = `${fecha}T${m2t(m)}`; if (inicio < ahora) continue;
    const x = { inicio, dur, psi }; { const c = conflicts({ ...x, desp: "ONLINE" }); if (c.psi || c.cierre) continue; } if (!conUrg && urgHit(psi, inicio, dur)) continue;
    const libres = freeOffices(x); if (!libres.length) continue;
    out.push({ m, hora: m2t(m), desp: libres.includes(hab) ? hab : libres[0] });
  }
  if (cerca != null) out.sort((a, b) => Math.abs(a.m - cerca) - Math.abs(b.m - cerca));
  return out.slice(0, n).sort((a, b) => a.m - b.m);
}
// ---------------------------------------------------------------- huecos de urgencia
const urgBlocks = (psi, fecha) => (staffById(psi)?.urg || []).filter(b => b.d === parseYMD(fecha).getDay()).map(b => ({ psi, inicio: `${fecha}T${b.h}`, dur: 50 }));
const urgHit = (psi, inicio, dur) => urgBlocks(psi, inicio.slice(0, 10)).some(b => t2m(b.inicio.slice(11)) < t2m(inicio.slice(11)) + dur && t2m(inicio.slice(11)) < t2m(b.inicio.slice(11)) + b.dur);
function urgLibres(psis, dias = 7) {
  const out = [], hoy = today(), ahora = nowISO();
  for (let k = 0; k < dias; k++) { const f = addDays(hoy, k); if (festivo(f)) continue;
    for (const psi of psis) for (const b of urgBlocks(psi, f)) {
      if (b.inicio < ahora) continue; { const c = conflicts({ ...b, desp: "ONLINE" }); if (c.psi || c.cierre) continue; }
      const of = freeOffices(b), hab = usualOffice(psi); out.push({ ...b, desp: of.includes(hab) ? hab : of[0] || "ONLINE" });
    } }
  return out.sort((a, b) => a.inicio.localeCompare(b.inicio));
}
const urgTxt = s => (s.urg || []).slice().sort((a, b) => a.d - b.d || a.h.localeCompare(b.h)).map(b => `${DIAS[b.d]} ${b.h}`).join(" · ");
const URG_MAX = 5;
function urgAdd(s, d, h) {
  if (!(d >= 1 && d <= 6)) throw new DomainError("Elige un día de lunes a sábado.");
  if (!/^\d{2}:\d{2}$/.test(h) || t2m(h) < 8 * 60 || t2m(h) > 20 * 60) throw new DomainError("La hora debe estar entre las 8:00 y las 20:00.");
  s.urg ||= [];
  if (s.urg.some(b => b.d === d && Math.abs(t2m(b.h) - t2m(h)) < 50)) throw new DomainError(`Ya tienes un hueco de urgencia el ${DIAS[d]} a esa hora.`);
  if (s.urg.length >= URG_MAX) throw new DomainError(`Máximo ${URG_MAX} huecos de urgencia por semana: quita alguno antes.`);
  s.urg.push({ d, h });
  const choques = S.appts.filter(a => a.psi === s.id && a.estado !== "CANCELADA" && a.inicio >= nowISO() && parseYMD(a.inicio.slice(0, 10)).getDay() === d && urgHit(s.id, a.inicio, a.dur)).length;
  return `Hueco de urgencia añadido: ${DIAS[d]} a las ${h}.${choques ? ` Ojo: ${sp(choques, "cita ya programada cae", "citas ya programadas caen")} en ese hueco; se respetan.` : ""}`;
}
function urgDel(s, d, h) {
  const i = (s.urg || []).findIndex(b => b.d === d && (!h || b.h === h)); if (i < 0) throw new DomainError(`No tienes ningún hueco de urgencia el ${DIAS[d]}${h ? ` a las ${h}` : ""}.`);
  const [b] = s.urg.splice(i, 1); return `Hueco de urgencia del ${DIAS[b.d]} a las ${b.h} quitado.`;
}

// ---------------------------------------------------------------- lista de espera
const espPac = e => e.patientId ? patById(e.patientId) : null;
const espNom = e => e.patientId ? nom(patById(e.patientId)) : e.nombre;
const espTer = e => e.patientId ? patById(e.patientId).terapia : e.terapia || "ADULTOS";
const espTel = e => { const p = espPac(e); return p ? ((MENORES.includes(p.terapia) && p.tutorTel) || p.telefono) : e.telefono; };
const franjaDe = hhmm => t2m(hhmm) < 14 * 60 ? "manana" : "tarde";
const FRANJA = { manana: "mañanas", tarde: "tardes" };
const espPref = e => [e.dias?.length ? e.dias.map(d => DIAS[d]).join(", ") : "cualquier día", e.franja ? `por las ${FRANJA[e.franja]}` : "cualquier hora"].join(" · ");
const espVisible = (u, e) => isDir(u) || e.psi === u.id || (e.patientId && careTeam(u, patById(e.patientId))) || (!e.psi && u.rol === "psicologo" && (u.terapias || []).includes(espTer(e)));
function espEncaja(e, psi, inicio) {
  if (e.estado !== "ACTIVA" || (e.psi && e.psi !== psi)) return false;
  const s = staffById(psi); if (!e.psi && s.terapias && !s.terapias.includes(espTer(e))) return false;
  if (e.patientId && S.appts.some(a => a.patientId === e.patientId && a.inicio === inicio)) return false;
  return (!e.dias?.length || e.dias.includes(parseYMD(inicio.slice(0, 10)).getDay())) && (!e.franja || e.franja === franjaDe(inicio.slice(11)));
}
function espHuecos(e, n = 3, dias = 14) {
  const out = [], psis = e.psi ? [e.psi] : psicologos().filter(s => !s.terapias || s.terapias.includes(espTer(e))).map(s => s.id), dur = durDe(espTer(e));
  for (let k = 0; k < dias && out.length < n; k++) { const f = addDays(today(), k), wd = parseYMD(f).getDay(); if (!wd || festivo(f)) continue;
    for (const psi of psis) freeSlots(psi, f, dur, 40).forEach(x => { const inicio = `${f}T${x.hora}`; if (espEncaja(e, psi, inicio)) out.push({ psi, inicio, desp: x.desp }); });
    out.sort((a, b) => a.inicio.localeCompare(b.inicio)); }
  return out.slice(0, n);
}
function espOferta(e, h) {
  const p = espPac(e), tel = espTel(e), s = staffById(h.psi), dia = h.inicio.slice(0, 10);
  const tutor = p ? (MENORES.includes(p.terapia) && p.tutor) : e.tutor, quien = tutor ? tutor.replace(/\s*\(.*\)/, "").split(" ")[0] : espNom(e).split(" ")[0];
  const txt = `Hola ${quien}, te escribimos de ${CENTRO.nombre}. Se ha quedado libre una cita ${fHumana(dia) === "mañana" || fHumana(dia) === "hoy" ? fHumana(dia) : `el ${fLarga(dia)}`} a las ${h.inicio.slice(11)} con ${s.nombre}${tutor ? ` para ${espNom(e).split(" ")[0]}` : ""}. ¿Te viene bien? Contéstanos y te la reservamos.`;
  const num = tel ? tel.replace(/\D/g, "") : ""; return num ? `https://wa.me/${num.length === 9 ? "34" + num : num}?text=${encodeURIComponent(txt)}` : null;
}
function espFila(e, h, compacta) {
  const s = h && staffById(h.psi), wa = h && espOferta(e, h);
  return `<li class="esp">${dotc((h ? s : staffById(e.psi))?.color || "#bbb")}<div style="flex:1;min-width:0"><b>${esc(espNom(e))}</b>${e.patientId ? "" : ' <span class="badge b-PROGRAMADA">nuevo</span>'}
    <div class="muted small">${TER[espTer(e)]} · ${e.psi ? esc(staffById(e.psi).nombre) : "cualquier psicóloga"} · ${esc(espPref(e))}${compacta ? "" : ` · en espera ${sp(Math.max(0, Math.round((parseYMD(today()) - parseYMD(e.desde)) / 864e5)), "día", "días")}`}</div>
    ${!compacta && e.nota ? `<div class="small">${esc(e.nota)}</div>` : ""}
    ${h ? `<div class="small" style="margin-top:3px">Hueco: <b>${esc(cap(fHumana(h.inicio.slice(0, 10))))} ${h.inicio.slice(11)}</b> con ${esc(s.nombre)} (${DESP[h.desp]})</div>` : `<div class="small muted" style="margin-top:3px">Sin huecos que encajen en las próximas 2 semanas.</div>`}</div>
    <div class="row" style="gap:6px;flex-wrap:nowrap">${wa ? `<a class="btn sm sec" href="${esc(wa)}" target="_blank" rel="noopener" title="Ofrecer el hueco por WhatsApp">📲</a>` : ""}${h ? `<button class="btn sm" data-espcita="${e.id}" data-psi="${h.psi}" data-ini="${h.inicio}" data-desp="${h.desp}">Darle cita</button>` : ""}${compacta ? "" : `<button class="btn sm out" data-espdel="${e.id}" title="Quitar de la lista">✕</button>`}</div></li>`;
}
// Cuando se libera un hueco (cancelación o cambio), ¿quién de la lista de espera encaja?
function huecoLiberado(psi, inicio, dur) {
  if (inicio < nowISO()) return "";
  const u = me(), cands = (S.espera || []).filter(e => espVisible(u, e) && espEncaja(e, psi, inicio)).sort((a, b) => a.desde.localeCompare(b.desde));
  if (!cands.length) return "";
  const h = { psi, inicio, desp: freeOffices({ psi, inicio, dur }).includes(usualOffice(psi)) ? usualOffice(psi) : freeOffices({ psi, inicio, dur })[0] || "ONLINE" };
  return `<div class="card" style="padding:12px 14px;background:color-mix(in srgb,var(--pri) 6%,var(--card))"><b>Se ha liberado ${esc(fHumana(inicio.slice(0, 10)))} a las ${inicio.slice(11)} con ${esc(staffById(psi).nombre)}.</b>
    <div class="muted small">En lista de espera encaja${cands.length > 1 ? "n" : ""} (por antigüedad):</div><ul class="list" style="margin-top:6px">${cands.slice(0, 3).map(e => espFila(e, h, true)).join("")}</ul></div>`;
}
function moveAppt(id, inicio, desp) {
  const a = apptById(id); if (!a) throw new DomainError("Cita no encontrada.");
  const c = conflicts({ inicio, dur: a.dur, desp, psi: a.psi, excl: a.id }); if (c.desp || c.psi || c.cierre) throw new DomainError(conflictMsgs(c).join(" "));
  a.inicio = inicio; a.desp = desp; if (a.estado === "CONFIRMADA") a.estado = "PROGRAMADA"; return a;
}
const bloqueoFactura = f => `Esta sesión ya tiene la factura ${f.numero}. Para anularla, Dirección debe emitir antes una factura rectificativa (abre la factura y pulsa «Rectificar»).`;
function clienteDe(p) { return { cliente: p.facturarA || (p.tutor ? p.tutor.replace(/\s*\(.*\)/, "") : nom(p)), nif: p.facturarNif || p.dni, dirCliente: p.dir }; }
// Venta de un bono: se cobra y se factura por adelantado; sus sesiones ya no se cobran ni facturan una a una.
function venderBono(st, p, n, metodo, fecha = today()) {
  const { serie, sec, numero } = nextNumber(st, Number(fecha.slice(0, 4))), base = n * p.precio;
  const f = { id: st.nextId.inv++, serie, sec, numero, fecha, patientId: p.id, psi: p.psi, apptId: null, bono: n, ...clienteDe(p),
    concepto: `Bono de ${n} sesiones de psicoterapia${p.tutor ? ` — paciente: ${nom(p)}` : ""}`, base, iva: 0, ivaImp: 0, total: base, exenta: true, metodo, pagada: true };
  st.invoices.push(f); p.bonoTotal = n; p.bonoRest = n; return f;
}
// Factura rectificativa (serie R): anula una factura emitida, que nunca se borra. La sesión queda libre para refacturar o anular.
function rectificar(id, motivo) {
  const f = S.invoices.find(x => x.id === id); if (!f) throw new DomainError("Factura no encontrada.");
  if (f.rectifica) throw new DomainError("Una factura rectificativa no se puede rectificar.");
  if (f.rectificadaPor) throw new DomainError("Esta factura ya está rectificada.");
  const fecha = today(), serie = `R${fecha.slice(0, 4)}`, sec = Math.max(0, ...S.invoices.filter(x => x.serie === serie).map(x => x.sec)) + 1;
  const r = { ...f, id: S.nextId.inv++, serie, sec, numero: `${serie}-${String(sec).padStart(3, "0")}`, fecha, base: -f.base, ivaImp: -f.ivaImp, total: -f.total,
    concepto: `Rectifica la factura ${f.numero} (${fCorta(f.fecha)}): ${motivo || "anulación"}`, rectifica: f.id, rectificadaPor: null };
  S.invoices.push(r); f.rectificadaPor = r.id;
  const a = apptById(f.apptId); if (a && a.invoiceId === f.id) a.invoiceId = null;
  if (f.bono) { const p = patById(f.patientId); p.bonoTotal = 0; p.bonoRest = 0; }
  return r;
}
function nextNumber(st, serie) {
  const sec = Math.max(0, ...st.invoices.filter(f => f.serie === serie).map(f => f.sec)) + 1;
  return { serie, sec, numero: `${serie}-${pad(sec).padStart(3, "0")}` };
}
function createInvoice(st, apptId, o = {}) {
  const a = st.appts.find(x => x.id === apptId); if (!a) throw new DomainError("Cita no encontrada.");
  if (a.invoiceId) throw new DomainError("Esta sesión ya tiene factura.");
  if (a.usaBono) throw new DomainError("Sesión incluida en el bono: el bono ya se facturó al venderlo.");
  const p = st.patients.find(x => x.id === a.patientId);
  const fecha = o.fecha || today(); const { serie, sec, numero } = nextNumber(st, Number(fecha.slice(0, 4)));
  const iva = o.iva ?? (a.terapia === "FORMACION" ? 21 : 0), base = a.precio, ivaImp = Math.round(base * iva) / 100;
  const f = { id: st.nextId.inv++, serie, sec, numero, fecha, patientId: p.id, psi: a.psi, apptId: a.id,
    ...clienteDe(p),
    concepto: o.concepto || `${a.terapia === "FORMACION" ? `Formación: ${nom(p)}` : iva ? "Servicio no sanitario" : "Sesión de psicoterapia"} (${fCorta(a.inicio)})${p.tutor ? ` — paciente: ${nom(p)}` : ""}`,
    base, iva, ivaImp, total: Math.round((base + ivaImp) * 100) / 100, exenta: !iva, metodo: a.metodo, pagada: a.pagado };
  st.invoices.push(f); a.invoiceId = f.id; return f;
}
function markPaid(apptId, metodo, factura) {
  const a = apptById(apptId); if (!a) throw new DomainError("Cita no encontrada.");
  if (a.estado === "CANCELADA") throw new DomainError("La cita está cancelada.");
  if (a.usaBono) throw new DomainError("Esta sesión ya está pagada con el bono.");
  a.pagado = true; a.metodo = metodo; a.pagoFecha = today();
  const f0 = S.invoices.find(f => f.id === a.invoiceId); if (f0) { f0.pagada = true; f0.metodo = metodo; }
  if ((a.estado === "PROGRAMADA" || a.estado === "CONFIRMADA") && a.inicio <= nowISO()) setStatus(a.id, "REALIZADA");
  return { a, f: factura && !a.invoiceId ? createInvoice(S, a.id) : null };
}
function addNote(pid, autor, texto) {
  if (!texto.trim()) throw new DomainError("La nota está vacía.");
  const n = { id: S.nextId.note++, patientId: pid, autor, fecha: nowISO(), texto: texto.trim() }; S.notes.push(n); return n;
}
const invoicesOfMonth = (ym, psi) => { const { from, to } = monthRange(ym); return S.invoices.filter(f => f.fecha >= from && f.fecha <= to && (!psi || f.psi === psi)).sort((a, b) => String(a.serie).localeCompare(String(b.serie)) || a.sec - b.sec); };
function breakdown(ym) {
  const { from, to } = monthRange(ym); const citas = between(from, to); const facts = invoicesOfMonth(ym);
  return psicologos().map(s => {
    const mine = citas.filter(c => c.psi === s.id), done = mine.filter(c => c.estado === "REALIZADA");
    const prod = done.reduce((t, c) => t + c.precio, 0), cobr = done.filter(c => c.pagado).reduce((t, c) => t + c.precio, 0);
    const f = facts.filter(x => x.psi === s.id);
    return { s, realizadas: done.length, noAsistio: mine.filter(c => c.estado === "NO_ASISTIO").length, prod, cobr, pend: prod - cobr, fact: f.reduce((t, x) => t + x.total, 0), nf: f.length };
  });
}
const unbilled = psi => S.appts.filter(a => a.estado === "REALIZADA" && !a.invoiceId && !a.usaBono && (!psi || a.psi === psi)).sort((a, b) => b.inicio.localeCompare(a.inicio));

// ---------------------------------------------------------------- permisos (sesión simulada)
let userId = 1;
let AUTH = null; // usuario con sesión iniciada: su perfil queda fijo hasta "Salir"
try { userId = Number(localStorage.getItem("pl-user")) || 1; } catch {}
const me = () => staffById(userId) || S.staff[0];
const isDir = u => u.rol === "direccion" || !!u.direccion;
const careTeam = (u, p) => u.rol === "psicologo" && (p.psi === u.id || p.compartido.includes(u.id));
const canClinical = careTeam;
const canAdmin = (u, p) => isDir(u) || careTeam(u, p);
const canSeeAppt = (u, a, p) => isDir(u) || a.psi === u.id || (p ? careTeam(u, p) : false);
const canBill = (u, psi) => isDir(u) || u.id === psi;
// Facturación de todo el centro: solo quien tiene "direccion" (Ana María). Si nadie lo tiene (demo genérica), Dirección/Administración.
const verFact = u => !!u.direccion || (u.rol === "direccion" && !S.staff.some(s => s.direccion));
const sinFact = u => u.rol === "direccion" && !verFact(u); // p. ej. Secretaría: cobra y entrega facturas, pero no ve los números del centro
const fScope = u => verFact(u) ? null : u.id;

// ---------------------------------------------------------------- búsqueda de nombres
const hasWord = (h, w) => new RegExp(`(^|\\s)${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`).test(h);
function matchPerson(text, people) {
  const n = norm(text).replace(/:/g, " ");
  const sc = people.map(p => {
    const nm = norm(p.nombre), aps = norm(p.apellidos).split(" ").filter(Boolean); let score = 0;
    if (nm && hasWord(n, nm)) { score = 1 + nm.split(" ").length / 10; const k = aps.filter(a => hasWord(n, a)).length; if (k) score = 2 + k; }
    else if (aps.length && aps.every(a => hasWord(n, a))) score = 1.5;
    return { p, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
  if (!sc.length) return { ambiguous: [] };
  const top = sc.filter(x => x.score === sc[0].score);
  return top.length > 1 ? { ambiguous: top.map(x => x.p) } : { match: top[0].p, ambiguous: [] };
}

// ---------------------------------------------------------------- intérprete local
const NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20 };
const digits = n => n.replace(new RegExp(`\\b(${Object.keys(NUM).join("|")})\\b`, "g"), w => String(NUM[w]));
const DSEM = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
function parseFecha(n, hoy, past = false) {
  let m;
  if (/pasado manana/.test(n)) return addDays(hoy, 2);
  if (/(^|\s)manana/.test(n.replace(/(de|por) la manana/g, ""))) return addDays(hoy, 1);
  if (/\bhoy\b/.test(n)) return hoy;
  if (/\bayer\b/.test(n)) return addDays(hoy, -1);
  if ((m = n.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/))) { const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : +hoy.slice(0, 4); return `${y}-${pad(+m[2])}-${pad(+m[1])}`; }
  if ((m = n.match(new RegExp(`\\b(?:el |dia )?(\\d{1,2}) de (${MESES.join("|")})(?: de (\\d{4}))?`)))) {
    const mes = MESES.indexOf(m[2]) + 1; let y = m[3] ? +m[3] : +hoy.slice(0, 4);
    if (!m[3] && `${y}-${pad(mes)}-${pad(+m[1])}` < hoy) y++; return `${y}-${pad(mes)}-${pad(+m[1])}`;
  }
  for (let i = 0; i < 7; i++) if (new RegExp(`\\b${DSEM[i]}\\b`).test(n)) { let diff = (i - parseYMD(hoy).getDay() + 7) % 7; if (!diff && /(que viene|proximo|siguiente)/.test(n)) diff = 7; else if (past && diff > 0 && !/(que viene|proximo|siguiente)/.test(n)) diff -= 7; return addDays(hoy, diff); }
  if ((m = n.match(/\b(?:el|del|dia) (\d{1,2})\b(?! de la| a las| (?:minutos|horas|euros|sesiones))/)) && +m[1] >= 1 && +m[1] <= 31) { const t = parseYMD(hoy); const c = new Date(t.getFullYear(), t.getMonth(), +m[1]);
    if (past && toYMD(c) > hoy) c.setMonth(c.getMonth() - 1); else if (!past && toYMD(c) < hoy) c.setMonth(c.getMonth() + 1); return toYMD(c); }
  return null;
}
function parseHora(nIn) {
  const n = digits(nIn);
  const m = n.match(/\ba las? (\d{1,2})(?:(?::|\.|h)(\d{2}))?(?: ?h(?:oras)?)?( y media| y cuarto| menos cuarto)?/) || n.match(/\b(\d{1,2}):(\d{2})\b/) || n.match(/\b(\d{1,2}) ?h\b/);
  if (!m) return null;
  let h = +m[1], min = m[2] ? +m[2] : 0; const x = m[3]?.trim();
  if (x === "y media") min = 30; if (x === "y cuarto") min = 15; if (x === "menos cuarto") { h--; min = 45; }
  if (/(de|por) la (tarde|noche)/.test(n) && h < 12) h += 12; else if (!/(de|por) la manana/.test(n) && h >= 1 && h <= 7) h += 12;
  return h > 23 || min > 59 ? null : `${pad(h)}:${pad(min)}`;
}
function parseDesp(n) {
  if (/\b(online|on line|en linea|videollamada|telematic[ao]|por video)\b/.test(n)) return "ONLINE";
  const m = digits(n).match(/despacho (?:numero )?(\d)/); return m && "1234".includes(m[1]) ? `D${m[1]}` : null;
}
const parseMetodo = n => /bizum/.test(n) ? "BIZUM" : /efectivo|metalico/.test(n) ? "EFECTIVO" : /transferencia/.test(n) ? "TRANSFERENCIA" : "TARJETA";
function parseMes(n, hoy) {
  if (/mes pasado|mes anterior/.test(n)) return shiftMonth(monthOf(hoy), -1);
  const i = MESES.findIndex(m => new RegExp(`\\b${m}\\b`).test(n));
  if (i >= 0) { let y = +hoy.slice(0, 4); if (`${y}-${pad(i + 1)}` > monthOf(hoy)) y--; return `${y}-${pad(i + 1)}`; }
  return null;
}
function localParse(text) {
  const hoy = today(), n = norm(text).replace(/:/g, " : ");
  const pac = matchPerson(n, S.patients);
  const paciente = pac.match ? nom(pac.match) : pac.ambiguous[0]?.nombre || "";
  let resto = n; if (pac.match) norm(nom(pac.match)).split(" ").forEach(w => resto = resto.replace(new RegExp(`\\b${w}\\b`), " "));
  const psiM = matchPerson(resto, psicologos()).match; const psicologo = psiM ? nom(psiM) : null;
  const crear = /(nueva cita|crea|programa|reserva|agenda (una|cita|para|a)|citame|apunta a|pon a|cuadra|dame cita|quiero (una )?cita)/.test(n);
  // ---- Órdenes de gestión
  if (/(lista de espera|en espera)/.test(n)) {
    if (/(quita|quitale|saca|sacale|borra|elimina|retira|ya no)/.test(n)) return { type: "espera_quitar", paciente: paciente || null, nombre: paciente ? null : nombreLibre(text) };
    if (/(apunta|apuntame|anota|pon|mete|anade|incluye|agrega|registra)/.test(n)) return parseEspera(text, n, paciente, psicologo);
    return { type: "espera_ver", psicologo };
  }
  if (!/caja/.test(n) && !paciente && (/(cierra|cerrar|cierrame|bloquea|bloquear|bloqueame) (mi |la |el |las |los )?(agenda|centro|consulta|dia|tarde|manana|semana)|\bcierres?\b(?! de caja)|reabre|abre (mi|la) agenda|anula (mis|las) vacaciones|\bvacaciones\b|asuntos propios|dia libre|de baja\b|(me cojo|se coge|cogerme)|no (estoy|estare|esta|estara|vengo|viene|vendra|trabajo|trabaja|paso consulta|pasa consulta)\b/.test(n))) return parseCierre(n, psicologo);
  if (/huecos? (de )?(urgencia|emergencia)/.test(n) && (/\b(mis?|me)\b/.test(n) || /^(pon|ponme|anade|reserva|quita|quitame|borra|elimina|cambia|mueve)\b/.test(n))) {
    const d = DSEM.findIndex((x, i) => i > 0 && new RegExp(`\\b${x}`).test(n)), h = parseHora(n);
    const accion = /(quita|borra|elimina|anula)/.test(n) ? "quitar" : /(pon|anade|reserva|cambia|mueve|quiero)/.test(n) ? "poner" : "ver";
    return { type: "urg_config", accion, dia: d > 0 ? d : null, hora: h };
  }
  if (/(urgen|emergencia|cuanto antes|lo antes posible|atencion rapida|crisis|hueco rapido)/.test(n) && !/\bnota\b|historia/.test(n))
    return { type: "urgencia", paciente: paciente || null, psicologo };
  if (/(que puedo (decir|pedir|hacer)|que sabes hacer|que ordenes|ayuda con la voz|como te hablo)/.test(n)) return { type: "ayuda" };
  if (/^(abre|abreme|ve a|vete a|ir a|llevame|pasa a|cambia a|vuelve a|ensename la (ficha|pantalla)|muestrame la (ficha|pantalla))\b/.test(n) || /^(abre|ensename|muestrame) (la |el )?(ficha|historia|expediente|banco|facturacion|equipo|inicio|ayuda|pacientes)\b/.test(n)) {
    const sec = /(ficha|historia|expediente)/.test(n) && paciente ? "paciente" : /banco|conciliaci/.test(n) ? "banco" : /factur/.test(n) ? "facturacion" : /paciente/.test(n) ? "pacientes" : /equipo|psicolog/.test(n) ? "equipo" : /ayuda|guia/.test(n) ? "ayuda" : /inicio|portada|principal/.test(n) ? "inicio" : /agenda|calendario|citas/.test(n) ? "agenda" : paciente ? "paciente" : null;
    if (sec) return { type: "navegar", seccion: sec, paciente: paciente || null, psicologo, fecha: parseFecha(n, hoy) };
  }
  if (/(recordatorio|recuerdale|recuerdales|avisa(r|les)? a (los|las) pacientes|whatsapp|manda(r)? (los )?avisos)/.test(n))
    return { type: "recordatorios", fecha: parseFecha(n, hoy) || addDays(hoy, 1), psicologo };
  if (/(da(r)? de alta|alta (de |a )?(un |una )?(nuev[oa] )?(paciente|nin[oa]|chic[oa]|adolescente|menor|pareja)|nuev[oa] paciente|registra(r)? (a )?(un |una )?(nuev[oa] )?paciente|crea(r)? (la )?ficha)/.test(n))
    return parseAlta(text, n, psicologo);
  if (/(factura(r|me)?|emite|emitir|genera|generar|haz) (todas|todo lo cobrado|las (facturas )?pendientes|las que faltan|lo pendiente)|facturas (pendientes|que faltan)( de emitir)?|emite las facturas/.test(n) && !paciente)
    return { type: "facturar_pendientes" };
  if (/\b(descarga|descargame|exporta|exportame|bajame|baja|saca|sacame|imprime|imprimeme|dame el (csv|excel|pdf))\b/.test(n) && /(csv|excel|liquidaci|factura|pdf|listado)/.test(n))
    return { type: "exportar", que: /liquidaci|por psicolog/.test(n) ? "liquidacion" : paciente && /(factura|pdf)/.test(n) ? "pdf" : "facturas", mes: parseMes(n, hoy), paciente: paciente || null };
  if (/(caja|cierre del dia|cierre de hoy|(hemos|se ha|has|ha) cobrado (hoy|ayer|el)|cobros de (hoy|ayer)|cuanto (hemos|se ha) cobrado (hoy|ayer))/.test(n) && !/\bmes\b|semana/.test(n) && !/(marca|registra)/.test(n))
    return { type: "caja", fecha: parseFecha(n, hoy, true) || hoy };
  if (!paciente && !crear && !/(factur|ingres|liquidaci|dinero|cobr)/.test(n) && /(^(buenos dias|buenas tardes|buenas noches|buenas)\b|resumen|como (va|viene|esta|pinta) (el dia|la semana|hoy|manana|la cosa)|que (hay|tenemos) (para )?(hoy|manana|esta semana)|parte del dia|novedades|ponme al dia|que tengo pendiente)/.test(n))
    return { type: "resumen", periodo: /semana/.test(n) ? "semana" : /manana/.test(n.replace(/(de|por) la manana|buenos dias/g, "")) ? "manana" : "hoy" };
  // Nota clínica
  if (/\bnota\b|\bhistoria\b|ficha clinica|\banota en\b/.test(n) && !crear) {
    if (!paciente) return { type: "desconocido", motivo: "No he identificado a qué paciente corresponde la nota." };
    const k = text.indexOf(":"); let contenido = k >= 0 ? text.slice(k + 1) : "";
    if (!contenido.trim()) { const tk = new Set(norm(paciente).split(" ")); const ws = text.trim().split(/\s+/); let last = -1; ws.forEach((w, i) => { if (i < 14 && tk.has(norm(w))) last = i; }); contenido = last >= 0 ? ws.slice(last + 1).join(" ") : ""; }
    return { type: "nota_sesion", paciente, contenido: contenido.trim().replace(/^[,.;\s]+/, "").replace(/^que\s+/i, "") };
  }
  // Pendientes de cobro
  if (/(pendiente|sin cobrar|sin pagar|por cobrar|\bdeben?\b|deuda)/.test(n) && !/(marca|registra|ha pagado|cobra a)/.test(n))
    return { type: "consultar_pendientes", psicologo };
  // Disponibilidad
  if (/(libre|huecos?|disponib|ocupado|esta (el|la) despacho)/.test(n) && !crear)
    return { type: "consultar_disponibilidad", fecha: parseFecha(n, hoy) || hoy, hora: parseHora(n), despacho: parseDesp(n), psicologo };
  // Facturación
  if (/(cuant|resumen|liquidaci|ingres|recaud|total|balance|como vamos)/.test(n) && /(factur|ingres|cobr|recaud|liquidaci|gan|dinero)/.test(n) && !/(genera|hazle|emite|haz (la|una) factura)/.test(n))
    return { type: "consultar_facturacion", mes: parseMes(n, hoy), psicologo: /cada/.test(n) ? null : psicologo };
  // Agenda
  if ((/^(que|cuales|cuantas|cuando|dime|muestrame|ensename|lee|tiene|tengo|hay|como tengo|como tiene)\b/.test(n) || /(que citas|citas tiene|citas tengo|citas hay|agenda de|mi agenda|tengo hoy|tengo manana)/.test(n))
    && /cita|agenda|tengo|tiene|hay|sesion|taller|es el/.test(n) && !crear)
    return { type: "consultar_agenda", psicologo, fecha: parseFecha(n, hoy), paciente: paciente || null };
  // Mover cita
  if (/\b(mueve|mover|muevele|cambia|cambiar|cambiale|pasa|pasar|pasale|traslada|trasladar|aplaza|aplazar|retrasa|adelanta|reprograma|reubica)\b/.test(n) && /(cita|sesion)/.test(n) && paciente && !/(nueva cita|crea |reserva|programa una)/.test(n)) {
    const cut = [...n.matchAll(/\b(al|para el|para|a el|hasta el)\s/g)].filter(m => /^(al|para el|para|a el|hasta el)\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo|manana|pasado|dia|\d|hoy|las?)/.test(n.slice(m.index))).pop();
    const dest = cut ? n.slice(cut.index) : n, orig = cut ? n.slice(0, cut.index) : "";
    const fecha = parseFecha(dest.replace(/^al\b/, "el"), hoy), hora = parseHora(dest) || parseHora(n);
    if (!fecha && !hora) return { type: "desconocido", motivo: "¿A qué día u hora quieres mover la cita?" };
    return { type: "mover_cita", paciente, fechaOrigen: parseFecha(orig, hoy), fecha, hora, despacho: parseDesp(dest) };
  }
  // Pago
  if (/(pagad|pago|pagar|cobrad|cobra|abonad|bizum|transferencia|efectivo|tarjeta)/.test(n) && !crear) {
    const pacP = paciente || nombreCita(text);
    if (!pacP) return { type: "desconocido", motivo: "No he identificado al paciente del pago." };
    return { type: "registrar_pago", paciente: pacP, fecha: parseFecha(n, hoy, true), metodo: parseMetodo(n), generarFactura: /factura/.test(n) };
  }
  // Cambio de estado
  let estado = null;
  if (/(cancela|anula|borra|elimina|desconvoca|quita la cita|no (puede|podra|va a poder) venir|no viene\b|no vendra)/.test(n)) estado = "CANCELADA";
  else if (/no (ha )?(asistio|asistido|vino|venido|ha venido|se presento|se ha presentado|acudio|aparecio)|falto/.test(n)) estado = "NO_ASISTIO";
  else if (/confirma(r)? (la )?(cita|sesion)|marca(la)? como confirmada|cita confirmada|ha confirmado/.test(n)) estado = "CONFIRMADA";
  else if (/realizad[ao]|completad[ao]|\bhech[ao]\b|terminad[ao]|ha terminado|ya ha venido|ha venido|ha asistido|asistio\b/.test(n)) estado = "REALIZADA";
  const pacE = estado && (paciente || nombreCita(text));
  if (estado) return pacE ? { type: "cambiar_estado_cita", paciente: pacE, fecha: parseFecha(n, hoy, estado === "NO_ASISTIO" || estado === "REALIZADA"), estado } : { type: "desconocido", motivo: "No he identificado al paciente de la cita." };
  // Nueva cita
  if (crear || /(cita|sesion|agenda)/.test(n)) {
    const pacC = paciente || nombreCita(text);
    if (!pacC) return { type: "desconocido", motivo: "No he identificado al paciente para la cita." };
    const fecha = parseFecha(n, hoy);
    if (!fecha) return { type: "desconocido", motivo: "Me falta el día de la cita." };
    const d = n.match(/(\d{2,3}) minutos/);
    return { type: "crear_cita", paciente: pacC, psicologo, fecha, hora: parseHora(n), despacho: parseDesp(n), duracionMin: d ? +d[1] : null };
  }
  return { type: "desconocido", motivo: "No he entendido la orden." };
}

function parseCierre(n, psicologo) {
  const hoy = today();
  const accion = /^(quien|quienes|que|cuando|cuales|hay|dime|tiene|tienes)\b|que cierres|cierres hay|esta de vacaciones|estan de vacaciones/.test(n) && !/(cierra|bloquea|pon)/.test(n) ? "ver"
    : /(quita|quitame|anula|elimina|borra|cancela|reabre|abre (mi|la) agenda|desbloquea)/.test(n) ? "quitar" : "poner";
  const quien = /\b(centro|todo el equipo|todas|todos)\b/.test(n) ? "centro" : psicologo || (/\b(mi|mis|me|cojo|estoy|estare|vengo|trabajo|paso)\b/.test(n) ? "yo" : null);
  let desde = null, hasta = null, m;
  if (/(semana que viene|proxima semana|siguiente semana)/.test(n)) { desde = addDays(startOfWeek(hoy), 7); hasta = addDays(desde, 5); }
  else if (/esta semana/.test(n)) { desde = hoy; hasta = addDays(startOfWeek(hoy), 5); }
  else if ((m = n.match(/\b(?:del?|desde el|desde)\s+(.+?)\s+(?:al|hasta el|hasta)\s+(.+)$/))) { desde = parseFecha("el " + m[1].replace(/^el /, ""), hoy); hasta = parseFecha("el " + m[2].replace(/^el /, ""), hoy); if (desde && hasta && hasta < desde) { const y = +hasta.slice(0, 4) + 1; hasta = `${y}${hasta.slice(4)}`; } }
  if (!desde) desde = hasta = parseFecha(n, hoy);
  let hIni = null, hFin = null;
  if ((m = digits(n).match(/\bde (\d{1,2})(?:[:.](\d{2}))? a (\d{1,2})(?:[:.](\d{2}))?/))) { const f = (h, mm) => { h = +h; if (h >= 1 && h <= 7) h += 12; return `${pad(h)}:${mm || "00"}`; }; hIni = f(m[1], m[2]); hFin = f(m[3], m[4]); }
  else if (/(por|de) la manana/.test(n)) { hIni = "08:00"; hFin = "14:00"; } else if (/(por|de) la tarde|la tarde/.test(n)) { hIni = "14:00"; hFin = "21:00"; }
  const motivo = /vacacion/.test(n) ? "VACACIONES" : /(formaci|congreso|curso|jornada|supervisi)/.test(n) ? "FORMACION" : /(baja|enferm|medic|operaci)/.test(n) ? "BAJA" : /(personal|asunto|propio|familiar|libre)/.test(n) ? "PERSONAL" : null;
  return { type: "cierre", accion, quien, desde, hasta, hIni, hFin, motivo, motivoDicho: !!motivo };
}
// Nombre que no está en la base (paciente nuevo o mal dictado): «cita con/para X…», «cobra a X…».
const PARA_NOMBRE = new Set("hoy manana pasado el la los las a al en con para por de del que este esta proximo proxima siguiente lunes martes miercoles jueves viernes sabado domingo dia semana despacho online sesion cita hora horas y o su sus mi mis tarde noche bizum efectivo tarjeta transferencia euros".split(" "));
function nombreCita(text) {
  const re = /\b(?:con|para|a|al|de)\s+((?:[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+\s*){1,6})/g; let m;
  const staff = new Set(S.staff.map(x => norm(x.nombre)));
  while ((m = re.exec(text))) {
    const ws = m[1].trim().split(/\s+/), out = [];
    for (const w of ws) { const k = norm(w); if (PARA_NOMBRE.has(k) && !(out.length && /^(de|del)$/.test(k))) break; out.push(w); if (out.length >= 4) break; }
    while (out.length && /^(de|del)$/i.test(out[out.length - 1])) out.pop();
    if (!out.length || staff.has(norm(out[0])) || /^(cita|sesion|nuevo|nueva|paciente)$/.test(norm(out[0]))) continue;
    return out.map(w => /^(de|del)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)).join(" ");
  }
  return "";
}
function nombreLibre(text) {
  text = text.replace(/\s*\b(en|de|a)\s+(la\s+)?lista\s+de\s+espera\b\s*(a\s+)?/i, " ").replace(/\s+/g, " ");
  const m = text.match(/(?:apunta|apúntame|anota|pon|mete|añade|incluye|agrega|registra|quita|saca|borra|elimina|retira)\s+(?:a\s+)?(?:(?:la|el|un|una)\s+)?(?:(?:niñ[oa]|chic[oa]|señora?|paciente)\s*,?\s+)?([^,.;:\d]+?)(?=\s*(?:,|\.|;|:|\s+(?:en|de)\s+(?:la\s+)?(?:lista|espera)|\s+tel|\s+m[oó]vil|\s+con\s|\s+para\s|\s+(?:los|las)\s|\s+por\s|\s+(?:de\s+)?(?:terapia|pareja)|\s+\d|\s+su\s|$))/i);
  return m ? m[1].trim().split(/\s+/).map(w => /^(de|del|la|y)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)).join(" ") : "";
}
function parseEspera(text, n, paciente, psicologo) {
  const dias = DSEM.map((d, i) => new RegExp(`\\b${d}`).test(n) ? i : -1).filter(i => i > 0);
  const franja = /(por la|de|las|por las) mananas?|\bmananas\b/.test(n) ? "manana" : /tardes?\b/.test(n) ? "tarde" : null;
  const al = parseAlta(text, n, psicologo);
  return { type: "espera_apuntar", paciente: paciente || null, nombre: paciente ? null : nombreLibre(text), telefono: al.telefono, terapia: al.terapia, tutor: al.tutor, psicologo, dias: dias.length ? dias : null, franja, nota: "" };
}
function parseAlta(text, n, psicologo) {
  const m = text.match(/(?:paciente|alta)\s+(?:(?:de|a|al|para)\s+)?(?:(?:un|una|el|la)\s+)?(?:nuev[oa]\s+)?(?:paciente\s+)?(?:(?:niñ[oa]|chic[oa]|adolescente|menor|pareja|señora?)\s*,?\s+)?(?:(?:que se llama|llamad[ao]|a)\s+)?([^,.;:\d]+?)(?=\s*(?:,|\.|;|:|\s+tel|\s+m[oó]vil|\s+con\s|\s+para\s|\s+(?:de\s+)?(?:terapia|pareja|famil|adult|niñ|adolesc|emdr|vida)|\s+terapia|\s+precio|\s+a\s+\d|\s+\d|\s+menor|\s+su\s|\s+madre|\s+padre|\s+tutor|$))/i);
  let nombre = m ? m[1].trim().replace(/^(un|una|el|la)\s+/i, "").replace(/(\s+(de|del|con|y|para|en))+$/i, "") : "";
  nombre = nombre.split(/\s+/).filter(Boolean).map(w => /^(de|del|la|las|los|y)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)).join(" ");
  const tel = (text.match(/(\+?\d[\d\s]{7,}\d)/) || [])[1]?.replace(/\s+/g, " ").trim() || null;
  const terapia = /pareja|famil/.test(n) ? "PAREJAS_FAMILIAS" : /\bnin[oa]s?\b|infantil/.test(n) ? "NINOS" : /adolescen/.test(n) ? "ADOLESCENTES" : /consagrad|religios|sacerdot|monja/.test(n) ? "CONSAGRADOS" : /emdr|trauma/.test(n) ? "EMDR" : /formaci|taller/.test(n) ? "FORMACION" : "ADULTOS";
  const pr = digits(n).match(/(\d{2,3}) ?(euros|eur|€)/);
  const tut = text.match(/(?:su\s+)?(madre|padre|tutor[a]?)\s+(?:es\s+|se llama\s+)?([A-ZÁÉÍÓÚÑ][^,.;\d]*?)(?=\s*(?:,|\.|;|\s+tel|\s+con\s|$))/);
  return { type: "alta_paciente", nombre, telefono: tel, terapia, psicologo, precio: pr ? +pr[1] : null, tutor: tut ? `${tut[2].trim()} (${tut[1].toLowerCase()})` : null };
}

// ---------------------------------------------------------------- intérprete con Claude
let sampleFn = null, claudeOff = false, claudeGranted = false, runId = 0;
const TYPES = ["crear_cita", "mover_cita", "nota_sesion", "registrar_pago", "cambiar_estado_cita", "consultar_agenda", "consultar_disponibilidad", "consultar_pendientes", "consultar_facturacion", "resumen", "recordatorios", "caja", "facturar_pendientes", "exportar", "navegar", "alta_paciente", "ayuda", "espera_apuntar", "espera_ver", "espera_quitar", "urgencia", "urg_config", "cierre", "desconocido"];
async function claudeParse(text) {
  if (!sampleFn || claudeOff) return null;
  const hoy = today(), u = me();
  const prompt = `Eres el intérprete de órdenes de voz de un centro de psicología en León (España).
Convierte la orden en UN objeto JSON y devuelve solo ese JSON.
Hoy es ${DIAS[parseYMD(hoy).getDay()]} ${hoy}, son las ${nowISO().slice(11)}. "El jueves" = el próximo jueves (hoy si hoy es jueves).
Usuario activo: ${u.etiqueta} (${u.rol}).
Psicólogos: ${psicologos().map(nom).join("; ")}.
Pacientes: ${S.patients.map(nom).join("; ")}.
El texto viene de un dictado: corrige errores evidentes en los nombres.
Formas posibles (usa null cuando no se diga):
{"type":"crear_cita","paciente":"...","psicologo":null,"fecha":"YYYY-MM-DD","hora":"HH:mm (24h; sin mañana/tarde, 1-7 son de la tarde) o null si no la dice","despacho":"D1|D2|D3|D4|ONLINE|null","duracionMin":null}
{"type":"mover_cita","paciente":"...","fechaOrigen":"YYYY-MM-DD|null (día de la cita actual)","fecha":"YYYY-MM-DD|null (día nuevo)","hora":"HH:mm|null (hora nueva)","despacho":null}
{"type":"consultar_disponibilidad","fecha":"YYYY-MM-DD","hora":"HH:mm|null","despacho":"D1|D2|D3|D4|ONLINE|null","psicologo":null}
{"type":"consultar_pendientes","psicologo":null}
{"type":"nota_sesion","paciente":"...","contenido":"texto de la nota, limpio y bien puntuado, sin el preámbulo de la orden"}
{"type":"registrar_pago","paciente":"...","fecha":"YYYY-MM-DD|null","metodo":"BIZUM|EFECTIVO|TRANSFERENCIA|TARJETA","generarFactura":true|false}
{"type":"cambiar_estado_cita","paciente":"...","fecha":"YYYY-MM-DD|null","estado":"PROGRAMADA|CONFIRMADA|REALIZADA|CANCELADA|NO_ASISTIO"}
{"type":"consultar_agenda","psicologo":null,"fecha":"YYYY-MM-DD|null","paciente":"...|null (si preguntan por las citas de un paciente)"}
{"type":"consultar_facturacion","mes":"YYYY-MM|null","psicologo":null}
{"type":"resumen","periodo":"hoy|manana|semana"}
{"type":"recordatorios","fecha":"YYYY-MM-DD (por defecto mañana)","psicologo":null}
{"type":"caja","fecha":"YYYY-MM-DD"}
{"type":"facturar_pendientes"}
{"type":"exportar","que":"facturas|liquidacion|pdf","mes":"YYYY-MM|null","paciente":"...|null (solo para pdf)"}
{"type":"navegar","seccion":"inicio|agenda|pacientes|paciente|facturacion|banco|equipo|ayuda","paciente":null,"psicologo":null,"fecha":null}
{"type":"alta_paciente","nombre":"Nombre Apellidos","telefono":null,"terapia":"ADULTOS|NINOS|ADOLESCENTES|PAREJAS_FAMILIAS|CONSAGRADOS|EMDR|FORMACION","psicologo":null,"precio":null,"tutor":"Nombre (madre|padre)|null"}
{"type":"ayuda"}
{"type":"espera_apuntar","paciente":"...|null si no es paciente","nombre":"Nombre Apellidos si no es paciente|null","telefono":null,"terapia":"ADULTOS|...|null","tutor":null,"psicologo":null,"dias":[1,2,3,4,5]|null,"franja":"manana|tarde|null","nota":""}
{"type":"espera_ver","psicologo":null}
{"type":"espera_quitar","paciente":"...|null","nombre":"...|null"}
{"type":"urgencia","paciente":"...|null","psicologo":null}
{"type":"cierre","accion":"poner|quitar|ver","quien":"yo|centro|Nombre de la psicóloga|null","desde":"YYYY-MM-DD|null","hasta":"YYYY-MM-DD|null","hIni":"HH:mm|null","hFin":"HH:mm|null","motivo":"VACACIONES|PERSONAL|FORMACION|BAJA|CIERRE|OTRO|null"}  (cierre de agenda por vacaciones, asuntos propios, etc.)
{"type":"urg_config","accion":"poner|quitar|ver","dia":1-6|null (1=lunes),"hora":"HH:mm|null"}  (la profesional configura SUS huecos de urgencia)
{"type":"desconocido","motivo":"qué falta o no se entiende, en español"}
Orden: ${JSON.stringify(text)}`;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
    const v = await Promise.race([sampleFn.json(prompt, { modelTier: "default", signal: ctl.signal }), new Promise(r => setTimeout(() => r(null), 15500))]);
    clearTimeout(t); if (v) claudeGranted = true;
    if (!v || typeof v !== "object" || !TYPES.includes(v.type)) return null;
    for (const k of ["paciente", "psicologo", "fecha", "fechaOrigen", "hora", "mes", "despacho", "duracionMin"]) if (v[k] === "null" || v[k] === "") v[k] = null;
    if (v.type === "crear_cita" && !(/^\d{4}-\d{2}-\d{2}$/.test(v.fecha || "") && (v.hora == null || /^\d{2}:\d{2}$/.test(v.hora)))) return null;
    if (v.type === "mover_cita" && !v.fecha && !v.hora) return null;
    if (v.type === "crear_cita" && v.despacho && !DESPACHOS.includes(v.despacho)) v.despacho = null;
    if (v.type === "registrar_pago" && !METODOS.includes(v.metodo)) v.metodo = "TARJETA";
    if (v.type === "cambiar_estado_cita" && !ESTADOS.includes(v.estado)) return null;
    for (const k of ["paciente", "psicologo", "fecha", "mes", "despacho", "duracionMin"]) if (v[k] === "null") v[k] = null;
    if (v.type === "consultar_agenda" && !/^\d{4}-\d{2}-\d{2}$/.test(v.fecha || "")) v.fecha = null;
    return v;
  } catch (e) {
    if (e && (e.code === "not_granted" || e.code === "unavailable")) claudeOff = true;
    return null;
  }
}

// ---------------------------------------------------------------- resolver y ejecutar
function findPat(name) {
  const r = matchPerson(name || "", S.patients);
  if (r.match) return { p: r.match };
  if (r.ambiguous.length) return { error: `Hay varios pacientes que encajan: ${r.ambiguous.map(nom).join(", ")}. Di también el apellido.`, similares: r.ambiguous, ambiguo: true };
  return { error: `No encuentro al paciente "${name}".`, similares: similares(name) };
}
// Parecidos «de oído»: el dictado confunde b/v, ll/y, c/z/s, h muda, g/j… y a veces corta o cambia letras.
const fon = w => norm(w).replace(/h/g, "").replace(/v/g, "b").replace(/ll/g, "y").replace(/c([ei])/g, "s$1").replace(/z/g, "s").replace(/g([ei])/g, "j$1").replace(/qu/g, "k").replace(/c/g, "k").replace(/(.)\1/g, "$1");
function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return m + n; let prev = [...Array(n + 1).keys()];
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
const parecido = (a, b) => { a = fon(a); b = fon(b); if (!a || !b) return 0; if (a === b) return 1; if (a.length >= 3 && (b.startsWith(a) || a.startsWith(b))) return .85; return 1 - lev(a, b) / Math.max(a.length, b.length); };
function similares(name, n = 4) {
  const ws = norm(name || "").split(" ").filter(w => w.length > 1 && !/^(de|del|la|las|los|y|el)$/.test(w)); if (!ws.length) return [];
  return S.patients.map(p => {
    const ps = norm(nom(p)).split(" ").filter(w => w.length > 1 && !/^(de|del|la|las|los|y|el)$/.test(w));
    const sc = ws.map(w => Math.max(0, ...ps.map(x => parecido(w, x))));
    const media = sc.reduce((a, b) => a + b, 0) / ws.length, mejor = Math.max(...sc);
    return { p, s: ws.length > 1 ? media * .7 + mejor * .3 : mejor };
  }).filter(x => x.s >= (ws.length > 1 ? .62 : .75)).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.p);
}
// Paciente no identificado: tarjeta con los parecidos y, para citas, la opción de crearlo nuevo en el momento.
function noPat(it, engine, heard, r) {
  const dicho = (it.paciente || "").trim(), alts = (r.similares || []).filter(q => canAdmin(me(), q) || it.type === "crear_cita").map(q => ({ label: `👤 ${nom(q)} · ${staffById(q.psi).nombre}`, intent: { ...it, paciente: nom(q) } }));
  if (it.type === "crear_cita" && dicho) alts.push({ label: `➕ Es nuevo: crear «${cap(dicho)}»`, intent: { ...it, nuevo: true } });
  const msg = r.ambiguo ? "Hay varios pacientes con ese nombre. ¿Cuál es?" : alts.length > (it.type === "crear_cita" ? 1 : 0) ? `No tengo a nadie llamado «${dicho}». ¿Te refieres a alguno de estos?` : `No tengo a nadie llamado «${dicho}».`;
  if (!alts.length) return err(engine, heard, r.error);
  return { type: "confirm", engine, heard, intent: it, title: "¿Qué paciente?", action: null, fields: [["Has dicho", dicho || "—", 1]],
    warnings: [msg + (it.type === "crear_cita" ? (r.ambiguo ? "" : " Si es una persona nueva, la doy de alta y le pongo la cita a la vez.") : "")], alternatives: alts };
}
const findPsi = name => name ? matchPerson(name, psicologos()).match : undefined;
const err = (engine, heard, text) => ({ type: "error", engine, heard, text });
const deFecha = f => { const t = today(); return f === t ? "de hoy" : f === addDays(t, 1) ? "de mañana" : f === addDays(t, -1) ? "de ayer" : `del ${fLarga(f)}`; };
const citaCorta = a => `${DIAS_C[parseYMD(a.inicio.slice(0, 10)).getDay()].toLowerCase()} ${fCorta(a.inicio).slice(0, 5)} ${a.inicio.slice(11)}`;
function apptHint(pid) {
  const all = ofPatient(pid).filter(a => a.estado !== "CANCELADA"), now = nowISO();
  const prox = all.filter(a => a.inicio >= now).reverse().slice(0, 2), ult = all.find(a => a.inicio < now);
  const parts = []; if (ult) parts.push(`última ${citaCorta(ult)}`); if (prox.length) parts.push(`próxima${prox.length > 1 ? "s" : ""} ${prox.map(citaCorta).join(" y ")}`);
  return parts.length ? ` Sus citas: ${parts.join("; ")}.` : "";
}
const slotAlts = (it, psi, fecha, dur, cerca) => freeSlots(psi, fecha, dur, 4, cerca).map(x => ({ label: `${x.hora} · ${x.desp === "ONLINE" ? "Online" : x.desp}`, intent: { ...it, hora: x.hora, despacho: it.despacho && it.despacho !== "ONLINE" ? null : it.despacho } }));

function recordatorio(c) {
  const p = patById(c.patientId), s = staffById(c.psi), dia = c.inicio.slice(0, 10);
  const tel = (MENORES.includes(p.terapia) && p.tutorTel) || p.telefono, quien = p.tutor && MENORES.includes(p.terapia) ? p.tutor.replace(/\s*\(.*\)/, "").split(" ")[0] : p.nombre;
  const lugar = c.desp === "ONLINE" ? "por videollamada (te enviaremos el enlace)" : `en ${CENTRO.dir || "el centro"} (${DESP[c.desp]})`;
  const txt = `Hola ${quien}, te recordamos ${p.tutor && MENORES.includes(p.terapia) ? `la cita de ${p.nombre}` : "tu cita"} en ${CENTRO.nombre} ${fHumana(dia) === "mañana" ? "mañana" : `el ${fLarga(dia)}`} a las ${c.inicio.slice(11)} con ${s.nombre}, ${lugar}. Si no puedes venir, avísanos${CENTRO.tel ? ` en el ${CENTRO.tel}` : ""}. ¡Gracias!`;
  const num = tel ? tel.replace(/\D/g, "") : ""; return { tel, txt, url: num ? `https://wa.me/${num.length === 9 ? "34" + num : num}?text=${encodeURIComponent(txt)}` : null };
}
function resumen(u, periodo, engine, heard) {
  const hoy = today(), dir = isDir(u), scope = dir ? null : u.id, fdir = verFact(u), sec = sinFact(u);
  const from = periodo === "manana" ? addDays(hoy, 1) : hoy, to = periodo === "semana" ? addDays(startOfWeek(hoy), 6) : from;
  const citas = between(from, to, scope).filter(c => c.estado !== "CANCELADA"), ahora = nowISO();
  const prox = citas.find(c => c.inicio >= ahora), sinConf = citas.filter(c => c.estado === "PROGRAMADA" && c.inicio >= ahora);
  const sinCobrar = S.appts.filter(a => a.estado === "REALIZADA" && !a.pagado && (!scope || a.psi === scope));
  const sinFac = sec ? [] : unbilled(fScope(u)).filter(a => a.pagado);
  const mis = S.patients.filter(p => dir || careTeam(u, p)), sinCons = mis.filter(p => !p.consent), bonos = mis.filter(p => p.bonoTotal > 0 && p.bonoRest <= 1);
  const libres = periodo !== "semana" ? (dir ? psicologos() : [u]).map(s => ({ s, n: freeSlots(s.id, from, 50, 20).filter(x => `${from}T${x.hora}` >= ahora).length })) : [];
  const cuando = periodo === "manana" ? "Mañana" : periodo === "semana" ? "Esta semana" : "Hoy";
  const partes = [`${cuando} ${citas.length ? `hay ${sp(citas.length, "cita", "citas")}${dir ? " en el centro" : ""}` : "no hay citas"}${prox && periodo === "hoy" ? `; la próxima a las ${prox.inicio.slice(11)} con ${patById(prox.patientId).nombre}` : ""}.`];
  if (sinConf.length) partes.push(`${sp(sinConf.length, "está sin confirmar", "están sin confirmar")}.`);
  if (sinCobrar.length) partes.push(`${sp(sinCobrar.length, "sesión realizada sin cobrar", "sesiones realizadas sin cobrar")}${sec ? "" : ` (${eur(sinCobrar.reduce((t, a) => t + a.precio, 0))})`}.`);
  if (sinFac.length) partes.push(`${sp(sinFac.length, "cobro sin factura", "cobros sin factura")}: puedes decir «factura todas las cobradas».`);
  if (sinCons.length) partes.push(`Falta el consentimiento de ${sinCons.map(p => p.nombre).join(", ")}.`);
  const fuera = [...new Set((periodo === "semana" ? [0, 1, 2, 3, 4, 5].map(k => addDays(startOfWeek(hoy), k)) : [from]).flatMap(f => cierresDia(f)))];
  if (fuera.length) partes.push(`No disponibles: ${fuera.map(c => `${cierreQuien(c)} (${verMotivo(c) ? MOTIVOS[c.motivo].toLowerCase() : "no disponible"}${c.hIni ? ` de ${c.hIni} a ${c.hFin}` : ""}${c.hasta > from ? `, hasta el ${fLarga(c.hasta)}` : ""})`).join(", ")}.`);
  const llam = (S.llamadas || []).filter(l => !l.atendida && telVisible(u, l)), llamR = llam.filter(l => l.tipo === "RIESGO");
  if (llam.length) partes.unshift(`${llamR.length ? `¡Atención! ${sp(llamR.length, "aviso prioritario", "avisos prioritarios")} del asistente telefónico. ` : ""}${sp(llam.length, "aviso telefónico pendiente", "avisos telefónicos pendientes")}.`);
  const urgHoy = periodo !== "semana" ? urgLibres(dir ? psicologos().map(s => s.id) : [u.id], 7).filter(b => b.inicio.slice(0, 10) === from) : [];
  if (periodo !== "semana") partes.push(urgHoy.length ? `Huecos de urgencia libres ${periodo === "manana" ? "mañana" : "hoy"}: ${urgHoy.map(b => `${staffById(b.psi).nombre} a las ${b.inicio.slice(11)}`).join(", ")}.` : `No quedan huecos de urgencia ${periodo === "manana" ? "mañana" : "hoy"}.`);
  const espA = (S.espera || []).filter(e => e.estado === "ACTIVA" && espVisible(u, e)), espH = espA.filter(e => espHuecos(e, 1, 3).length);
  if (espA.length) partes.push(`Lista de espera: ${espA.length}${espH.length ? `, y ${espH.length} ${espH.length === 1 ? "encaja" : "encajan"} en huecos de los próximos días` : ""}.`);
  if (fdir && periodo !== "manana") { const l = breakdown(monthOf(hoy)), pr = l.reduce((t, x) => t + x.prod, 0); partes.push(`En ${fMes(monthOf(hoy)).replace(/ \d{4}$/, "")} lleváis ${eur(pr)} de producción.`); }
  const items = [...citas.slice(0, 12).map(c => { const p = patById(c.patientId), s = staffById(c.psi), vis = canSeeAppt(u, c, p); return { label: `${periodo === "semana" ? citaCorta(c) : c.inicio.slice(11)} · ${vis ? nom(p) : "Paciente " + ini(p)}`, value: `${s.nombre} · ${c.desp === "ONLINE" ? "Online" : c.desp} · ${EST[c.estado]}`, color: s.color }; }),
    ...(citas.length > 12 ? [{ label: "…", value: `y ${citas.length - 12} más (di «abre la agenda»)` }] : []),
    ...libres.filter(x => x.n).map(x => ({ label: `Huecos de ${x.s.nombre}`, value: `${x.n} libres ${periodo === "manana" ? "mañana" : "hoy"}`, color: x.s.color })),
    ...bonos.map(p => ({ label: `Bono de ${p.nombre}`, value: `quedan ${p.bonoRest} de ${p.bonoTotal}` }))];
  const sug = []; if (periodo !== "semana" && citas.length && (dir || u.rol === "psicologo")) sug.push(["📲 Recordatorios de mañana", "Prepara los recordatorios de mañana"]);
  if (espH.length) sug.push(["⏳ Lista de espera", "¿Quién hay en lista de espera?"]);
  if (sinFac.length) sug.push(["🧾 Facturar las cobradas", "Factura todas las cobradas"]); if (sinCobrar.length) sug.push(["💶 Ver pendientes", "¿Quién tiene pendiente de pago?"]);
  return { type: "answer", engine, heard, title: `Resumen · ${cuando.toLowerCase()}`, text: partes.join(" "), items, sug };
}
// Festivos de León (nacionales, Castilla y León y locales de León capital). Revisar cada año con el calendario oficial.
const FESTIVOS = { "01-01": "Año Nuevo", "01-06": "Reyes", "04-23": "Día de Castilla y León", "05-01": "Día del Trabajo", "06-24": "San Juan (fiesta local de León)", "08-15": "La Asunción", "10-05": "San Froilán (fiesta local de León)", "10-12": "Fiesta Nacional", "11-01": "Todos los Santos", "12-06": "Día de la Constitución", "12-08": "La Inmaculada", "12-25": "Navidad",
  "2026-04-02": "Jueves Santo", "2026-04-03": "Viernes Santo", "2027-03-25": "Jueves Santo", "2027-03-26": "Viernes Santo", "2028-04-13": "Jueves Santo", "2028-04-14": "Viernes Santo" };
const festivo = f => FESTIVOS[f] || FESTIVOS[f.slice(5)] || null;
function resolve(it, engine, heard) {
  const r = resolve0(it, engine, heard), ini = r.type === "confirm" && r.action?.data?.inicio;
  if (ini && festivo(ini.slice(0, 10))) r.warnings = [`${fHumana(ini.slice(0, 10))} es festivo en León (${festivo(ini.slice(0, 10))}). ¿Seguro?`, ...r.warnings];
  if (ini && !it.urgente && !/^urgencia/.test(it.type)) { const d = r.action.data, a0 = d.apptId && apptById(d.apptId), psi = d.psi || a0?.psi, dur = d.dur || a0?.dur || 50;
    if (psi && urgHit(psi, ini, dur)) r.warnings = [`Es el hueco reservado para urgencias de ${staffById(psi).nombre}. Úsalo solo si es urgente.`, ...r.warnings]; }
  return r;
}
function resolve0(it, engine, heard) {
  const u = me();
  if (it.type === "desconocido") return err(engine, heard, it.motivo || "No he entendido la orden.");
  if (it.type === "crear_cita") {
    const named = findPsi(it.psicologo); if (it.psicologo && !named) return err(engine, heard, `No encuentro al psicólogo "${it.psicologo}".`);
    let p, nuevo = null;
    if (it.nuevo) {
      const partes = cap((it.paciente || "").trim()).split(/\s+/).filter(Boolean).map(cap), psiN = named || (u.rol === "psicologo" && !isDir(u) ? u : null);
      if (!psiN) return { type: "confirm", engine, heard, intent: it, title: "Paciente nuevo", action: null, fields: [["Paciente", partes.join(" "), 1]],
        warnings: ["¿Con qué psicóloga va a ir?"], alternatives: psicologos().map(s => ({ label: `${s.nombre}`, intent: { ...it, psicologo: nom(s) } })) };
      const ter = MENORES.includes(it.terapia) || TERAPIAS.includes(it.terapia) ? it.terapia : "ADULTOS";
      nuevo = { nombre: partes[0], apellidos: partes.slice(1).join(" "), terapia: ter, psi: psiN.id, precio: MENORES.includes(ter) ? 55 : ter === "PAREJAS_FAMILIAS" ? 70 : 60 };
      p = { id: null, ...nuevo, consent: true, bonoTotal: 0 };
    } else { const fp = findPat(it.paciente); p = fp.p; if (!p) return noPat(it, engine, heard, fp); }
    const psi = named || (u.rol === "psicologo" && (nuevo || careTeam(u, p)) ? u : staffById(p.psi));
    const dur = it.duracionMin || durDe(p.terapia);
    if (!it.hora) {
      const alts = slotAlts(it, psi.id, it.fecha, dur, 17 * 60);
      return { type: "confirm", engine, heard, intent: it, title: "Falta la hora", action: null,
        fields: [["Paciente", nom(p), 1], ["Psicólogo/a", nom(psi), 0, psi.color], ["Día", `${fHumana(it.fecha)} (${fCorta(it.fecha)})`]],
        warnings: [alts.length ? `Elige uno de los huecos libres de ${psi.nombre} o dime la hora.` : `${psi.nombre} no tiene huecos libres ese día.`], alternatives: alts.length ? alts : null };
    }
    const inicio = `${it.fecha}T${it.hora}`;
    const warnings = []; let desp = it.despacho; const base = { inicio, dur, psi: psi.id };
    if (!desp) { const libres = freeOffices(base), hab = usualOffice(psi.id); desp = libres.includes(hab) ? hab : libres[0] || "ONLINE"; warnings.push(`No se indicó despacho: se propone ${DESP[desp]}.`); }
    const c = conflicts({ ...base, desp }), blocking = conflictMsgs(c);
    if (inicio < nowISO()) warnings.push("La fecha y hora indicadas ya han pasado.");
    if (psi.id !== p.psi) warnings.push(`El psicólogo principal de ${p.nombre} es ${staffById(p.psi).nombre}.`);
    if (psi.terapias && !psi.terapias.includes(p.terapia)) warnings.push(`${psi.nombre} no suele atender ${TER[p.terapia]}. Lo atienden: ${psicologos().filter(x => x.terapias?.includes(p.terapia)).map(x => x.nombre).join(", ") || "—"}.`);
    if (!p.consent) warnings.push("Falta el consentimiento informado firmado.");
    if (p.bonoTotal > 0 && p.bonoRest <= 1) warnings.push(`Bono casi agotado: quedan ${p.bonoRest} sesiones.`);
    let alternatives = c.desp && !c.psi ? [...freeOffices(base), "ONLINE"].map(d => ({ label: `Usar ${DESP[d]}`, intent: { ...it, despacho: d } })) : null;
    if (c.psi) { const alts = slotAlts(it, psi.id, it.fecha, dur, t2m(it.hora)); if (alts.length) { alternatives = alts; warnings.push(`Huecos libres de ${psi.nombre} ese día:`); } }
    return { type: "confirm", engine, heard, intent: it, title: "Nueva cita",
      action: blocking.length ? null : { kind: "crear_cita", data: { patientId: p.id, psi: psi.id, inicio, dur, desp, nuevo } },
      fields: [["Paciente", nom(p) + (nuevo ? " · NUEVO" : ""), 1], ["Psicólogo/a", nom(psi), 0, psi.color], ["Día", `${fHumana(it.fecha)} (${fCorta(it.fecha)})`], ["Hora", `${it.hora} · ${dur} min`], ["Despacho", DESP[desp], 1], ["Terapia", TER[p.terapia]]],
      warnings: [...blocking.map(b => "⛔ " + b), ...(nuevo ? [`Paciente nuevo: se dará de alta al confirmar (${TER[nuevo.terapia]}, ${eur(nuevo.precio)}/sesión). Completa después teléfono, DNI y consentimiento en su ficha.${nuevo.apellidos ? "" : " Falta el apellido."}`] : []), ...warnings], alternatives };
  }
  if (it.type === "nota_sesion") {
    const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
    if (!canClinical(u, p)) return err(engine, heard, `Las notas clínicas de ${p.nombre} son privadas de su psicólogo/a asignado/a.${u.rol === "direccion" ? " Dirección no puede añadir notas clínicas: cambia la sesión arriba a " + staffById(p.psi).etiqueta + "." : ""}`);
    const texto = cap((it.contenido || "").trim()); if (!texto) return err(engine, heard, "No he captado el contenido de la nota.");
    const hoyA = findPatientAppt(p.id, today());
    return { type: "confirm", engine, heard, intent: it, title: "Nota de sesión (privada)", action: { kind: "nota", data: { patientId: p.id, texto } },
      fields: [["Paciente", nom(p), 1], ["Autor/a", nom(u), 0, u.color], ["Sesión", hoyA ? `hoy ${hoyA.inicio.slice(11)}` : "sin cita vinculada"], ["Nota", texto]], warnings: [] };
  }
  if (it.type === "registrar_pago") {
    const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
    const a = findPatientAppt(p.id, it.fecha, "pago");
    if (!a) return err(engine, heard, `No encuentro ninguna sesión de ${p.nombre} ${it.fecha ? deFecha(it.fecha) : "para cobrar"}.${apptHint(p.id)}`);
    if (!canBill(u, a.psi)) return err(engine, heard, "Solo Dirección o el psicólogo de la sesión pueden registrar este pago.");
    if (a.usaBono) return err(engine, heard, `${p.nombre} no tiene sesiones pendientes de cobro: la del ${citaCorta(a)} está incluida en su bono (le quedan ${p.bonoRest} de ${p.bonoTotal}).`);
    const psi = staffById(a.psi), w = [];
    if (a.pagado) w.push(`Esta sesión ya consta como pagada (${MET[a.metodo] || "—"}).`);
    if (a.invoiceId && it.generarFactura) w.push("Ya tiene factura emitida; no se generará otra.");
    const fac = it.generarFactura && !a.invoiceId;
    return { type: "confirm", engine, heard, intent: it, title: it.generarFactura ? "Registrar pago y facturar" : "Registrar pago",
      action: { kind: "pago", data: { apptId: a.id, metodo: it.metodo, factura: fac } },
      fields: [["Paciente", nom(p), 1], ["Sesión", `${fHumana(a.inicio.slice(0, 10))} ${a.inicio.slice(11)} · ${DESP[a.desp]}`], ["Psicólogo/a", nom(psi), 0, psi.color], ["Importe", `${eur(a.precio)} · exento de IVA`, 1], ["Método", MET[it.metodo]], ["Factura", fac ? `Se emitirá la nº ${nextNumber(S, +today().slice(0, 4)).numero}` : "No"]], warnings: w };
  }
  if (it.type === "cambiar_estado_cita") {
    const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
    const a = findPatientAppt(p.id, it.fecha, it.estado === "NO_ASISTIO" || it.estado === "REALIZADA" ? "pasada" : "futura");
    if (!a) return err(engine, heard, `No encuentro ninguna cita de ${p.nombre} ${it.fecha ? deFecha(it.fecha) : ""}.${apptHint(p.id)}`.replace(/ \./, "."));
    if (a.estado === it.estado) return err(engine, heard, `La cita de ${p.nombre} (${citaCorta(a)}) ya está ${EST[a.estado].toLowerCase()}.`);
    if (!canSeeAppt(u, a, p)) return err(engine, heard, "No tienes permiso sobre esta cita.");
    const psi = staffById(a.psi), fA = a.invoiceId && S.invoices.find(x => x.id === a.invoiceId), bloqF = !!fA && !["REALIZADA", "NO_ASISTIO"].includes(it.estado);
    return { type: "confirm", engine, heard, intent: it, title: it.estado === "CANCELADA" ? "Cancelar cita" : "Cambiar estado de la cita",
      action: bloqF ? null : { kind: "estado", data: { apptId: a.id, estado: it.estado } },
      fields: [["Paciente", nom(p), 1], ["Cita", `${fHumana(a.inicio.slice(0, 10))} ${a.inicio.slice(11)} · ${DESP[a.desp]}`], ["Psicólogo/a", nom(psi), 0, psi.color], ["Estado", `${EST[a.estado]} → ${EST[it.estado]}`, 1]],
      warnings: [...(bloqF ? ["⛔ " + bloqueoFactura(fA)] : []), ...(it.estado === "REALIZADA" && !a.pagado && p.bonoRest > 0 ? [`Se descontará 1 sesión del bono (quedan ${p.bonoRest}); no hay que cobrarla.`] : []),
        ...(it.estado === "CANCELADA" && a.pagado && !a.usaBono && !bloqF ? [`Estaba cobrada (${eur(a.precio)} · ${MET[a.metodo]}): recuerda devolver el importe o dejarlo para la próxima sesión.`] : []),
        ...(a.usaBono && it.estado !== "REALIZADA" ? ["Se devolverá la sesión al bono."] : [])] };
  }
  if (it.type === "consultar_agenda" && it.paciente) {
    const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
    if (!canAdmin(u, p)) return err(engine, heard, `${p.nombre} es paciente de otro profesional: sus citas son privadas.`);
    const now = nowISO(), citas = it.fecha ? ofPatient(p.id).filter(c => c.inicio.startsWith(it.fecha)) : ofPatient(p.id).filter(c => c.inicio >= now && c.estado !== "CANCELADA").reverse().slice(0, 5);
    return { type: "answer", engine, heard, title: `Citas de ${nom(p)}`,
      text: citas.length ? `${p.nombre} tiene ${citas.length} cita${citas.length > 1 ? "s" : ""} ${it.fecha ? fHumana(it.fecha) : "próximamente"}.` : `${p.nombre} no tiene citas ${it.fecha ? fHumana(it.fecha) : "próximas"}.`,
      items: citas.map(c => { const s = staffById(c.psi); return { label: `${citaCorta(c)} · ${DESP[c.desp]}`, value: `${s.nombre} · ${EST[c.estado]}`, color: s.color }; }) };
  }
  if (it.type === "consultar_agenda") {
    it = { ...it, fecha: it.fecha || today() };
    const psi = findPsi(it.psicologo) || (it.psicologo ? undefined : u.rol === "psicologo" ? u : undefined);
    if (it.psicologo && !psi) return err(engine, heard, `No encuentro al psicólogo "${it.psicologo}".`);
    const citas = between(it.fecha, it.fecha, psi?.id).filter(c => c.estado !== "CANCELADA"), cuando = fHumana(it.fecha);
    const quien = psi ? (psi.id === u.id ? "Tienes" : `${psi.nombre} tiene`) : "El centro tiene";
    return { type: "answer", engine, heard, title: `Agenda · ${cuando}`,
      text: citas.length ? `${quien} ${citas.length} cita${citas.length > 1 ? "s" : ""} ${cuando}.` : `No hay citas ${cuando}${psi ? ` para ${psi.id === u.id ? "ti" : psi.nombre}` : ""}.`,
      items: citas.map(c => { const p = patById(c.patientId), s = staffById(c.psi); return { label: `${c.inicio.slice(11)} · ${DESP[c.desp]}`, value: `${canSeeAppt(u, c, p) ? nom(p) : `Paciente ${ini(p)} (privado)`}${psi ? "" : ` — ${s.nombre}`} · ${EST[c.estado]}`, color: s.color }; }) };
  }
  if (it.type === "mover_cita") {
    const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
    const a = findPatientAppt(p.id, it.fechaOrigen, "futura");
    if (!a || a.estado === "REALIZADA" || a.estado === "NO_ASISTIO") return err(engine, heard, `No encuentro una cita pendiente de ${p.nombre} ${it.fechaOrigen ? deFecha(it.fechaOrigen) : ""} para mover.${apptHint(p.id)}`.replace(/ \./, "."));
    if (!canSeeAppt(u, a, p)) return err(engine, heard, "No tienes permiso sobre esta cita.");
    const fecha = it.fecha || a.inicio.slice(0, 10), hora = it.hora || a.inicio.slice(11), inicio = `${fecha}T${hora}`, psi = staffById(a.psi);
    const base = { inicio, dur: a.dur, psi: a.psi, excl: a.id }, warnings = [];
    let desp = it.despacho || a.desp;
    if (conflicts({ ...base, desp }).desp) { const libres = freeOffices(base); if (libres.length) { warnings.push(`${DESP[desp]} está ocupado a esa hora: se propone ${DESP[libres[0]]}.`); desp = libres[0]; } }
    const c = conflicts({ ...base, desp }), blocking = conflictMsgs(c);
    if (inicio < nowISO()) warnings.push("La nueva fecha y hora ya han pasado.");
    let alternatives = null;
    if (c.psi || c.desp) { const alts = freeSlots(a.psi, fecha, a.dur, 4, t2m(hora)).filter(x => `${fecha}T${x.hora}` !== a.inicio).map(x => ({ label: `${x.hora} · ${x.desp === "ONLINE" ? "Online" : x.desp}`, intent: { ...it, fechaOrigen: a.inicio.slice(0, 10), fecha, hora: x.hora, despacho: a.desp === "ONLINE" ? "ONLINE" : x.desp } })); if (alts.length) { alternatives = alts; warnings.push(`Huecos libres de ${psi.nombre} ese día:`); } }
    return { type: "confirm", engine, heard, intent: it, title: "Mover cita",
      action: blocking.length ? null : { kind: "mover", data: { apptId: a.id, inicio, desp } },
      fields: [["Paciente", nom(p), 1], ["Psicólogo/a", nom(psi), 0, psi.color], ["Ahora", `${fHumana(a.inicio.slice(0, 10))} ${a.inicio.slice(11)} · ${DESP[a.desp]}`], ["Nueva", `${fHumana(fecha)} (${fCorta(fecha)}) ${hora} · ${DESP[desp]}`, 1]],
      warnings: [...blocking.map(b => "⛔ " + b), ...warnings], alternatives };
  }
  if (it.type === "consultar_disponibilidad") {
    const fecha = it.fecha || today(), named = findPsi(it.psicologo), psi = named || (u.rol === "psicologo" ? u : null);
    if (it.hora) {
      const inicio = `${fecha}T${it.hora}`, x = { inicio, dur: 50, psi: psi?.id ?? -1 }, cuando = `${fHumana(fecha)} a las ${it.hora}`;
      if (it.despacho && it.despacho !== "ONLINE") {
        const c = conflicts({ ...x, desp: it.despacho }).desp;
        return { type: "answer", engine, heard, title: `${DESP[it.despacho]} · ${cuando}`, text: c ? `El ${DESP[it.despacho]} está ocupado ${cuando}: ${staffById(c.psi).nombre} tiene cita de ${c.inicio.slice(11)} a ${endOf(c.inicio, c.dur).slice(11)}.` : `Sí, el ${DESP[it.despacho]} está libre ${cuando}.`, items: c ? freeOffices(x).map(d => ({ label: "Libre a esa hora", value: DESP[d] })) : [] };
      }
      const libres = freeOffices(x), ocupado = psi && conflicts({ ...x, desp: "ONLINE" }).psi;
      return { type: "answer", engine, heard, title: `Disponibilidad · ${cuando}`,
        text: `${libres.length ? `Despachos libres ${cuando}: ${libres.map(d => DESP[d]).join(", ")}.` : `Todos los despachos están ocupados ${cuando}; queda la opción online.`}${psi ? ` ${psi.id === u.id ? "Tú estás" : `${psi.nombre} está`} ${ocupado ? "ocupado/a a esa hora" : "libre a esa hora"}.` : ""}`, items: [] };
    }
    const quienes = psi ? [psi] : psicologos();
    return { type: "answer", engine, heard, title: `Huecos libres · ${fHumana(fecha)}`, text: `Primeros huecos libres ${fHumana(fecha)} (sesión de 50 min):`,
      items: quienes.map(s => { const sl = freeSlots(s.id, fecha, 50, 5); return { label: nom(s), value: sl.length ? sl.map(x => x.hora).join(" · ") : "sin huecos", color: s.color }; }) };
  }
  if (it.type === "consultar_pendientes") {
    const psi = findPsi(it.psicologo), scope = isDir(u) ? psi?.id : u.id;
    const lista = S.appts.filter(a => a.estado === "REALIZADA" && !a.pagado && (!scope || a.psi === scope)).sort((a, b) => b.inicio.localeCompare(a.inicio));
    const total = lista.reduce((t, a) => t + a.precio, 0);
    return { type: "answer", engine, heard, title: "Pendiente de cobro", text: lista.length ? `${lista.length} ${lista.length > 1 ? "sesiones realizadas" : "sesión realizada"} sin cobrar: ${eur(total)}${isDir(u) ? "" : " (solo tus pacientes)"}.` : "No hay nada pendiente de cobro. 👏",
      items: lista.map(a => { const p = patById(a.patientId), s = staffById(a.psi); return { label: `${citaCorta(a)} · ${nom(p)}`, value: `${eur(a.precio)} · ${s.nombre}`, color: s.color }; }) };
  }
  if (it.type === "ayuda") {
    const dir = verFact(u), sec = sinFact(u);
    const ej = [["Resumen", "Buenos días, ¿cómo va el día?"], ["Agenda", "Nueva cita con Laura mañana a las 17:00"], ["Cambios", "Mueve la cita de Andrés del jueves al viernes a las 18"], ["Avisos", "Prepara los recordatorios de mañana"], ["Cobros", "Teresa me ha hecho un bizum"], ["Pacientes", "Da de alta a Lucía Pérez Gómez, teléfono 600 111 222, con Esther"], ["Abrir", "Abre la agenda de Raquel"]];
    if (!sec) ej.push(["Caja", "¿Cuánto hemos cobrado hoy?"], ["Facturas", "Factura todas las cobradas"], ["Números", "¿Cuánto hemos facturado este mes?"], ["Descargas", "Descarga la liquidación del mes pasado"]);
    if (!u.rol || u.rol === "psicologo") ej.push(["Notas", "Nota de sesión para Laura: ..."]);
    return { type: "answer", engine, heard, title: "Lo que me puedes pedir", text: `Habla con naturalidad. ${dir ? "Como Dirección puedes controlar todo el centro por voz." : ""} Siempre te enseño una tarjeta antes de guardar nada.`, items: ej.map(([l, v]) => ({ label: l, value: `«${v}»` })) };
  }
  if (it.type === "navegar") {
    const sec = it.seccion; let go = sec, txt = "";
    if (sec === "paciente") { const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp); if (!canAdmin(u, p)) return err(engine, heard, `La ficha de ${p.nombre} es privada de su psicólogo/a.`); go = `paciente-${p.id}`; txt = `Abro la ficha de ${nom(p)}.`; }
    else if (sec === "banco" || sec === "facturacion") { if (sinFact(u)) return err(engine, heard, "La facturación del centro solo la ve Dirección."); if (sec === "banco" && !verFact(u)) return err(engine, heard, "La conciliación con el banco es solo para Dirección."); go = "facturacion"; txt = sec === "banco" ? "Abro la conciliación con el banco." : "Abro la facturación."; }
    else if (sec === "agenda") { const psi = findPsi(it.psicologo); txt = `Abro la agenda${psi ? ` de ${psi.nombre}` : ""}${it.fecha ? ` del ${fLarga(it.fecha)}` : ""}.`;
      return { type: "answer", engine, heard, title: "Agenda", text: txt, go: "agenda", after: () => { if (psi) agendaState.filtro = String(psi.id); if (it.fecha) agendaState.fecha = it.fecha; render(); } }; }
    else txt = `Abro ${({ inicio: "el inicio", pacientes: "los pacientes", equipo: "el equipo", ayuda: "la ayuda" })[sec] || sec}.`;
    return { type: "answer", engine, heard, title: "Abriendo", text: txt, go, after: sec === "banco" ? () => setTimeout(() => document.querySelector("[data-bankdemo]")?.closest(".card")?.scrollIntoView({ behavior: "smooth" }), 150) : null };
  }
  if (it.type === "resumen") return resumen(u, it.periodo || "hoy", engine, heard);
  if (it.type === "espera_ver") {
    const psi = findPsi(it.psicologo), lista = (S.espera || []).filter(e => e.estado === "ACTIVA" && espVisible(u, e) && (!psi || !e.psi || e.psi === psi.id)).sort((a, b) => a.desde.localeCompare(b.desde));
    const conH = lista.map(e => ({ e, h: espHuecos(e, 1)[0] }));
    return { type: "answer", engine, heard, title: "Lista de espera", text: lista.length ? `${sp(lista.length, "persona", "personas")} en lista de espera${psi ? ` para ${psi.nombre}` : ""}; ${conH.filter(x => x.h).length} ya ${conH.filter(x => x.h).length === 1 ? "tiene" : "tienen"} un hueco que encaja.` : "La lista de espera está vacía.",
      extra: lista.length ? `<ul class="list">${conH.map(x => espFila(x.e, x.h, true)).join("")}</ul>` : "", go: "agenda", after: () => setTimeout(() => $("#espera")?.scrollIntoView({ behavior: "smooth" }), 150) };
  }
  if (it.type === "espera_apuntar") {
    let p = null; if (it.paciente) { const r = findPat(it.paciente); if (!r.p) return noPat(it, engine, heard, r); p = r.p; if (!canAdmin(u, p)) return err(engine, heard, `${p.nombre} es paciente de otra psicóloga.`); }
    const nombre = p ? nom(p) : (it.nombre || "").trim();
    if (!p && nombre.split(/\s+/).length < 2) return err(engine, heard, "Dime nombre y apellidos (y si puedes, el teléfono). Por ejemplo: «Apunta en lista de espera a Marina Gutiérrez, teléfono 655 444 333, con Esther, martes y jueves por la tarde».");
    if ((S.espera || []).some(e => e.estado === "ACTIVA" && (p ? e.patientId === p.id : norm(e.nombre || "") === norm(nombre)))) return err(engine, heard, `${nombre} ya está en la lista de espera.`);
    const psi = findPsi(it.psicologo) || (p && !it.psicologo ? null : null), ter = p ? p.terapia : TERAPIAS.includes(it.terapia) ? it.terapia : "ADULTOS";
    const e = { patientId: p?.id || null, nombre: p ? null : nombre, telefono: p ? null : it.telefono || null, terapia: p ? null : ter, tutor: p ? null : it.tutor || null, psi: psi?.id || (p && !it.psicologo ? p.psi : null), dias: it.dias?.length ? it.dias : null, franja: it.franja || null, nota: it.nota || "" };
    const w = [], h = espHuecos({ ...e, estado: "ACTIVA" }, 1, 7)[0];
    if (!p && !e.telefono) w.push("Sin teléfono no podrás avisarle por WhatsApp cuando haya hueco.");
    if (!p && MENORES.includes(ter) && !e.tutor) w.push("Es menor: cuando le des cita hará falta el tutor legal.");
    if (h) w.push(`Ya hay un hueco que encaja: ${fHumana(h.inicio.slice(0, 10))} a las ${h.inicio.slice(11)} con ${staffById(h.psi).nombre}. Puedes darle cita directamente desde la lista.`);
    return { type: "confirm", engine, heard, intent: it, title: "Apuntar en lista de espera", action: { kind: "espera_apuntar", data: e },
      fields: [["Persona", nombre, 1], ["Situación", p ? "Paciente del centro" : "Nuevo (aún sin ficha)"], ["Teléfono", (p ? espTel({ patientId: p.id }) : e.telefono) || "—"], ["Terapia", TER[ter]], ["Psicólogo/a", e.psi ? nom(staffById(e.psi)) : "Cualquiera con esa especialidad", 0, e.psi && staffById(e.psi).color], ["Preferencia", espPref(e)]], warnings: w };
  }
  if (it.type === "espera_quitar") {
    const q = norm(it.paciente || it.nombre || ""); if (!q) return err(engine, heard, "¿A quién quito de la lista de espera?");
    const e = (S.espera || []).find(x => x.estado === "ACTIVA" && espVisible(u, x) && norm(espNom(x)).split(" ").some(w => q.split(" ").includes(w) && w.length > 2));
    if (!e) return err(engine, heard, `No encuentro a «${it.paciente || it.nombre}» en la lista de espera.`);
    return { type: "confirm", engine, heard, intent: it, title: "Quitar de la lista de espera", action: { kind: "espera_quitar", data: { id: e.id } }, fields: [["Persona", espNom(e), 1], ["Preferencia", espPref(e)], ["En espera desde", fCorta(e.desde)]], warnings: [] };
  }
  if (it.type === "urgencia") {
    let p = null; if (it.paciente) { const r = findPat(it.paciente); if (!r.p) return noPat(it, engine, heard, r); p = r.p; }
    const named = findPsi(it.psicologo), ter = p?.terapia;
    const own = named ? [named.id] : p ? [p.psi] : u.rol === "psicologo" ? [u.id] : [];
    const otros = psicologos().filter(s => !own.includes(s.id) && (!ter || !s.terapias || s.terapias.includes(ter))).map(s => s.id);
    const propios = urgLibres(own, 3), ajenos = urgLibres(otros, 3);
    const aviso = "Si hay riesgo para su vida o la de otros, llama al 112. Línea de atención a la conducta suicida: 024.";
    if (!p) { const todos = urgLibres(psicologos().map(s => s.id), 3);
      return { type: "answer", engine, heard, title: "Huecos de urgencia libres", text: todos.length ? `${sp(todos.length, "hueco de urgencia libre", "huecos de urgencia libres")} en los próximos 3 días. Para reservarlo di «Cita urgente para …» con el nombre del paciente (si es nuevo, dale antes de alta). ${aviso}` : `No quedan huecos de urgencia en los próximos 3 días. ${aviso}`,
        items: todos.map(b => { const s = staffById(b.psi); return { label: `${cap(fHumana(b.inicio.slice(0, 10)))} ${b.inicio.slice(11)}`, value: `${s.nombre} · ${b.desp === "ONLINE" ? "Online" : DESP[b.desp]}`, color: s.color }; }) }; }
    const opts = [...propios, ...ajenos].sort((a, b) => (propios.includes(a) ? 0 : 1) - (propios.includes(b) ? 0 : 1) || a.inicio.localeCompare(b.inicio));
    // si el primer hueco propio está a más de 48 h, mejor el primero de cualquiera
    const lim = `${addDays(today(), 2)}T23:59`; if (opts.length && opts[0].inicio > lim) opts.sort((a, b) => a.inicio.localeCompare(b.inicio));
    if (!opts.length) { const psi0 = own[0] || p.psi, f0 = [0, 1].map(k => addDays(today(), k)).flatMap(f => freeSlots(psi0, f, durDe(p.terapia), 3).map(x => ({ psi: psi0, inicio: `${f}T${x.hora}`, desp: x.desp }))).slice(0, 3);
      if (!f0.length) return err(engine, heard, `No quedan huecos de urgencia ni huecos normales hoy y mañana. Mira la agenda de otra psicóloga o valora una sesión online. ${aviso}`);
      opts.push(...f0); }
    const o = opts[0], s = staffById(o.psi);
    const r = resolve0({ type: "crear_cita", paciente: nom(p), psicologo: nom(s), fecha: o.inicio.slice(0, 10), hora: o.inicio.slice(11), despacho: o.desp, urgente: true }, engine, heard);
    if (r.type !== "confirm") return r;
    r.title = "Cita urgente"; if (r.action) r.action.data.urgente = true;
    r.warnings = [`${urgHit(o.psi, o.inicio, 50) ? "Hueco reservado para urgencias" : "No quedaban huecos de urgencia: es el primer hueco libre"}${o.psi !== p.psi ? ` (con ${s.nombre}, no con su psicóloga habitual ${staffById(p.psi).nombre})` : ""}.`, ...r.warnings.filter(x => !/psicólogo principal/.test(x)), aviso];
    r.alternatives = opts.slice(1, 5).map(x => ({ label: `${fHumana(x.inicio.slice(0, 10))} ${x.inicio.slice(11)} · ${staffById(x.psi).nombre}`, intent: { type: "urgencia_en", paciente: nom(p), psi: x.psi, inicio: x.inicio, desp: x.desp } }));
    return r;
  }
  if (it.type === "cierre") {
    const yo = u.rol === "psicologo" ? u : null, centro = it.quien === "centro";
    const psi = centro ? null : it.quien && it.quien !== "yo" ? findPsi(it.quien) : it.accion === "ver" && !it.quien ? null : yo;
    if (it.quien && it.quien !== "yo" && !centro && !psi) return err(engine, heard, `No encuentro a «${it.quien}» en el equipo.`);
    if (it.accion === "ver") { const lista = (S.cierres || []).filter(c => c.hasta >= today() && (!psi || c.psi == null || c.psi === psi.id)).sort((a, b) => a.desde.localeCompare(b.desde));
      return { type: "answer", engine, heard, title: "Cierres de agenda", text: lista.length ? `${sp(lista.length, "cierre previsto", "cierres previstos")}${psi ? ` para ${psi.nombre}` : ""}.` : "No hay cierres de agenda previstos.", items: lista.map(c => ({ label: `${MOT_ICO[verMotivo(c) ? c.motivo : "OTRO"]} ${cierreQuien(c)}`, value: `${verMotivo(c) ? MOTIVOS[c.motivo] : "No disponible"} · ${cierreRango(c)}`, color: c.psi ? staffById(c.psi).color : null })), go: "equipo" }; }
    if (!centro && !psi) return err(engine, heard, "¿De quién es el cierre? Di por ejemplo «Cierra la agenda de Raquel el viernes» o «Cierra el centro el 31 de diciembre».");
    if ((centro || (psi && psi.id !== u.id)) && !isDir(u)) return err(engine, heard, "Cada profesional cierra su propia agenda. Para otras agendas o el centro entero, Dirección o Secretaría.");
    if (it.accion === "quitar") { const c = (S.cierres || []).filter(x => (centro ? x.psi == null : x.psi === psi.id) && x.hasta >= today() && (!it.motivo || x.motivo === it.motivo) && (!it.desde || (x.desde <= it.desde && it.desde <= x.hasta))).sort((a, b) => a.desde.localeCompare(b.desde))[0];
      if (!c) return err(engine, heard, `No encuentro ese cierre de ${centro ? "el centro" : psi.nombre}.`);
      return { type: "confirm", engine, heard, intent: it, title: "Reabrir agenda", action: { kind: "cierre_quitar", data: { id: c.id } }, fields: [["Agenda", cierreQuien(c), 1], ["Cierre", `${MOTIVOS[c.motivo]} · ${cierreRango(c)}`]], warnings: [] }; }
    if (!it.desde) return err(engine, heard, "¿Qué días? Por ejemplo: «del 28 de diciembre al 2 de enero», «el viernes por la tarde» o «la semana que viene».");
    const hasta = it.hasta || it.desde; if (hasta < it.desde) return err(engine, heard, "La fecha final es anterior a la inicial.");
    const c = { psi: centro ? null : psi.id, desde: it.desde, hasta, hIni: it.hIni || null, hFin: it.hFin || null, motivo: MOTIVOS[it.motivo] && !(centro && it.motivo === "PERSONAL" && !it.motivoDicho) ? it.motivo : centro ? "CIERRE" : "PERSONAL", nota: "" };
    const af2 = citasAfectadas(c);
    const w = []; if (af2.length) w.push(`${sp(af2.length, "cita ya programada cae", "citas ya programadas caen")} en esas fechas. Al confirmar te las enseño para avisar a cada paciente y moverlas.`);
    const dias = Math.round((parseYMD(hasta) - parseYMD(it.desde)) / 864e5) + 1;
    return { type: "confirm", engine, heard, intent: it, title: "Cerrar agenda", action: { kind: "cierre_poner", data: c },
      fields: [["Agenda", centro ? "Todo el centro" : nom(psi), 1, psi?.color], ["Fechas", `${it.desde === hasta ? fLarga(it.desde) : `${fLarga(it.desde)} → ${fLarga(hasta)} (${sp(dias, "día", "días")})`}`, 1], ["Horario", c.hIni ? `de ${c.hIni} a ${c.hFin}` : "Todo el día"], ["Motivo", `${MOT_ICO[c.motivo]} ${MOTIVOS[c.motivo]}`]], warnings: w };
  }
  if (it.type === "urg_config") {
    if (u.rol !== "psicologo") return err(engine, heard, "Los huecos de urgencia los elige cada profesional desde su usuario.");
    if (it.accion === "ver" || !it.dia) return { type: "answer", engine, heard, title: "Tus huecos de urgencia", text: u.urg?.length ? `Tienes reservados: ${urgTxt(u)}.${it.accion !== "ver" ? " Dime el día y la hora, por ejemplo «Pon mi hueco de urgencia los martes a las 13»." : ""}` : "No tienes huecos de urgencia. Por ejemplo: «Pon mi hueco de urgencia los martes a las 13».", go: "equipo" };
    if (it.accion === "poner" && !it.hora) return err(engine, heard, `¿A qué hora el ${DIAS[it.dia]}?`);
    const nuevo = it.accion === "poner" ? `${DIAS[it.dia]} ${it.hora}` : null, viejo = (u.urg || []).filter(b => b.d === it.dia && (it.accion === "quitar" ? !it.hora || b.h === it.hora : false));
    if (it.accion === "quitar" && !viejo.length) return err(engine, heard, `No tienes hueco de urgencia el ${DIAS[it.dia]}${it.hora ? ` a las ${it.hora}` : ""}. Tus huecos: ${urgTxt(u) || "ninguno"}.`);
    return { type: "confirm", engine, heard, intent: it, title: it.accion === "poner" ? "Añadir hueco de urgencia" : "Quitar hueco de urgencia", action: { kind: "urg_config", data: { accion: it.accion, d: it.dia, h: it.accion === "poner" ? it.hora : viejo[0].h } },
      fields: [["Profesional", nom(u), 0, u.color], [it.accion === "poner" ? "Nuevo hueco" : "Hueco a quitar", it.accion === "poner" ? `${nuevo} (50 min, cada semana)` : `${DIAS[it.dia]} ${viejo[0].h}`, 1], ["Ahora tienes", urgTxt(u) || "ninguno"]], warnings: [] };
  }
  if (it.type === "urgencia_en") { const s = staffById(it.psi); const r = resolve0({ type: "crear_cita", paciente: it.paciente, psicologo: nom(s), fecha: it.inicio.slice(0, 10), hora: it.inicio.slice(11), despacho: it.desp, urgente: true }, engine, heard);
    if (r.type === "confirm") { r.title = "Cita urgente"; if (r.action) r.action.data.urgente = true; r.warnings = r.warnings.filter(x => !/psicólogo principal/.test(x)); } return r; }
  if (it.type === "recordatorios") {
    const fecha = it.fecha || addDays(today(), 1), psi = findPsi(it.psicologo), scope = isDir(u) ? psi?.id : u.id;
    const citas = between(fecha, fecha, scope).filter(c => c.estado !== "CANCELADA" && c.estado !== "NO_ASISTIO");
    return { type: "answer", engine, heard, title: `Recordatorios · ${fHumana(fecha)}`,
      text: citas.length ? `${sp(citas.length, "cita", "citas")} ${deFecha(fecha)}. Pulsa cada nombre para abrir WhatsApp con el mensaje ya escrito.` : `No hay citas ${deFecha(fecha)}.`,
      items: citas.map(c => { const p = patById(c.patientId), s = staffById(c.psi), r = recordatorio(c); return { label: `${c.inicio.slice(11)} · ${nom(p)}`, value: r.tel ? "📲 WhatsApp" : "sin teléfono", href: r.url, color: s.color }; }),
      extra: citas.length ? `<button class="btn sm sec" data-confirmall="${fecha}" style="margin-top:6px">✓ Marcar todas como confirmadas</button>` : "" };
  }
  if (it.type === "caja") {
    if (sinFact(u)) return err(engine, heard, "El cierre de caja lo consulta Dirección (Ana María).");
    const fecha = it.fecha || today(), scope = fScope(u);
    // Entra en caja lo cobrado ese día: sesiones sueltas y venta de bonos (las sesiones de bono ya se cobraron al vender el bono).
    const cob = [...S.appts.filter(a => a.pagado && !a.usaBono && a.metodo !== "BONO" && (a.pagoFecha || a.inicio.slice(0, 10)) === fecha && (!scope || a.psi === scope)),
      ...S.invoices.filter(f => f.bono && !f.rectifica && f.fecha === fecha && (!scope || f.psi === scope)).map(f => ({ patientId: f.patientId, psi: f.psi, precio: f.total, metodo: f.metodo, bono: f.bono }))];
    const por = METODOS.map(m => ({ m, t: cob.filter(a => a.metodo === m).reduce((t, a) => t + a.precio, 0), n: cob.filter(a => a.metodo === m).length })).filter(x => x.n);
    return { type: "answer", engine, heard, title: `Caja · ${fHumana(fecha)}`, text: cob.length ? `${cap(fHumana(fecha))} se han cobrado ${eur(cob.reduce((t, a) => t + a.precio, 0))} en ${sp(cob.length, "cobro", "cobros")}: ${por.map(x => `${MET[x.m].toLowerCase()} ${eur(x.t)}`).join(", ")}.${scope ? " (solo tus pacientes)" : ""}` : `No consta ningún cobro ${deFecha(fecha)}.`,
      items: cob.map(a => { const p = patById(a.patientId), s = staffById(a.psi); return { label: `${nom(p)}${a.bono ? ` · bono de ${a.bono}` : ""}`, value: `${eur(a.precio)} · ${MET[a.metodo]}`, color: s.color }; }) };
  }
  if (it.type === "facturar_pendientes") {
    if (sinFact(u)) return err(engine, heard, "Facturar en bloque es cosa de Dirección. Tú puedes emitir la factura al registrar cada cobro.");
    const lista = unbilled(fScope(u)).filter(a => a.pagado).sort((a, b) => a.inicio.localeCompare(b.inicio));
    if (!lista.length) return { type: "answer", engine, heard, title: "Facturas", text: "No hay sesiones cobradas sin factura. Está todo al día. 👏" };
    const n0 = nextNumber(S, +today().slice(0, 4));
    return { type: "confirm", engine, heard, intent: it, title: "Emitir facturas pendientes", action: { kind: "factall", data: { ids: lista.map(a => a.id) } },
      fields: [["Sesiones cobradas sin factura", String(lista.length), 1], ["Importe", eur(lista.reduce((t, a) => t + a.precio, 0)), 1], ["Numeración", `${n0.numero} a ${n0.serie}-${String(n0.sec + lista.length - 1).padStart(3, "0")}`], ["Ámbito", fScope(u) ? "Solo tus pacientes" : "Todo el centro"]],
      warnings: ["Las facturas son correlativas y no se pueden borrar (solo rectificar)."] };
  }
  if (it.type === "exportar") {
    if (it.que === "pdf") { const fp = findPat(it.paciente), { p } = fp; if (!p) return noPat(it, engine, heard, fp);
      const f = S.invoices.filter(x => x.patientId === p.id).sort((a, b) => b.id - a.id)[0]; if (!f) return err(engine, heard, `${p.nombre} no tiene facturas todavía.`);
      if (!canBill(u, f.psi)) return err(engine, heard, "Sin permiso para esa factura.");
      return { type: "answer", engine, heard, title: "Descarga", text: `Descargo la factura ${f.numero} de ${nom(p)} (${eur(f.total)}).`, after: () => pdf(f.id) }; }
    if (sinFact(u)) return err(engine, heard, "Los listados de facturación solo los descarga Dirección.");
    const mes = it.mes || monthOf(today());
    return { type: "answer", engine, heard, title: "Descarga", text: `Descargo ${it.que === "liquidacion" ? "la liquidación por psicóloga" : "el listado de facturas"} de ${fMes(mes)} en CSV (se abre con Excel).`, after: () => { factState.mes = mes; csv(it.que === "liquidacion" ? "liquidacion" : "facturas"); } };
  }
  if (it.type === "alta_paciente") {
    const partes = (it.nombre || "").trim().split(/\s+/).filter(Boolean);
    if (partes.length < 2) return err(engine, heard, "Dime nombre y apellidos del paciente. Por ejemplo: «Da de alta a Lucía Pérez Gómez, teléfono 600 111 222, con Esther».");
    const existe = S.patients.find(p => norm(nom(p)) === norm(it.nombre)); if (existe) return err(engine, heard, `${nom(existe)} ya existe en el centro.`);
    const psi = findPsi(it.psicologo) || (u.rol === "psicologo" ? u : null);
    const ter = TERAPIAS.includes(it.terapia) ? it.terapia : "ADULTOS", w = [];
    if (!psi) w.push("⛔ Dime con qué psicóloga va (por ejemplo «con Esther»)."); else if (psi.terapias && !psi.terapias.includes(ter)) w.push(`${psi.nombre} no tiene ${TER[ter]} entre sus especialidades.`);
    if (MENORES.includes(ter) && !it.tutor) w.push("⛔ Es menor: falta el tutor legal (di «su madre es …»).");
    if (!it.telefono) w.push("Sin teléfono: no se le podrán mandar recordatorios.");
    const nombre = partes[0], apellidos = partes.slice(1).join(" "), precio = it.precio || (ter === "PAREJAS_FAMILIAS" ? 70 : ter === "FORMACION" ? 300 : MENORES.includes(ter) ? 55 : 60);
    return { type: "confirm", engine, heard, intent: it, title: "Alta de paciente", action: w.some(x => x.startsWith("⛔")) ? null : { kind: "alta", data: { nombre, apellidos, telefono: it.telefono, terapia: ter, psi: psi.id, precio, tutor: it.tutor } },
      fields: [["Paciente", `${nombre} ${apellidos}`, 1], ["Teléfono", it.telefono || "—"], ["Terapia", TER[ter]], ["Psicólogo/a", psi ? nom(psi) : "—", 0, psi?.color], ["Precio sesión", eur(precio)], ...(it.tutor ? [["Tutor legal", it.tutor]] : [])], warnings: w };
  }
  if (it.type === "consultar_facturacion") {
    const mes = it.mes && /^\d{4}-\d{2}$/.test(it.mes) ? it.mes : monthOf(today()); const psi = findPsi(it.psicologo);
    let filas = breakdown(mes);
    if (sinFact(u)) return err(engine, heard, "La facturación del centro solo la puede consultar Dirección (Ana María).");
    if (!verFact(u)) filas = filas.filter(f => f.s.id === u.id); else if (psi) filas = filas.filter(f => f.s.id === psi.id);
    const pm = shiftMonth(mes, -1), enCurso = mes === monthOf(today()), dia = +today().slice(8, 10), ids = filas.map(f => f.s.id);
    const hasta = enCurso ? `${pm}-${pad(Math.min(dia, +monthRange(pm).to.slice(8)))}` : monthRange(pm).to;
    const pa = between(`${pm}-01`, hasta).filter(c => c.estado === "REALIZADA" && ids.includes(c.psi)).reduce((t, c) => t + c.precio, 0), pn = filas.reduce((t, f) => t + f.prod, 0);
    const cmp = pa ? ` Respecto a ${enCurso ? `las mismas fechas de ${fMes(pm).replace(/ \d{4}$/, "")}` : fMes(pm).replace(/ \d{4}$/, "")}: ${pn >= pa ? "+" : "−"}${eur(Math.abs(pn - pa))} (${pn >= pa ? "+" : "−"}${Math.round(Math.abs(pn - pa) / pa * 100)} %).` : "";
    return { type: "answer", engine, heard, title: `Facturación · ${fMes(mes)}`, extraText: cmp,
      text: `${cap(fMes(mes))}: ${filas.reduce((t, f) => t + f.realizadas, 0)} sesiones realizadas por ${eur(filas.reduce((t, f) => t + f.prod, 0))}, cobrado ${eur(filas.reduce((t, f) => t + f.cobr, 0))} y ${sp(filas.reduce((t, f) => t + f.nf, 0), "factura emitida", "facturas emitidas")} por ${eur(filas.reduce((t, f) => t + f.fact, 0))}${verFact(u) ? "" : " (solo tus datos)"}.`,
      items: filas.map(f => ({ label: nom(f.s), value: `${f.realizadas} sesiones · ${eur(f.prod)} · cobrado ${eur(f.cobr)} · ${sp(f.nf, "factura", "facturas")}`, color: f.s.color })) };
  }
  return err(engine, heard, "No he entendido la orden.");
}

function execute(action) {
  const u = me(); let d = action.data;
  if (action.kind === "crear_cita") {
    if (d.nuevo) { const n = d.nuevo, q = { id: S.nextId.pat++, nombre: n.nombre, apellidos: n.apellidos, dni: null, telefono: null, email: null, nac: null, dir: null, tutor: null, tutorTel: null, terapia: n.terapia, psi: n.psi, compartido: [], consent: false, consentFecha: null, precio: n.precio, bonoTotal: 0, bonoRest: 0, notasAdmin: "Alta rápida al dar cita por voz: completar datos.", creado: nowISO() };
      S.patients.push(q); d = { ...d, patientId: q.id }; delete d.nuevo; }
    const a = createAppt(d); const p = patById(a.patientId); agendaState.fecha = a.inicio.slice(0, 10); return { msg: `Cita creada: ${p.nombre} con ${staffById(a.psi).nombre}, ${fHumana(a.inicio.slice(0, 10))} a las ${a.inicio.slice(11)} (${DESP[a.desp]}).`, go: "agenda" }; }
  if (action.kind === "mover") { const a = apptById(d.apptId), p = a && patById(a.patientId); if (!a || !canSeeAppt(u, a, p)) throw new DomainError("Sin permiso sobre esta cita."); const old = a.inicio; moveAppt(a.id, d.inicio, d.desp); const libre = huecoLiberado(a.psi, old, a.dur); agendaState.fecha = d.inicio.slice(0, 10); agendaState.sel = a.id; return { msg: `Cita de ${p.nombre} movida a ${fHumana(d.inicio.slice(0, 10))} a las ${d.inicio.slice(11)} (${DESP[d.desp]}).`, go: "agenda", html: libre }; }
  if (action.kind === "nota") { const p = patById(d.patientId); if (!p || !canClinical(u, p)) throw new DomainError("Sin permiso para escribir notas clínicas de este paciente."); addNote(p.id, u.id, d.texto); return { msg: `Nota guardada en la historia de ${p.nombre}.`, go: `paciente-${p.id}` }; }
  if (action.kind === "cierre_poner") { if ((d.psi == null || d.psi !== u.id) && !isDir(u)) throw new DomainError("Sin permiso."); const c = { id: S.nextId.cie++, ...d, creadoPor: u.id }; (S.cierres ||= []).push(c);
    return { msg: `Agenda cerrada: ${cierreTxt(c)}. Ya no se podrán dar citas ahí (tampoco de lista de espera ni urgencias).`, go: "agenda", html: afectadasHTML(c), after: () => { agendaState.fecha = c.desde; if (c.psi) agendaState.filtro = String(c.psi); } }; }
  if (action.kind === "cierre_quitar") { const i = S.cierres.findIndex(x => x.id === d.id), c = S.cierres[i]; if (!c || ((c.psi == null || c.psi !== u.id) && !isDir(u))) throw new DomainError("Sin permiso."); S.cierres.splice(i, 1); return { msg: `Agenda reabierta: ${cierreQuien(c)} ${cierreRango(c)}.`, go: "agenda" }; }
  if (action.kind === "urg_config") { if (u.rol !== "psicologo") throw new DomainError("Sin permiso."); return { msg: d.accion === "poner" ? urgAdd(u, d.d, d.h) : urgDel(u, d.d, d.h), go: "equipo" }; }
  if (action.kind === "espera_apuntar") { const e = { id: S.nextId.esp++, ...d, estado: "ACTIVA", desde: today() }; (S.espera ||= []).push(e); return { msg: `${espNom(e)} apuntado/a en la lista de espera (${espPref(e)}). Te avisaré cuando se libere un hueco que encaje.`, go: "agenda" }; }
  if (action.kind === "espera_quitar") { const e = S.espera.find(x => x.id === d.id); e.estado = "RETIRADA"; return { msg: `${espNom(e)} ya no está en la lista de espera.` }; }
  if (action.kind === "factall") { if (sinFact(u)) throw new DomainError("Sin permiso."); const fs = d.ids.map(id => apptById(id)).filter(a => a && a.pagado && !a.invoiceId).map(a => createInvoice(S, a.id)); return { msg: fs.length ? `${sp(fs.length, "factura emitida", "facturas emitidas")} (${fs[0].numero}${fs.length > 1 ? ` a ${fs[fs.length - 1].numero}` : ""}).` : "No quedaba nada por facturar.", go: "facturacion" }; }
  if (action.kind === "alta") { const p = { id: S.nextId.pat++, nombre: d.nombre, apellidos: d.apellidos, dni: null, telefono: d.telefono, email: null, nac: null, dir: null, tutor: d.tutor || null, tutorTel: d.tutor ? d.telefono : null, terapia: d.terapia, psi: d.psi, compartido: [], consent: false, consentFecha: null, precio: d.precio, bonoTotal: 0, bonoRest: 0, notasAdmin: null, creado: nowISO() };
    S.patients.push(p); return { msg: `${nom(p)} dado/a de alta con ${staffById(p.psi).nombre}. Ahora puedes decir «Nueva cita con ${p.nombre} …».`, go: `paciente-${p.id}` }; }
  if (action.kind === "pago") { const a = apptById(d.apptId); if (!a || !canBill(u, a.psi)) throw new DomainError("Sin permiso para registrar este pago."); const r = markPaid(a.id, d.metodo, d.factura); return { msg: `Pago registrado (${MET[d.metodo]})${r.f ? ` y factura ${r.f.numero} emitida` : ""}.`, invoice: r.f?.id, go: sinFact(u) ? null : "facturacion" }; }
  if (action.kind === "estado") { const a = apptById(d.apptId), p = a && patById(a.patientId); if (!a || !canSeeAppt(u, a, p)) throw new DomainError("Sin permiso sobre esta cita."); setStatus(a.id, d.estado); return { msg: `Cita de ${p.nombre} marcada como ${EST[d.estado].toLowerCase()}.`, go: "agenda", html: d.estado === "CANCELADA" ? huecoLiberado(a.psi, a.inicio, a.dur) : "" }; }
  throw new DomainError("Acción desconocida.");
}

// ---------------------------------------------------------------- guardado (base de datos de la página)
const DOC = "demo/estado";
let db = null, dbReady = false, saving = false, pendingSave = false;
const setSave = t => { const el = $("#saveState"); if (el) el.textContent = t; };
async function save() {
  if (!db || !dbReady) { setSave("cambios solo en esta pestaña"); return; }
  if (saving) { pendingSave = true; return; }
  saving = true; setSave("guardando…");
  try { await db.doc(DOC).set({ json: JSON.stringify(S), at: Date.now() }); setSave("guardado"); }
  catch { setSave("no se pudo guardar"); }
  saving = false; if (pendingSave) { pendingSave = false; save(); }
}
function commit() { save(); render(); }

// ---------------------------------------------------------------- render
let flash = null;
const agendaState = { vista: "semana", fecha: today(), filtro: null, sel: null };
const factState = { mes: monthOf(today()) };
const pacState = { q: "", tipo: "", ver: "" };
const view = () => (location.hash || "#inicio").slice(1);
const flashHTML = () => { if (!flash) return ""; const h = `<div class="flash ${flash.err ? "err" : "ok"}">${esc(flash.msg)}</div>`; flash = null; return h; };
const badge = e => `<span class="badge b-${e}">${EST[e]}</span>`;
const dotc = c => `<span class="dot" style="background:${esc(c)}"></span>`;

function render() {
  const v = view(), u = me();
  document.body.dataset.v = v;
  const navF = document.querySelector('#nav a[data-v="facturacion"]'); if (navF) navF.hidden = sinFact(u);
  document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", v === a.dataset.v || (a.dataset.v === "pacientes" && v.startsWith("paciente-"))));
  $("#userSel").innerHTML = S.staff.filter(s => !AUTH || s.id === u.id).map(s => `<option value="${s.id}" ${s.id === u.id ? "selected" : ""}>${esc(s.etiqueta)}${s.rol === "psicologo" ? " · Psicólogo/a" : ""}</option>`).join("");
  $("#whoDot").style.background = u.color;
  $("#vpUser").innerHTML = `${dotc(u.color)}${esc(u.etiqueta)}`;
  const main = $("#view");
  if (v === "agenda") main.innerHTML = vAgenda();
  else if (v === "pacientes") main.innerHTML = vPacientes();
  else if (v.startsWith("paciente-")) main.innerHTML = vPaciente(+v.slice(9));
  else if (v === "facturacion") main.innerHTML = vFact();
  else if (v.startsWith("factura-")) main.innerHTML = vFactura(+v.slice(8));
  else if (v === "ayuda") main.innerHTML = vAyuda();
  else if (v === "equipo") main.innerHTML = vEquipo();
  else if (v === "telefono") main.innerHTML = vTelefono();
  else main.innerHTML = vInicio();
  if (v === "agenda") checkForm();
}

function vInicio() {
  const u = me(), dir = isDir(u), hoy = today(), scope = dir ? null : u.id, ahora = nowISO();
  const citasHoy = between(hoy, hoy, scope).filter(c => c.estado !== "CANCELADA");
  const lun = startOfWeek(hoy), sem = between(lun, addDays(lun, 6), scope).filter(c => c.estado !== "CANCELADA");
  const fdir = verFact(u), liq = breakdown(monthOf(hoy)).filter(l => fdir || l.s.id === u.id);
  const prod = liq.reduce((t, l) => t + l.prod, 0), pend = liq.reduce((t, l) => t + l.pend, 0);
  const mis = S.patients.filter(p => dir || careTeam(u, p));
  const sinC = mis.filter(p => !p.consent), bonos = mis.filter(p => p.bonoTotal > 0 && p.bonoRest <= 1), sinF = sinFact(u) ? [] : unbilled(fScope(u)).filter(a => a.pagado);
  const prox = citasHoy.find(c => c.inicio >= ahora), h = new Date().getHours();
  const equipoHoy = between(hoy, hoy).filter(c => c.estado !== "CANCELADA");
  const stat = (l, n, hint, col) => `<div class="card stat"><div class="l">${l}</div><div class="n tab" ${col ? `style="color:${col}"` : ""}>${n}</div>${hint ? `<div class="muted small">${hint}</div>` : ""}</div>`;
  return `${flashHTML()}<div class="ph"><div><h1>${h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches"}, ${u.rol === "direccion" ? (sinFact(u) ? esc(u.nombre) : "equipo de Dirección") : esc(u.nombre)}</h1><p>${cap(fLarga(hoy))}</p></div></div>
  <div class="grid g4">
    ${stat(dir ? "Citas hoy en el centro" : "Tus citas hoy", citasHoy.length, prox ? `Próxima a las ${prox.inicio.slice(11)}` : "Sin más citas hoy")}
    ${stat("Citas esta semana", sem.length, `${sem.filter(c => c.estado === "REALIZADA").length} realizadas`)}
    ${sinFact(u) ? `${stat("Por confirmar", sem.filter(c => c.estado === "PROGRAMADA" && c.inicio >= ahora).length, "Citas de esta semana sin confirmar", "var(--pri)")}
    ${stat("Sin cobrar", S.appts.filter(a => a.estado === "REALIZADA" && !a.pagado).length, "Sesiones realizadas sin pagar")}` : `${stat(`Producción · ${fMes(monthOf(hoy))}`, eur(prod), "Sesiones realizadas", "var(--pri)")}
    ${stat("Pendiente de cobro", eur(pend), "Sesiones realizadas sin pagar", pend > 0 ? "#b8704f" : "")}`}
  </div>
  <div class="grid g3" style="margin-top:18px">
    <div class="card"><div class="row" style="justify-content:space-between"><div><h2>Agenda de hoy</h2><p class="muted small" style="margin:2px 0 8px">${dir ? "Todos los profesionales" : "Tus citas"}</p></div><a href="#agenda" class="small" style="color:var(--pri)">Ver agenda →</a></div>
      ${citasHoy.length ? `<ul class="list">${citasHoy.map(c => { const p = patById(c.patientId), s = staffById(c.psi), vis = canSeeAppt(u, c, p);
        return `<li><span class="hr tab">${c.inicio.slice(11)}</span><span class="bar" style="background:${s.color}"></span><div style="flex:1">${vis ? `<a href="#paciente-${p.id}"><b>${esc(nom(p))}</b></a>` : `<b class="muted">Paciente ${esc(ini(p))}</b>`}<div class="muted small">${esc(s.nombre)} · ${DESP[c.desp]} · ${TER[c.terapia]}</div></div>${badge(c.estado)}${c.estado === "REALIZADA" && !c.pagado ? `<span class="badge b-warn">Sin cobrar</span>` : ""}</li>`; }).join("")}</ul>` : `<p class="muted">No hay citas para hoy.</p>`}
    </div>
    <div class="grid" style="align-content:start">
      <div class="card" style="background:color-mix(in srgb,var(--pri) 7%,var(--card))"><h2>Habla con el centro</h2><p class="muted small">Pulsa el micrófono o <b>Ctrl+M</b>. Siempre verás una tarjeta para confirmar antes de guardar nada.</p>
        ${(verFact(u) ? ["Buenos días, ¿cómo va el día?", "Prepara los recordatorios de mañana", "¿Cuánto hemos cobrado hoy?", "¿Cuánto hemos facturado este mes?", "Factura todas las cobradas", "¿Qué puedo decir?"]
          : sinFact(u) ? ["Buenos días, ¿cómo va el día?", "Prepara los recordatorios de mañana", "Nueva cita con Laura Martínez mañana a las 17:00 en el Despacho 2", "Teresa me ha hecho un bizum", "¿Qué puedo decir?"]
          : ["Buenos días, ¿cómo va el día?", "Nueva cita con Laura Martínez mañana a las 17:00 en el Despacho 2", `¿Qué citas tiene hoy ${staffById(2).nombre}?`, "Marca como pagada por Bizum la sesión de hoy de Laura y genera la factura", "¿Qué puedo decir?"]).map(e => `<button class="ex" data-say="${esc(e)}" style="margin-top:6px">«${esc(e)}»</button>`).join("")}</div>
      ${(S.llamadas || []).some(l => !l.atendida && telVisible(u, l)) || isDir(u) ? `<div class="card"><h2>📞 Avisos del asistente telefónico</h2>${avisosTelHTML(u, false)}</div>` : ""}
      <div class="card"><h2>Avisos</h2><div class="grid" style="gap:8px;margin-top:8px;font-size:15px">
        ${sinC.length ? `<div>📝 Consentimiento pendiente: ${sinC.map(p => `<a href="#paciente-${p.id}">${esc(nom(p))}</a>`).join(", ")}</div>` : ""}
        ${bonos.map(p => `<div>🎟️ Bono de <a href="#paciente-${p.id}">${esc(nom(p))}</a>: quedan ${p.bonoRest} de ${p.bonoTotal}.</div>`).join("")}
        ${sinF.length ? `<div>🧾 ${sinF.length} sesiones cobradas sin factura. <a href="#facturacion">Facturar</a></div>` : ""}
        ${!sinC.length && !bonos.length && !sinF.length ? `<div class="muted">Todo en orden.</div>` : ""}</div></div>
      <div class="card"><h2>Equipo hoy</h2><div class="grid" style="gap:10px;margin-top:8px">${psicologos().map(s => { const n = equipoHoy.filter(c => c.psi === s.id).length;
        return `<div class="row" style="flex-wrap:nowrap">${dotc(s.color)}<div style="flex:1">${esc(nom(s))}<div class="muted small">${esc(s.esp)}</div></div><span class="muted small tab">${n} cita${n === 1 ? "" : "s"}</span></div>`; }).join("")}</div></div>
    </div>
  </div>`;
}

// ---- Equipo
function urgEquipo(s) {
  const u = me(), mio = u.id === s.id && u.rol === "psicologo", bs = (s.urg || []).slice().sort((a, b) => a.d - b.d || a.h.localeCompare(b.h));
  if (!mio) return `<p class="small" style="margin:8px 0">⚡ <b>Huecos de urgencia:</b> ${bs.length ? esc(urgTxt(s)) : '<span class="muted">sin definir</span>'}</p>`;
  return `<div class="urg-ed"><div class="small"><b>⚡ Mis huecos de urgencia</b> <span class="muted">(los eliges tú; 50 min cada semana)</span></div>
    <div class="row" style="gap:6px;margin:6px 0">${bs.map(b => `<span class="chip on" style="cursor:default">${DIAS[b.d]} ${b.h} <button class="linkbtn" data-urgdel="${b.d}|${b.h}" title="Quitar" style="color:inherit;margin-left:4px">✕</button></span>`).join("") || '<span class="muted small">Ninguno todavía.</span>'}</div>
    <form id="urgForm" class="row" style="gap:6px"><select id="urgD" aria-label="Día">${[1, 2, 3, 4, 5, 6].map(d => `<option value="${d}">${DIAS[d]}</option>`).join("")}</select><input id="urgH" type="time" step="900" value="13:00" aria-label="Hora" style="width:auto"><button class="btn sm">Añadir</button></form>
    <div class="muted small" style="margin-top:4px">O por voz: «Pon mi hueco de urgencia los martes a las 13» · «Quita mi hueco de urgencia del jueves».</div></div>`;
}
function vEquipo() {
  const hoy = today(), lun = startOfWeek(hoy);
  const u = me(), proximos = (S.cierres || []).filter(c => c.hasta >= hoy).sort((a, b) => a.desde.localeCompare(b.desde));
  const puede = c => isDir(u) || (c.psi != null && c.psi === u.id), opciones = isDir(u) ? [["", "Todo el centro"], ...psicologos().map(s => [s.id, nom(s)])] : u.rol === "psicologo" ? [[u.id, nom(u)]] : [];
  return `${flashHTML()}<div class="ph"><div><h1>Equipo</h1><p>${esc(CENTRO.nombre)} · ${psicologos().length} profesionales</p></div></div>
  <div class="card" style="margin-bottom:18px"><h2 style="margin:0">Cierres de agenda <span class="muted" style="font-weight:400">(vacaciones, asuntos personales, formación…)</span></h2>
    <p class="muted small" style="margin:2px 0 10px">Mientras una agenda está cerrada no se pueden dar citas ahí (tampoco desde la lista de espera ni como urgencia). Cada profesional cierra la suya; Dirección y Secretaría, cualquiera o el centro entero. El motivo «asuntos personales» o «baja» solo lo ven la propia profesional y Dirección.</p>
    ${proximos.length ? `<ul class="list">${proximos.map(c => `<li>${dotc(c.psi ? staffById(c.psi).color : "#999")}<div style="flex:1"><b>${esc(cierreQuien(c))}</b> · ${MOT_ICO[verMotivo(c) ? c.motivo : "OTRO"]} ${esc(verMotivo(c) ? MOTIVOS[c.motivo] : "No disponible")}<div class="muted small">${esc(cap(cierreRango(c)))}${c.nota && verMotivo(c) ? ` · ${esc(c.nota)}` : ""}</div></div>${puede(c) ? `<button class="btn sm out" data-cierredel="${c.id}" title="Reabrir">✕</button>` : ""}</li>`).join("")}</ul>` : '<p class="muted">No hay cierres previstos.</p>'}
    ${opciones.length ? `<form id="cieForm" class="fgrid" style="margin-top:12px"><label class="f">Agenda<select id="cieP">${opciones.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select></label>
      <label class="f">Desde<input id="cieD" type="date" value="${hoy}" required></label><label class="f">Hasta<input id="cieH" type="date" value="${hoy}" required></label>
      <label class="f">Horario<select id="cieT"><option value="">Todo el día</option><option value="08:00-14:00">Solo mañana</option><option value="14:00-21:00">Solo tarde</option></select></label>
      <label class="f">Motivo<select id="cieM">${Object.entries(MOTIVOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="f">Nota (opcional)<input id="cieN" maxlength="80"></label>
      <div class="row" style="grid-column:1/-1"><span class="muted small">O por voz: «Cierra mi agenda del 28 de diciembre al 2 de enero por vacaciones» · «Cierra la agenda de Raquel el viernes por la tarde por formación».</span><button class="btn" style="margin-left:auto">Cerrar agenda</button></div></form>` : ""}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">${psicologos().map(s => {
    const pac = S.patients.filter(p => p.psi === s.id || p.compartido.includes(s.id)).length, sem = between(lun, addDays(lun, 6), s.id).filter(c => c.estado !== "CANCELADA").length;
    return `<div class="card" style="border-top:4px solid ${esc(s.color)}"><div class="row" style="flex-wrap:nowrap;gap:12px"><span style="width:52px;height:52px;border-radius:50%;background:${esc(s.color)};color:#fff;display:grid;place-items:center;font:600 18px Fraunces,serif;flex:none">${esc(ini(s))}</span>
      <div><h2 style="margin:0">${esc(nom(s))}</h2><div class="muted small">${esc(s.esp)}${s.col ? ` · <span style="white-space:nowrap">Nº col. ${esc(s.col)}</span>` : ""}</div></div></div>
      ${s.terapias ? `<div class="row" style="gap:5px;margin-top:12px">${s.terapias.map(t => `<span class="badge b-PROGRAMADA">${TER[t]}</span>`).join("")}</div>` : ""}
      ${s.bio ? `<p class="small" style="margin:12px 0">${esc(s.bio)}</p>` : ""}${urgEquipo(s)}
      <div class="row small muted" style="gap:14px;margin-top:8px"><span>👥 ${sp(pac, "paciente", "pacientes")}</span><span>📅 ${sp(sem, "cita esta semana", "citas esta semana")}</span>${s.direccion ? `<span class="badge b-CONFIRMADA">Dirección</span>` : ""}</div>
      <div class="row" style="margin-top:12px"><button class="btn sm sec" data-verag="${s.id}">Ver su agenda</button></div></div>`; }).join("")}</div>`;
}

// ---------------------------------------------------------------- asistente telefónico (simulación de una llamada)
// Atiende, NO hace terapia: identifica a quien llama, detecta riesgo (112 / 024 y aviso prioritario a una psicóloga),
// ofrece huecos de urgencia, anula citas o recoge mensajes. Todo queda como aviso para el equipo.
// El nombre y el género del asistente siguen a la voz elegida: con voz masculina (p. ej. «Google español») se llama Lucas.
const TEL_MASC = /(pablo|alvaro|álvaro|jorge|diego|enrique|carlos|male|hombre|raul|raúl|dario|darío|alonso|^google espa[nñ]ol$)/i;
const telMasc = () => { const v = telVoz(); return !!v && TEL_MASC.test(v.name.trim()); };
const telNom = () => telMasc() ? "Lucas" : "Lucía";
const telA = (f, m) => telMasc() ? m : f;
const TEL_RATE = 1.12; // un poco más rápido que lo normal, más natural al teléfono
const RIESGO = /(suicid|matarme|quitarme la vida|acabar con (todo|mi vida)|no quiero (seguir )?vivi(r|endo)|hacerme dano|autoles|cortarme|me quiero morir|morirme|tomarme (las|todas las) pastillas|me va a (pegar|matar)|me ha pegado|me pega|tengo miedo de (el|ella|mi pareja)|estoy en peligro)/;
const tel = { activa: false, paso: null, log: [], nombre: "", p: null, telefono: "", opciones: [], idx: 0, motivo: "", cita: null, fin: false, inicio: null };
let telRec = null, telEscuchando = false;
// Voces: primero las «neuronales» (suenan casi humanas): Edge → «Microsoft Elvira/Ximena Online (Natural)»,
// Chrome/Android → voces de Google. Se puede elegir otra en la pantalla y queda guardada.
function telVoces() {
  const vs = (window.speechSynthesis?.getVoices() || []).filter(v => /^es/i.test(v.lang));
  const score = v => (/natural|neural|online/i.test(v.name) ? 100 : 0) + (/^es(-|_)ES/i.test(v.lang) ? 20 : /^es(-|_)(MX|US|419)/i.test(v.lang) ? 8 : 0)
    + (/(elvira|ximena|dalia|abril|irene|helena|laura|elena|luc[ií]a|m[oó]nica|paulina|marisol|sabina|female|mujer)/i.test(v.name) ? 15 : 0) + (/google/i.test(v.name) ? 12 : 0) + (/^google espa[nñ]ol$/i.test(v.name.trim()) ? 200 : 0)
     - (v.localService === false ? 0 : 2);
  return vs.map(v => ({ v, s: score(v) })).sort((a, b) => b.s - a.s).map(x => x.v);
}
function telVoz() {
  const vs = telVoces(); let pref = null; try { pref = localStorage.getItem("pl-telvoz"); } catch {}
  return vs.find(v => v.name === pref) || vs[0] || null;
}
const telNatural = v => !!v && /natural|neural|online|google/i.test(v.name);
// Habla frase a frase, con pausas cortas, para que suene a conversación y no a lectura.
function telHabla(texto, luego) {
  tel.log.push({ q: "a", t: texto }); telPinta();
  const fin = () => { if (luego) luego(); else if (tel.activa && !tel.fin) telEscucha(); };
  telDecir(texto, fin);
}
function telDecir(texto, fin) {
  if (!window.speechSynthesis) return setTimeout(fin || (() => {}), 300);
  try {
    speechSynthesis.cancel(); const v = telVoz(), nat = telNatural(v);
    const trozos = texto.match(/[^.!?¿¡]+[.!?]+|[^.!?]+$/g)?.map(x => x.trim()).filter(Boolean) || [texto];
    trozos.forEach((t, k) => { const u = new SpeechSynthesisUtterance(t); u.lang = v?.lang || "es-ES"; if (v) u.voice = v; u.rate = nat ? TEL_RATE : TEL_RATE - 0.05; u.pitch = 1.0;
      if (k === trozos.length - 1) { u.onend = () => setTimeout(fin || (() => {}), 150); u.onerror = () => fin && fin(); } speechSynthesis.speak(u); });
  } catch { setTimeout(fin || (() => {}), 300); }
}
function telEscucha() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || !tel.activa || tel.fin || !$("#telMic")?.checked) return;
  try { telRec?.abort(); } catch {}
  telRec = new SR(); telRec.lang = "es-ES"; telRec.interimResults = false; telRec.maxAlternatives = 1;
  telRec.onresult = e => { const t = e.results[0][0].transcript; telEscuchando = false; telOye(t); };
  telRec.onend = () => { telEscuchando = false; telPinta(); };
  telRec.onerror = () => { telEscuchando = false; telPinta(); };
  try { telRec.start(); telEscuchando = true; telPinta(); } catch {}
}
function telLlamar() {
  Object.assign(tel, { activa: true, paso: "nombre", log: [], nombre: "", p: null, telefono: "", opciones: [], idx: 0, motivo: "", cita: null, fin: false, inicio: Date.now(), registrada: false, tipo: null });
  const h = new Date().getHours(), sal = h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
  telHabla(`${sal}, ${CENTRO.nombre}, te atiende ${telNom()}, ${telA("la asistente virtual", "el asistente virtual")} del centro. Si es una emergencia, llama al 112. ¿Con quién hablo?`);
}
function telColgar(motivo) {
  try { telRec?.abort(); } catch {} try { speechSynthesis.cancel(); } catch {}
  if (tel.activa && !tel.registrada && tel.log.some(l => l.q === "c")) telRegistra(tel.tipo || "MENSAJE", motivo || "La persona colgó antes de terminar.");
  tel.activa = false; tel.fin = true; telPinta();
}
function telRegistra(tipo, resumen) {
  if (tel.registrada) return; tel.registrada = true;
  const psi = tel.p ? tel.p.psi : null;
  S.nextId.lla ||= 1; (S.llamadas ||= []).push({ id: S.nextId.lla, fecha: nowISO(), nombre: tel.p ? nom(tel.p) : tel.nombre || "Sin identificar", patientId: tel.p?.id || null, telefono: tel.telefono || (tel.p ? ((MENORES.includes(tel.p.terapia) && tel.p.tutorTel) || tel.p.telefono) : ""), psi, tipo, resumen, transcripcion: tel.log.slice(), atendida: false });
  S.nextId.lla++; save();
}
function telFin(texto, tipo, resumen) { tel.tipo = tipo; telRegistra(tipo, resumen); tel.fin = true; telHabla(texto, () => { tel.activa = false; telPinta(); }); }
const telNum = t => { const d = digits(norm(t)).replace(/\D/g, ""); return d.length >= 9 ? d.slice(-9).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : ""; };
function telOye(texto) {
  texto = (texto || "").trim(); if (!texto || !tel.activa || tel.fin) return;
  tel.log.push({ q: "c", t: texto }); telPinta();
  const n = norm(texto), quien = tel.p ? tel.p.nombre : (tel.nombre.split(" ")[0] || "");
  if (RIESGO.test(n)) { tel.tipo = "RIESGO"; tel.paso = "riesgo_tel"; tel.motivo = texto;
    const psi = tel.p ? staffById(tel.p.psi).nombre : "una psicóloga del centro";
    return telHabla(`${quien ? quien + ", g" : "G"}racias por contármelo. Lo más importante ahora es que estés a salvo. Por favor, llama ahora mismo al 024, la línea de atención a la conducta suicida, o al 112 si hay peligro inmediato. Te atienden en este mismo momento, a cualquier hora. Voy a avisar ahora mismo a ${psi} para que te llame en cuanto pueda. ${tel.p ? "¿Te llamamos al teléfono que tenemos en tu ficha, o a otro?" : "¿Me dices un teléfono donde localizarte?"}`); }
  switch (tel.paso) {
    case "nombre": {
      const r = matchPerson(texto, S.patients);
      if (r.match) { tel.p = r.match; tel.nombre = nom(r.match); }
      else tel.nombre = texto.replace(/^(soy|me llamo|mi nombre es|hola,?|buenas,?)\s+/i, "").replace(/[.,]$/, "").split(/\s+/).slice(0, 4).map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
      tel.paso = "motivo";
      return telHabla(`${tel.p ? `Hola, ${tel.p.nombre}. Ya te tengo aquí` : `${telA("Encantada", "Encantado")}, ${tel.nombre.split(" ")[0]}`}. Cuéntame, ¿en qué te puedo ayudar?`);
    }
    case "motivo": {
      tel.motivo = texto;
      if (/(urgen|crisis|ataque de (panico|ansiedad)|muy mal|fatal|no puedo mas|cuanto antes|lo antes posible|hoy mismo|necesito hablar)/.test(n)) return telUrgencia();
      if (/(anular|cancelar|no (puedo|podre|voy a poder) (ir|venir)|cambiar|mover|otro dia)/.test(n)) {
        if (!tel.p) { tel.paso = "tel_msg"; tel.tipo = "CITA"; return telHabla("No te encuentro entre los pacientes del centro, así que dejo el aviso a secretaría para que te llamen. ¿Me dices un teléfono de contacto?"); }
        const a = ofPatient(tel.p.id).filter(x => x.inicio >= nowISO() && x.estado !== "CANCELADA").pop();
        if (!a) { tel.paso = "tel_msg"; tel.tipo = "CITA"; return telHabla("No veo ninguna cita próxima a tu nombre. Dejo el aviso a secretaría para que te llamen. ¿Te llamamos al teléfono de tu ficha?"); }
        tel.cita = a; tel.paso = "anular";
        return telHabla(`Tu próxima cita es el ${fLarga(a.inicio.slice(0, 10))} a las ${a.inicio.slice(11)} con ${staffById(a.psi).nombre}. ¿Quieres que la anule? Después secretaría te llamará para buscarte otro día.`);
      }
      if (/(primera|empezar|cita|terapia|informacion|precio|cuanto cuesta|pedir)/.test(n) && !tel.p) { tel.paso = "tel_msg"; tel.tipo = "CITA"; return telHabla("Con mucho gusto. Para la primera cita, secretaría te llamará para conocer qué necesitas y darte el hueco más adecuado. ¿Me dices un teléfono de contacto?"); }
      tel.paso = "mensaje"; tel.tipo = "MENSAJE"; return telHabla("Claro. Dime, ¿qué mensaje le dejo?");
    }
    case "anular": {
      if (isYes(texto) && !/\bno\b/.test(n)) { setStatus(tel.cita.id, "CANCELADA"); save();
        return telFin(`Hecho, he anulado tu cita del ${fLarga(tel.cita.inicio.slice(0, 10))}. Secretaría te llamará para buscar otro día. Gracias por avisar, y cuídate mucho.`, "CITA", `Ha anulado su cita del ${fCorta(tel.cita.inicio)} ${tel.cita.inicio.slice(11)} con ${staffById(tel.cita.psi).nombre}. Llamar para darle otro día.`); }
      return telFin("De acuerdo, no la anulo. Dejo nota a secretaría por si quieres cambiarla. Gracias por llamar.", "CITA", `Pregunta por su cita del ${fCorta(tel.cita.inicio)}; no la anula. Llamar por si quiere cambiarla.`);
    }
    case "urg_tel": { tel.telefono = telNum(texto) || tel.telefono; if (!tel.telefono) return telHabla("Perdona, no he entendido el número. ¿Me lo repites despacio, cifra a cifra?"); return telOfrece(); }
    case "urg_ofrece": {
      if (isYes(texto) && !/\bno\b/.test(n)) return telReserva();
      tel.idx++; return telOfrece();
    }
    case "riesgo_tel": {
      if (!tel.p || !isYes(texto)) tel.telefono = telNum(texto) || tel.telefono;
      return telFin(`Gracias. He enviado el aviso como prioritario${tel.telefono ? ` y te llamaremos al ${tel.telefono}` : ""}. Por favor, llama ahora al 024 o al 112. No tienes que pasar por esto a solas.`, "RIESGO", `RIESGO: «${tel.motivo}». Aviso prioritario: llamar cuanto antes. Se le ha indicado 024 / 112.`);
    }
    case "tel_msg": { tel.telefono = telNum(texto) || (tel.p && isYes(texto) ? (tel.p.telefono || "") : ""); if (!tel.telefono && !tel.p) return telHabla("Perdona, no he entendido el número. ¿Me lo repites cifra a cifra?");
      return telFin(`Perfecto${tel.telefono ? `, te llamaremos al ${tel.telefono}` : ""}. Secretaría se pondrá en contacto contigo lo antes posible. Gracias por llamar a ${CENTRO.nombre}.`, tel.tipo || "CITA", `${tel.p ? "Paciente" : "Persona nueva"}: «${tel.motivo}». Llamar para darle cita.`); }
    case "mensaje": return telFin("Apuntado, se lo paso ahora mismo. Gracias por llamar, que tengas muy buen día.", "MENSAJE", `Mensaje: «${texto}»`);
  }
}
function telUrgencia() {
  tel.tipo = "URGENTE";
  const ter = tel.p?.terapia, propios = tel.p ? urgLibres([tel.p.psi], 3) : [], otros = urgLibres(psicologos().filter(s => (!tel.p || s.id !== tel.p.psi) && (!ter || !s.terapias || s.terapias.includes(ter))).map(s => s.id), 3);
  tel.opciones = [...propios, ...otros].sort((a, b) => (propios.includes(a) ? 0 : 1) - (propios.includes(b) ? 0 : 1) || a.inicio.localeCompare(b.inicio));
  if (tel.opciones[0] && tel.opciones[0].inicio > `${addDays(today(), 1)}T23:59`) tel.opciones.sort((a, b) => a.inicio.localeCompare(b.inicio));
  tel.idx = 0;
  if (!tel.p) { tel.paso = "urg_tel"; return telHabla("Vale, te entiendo. Vamos a buscarte un hueco cuanto antes. ¿Me das un teléfono de contacto?"); }
  return telOfrece();
}
function telOfrece() {
  const o = tel.opciones[tel.idx];
  if (!o) return telFin("Ahora mismo no me quedan huecos de urgencia libres, así que dejo un aviso urgente para que una psicóloga te llame hoy mismo. Si empeoras o te sientes en peligro, llama al 112 o al 024.", "URGENTE", `Pide cita urgente: «${tel.motivo}». No quedaban huecos de urgencia: LLAMAR HOY.`);
  tel.paso = "urg_ofrece";
  return telHabla(`${tel.idx ? "Vale, sin problema. Tengo otro " : "Mira, tengo un hueco "}${fHumana(o.inicio.slice(0, 10))} a las ${o.inicio.slice(11)} con ${staffById(o.psi).nombre}${o.desp === "ONLINE" ? ", por videollamada" : ", en el centro"}. ¿Te viene bien?`);
}
function telReserva() {
  const o = tel.opciones[tel.idx];
  try {
    if (!tel.p) { const [n0, ...ap] = (tel.nombre || "Paciente nuevo").split(" "); tel.p = { id: S.nextId.pat++, nombre: n0, apellidos: ap.join(" ") || "(sin apellidos)", dni: null, telefono: tel.telefono || null, email: null, nac: null, dir: null, tutor: null, tutorTel: null, terapia: "ADULTOS", psi: o.psi, compartido: [], consent: false, consentFecha: null, precio: 60, bonoTotal: 0, bonoRest: 0, notasAdmin: "Alta desde el asistente telefónico (urgencia).", creado: nowISO() }; S.patients.push(tel.p); }
    const a = createAppt({ patientId: tel.p.id, psi: o.psi, inicio: o.inicio, dur: durDe(tel.p.terapia), desp: o.desp, urgente: true }); save();
    return telFin(`Perfecto, pues ya está. Te espera ${staffById(o.psi).nombre} ${fHumana(o.inicio.slice(0, 10))} a las ${o.inicio.slice(11)}, y ya le he avisado. Si antes te encuentras peor, llama al 112 o al 024. Cuídate mucho, ${tel.p.nombre}.`, "URGENTE", `Cita urgente reservada: ${fCorta(o.inicio)} ${o.inicio.slice(11)} con ${staffById(o.psi).nombre}. Motivo: «${tel.motivo}».`);
  } catch (e) { tel.idx++; return telOfrece(); }
}
const TEL_TIPO = { RIESGO: ["🚨", "Riesgo · prioritario", "#b4533a"], URGENTE: ["⚡", "Urgente", "#c47a2c"], CITA: ["📅", "Cita", "#6F93C0"], MENSAJE: ["✉️", "Mensaje", "#78716C"] };
const telVisible = (u, l) => isDir(u) || l.psi === u.id || (l.patientId && careTeam(u, patById(l.patientId)));
function avisosTelHTML(u, todas) {
  const ls = (S.llamadas || []).filter(l => telVisible(u, l) && (todas || !l.atendida)).sort((a, b) => (a.atendida - b.atendida) || (b.tipo === "RIESGO") - (a.tipo === "RIESGO") || b.fecha.localeCompare(a.fecha));
  if (!ls.length) return `<p class="muted small">No hay avisos pendientes. <a href="#telefono" style="color:var(--pri)">Probar el asistente →</a></p>`;
  return `<ul class="list">${ls.map(l => { const [ico, lab, col] = TEL_TIPO[l.tipo] || TEL_TIPO.MENSAJE; return `<li style="${l.tipo === "RIESGO" && !l.atendida ? "background:#fbeae6;border-radius:10px;padding:8px" : ""}${l.atendida ? ";opacity:.55" : ""}"><span style="font-size:18px">${ico}</span><div style="flex:1;min-width:0"><b>${esc(l.nombre)}</b> <span class="badge" style="background:${col}22;color:${col}">${lab}</span><div class="small">${esc(l.resumen)}</div><div class="muted small">${esc(fHumana(l.fecha.slice(0, 10)))} ${l.fecha.slice(11)}${l.telefono ? ` · ${esc(l.telefono)}` : ""}${l.psi ? ` · ${esc(staffById(l.psi).nombre)}` : ""}</div></div>
    <div class="row" style="gap:6px;flex-wrap:nowrap">${l.telefono ? `<a class="btn sm sec" href="tel:${esc(l.telefono.replace(/\s/g, ""))}" title="Llamar">📞</a>` : ""}${l.atendida ? "" : `<button class="btn sm out" data-telok="${l.id}">Atendido</button>`}</div></li>`; }).join("")}</ul>`;
}
function vTelefono() {
  const u = me(), seg = tel.inicio && tel.activa ? Math.round((Date.now() - tel.inicio) / 1000) : 0, SR = !!(window.SpeechRecognition || window.webkitSpeechRecognition), v = telVoz();
  const chips = !tel.activa || tel.fin ? [] : ({ nombre: [tel.p ? "" : "Soy Laura Martínez", "Me llamo Pablo Gómez Ruiz"], motivo: ["Necesito una cita urgente, estoy fatal", "Quiero anular mi cita", "Quería pedir una primera cita", "Quiero dejar un mensaje para Esther", "No quiero seguir viviendo"], anular: ["Sí, anúlala", "No, déjala"], urg_ofrece: ["Sí, perfecto", "No me viene bien"], urg_tel: ["Mi teléfono es 600 123 456"], tel_msg: ["600 123 456", "Sí, al de mi ficha"], riesgo_tel: ["Sí, al de mi ficha", "Al 600 123 456"], mensaje: ["Dile que esta semana estoy mejor"] }[tel.paso] || []).filter(Boolean);
  return `${flashHTML()}<div class="ph"><div><h1>Asistente telefónico</h1><p>Simulación: así atendería «${telNom()}» una llamada al centro</p></div></div>
  <div class="tel-grid">
    <div class="card tel">
      <div class="row" style="gap:12px;flex-wrap:nowrap"><div class="tel-av ${tel.activa && !tel.fin ? "on" : ""}">${telNom()[0]}</div><div style="flex:1"><b style="font:600 20px Fraunces,serif">${telNom()} · asistente virtual</b><div class="muted small">${tel.activa && !tel.fin ? `● En llamada · ${Math.floor(seg / 60)}:${pad(seg % 60)}${telEscuchando ? " · te escucho…" : ""}` : tel.log.length ? "Llamada terminada" : telA("Lista para atender", "Listo para atender")} · voz: ${esc(v ? v.name : "la del navegador")}</div></div>
        ${tel.activa && !tel.fin ? `<button class="btn" data-telcolgar style="background:#b4533a">Colgar</button>` : `<button class="btn" data-telllamar>📞 Llamar al centro</button>`}</div>
      <div class="row small" style="gap:8px;margin-top:10px;align-items:center"><label class="muted" for="telVozSel">Voz:</label><select id="telVozSel" style="flex:1;max-width:340px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--card);font:inherit">${telVoces().map(x => `<option ${x.name === v?.name ? "selected" : ""}>${esc(x.name)}</option>`).join("") || "<option>Voz del navegador</option>"}</select><button class="btn sm out" data-telprueba>▶ Probar voz</button></div>
      ${telNatural(v) ? "" : `<p class="small" style="margin:6px 0 0;color:#9a5555">Para una voz mucho más natural, abre esta página en <b>Microsoft Edge</b> (voces «Elvira» o «Ximena», Natural) o en Chrome en un móvil Android.</p>`}
      <div class="tel-log" id="telLog">${tel.log.map(l => `<div class="tel-b ${l.q}">${esc(l.t)}</div>`).join("") || `<p class="muted">Pulsa «Llamar al centro», sube el volumen y habla como si llamaras por teléfono${SR ? "" : " (en este navegador escribe tus respuestas)"}.</p>`}</div>
      ${tel.activa && !tel.fin ? `<form id="telForm" class="row" style="gap:8px;margin-top:10px;flex-wrap:nowrap"><input id="telIn" placeholder="Escribe lo que dirías…" autocomplete="off" style="flex:1"><button class="btn sec">Decir</button>${SR ? `<button type="button" class="btn out" data-telmic title="Hablar">🎙</button>` : ""}</form>
        <label class="small muted" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="telMic" ${SR ? "checked" : "disabled"}> Escuchar el micrófono automáticamente tras cada respuesta</label>
        ${chips.length ? `<div class="alts" style="margin-top:8px">${chips.map(c => `<button class="btn sm out" data-telsay="${esc(c)}">«${esc(c)}»</button>`).join("")}</div>` : ""}` : ""}
    </div>
    <div class="card"><h2 style="margin-top:0">Qué hace</h2><ul class="small" style="padding-left:18px;margin:0;display:grid;gap:6px">
      <li>Se presenta como <b>${telA("asistente automática", "asistente automático")}</b> y, desde el primer momento, recuerda el <b>112</b> y el <b>024</b>.</li>
      <li>Identifica si es paciente del centro por su nombre.</li>
      <li><b>Urgencias</b>: ofrece los huecos de urgencia (primero de su psicóloga) y reserva el que acepte.</li>
      <li><b>Riesgo</b> (ideas de suicidio, autolesión, violencia): no conversa sobre ello; deriva al 024/112 y deja un <b>aviso prioritario</b> a su psicóloga.</li>
      <li>Anula citas, toma mensajes y peticiones de primera cita.</li>
      <li><b>No hace terapia ni da consejos clínicos.</b> Todo queda como aviso para el equipo.</li></ul></div>
  </div>
  <div class="card" style="margin-top:18px"><h2 style="margin-top:0">📞 Avisos del asistente</h2>${avisosTelHTML(u, true)}</div>`;
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { if (view() === "telefono" && !tel.activa) render(); };
function telPinta() { if (view() !== "telefono") return; render(); const L = $("#telLog"); if (L) L.scrollTop = L.scrollHeight; const i = $("#telIn"); if (i && !telEscuchando) i.focus({ preventScroll: true }); }

// ---- Ayuda
function vAyuda() {
  const say = t => `<button class="ex" data-say="${esc(t)}" style="display:inline-block;width:auto;margin:3px 0">«${esc(t)}»</button>`;
  return `<div class="help"><div class="ph"><div><h1>Cómo funciona</h1><p>Guía rápida de la aplicación del centro</p></div></div>
  <div class="card"><h2 style="margin-top:0">1 · Quién eres</h2><p>Arriba a la derecha eliges con qué usuario entras. Cada uno ve lo suyo:</p><ul>
    ${S.staff.some(s => s.direccion) ? `<li><b>${esc(nom(S.staff.find(s => s.direccion)))} (Dirección)</b>: es la única que ve la <b>facturación de todo el centro</b>, la liquidación por psicóloga y la conciliación con el banco. Como psicóloga, sus notas clínicas son solo de sus pacientes.</li>
    <li><b>Secretaría</b>: lleva la agenda de todas, los datos administrativos de los pacientes y los cobros (y entrega la factura de cada cobro). <b>No ve la facturación del centro ni las notas clínicas.</b></li>` : `<li><b>Dirección / Administración</b>: ve la agenda de todos, los datos administrativos de los pacientes, los cobros y la facturación de todo el centro. <b>No ve las notas clínicas.</b></li>`}
    <li><b>Cada psicólogo/a</b>: ve sus pacientes (y los que le han compartido), escribe sus notas clínicas privadas y consulta su propia facturación. De los pacientes de otros compañeros solo ve el hueco ocupado en la agenda, sin nombre.</li></ul></div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">2 · Hablar con la aplicación</h2>
    <p>Pulsa el micrófono (abajo a la derecha) o <b>Ctrl+M</b>, habla con naturalidad y calla un segundo. Funciona en <b>Chrome y Edge</b>; en otros navegadores puedes escribir la orden en el mismo panel.</p>
    <p><b>Nada se guarda sin tu permiso:</b> siempre aparece una tarjeta con lo que ha entendido. Pulsa <b>Confirmar</b> (o Intro, o pulsa el micro y di «confirmar»). Si hay un choque de horario, te propone despachos u horas libres con un clic.</p>
    <p>Puedes probar cualquiera de estas frases (haz clic para lanzarla):</p>
    <h3>El día a día, sin tocar el ratón</h3><p>${say("Buenos días, ¿cómo va el día?")} ${say("Resumen de mañana")} ${say("Prepara los recordatorios de mañana")} ${say("Abre la agenda de Raquel")} ${say("Abre la ficha de Laura")} ${say("¿Qué puedo decir?")}</p>
    <p class="muted small" style="margin-top:-4px">Los recordatorios abren WhatsApp con el mensaje ya escrito (día, hora, despacho y teléfono del centro); para menores van al teléfono del tutor.</p>
    <h3>Dirección <span class="muted small">(Ana María)</span></h3><p>${say("¿Cuánto hemos cobrado hoy?")} ${say("¿Cuánto hemos facturado este mes?")} ${say("¿Cuánto ha facturado Raquel este mes?")} ${say("Factura todas las cobradas")} ${say("Descarga la liquidación del mes pasado")} ${say("Descarga la factura de Carlos")} ${say("Abre el banco")}</p>
    <h3>Lista de espera y urgencias</h3><p>${say("Apunta en lista de espera a Elena Soto Prieto, teléfono 699 888 777, los lunes por la tarde")} ${say("Apunta a Laura en lista de espera por las mañanas")} ${say("¿Quién hay en lista de espera?")} ${say("Quita a Jorge Prieto de la lista de espera")} ${say("Laura necesita una cita urgente")} ${say("¿Qué huecos de urgencia quedan?")}</p>
    <p class="muted small" style="margin-top:-4px">${say("Pon mi hueco de urgencia los martes a las 13")} ${say("Quita mi hueco de urgencia del jueves")} ${say("¿Cuáles son mis huecos de urgencia?")}</p>
    <p class="muted small" style="margin-top:-4px"><b>Cada profesional elige sus propios huecos de urgencia</b> (en «Equipo», en su ficha, o por voz con su usuario). Se ven rayados en la agenda. Las citas normales y la lista de espera no los ocupan; si alguien lo intenta, avisa. Cuando se cancela o se mueve una cita, la aplicación dice quién de la lista de espera encaja en ese hueco, con WhatsApp y «Darle cita» a un clic.</p>
    <h3>Cierres de agenda</h3><p>${say("Cierra mi agenda del 28 de diciembre al 2 de enero por vacaciones")} ${say("Cierra la agenda de Raquel el viernes por la tarde por formación")} ${say("Cierra el centro el 31 de diciembre")} ${say("¿Quién está de vacaciones?")} ${say("Anula mis vacaciones")}</p>
    <p class="muted small" style="margin-top:-4px">Al cerrar una agenda te enseña las citas que ya había en esas fechas, con WhatsApp para avisar a cada paciente y «Mover». Nada se cancela solo.</p>
    <h3>Pacientes nuevos</h3><p>${say("Da de alta a Lucía Pérez Gómez, teléfono 600 111 222, con Esther")} ${say("Alta de un niño, Hugo Díaz Vega, con María, su madre es Elena Vega, teléfono 622 333 444")}</p>
    <h3>Agenda</h3><p>${say("Nueva cita con Laura Martínez mañana a las 17:00 en el Despacho 2")} ${say("Pon a Teresa el jueves a las 12 online")} ${say("Nueva cita con Carlos el viernes")} ${say("Confirma la cita de Andrés del jueves")} ${say("Mueve la cita de Andrés del jueves al viernes a las 18")} ${say("Cancela la cita de Rosa del miércoles")} ${say("Diego no vino el viernes")}</p>
    <h3>Consultas</h3><p>${say(`¿Qué citas tiene hoy ${staffById(2).nombre}?`)} ${say("¿Qué citas hay el jueves?")} ${say("¿Cuándo tiene cita Laura?")} ${say("¿Está libre el despacho 2 mañana a las 5?")} ${say(`¿Qué huecos tiene ${staffById(6).nombre} mañana?`)}</p>
    <h3>Cobros y facturación</h3><p>${say("Marca como pagada por Bizum la sesión de hoy de Laura y genera la factura")} ${say("Teresa me ha hecho un bizum")} ${say("¿Qué hay pendiente de cobro?")} ${say("¿Cuándo es el próximo taller?")} ${say("¿Cuánto ha facturado cada psicólogo este mes?")} ${say("¿Cuánto hemos facturado en noviembre?")}</p>
    <h3>Historia clínica <span class="muted small">(entra como psicólogo/a)</span></h3><p>${say("Añade nota de sesión para Laura: trabajamos respiración diafragmática")} ${say("Apunta en la historia de Paula que ha mejorado con los exámenes")}</p></div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">3 · Cambios de cita</h2><ul>
    <li><b>Por voz</b>: «Mueve la cita de Andrés del jueves al viernes a las 18». Si la hora choca, propone los huecos libres más cercanos de esa psicóloga.</li>
    <li><b>Desde la agenda</b>: pulsa la cita y usa «Cambiar día, hora o despacho»; avisa en el momento si el despacho o la psicóloga están ocupados.</li>
    <li>Una cita confirmada que se mueve vuelve a «Programada» para confirmarla de nuevo con el paciente. Las canceladas quedan en el historial (tachadas) y liberan el hueco.</li>
    <li>Estados: Programada → Confirmada → Realizada (descuenta bono) · Cancelada · No asistió.</li></ul></div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">4 · Cobros y conciliación con el banco</h2><ul>
    <li>Cada sesión realizada queda <b>pendiente de cobro</b> hasta que se registra el pago (por voz, desde la agenda o desde el banco).</li>
    <li>En <b>Facturación › Conciliación bancaria</b> se importa el extracto del banco (CSV). La aplicación casa cada Bizum, transferencia o liquidación de TPV con su sesión por <b>importe y nombre</b> del paciente o tutor (o por nº de factura) y la marca como cobrada y facturada con un clic.</li>
    <li>Los movimientos sin coincidencia se quedan señalados para revisarlos a mano.</li></ul></div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">5 · Facturas</h2><ul>
    <li><b>¿Cuándo se emiten?</b> En el momento del cobro (opción por defecto al cobrar), al conciliar con el banco, o al cierre de mes con «Facturar todas las cobradas». Nunca antes de cobrar, para no anular facturas de sesiones que no se pagan.</li>
    <li><b>Numeración correlativa</b> por año (${today().slice(0, 4)}-001, ${today().slice(0, 4)}-002…), sin saltos, como exige Hacienda.</li>
    <li><b>Exentas de IVA</b> por defecto (art. 20.Uno.3º Ley 37/1992, asistencia sanitaria). Si es un servicio no sanitario (un informe pericial, un taller…) marca <b>+IVA</b> y se aplica el 21%.</li>
    <li>Se emiten al <b>cobrar</b> una sesión (por voz o desde la agenda) o desde <b>Facturación › Sesiones sin factura</b>. Para menores, la factura sale a nombre del <b>tutor legal</b>.</li>
    <li>Cada factura se descarga en <b>PDF A4</b> con el membrete del centro, los datos fiscales, el número de colegiado del profesional, la mención de exención y la cláusula de protección de datos.</li>
    <li>Métodos de pago: Bizum, efectivo, transferencia y tarjeta. Exportación a <b>CSV</b> (abre en Excel) de las facturas del mes y de la <b>liquidación por psicólogo</b>.</li></ul></div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">6 · Pacientes</h2><ul>
    <li>Servicios: Adultos, Niños y Adolescentes (con tutor legal obligatorio), Pareja y familia, Vida consagrada, EMDR y Formación / talleres (sesiones de 2 h, facturadas con IVA 21% a la entidad que lo contrata).</li>
    <li>Si se da una cita a una psicóloga que no atiende ese servicio, la tarjeta lo avisa e indica quién lo atiende.</li>
    <li><b>Consentimiento informado</b>: aviso si falta al dar una cita. <b>Bonos</b>: se descuenta una sesión al marcarla como realizada y avisa cuando quedan pocas.</li>
    <li><b>Derivar o compartir</b> un paciente con otro psicólogo desde su ficha: el compartido también accede a la historia clínica.</li></ul></div>
  <p class="muted small" style="margin-top:14px">Es una demostración con datos ficticios: puedes tocar todo sin miedo y restaurar los datos con «Reiniciar datos de ejemplo» al pie de la página.</p></div>`;
}

// ---- Agenda
const H0 = 8, H1 = 21, PXH = 60;
function lanes(items) {
  const sorted = [...items].sort((a, b) => a.inicio.localeCompare(b.inicio)), res = new Map(); let group = [], gEnd = -1, ends = [];
  const flush = () => { group.forEach(a => res.get(a.id).of = ends.length); group = []; ends = []; };
  for (const a of sorted) { const s = t2m(a.inicio.slice(11)), e = s + a.dur; if (s >= gEnd && group.length) flush();
    let l = ends.findIndex(x => x <= s); if (l < 0) { l = ends.length; ends.push(e); } else ends[l] = e; res.set(a.id, { lane: l, of: 1 }); group.push(a); gEnd = Math.max(gEnd, e); }
  flush(); return res;
}
function vAgenda() {
  const u = me(), st = agendaState; if (!st.filtro) st.filtro = u.rol === "psicologo" && !isDir(u) ? "mios" : "todos";
  if (st.filtro === "mios" && u.rol !== "psicologo") st.filtro = "todos";
  const fid = st.filtro === "mios" ? u.id : st.filtro === "todos" ? null : +st.filtro;
  const desde = st.vista === "semana" ? startOfWeek(st.fecha) : st.fecha;
  const dias = st.vista === "semana" ? [0, 1, 2, 3, 4, 5].map(i => addDays(desde, i)) : [st.fecha];
  const citas = between(dias[0], dias[dias.length - 1], fid), hoy = today();
  const sel = st.sel ? apptById(st.sel) : null;
  const cols = st.vista === "semana"
    ? dias.map(d => ({ key: d, label: `<button class="linkbtn" data-day="${d}" style="text-decoration:none;color:inherit"><span class="muted small">${DIAS_C[parseYMD(d).getDay()]}</span> <b style="font:600 18px Fraunces,serif">${parseYMD(d).getDate()}</b></button>${festivo(d) ? `<div class="fest" title="${esc(festivo(d))}">festivo</div>` : ""}`, today: d === hoy, items: citas.filter(c => c.inicio.startsWith(d)) }))
    : DESPACHOS.map(d => ({ key: d, label: `<b>${DESP[d]}</b>`, items: citas.filter(c => c.desp === d) }));
  const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i), H = (H1 - H0) * PXH;
  const ev = c => { const s = staffById(c.psi), p = patById(c.patientId), vis = canSeeAppt(u, c, p), x = c.estado === "CANCELADA";
    return `<button data-appt="${c.id}" class="${sel?.id === c.id ? "sel" : ""}" style="border-color:${s.color};background:${s.color}${x ? "14" : "2b"}" title="${esc(`${c.urgente ? "URGENTE · " : ""}${c.inicio.slice(11)} · ${vis ? nom(p) : "Paciente privado"} · ${s.nombre} · ${DESP[c.desp]} · ${EST[c.estado]}`)}"><b ${x ? 'style="text-decoration:line-through"' : ""}>${c.inicio.slice(11)} ${esc(vis ? `${p.nombre} ${p.apellidos.split(" ")[0]}` : `Paciente ${ini(p)}`)}</b><span>${esc(s.nombre)}${st.vista === "semana" ? ` · ${c.desp === "ONLINE" ? "Online" : c.desp}` : ""} · ${EST[c.estado]}</span></button>`; };
  const grid = `<div class="cal"><div class="cal-g" style="grid-template-columns:52px repeat(${cols.length},minmax(0,1fr))"><div class="cal-h" style="border-left:0"></div>${cols.map(c => `<div class="cal-h ${c.today ? "today" : ""}">${c.label}</div>`).join("")}
    <div class="cal-t" style="height:${H}px">${hours.map(h => `<span style="top:${(h - H0) * PXH}px">${h}:00</span>`).join("")}</div>
    ${cols.map(col => { const L = lanes(col.items); return `<div class="cal-c" style="height:${H}px">${hours.map(h => `<div class="cal-l" style="top:${(h - H0) * PXH}px"></div>`).join("")}${urgCol(col.key)}${cierreCol(col.key)}${col.items.map(c => { const { lane, of } = L.get(c.id);
      return `<div class="ev ${c.estado === "CANCELADA" ? "x" : ""} ${c.urgente ? "urgente" : ""}" style="top:${(t2m(c.inicio.slice(11)) - H0 * 60)}px;height:${c.dur}px;left:${lane / of * 100}%;width:${100 / of}%">${ev(c)}</div>`; }).join("")}</div>`; }).join("")}</div></div>`;
  function urgCol(key) {
    if (st.vista !== "semana" || festivo(key)) return "";
    const bl = (fid ? [fid] : psicologos().map(s => s.id)).flatMap(psi => urgBlocks(psi, key)), g = {};
    bl.forEach(b => (g[b.inicio] ||= []).push(b));
    return Object.entries(g).map(([ini, bs]) => { const libre = bs.filter(b => { const c = conflicts({ ...b, desp: "ONLINE" }); return !c.psi && !c.cierre; });
      if (!libre.length) return "";
      return `<div class="urg" style="top:${t2m(ini.slice(11)) - H0 * 60}px;height:50px" title="Reservado para urgencias: ${esc(bs.map(b => staffById(b.psi).nombre).join(", "))}">⚡ ${libre.length ? esc(libre.map(b => staffById(b.psi).nombre).join(", ")) : "usado"}</div>`; }).join("");
  }
  function cierreCol(key) {
    if (st.vista !== "semana") return "";
    return cierresDia(key).filter(c => c.psi == null || (fid && c.psi === fid)).map(c => { const a = c.hIni ? t2m(c.hIni) : H0 * 60, b = c.hFin ? t2m(c.hFin) : H1 * 60;
      return `<div class="cierre" style="top:${Math.max(0, a - H0 * 60)}px;height:${Math.min(H1 * 60, b) - Math.max(H0 * 60, a)}px">${MOT_ICO[verMotivo(c) ? c.motivo : "OTRO"]} ${esc(verMotivo(c) ? MOTIVOS[c.motivo] : "No disponible")}${c.psi == null ? " · centro" : ""}</div>`; }).join("");
  }
  const cierresVista = [...new Set(dias.flatMap(d => cierresDia(d)))].filter(c => !fid || c.psi == null || c.psi === fid);
  const urgDia = st.vista === "dia" ? (fid ? [fid] : psicologos().map(s => s.id)).flatMap(psi => urgBlocks(psi, st.fecha)).map(b => `${staffById(b.psi).nombre} ${b.inicio.slice(11)}${conflicts({ ...b, desp: "ONLINE" }).psi ? " (usado)" : ""}`) : [];
  const esp = (S.espera || []).filter(e => e.estado === "ACTIVA" && espVisible(u, e) && (!fid || !e.psi || e.psi === fid)).sort((a, b) => a.desde.localeCompare(b.desde));
  const titulo = st.vista === "semana" ? `Semana del ${parseYMD(desde).getDate()} de ${MESES[parseYMD(desde).getMonth()]}` : cap(fLarga(st.fecha));
  const pacs = S.patients.filter(p => isDir(u) || careTeam(u, p));
  return `${flashHTML()}<div class="ph"><div><h1>Agenda</h1><p>${titulo}</p></div>
    <div class="row"><div class="seg"><button data-vista="dia" class="${st.vista === "dia" ? "on" : ""}">Día</button><button data-vista="semana" class="${st.vista === "semana" ? "on" : ""}">Semana</button></div>
    <button class="btn out" data-nav="-1" aria-label="Anterior">‹</button><button class="btn out" data-nav="0">Hoy</button><button class="btn out" data-nav="1" aria-label="Siguiente">›</button></div></div>
  <div class="row" style="margin-bottom:14px"><button class="chip ${st.filtro === "todos" ? "on" : ""}" data-filtro="todos">Todos</button>${u.rol === "psicologo" ? `<button class="chip ${st.filtro === "mios" ? "on" : ""}" data-filtro="mios">Solo mis citas</button>` : ""}
    ${psicologos().map(s => `<button class="chip ${String(fid) === String(s.id) && st.filtro !== "mios" ? "on" : ""}" data-filtro="${s.id}">${dotc(s.color)}${esc(s.nombre)}</button>`).join("")}</div>
  <details class="nc" id="ncDet"><summary>Nueva cita <span class="muted small" style="font-weight:400">(o dilo por voz)</span></summary><div>
    <form id="ncForm" class="fgrid">
      <label class="f" style="grid-column:span 2">Paciente<select id="ncPat" required><option value="">Selecciona…</option>${pacs.map(p => `<option value="${p.id}">${esc(nom(p))}</option>`).join("")}</select></label>
      <label class="f">Psicólogo/a<select id="ncPsi">${psicologos().map(s => `<option value="${s.id}" ${u.id === s.id ? "selected" : ""}>${esc(nom(s))}</option>`).join("")}</select></label>
      <label class="f">Día<input id="ncFecha" type="date" value="${st.fecha < hoy ? hoy : st.fecha}"></label>
      <label class="f">Hora<input id="ncHora" type="time" step="900" value="17:00"></label>
      <label class="f">Duración<select id="ncDur">${[30, 45, 50, 60, 90].map(d => `<option ${d === 50 ? "selected" : ""} value="${d}">${d} min</option>`).join("")}</select></label>
      <label class="f">Despacho<select id="ncDesp">${DESPACHOS.map(d => `<option value="${d}">${DESP[d]}</option>`).join("")}</select></label>
      <div class="row" style="grid-column:1/-1"><span id="ncCheck"></span><button class="btn" id="ncBtn" style="margin-left:auto">Crear cita</button></div>
    </form></div></details>
  ${cierresVista.length ? `<p class="small" style="margin:0 0 8px">${cierresVista.map(c => `${MOT_ICO[verMotivo(c) ? c.motivo : "OTRO"]} <b>${esc(cierreQuien(c))}</b>: ${esc(verMotivo(c) ? MOTIVOS[c.motivo].toLowerCase() : "no disponible")} ${esc(cierreRango(c))}`).join(" · ")}</p>` : ""}
  ${urgDia.length && !festivo(st.fecha) ? `<p class="small" style="margin:0 0 10px">⚡ <b>Huecos de urgencia hoy en pantalla:</b> ${esc(urgDia.join(" · "))}</p>` : ""}
  <div class="ag ${sel ? "withp" : ""}">${grid}${sel ? vDetalle(sel) : ""}</div>
  <div class="row muted small" style="margin-top:12px;gap:14px">${psicologos().map(s => `<span class="row" style="gap:5px">${dotc(s.color)}${esc(nom(s))}</span>`).join("")}<span class="row" style="gap:5px"><span class="urg-key"></span>Reservado para urgencias</span></div>
  <div class="card" id="espera" style="margin-top:18px"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">Lista de espera <span class="muted" style="font-weight:400">(${esp.length})</span></h2>
    <p class="muted small" style="margin:2px 0 0">Por orden de llegada. Cuando se cancela o se mueve una cita, te digo quién encaja en el hueco.</p></div>
    <button class="ex" data-say="Apunta en lista de espera a Elena Soto Prieto, teléfono 699 888 777, los lunes por la tarde" style="width:auto">🎙 «Apunta en lista de espera a …»</button></div>
    ${esp.length ? `<ul class="list" style="margin-top:10px">${esp.map(e => espFila(e, espHuecos(e, 1)[0], false)).join("")}</ul>` : `<p class="muted">No hay nadie esperando.</p>`}</div>`;
}
function vDetalle(a) {
  const u = me(), s = staffById(a.psi), p = patById(a.patientId), vis = canSeeAppt(u, a, p);
  return `<div class="card panel" style="border-top-color:${s.color};align-self:start">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><div><div class="muted small">${cap(fLarga(a.inicio.slice(0, 10)))} · ${a.inicio.slice(11)} (${a.dur} min)</div>
    <h2 style="margin-top:4px">${vis ? `<a href="#paciente-${p.id}">${esc(nom(p))}</a>` : `Paciente ${esc(ini(p))}`}</h2><div class="muted small">${esc(nom(s))} · ${DESP[a.desp]}</div></div><button class="icon" data-close aria-label="Cerrar">✕</button></div>
    ${!vis ? `<div class="lock" style="margin-top:14px">🔒 Cita de otro profesional. Los datos del paciente son privados.</div>` : `
    <div class="row" style="margin:14px 0">${badge(a.estado)}<span class="muted small">${TER[a.terapia]} · ${eur(a.precio)}</span>${a.pagado ? `<span class="badge b-REALIZADA">Pagada · ${MET[a.metodo] || ""}</span>` : `<span class="badge b-warn">Sin cobrar</span>`}${a.invoiceId ? `<a class="small" href="#factura-${a.invoiceId}">Ver factura</a>` : ""}</div>
    <div class="muted small" style="margin-bottom:6px">Cambiar estado</div><div class="row">${ESTADOS.filter(e => e !== a.estado).map(e => `<button class="btn sm ${e === "CANCELADA" ? "out danger" : "sec"}" data-estado="${e}" data-id="${a.id}">${EST[e]}</button>`).join("")}</div>
    ${a.estado !== "REALIZADA" && a.estado !== "NO_ASISTIO" ? `<form id="movForm" data-id="${a.id}" style="margin-top:16px"><div class="muted small" style="margin-bottom:6px">Cambiar día, hora o despacho</div>
      <div class="row" style="flex-wrap:nowrap;gap:6px"><input type="date" id="mvF" value="${a.inicio.slice(0, 10)}" aria-label="Día"><input type="time" id="mvH" step="900" value="${a.inicio.slice(11)}" style="max-width:112px" aria-label="Hora"><select id="mvD" style="max-width:110px" aria-label="Despacho">${DESPACHOS.map(d => `<option value="${d}" ${d === a.desp ? "selected" : ""}>${d === "ONLINE" ? "Online" : d}</option>`).join("")}</select></div>
      <div class="row" style="margin-top:6px;flex-wrap:nowrap"><span id="mvCheck" class="small"></span><button class="btn sm sec" style="margin-left:auto">Mover cita</button></div></form>` : ""}
    ${canBill(u, a.psi) && !a.pagado && a.estado !== "CANCELADA" ? `<div style="margin-top:16px"><div class="muted small" style="margin-bottom:6px">Registrar pago</div><div class="row" style="flex-wrap:nowrap"><select id="payMet">${METODOS.map(m => `<option value="${m}">${MET[m]}</option>`).join("")}</select><button class="btn" data-pay="${a.id}">Cobrar</button></div>
      <label class="row small" style="margin-top:8px"><input type="checkbox" id="payFac" checked style="width:auto;min-height:0"> Generar factura (exenta de IVA)</label></div>` : ""}`}
  </div>`;
}
function checkForm() {
  const box = $("#ncCheck"); if (!box) return;
  const inicio = `${$("#ncFecha").value}T${$("#ncHora").value}`;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio)) { box.textContent = ""; return; }
  const x = { inicio, dur: +$("#ncDur").value, desp: $("#ncDesp").value, psi: +$("#ncPsi").value };
  const msgs = conflictMsgs(conflicts(x)), libres = freeOffices(x).map(d => DESP[d]);
  box.className = msgs.length ? "alert bad" : "alert ok";
  box.textContent = msgs.length ? `⚠ ${msgs.join(" ")}${libres.length ? ` Libres: ${libres.join(", ")}.` : ""}` : "✓ Hueco libre";
  $("#ncBtn").disabled = !!msgs.length;
}

// ---- Pacientes
function vPacientes() {
  const u = me(), dir = isDir(u), st = pacState, hoy = today();
  let lista = [...S.patients].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const ocultos = dir ? 0 : lista.filter(p => !careTeam(u, p)).length;
  if (!dir) lista = lista.filter(p => careTeam(u, p));
  if (dir && st.ver) lista = lista.filter(p => p.psi === +st.ver);
  if (st.tipo) lista = lista.filter(p => p.terapia === st.tipo);
  if (st.q) lista = lista.filter(p => norm(`${nom(p)} ${p.telefono || ""} ${p.dni || ""}`).includes(norm(st.q)));
  const prox = id => between(hoy, "9999-12-31").find(a => a.patientId === id && a.estado !== "CANCELADA");
  return `${flashHTML()}<div class="ph"><div><h1>Pacientes</h1><p>${dir ? "Datos administrativos de todo el centro" : "Tus pacientes (principal o compartidos)"}</p></div></div>
  <div class="row" style="margin-bottom:14px;flex-wrap:wrap">
    <input id="pq" placeholder="Buscar por nombre, teléfono o DNI" value="${esc(st.q)}" style="flex:1 1 260px" aria-label="Buscar">
    <select id="pt" style="flex:0 1 220px" aria-label="Terapia"><option value="">Todas las terapias</option>${TERAPIAS.map(t => `<option value="${t}" ${st.tipo === t ? "selected" : ""}>${TER[t]}</option>`).join("")}</select>
    ${dir ? `<select id="pv" style="flex:0 1 220px" aria-label="Psicólogo"><option value="">Todos los psicólogos</option>${psicologos().map(s => `<option value="${s.id}" ${String(st.ver) === String(s.id) ? "selected" : ""}>${esc(nom(s))}</option>`).join("")}</select>` : ""}
  </div>
  <div class="card" style="padding:6px 10px"><table class="stack"><thead><tr><th>Paciente</th><th>Terapia</th><th>Psicólogo/a</th><th>Consentimiento</th><th>Bono</th><th>Próxima cita</th></tr></thead><tbody>
  ${lista.map(p => { const s = staffById(p.psi), pr = prox(p.id);
    return `<tr><td data-l="Paciente"><a href="#paciente-${p.id}"><b>${esc(nom(p))}</b></a><div class="muted small">${esc(p.telefono || "")}${p.tutor ? ` · Tutor: ${esc(p.tutor)}` : ""}</div></td><td data-l="Terapia">${TER[p.terapia]}</td>
    <td data-l="Psicólogo/a"><span class="row" style="gap:6px;flex-wrap:nowrap">${dotc(s.color)}${esc(s.nombre)}${p.compartido.length ? ` <span class="muted small">+${p.compartido.length}</span>` : ""}</span></td>
    <td data-l="Consentimiento"><span class="badge ${p.consent ? "b-REALIZADA" : "b-warn"}">${p.consent ? "Firmado" : "Pendiente"}</span></td>
    <td data-l="Bono" class="tab">${p.bonoTotal ? `<span ${p.bonoRest <= 1 ? 'style="color:var(--warn);font-weight:600"' : ""}>${p.bonoRest}/${p.bonoTotal}</span>` : "—"}</td>
    <td data-l="Próxima cita" class="muted tab">${pr ? `${fCorta(pr.inicio).slice(0, 5)} ${pr.inicio.slice(11)}` : "—"}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted">No hay pacientes con esos filtros.</td></tr>`}
  </tbody></table></div>
  ${ocultos ? `<p class="muted small">🔒 ${ocultos} pacientes de otros profesionales no se muestran por privacidad.</p>` : ""}
  <details class="nc" style="margin-top:18px"><summary>Nuevo paciente</summary><div><form id="npForm" class="fgrid">
    <label class="f">Nombre *<input id="npN" required></label><label class="f">Apellidos *<input id="npA" required></label>
    <label class="f">DNI/NIE<input id="npD"></label><label class="f">Teléfono<input id="npT"></label>
    <label class="f">Tipo de terapia<select id="npTer">${TERAPIAS.map(t => `<option value="${t}">${TER[t]}</option>`).join("")}</select></label>
    <label class="f">Tutor legal (menores)<input id="npTut" placeholder="Nombre y parentesco"></label>
    <label class="f">Psicólogo/a principal<select id="npPsi">${psicologos().map(s => `<option value="${s.id}" ${u.id === s.id ? "selected" : ""}>${esc(nom(s))}</option>`).join("")}</select></label>
    <label class="f">Precio por sesión (€)<input id="npP" type="number" min="0" step="5" value="60"></label>
    <div class="row" style="grid-column:1/-1"><button class="btn" style="margin-left:auto">Crear paciente</button></div></form></div></details>`;
}
function vPaciente(id) {
  const u = me(), p = patById(id);
  if (!p) return `<p>Paciente no encontrado. <a href="#pacientes">Volver</a></p>`;
  if (!canAdmin(u, p)) return `<div class="card" style="max-width:520px;margin:40px auto;text-align:center"><h1>🔒 Ficha privada</h1><p class="muted">Este paciente está asignado a otro profesional. Solo su psicólogo/a y Dirección pueden ver sus datos.</p><a href="#pacientes">Volver a pacientes</a></div>`;
  const s = staffById(p.psi), clin = canClinical(u, p), ahora = nowISO(), citas = ofPatient(p.id);
  const fut = citas.filter(c => c.inicio >= ahora && c.estado !== "CANCELADA").reverse(), pas = citas.filter(c => c.inicio < ahora);
  const notas = clin ? S.notes.filter(n => n.patientId === p.id).sort((a, b) => b.fecha.localeCompare(a.fecha)) : [];
  const deuda = pas.filter(c => c.estado === "REALIZADA" && !c.pagado).reduce((t, c) => t + c.precio, 0);
  const equipo = isDir(u) || p.psi === u.id;
  const kv = [["DNI/NIE", p.dni], ["Teléfono", p.telefono], ["Email", p.email], ["Nacimiento", p.nac && fCorta(p.nac)], ["Dirección", p.dir], ["Tutor legal", p.tutor], ["Tel. tutor", p.tutorTel], ["Precio sesión", eur(p.precio)], ["Pendiente de cobro", deuda ? eur(deuda) : "—"]].filter(x => x[1]);
  return `${flashHTML()}<a href="#pacientes" class="muted small">← Pacientes</a>
  <div class="ph" style="margin-top:8px"><div><h1>${esc(nom(p))}</h1><p class="row" style="gap:6px">${TER[p.terapia]} · ${dotc(s.color)} ${esc(nom(s))}${p.compartido.length ? ` · compartido con ${p.compartido.map(i => esc(staffById(i)?.nombre)).join(", ")}` : ""}</p></div><a class="btn" href="#agenda" data-newfor="${p.id}">Nueva cita</a></div>
  <div class="grid g3">
    <div class="grid" style="align-content:start">
      <div class="card"><h2>Historia clínica</h2><p class="muted small" style="margin:2px 0 12px">Privada: solo visible para el psicólogo/a asignado/a.</p>
      ${!clin ? `<div class="lock">🔒 ${u.rol === "direccion" ? "Dirección/Administración no tiene acceso a las notas clínicas. Puedes gestionar agenda, pagos y datos administrativos." : "Las notas clínicas de este paciente pertenecen a otro profesional."}</div>` : `
        <form id="noteForm" data-pid="${p.id}"><textarea id="noteTxt" required placeholder="Nota de la sesión… (o díctala: «Añade nota de sesión para…»)"></textarea><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sm">Guardar nota</button></div></form>
        <div class="grid" style="gap:10px;margin-top:12px">${notas.map(n => `<div class="note"><span class="muted small">${fCorta(n.fecha)} · ${esc(staffById(n.autor)?.nombre)}</span><p>${esc(n.texto)}</p></div>`).join("") || `<p class="muted">Sin notas todavía.</p>`}</div>`}</div>
      <div class="card"><h2>Citas</h2><div class="scroll"><table><tbody>${[...fut, ...pas].map(c => { const ss = staffById(c.psi);
        return `<tr><td class="tab"><button class="linkbtn" style="color:inherit" data-goto="${c.id}">${fCorta(c.inicio)} ${c.inicio.slice(11)}</button></td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${dotc(ss.color)}${esc(ss.nombre)}</span></td><td class="muted">${DESP[c.desp]}</td><td>${badge(c.estado)}</td>
        <td class="r small muted">${c.pagado ? `Pagada · ${MET[c.metodo] || ""}` : c.estado === "REALIZADA" ? `<span style="color:var(--warn)">Sin cobrar</span>` : ""}${c.invoiceId && canBill(u, c.psi) ? ` · <a href="#factura-${c.invoiceId}">Factura</a>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>
    </div>
    <div class="grid" style="align-content:start">
      <div class="card"><h2>Datos administrativos</h2><dl class="kv" style="margin-top:10px">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${p.notasAdmin ? `<p class="note small" style="margin-top:12px">${esc(p.notasAdmin)}</p>` : ""}</div>
      <div class="card"><h2>Consentimiento informado</h2><p>${p.consent ? `Firmado el ${p.consentFecha ? fCorta(p.consentFecha) : "—"}${p.tutor ? " (por el tutor legal)" : ""}.` : `<span style="color:var(--warn)">Pendiente de firma${p.tutor ? " por el tutor legal" : ""}.</span>`}</p>
        <button class="btn sm ${p.consent ? "out" : ""}" data-consent="${p.id}">${p.consent ? "Marcar como pendiente" : "Registrar como firmado"}</button></div>
      <div class="card"><h2>Bono de sesiones</h2>${p.bonoTotal ? `<div class="row" style="justify-content:space-between;margin:8px 0"><span>Sesiones restantes</span><b style="font:600 26px Fraunces,serif">${p.bonoRest}<span class="muted" style="font-size:16px">/${p.bonoTotal}</span></b></div><div class="prog"><i style="width:${p.bonoRest / p.bonoTotal * 100}%"></i></div><p class="muted small">Ya cobrado y facturado al venderlo. Al marcar una cita como realizada se descuenta una sesión y no se cobra aparte.</p>` : `<p class="muted">Sin bono activo.</p>`}
        <div class="row" style="flex-wrap:nowrap"><select id="bonoSel">${[5, 8, 10, 12, 0].map(n => `<option value="${n}" ${n === 10 ? "selected" : ""}>${n ? `Vender bono de ${n} (${eur(n * p.precio)})` : "Quitar bono (sin factura)"}</option>`).join("")}</select><select id="bonoMet" style="max-width:130px">${METODOS.map(m => `<option value="${m}">${MET[m]}</option>`).join("")}</select><button class="btn sec" data-bono="${p.id}">Aplicar</button></div></div>
      ${equipo ? `<div class="card"><h2>Derivar o compartir</h2><p class="muted small">Cambia el psicólogo principal o comparte el caso (da acceso a la historia clínica).</p>
        <select id="eqPsi">${psicologos().map(x => `<option value="${x.id}" ${x.id === p.psi ? "selected" : ""}>Principal: ${esc(nom(x))}</option>`).join("")}</select>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:6px;margin:10px 0">${psicologos().filter(x => x.id !== p.psi).map(x => `<label class="row small" style="flex-wrap:nowrap"><input type="checkbox" class="eqC" value="${x.id}" ${p.compartido.includes(x.id) ? "checked" : ""} style="width:auto;min-height:0"> ${esc(x.nombre)}</label>`).join("")}</div>
        <button class="btn sm sec" data-equipo="${p.id}">Guardar equipo</button></div>` : ""}
    </div>
  </div>`;
}

// ---- Facturación
function vFact() {
  const u = me(), dir = verFact(u), mes = factState.mes, scope = dir ? null : u.id;
  if (sinFact(u)) return `<div class="card" style="max-width:560px;margin:40px auto;text-align:center"><h1>🔒 Facturación</h1><p class="muted">La facturación de todo el centro solo la ve Dirección (${esc(nom(S.staff.find(s => s.direccion) || {}) || "Dirección")}).</p><p class="muted">Desde Secretaría puedes cobrar sesiones y entregar la factura al paciente desde la <a href="#agenda" style="color:var(--pri)">agenda</a> o por voz.</p></div>`;
  const liq = breakdown(mes).filter(l => dir || l.s.id === u.id), facts = invoicesOfMonth(mes, scope), pend = unbilled(scope);
  const tot = liq.reduce((t, l) => ({ r: t.r + l.realizadas, p: t.p + l.prod, c: t.c + l.cobr, f: t.f + l.fact }), { r: 0, p: 0, c: 0, f: 0 });
  const max = Math.max(1, ...liq.map(l => l.prod));
  const stat = (l, n, h, col) => `<div class="card stat"><div class="l">${l}</div><div class="n tab" ${col ? `style="color:${col}"` : ""}>${n}</div>${h ? `<div class="muted small">${h}</div>` : ""}</div>`;
  return `${flashHTML()}<div class="ph"><div><h1>Facturación</h1><p>${cap(fMes(mes))}${dir ? "" : " · tus datos"}</p></div>
    <div class="row"><button class="btn out" data-mes="-1" aria-label="Mes anterior">‹</button><button class="btn out" data-mes="0">Este mes</button><button class="btn out" data-mes="1" aria-label="Mes siguiente">›</button>
    <button class="btn sec" data-csv="facturas">⬇ CSV facturas</button><button class="btn sec" data-csv="liquidacion">⬇ CSV liquidación</button></div></div>
  <div class="grid g4">${stat("Sesiones realizadas", tot.r)}${stat("Producción", eur(tot.p), "", "var(--pri)")}${stat("Cobrado", eur(tot.c), `Pendiente: ${eur(tot.p - tot.c)}`)}${stat("Facturado", eur(tot.f), `${facts.length} facturas emitidas`)}</div>
  <div class="card" style="margin-top:18px"><h2>Desglose por psicólogo</h2><p class="muted small">Base para las liquidaciones internas del mes.</p><div class="scroll"><table style="min-width:640px">
    <thead><tr><th>Profesional</th><th class="r">Sesiones</th><th class="r">No asistió</th><th style="width:28%">Producción</th><th class="r">Cobrado</th><th class="r">Pendiente</th><th class="r">Facturado</th></tr></thead><tbody>
    ${liq.map(l => `<tr><td><span class="row" style="gap:6px;flex-wrap:nowrap">${dotc(l.s.color)}${esc(nom(l.s))}</span></td><td class="r tab">${l.realizadas}</td><td class="r tab muted">${l.noAsistio}</td>
      <td><div class="hbar"><span class="t"><i style="width:${l.prod / max * 100}%;background:${l.s.color}"></i></span><span class="tab" style="width:84px;text-align:right">${eur(l.prod)}</span></div></td>
      <td class="r tab">${eur(l.cobr)}</td><td class="r tab" ${l.pend > 0 ? 'style="color:var(--warn)"' : ""}>${eur(l.pend)}</td><td class="r tab">${eur(l.fact)}</td></tr>`).join("")}
    ${dir ? `<tr style="font-weight:700"><td>Total centro</td><td class="r tab">${tot.r}</td><td></td><td class="r tab">${eur(tot.p)}</td><td class="r tab">${eur(tot.c)}</td><td class="r tab">${eur(tot.p - tot.c)}</td><td class="r tab">${eur(tot.f)}</td></tr>` : ""}
  </tbody></table></div></div>
  <div class="grid g3" style="margin-top:18px">
    <div class="card"><h2>Facturas emitidas</h2><p class="muted small">Numeración correlativa por año. Exentas de IVA salvo servicios no sanitarios.</p><div class="scroll"><table style="min-width:520px"><thead><tr><th>Nº</th><th>Fecha</th><th>Cliente</th><th>Pago</th><th class="r">Total</th><th></th></tr></thead><tbody>
      ${facts.map(f => `<tr ${f.rectificadaPor ? 'style="opacity:.6"' : ""}><td class="tab"><b>${f.numero}</b>${f.rectifica ? '<div class="muted small">rectificativa</div>' : f.rectificadaPor ? '<div class="muted small">anulada</div>' : f.bono ? `<div class="muted small">bono ${f.bono}</div>` : ""}</td><td class="tab">${fCorta(f.fecha)}</td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${dotc(staffById(f.psi).color)}${esc(f.cliente)}</span></td><td class="muted">${MET[f.metodo] || "—"}</td><td class="r tab">${eur(f.total)}${f.exenta ? "" : `<div class="muted small">IVA ${f.iva}%</div>`}</td><td class="r"><a href="#factura-${f.id}">Ver</a> · <button class="linkbtn" style="color:var(--pri)" data-pdf="${f.id}">PDF</button></td></tr>`).join("") || `<tr><td colspan="6" class="muted">Sin facturas este mes.</td></tr>`}
    </tbody></table></div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2>Sesiones sin factura</h2>${pend.some(a => a.pagado) ? `<button class="btn sm ${factAll ? "" : "sec"}" data-factall>${factAll ? `¿Emitir ${pend.filter(a => a.pagado).length} facturas? Pulsa otra vez` : "Facturar todas las cobradas"}</button>` : ""}</div><p class="muted small">Realizadas y sin factura emitida.</p><div class="grid" style="gap:10px;max-height:620px;overflow-y:auto">
      ${pend.slice(0, 30).map(a => { const p = patById(a.patientId), s = staffById(a.psi);
        return `<div class="note"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><b>${esc(nom(p))}</b><div class="muted small">${fCorta(a.inicio)} · ${esc(s.nombre)} · ${a.pagado ? `pagada (${MET[a.metodo] || ""})` : "sin cobrar"}</div></div><span class="tab">${eur(a.precio)}</span></div>
        <div class="row" style="margin-top:8px;flex-wrap:nowrap"><input class="fc" data-a="${a.id}" placeholder="Concepto (opcional)" style="min-height:36px;font-size:14px"><label class="row small" style="flex:none;gap:4px" title="Servicio no sanitario: IVA 21%"><input type="checkbox" class="fi" data-a="${a.id}" style="width:auto;min-height:0">+IVA</label><button class="btn sm" data-facturar="${a.id}">Facturar</button></div></div>`; }).join("") || `<p class="muted">Todo facturado.</p>`}
    </div></div>
  </div>
  ${dir ? vBanco() : ""}`;
}
// ---- Conciliación bancaria: importa movimientos (CSV del banco) y los casa con sesiones sin cobrar.
let factAll = false;
const bank = { movs: [], fichero: "" };
const metodoDeConcepto = c => /bizum/.test(c) ? "BIZUM" : /(tpv|tarjeta|datafono|visa|mastercard)/.test(c) ? "TARJETA" : /(ingreso en efectivo|efectivo)/.test(c) ? "EFECTIVO" : "TRANSFERENCIA";
function matchMov(m) {
  if (m.estado === "ok" || m.importe <= 0) return null;
  const n = norm(m.concepto), usados = new Set(bank.movs.filter(x => x !== m && x.match && x.estado !== "ok").map(x => x.match.id));
  const f = S.invoices.find(f => !f.pagada && n.includes(f.numero)); if (f) { const a = apptById(f.apptId); if (a && !a.pagado) return a; }
  const cands = S.appts.filter(a => a.estado === "REALIZADA" && !a.pagado && !usados.has(a.id) && Math.abs(a.precio - m.importe) < .01).map(a => {
    const p = patById(a.patientId); const words = norm(`${nom(p)} ${p.tutor || ""}`).replace(/\(.*?\)/g, "").split(" ").filter(w => w.length > 2);
    return { a, score: words.filter(w => new RegExp(`\\b${w}\\b`).test(n)).length * 10 - Math.abs(parseYMD(m.fecha) - parseYMD(a.inicio.slice(0, 10))) / 864e5 / 100 };
  }).filter(x => x.score >= 10).sort((x, y) => y.score - x.score);
  return cands[0]?.a || null;
}
function parseBankCSV(txt) {
  const lines = txt.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ";" : ",";
  const num = v => { v = String(v).replace(/[€\s"]/g, ""); if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); return /^-?\d+(\.\d+)?$/.test(v) ? parseFloat(v) : NaN; };
  const fecha = v => { let m = String(v).match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/); if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${pad(+m[2])}-${pad(+m[1])}`; m = String(v).match(/(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : null; };
  const out = [];
  for (const l of lines) {
    const cols = l.split(sep).map(c => c.replace(/^"|"$/g, "").trim()); const f = cols.map(fecha).find(Boolean); if (!f) continue;
    const nums = cols.map(num).filter(x => !isNaN(x)); if (!nums.length) continue;
    const concepto = cols.filter(c => isNaN(num(c)) && !fecha(c)).sort((a, b) => b.length - a.length)[0] || "";
    out.push({ id: out.length + 1, fecha: f, concepto, importe: nums[0] });
  }
  return out;
}
function sampleMovs() {
  const hoy = today(), pend = S.appts.filter(a => a.estado === "REALIZADA" && !a.pagado).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const movs = pend.map((a, i) => { const p = patById(a.patientId), quien = (p.tutor ? p.tutor.replace(/\s*\(.*\)/, "") : nom(p)).toUpperCase();
    const f = addDays(a.inicio.slice(0, 10), 1) > hoy ? hoy : addDays(a.inicio.slice(0, 10), 1);
    return { fecha: f, concepto: i % 2 ? `TRANSFERENCIA DE ${quien} CONCEPTO SESION PSICOLOGIA` : `BIZUM DE ${quien} SESION`, importe: a.precio }; });
  movs.push({ fecha: addDays(hoy, -2), concepto: "RECIBO LUZ ENERGIA SL", importe: -84.2 }, { fecha: addDays(hoy, -1), concepto: "TRANSFERENCIA DE J. GARCIA", importe: 45 }, { fecha: hoy, concepto: "LIQUIDACION TPV 21/12", importe: 120 });
  return movs.sort((a, b) => a.fecha.localeCompare(b.fecha)).map((m, i) => ({ ...m, id: i + 1 }));
}
function vBanco() {
  bank.movs.forEach(m => { if (m.estado !== "ok") m.match = matchMov(m); });
  const ing = bank.movs.filter(m => m.importe > 0), cas = ing.filter(m => m.match && m.estado !== "ok");
  return `<div class="card" style="margin-top:18px"><div class="row" style="justify-content:space-between"><div><h2>Conciliación bancaria</h2><p class="muted small" style="margin:2px 0 0">Importa los movimientos del banco y la aplicación casa cada cobro (Bizum, transferencia, TPV) con su sesión pendiente.</p></div>
    <div class="row"><label class="btn sm sec" style="cursor:pointer">⬆ Importar CSV del banco<input type="file" id="bankFile" accept=".csv,.txt" hidden></label><button class="btn sm out" data-bankdemo>Cargar movimientos de ejemplo</button></div></div>
    ${bank.movs.length ? `<p class="small" style="margin:12px 0 6px">${esc(bank.fichero)}: ${bank.movs.length} movimientos · ${ing.length} ingresos · <b>${sp(cas.length, "coincidencia", "coincidencias")}</b> · ${ing.filter(m => !m.match && m.estado !== "ok").length} sin identificar
      ${cas.length ? `<button class="btn sm" data-bankall style="margin-left:8px">✓ ${cas.length === 1 ? "Conciliar la coincidencia" : `Conciliar las ${cas.length} coincidencias`} y facturar</button>` : ""}</p>
    <div class="scroll"><table style="min-width:640px"><thead><tr><th>Fecha</th><th>Concepto del banco</th><th class="r">Importe</th><th>Sesión que corresponde</th><th></th></tr></thead><tbody>
    ${bank.movs.map(m => { const a = m.match, p = a && patById(a.patientId);
      return `<tr><td class="tab">${fCorta(m.fecha)}</td><td class="small">${esc(m.concepto)}</td><td class="r tab" ${m.importe < 0 ? 'style="color:var(--muted)"' : ""}>${eur(m.importe)}</td>
      <td class="small">${m.estado === "ok" ? `<span class="badge b-REALIZADA">Conciliado</span> ${esc(m.nota || "")}` : m.importe < 0 ? '<span class="muted">Gasto (no aplica)</span>' : a ? `${dotc(staffById(a.psi).color)} <b>${esc(nom(p))}</b> · ${citaCorta(a)} · ${MET[metodoDeConcepto(norm(m.concepto))]}` : '<span style="color:var(--warn)">Sin coincidencia: revisar a mano</span>'}</td>
      <td class="r">${a && m.estado !== "ok" ? `<button class="btn sm sec" data-bankok="${m.id}">Conciliar</button>` : ""}</td></tr>`; }).join("")}
    </tbody></table></div>` : `<p class="muted small" style="margin-top:12px">Sirve el extracto en CSV que descarga cualquier banco (fecha; concepto; importe). Prueba con «Cargar movimientos de ejemplo».</p>`}</div>`;
}
function conciliar(m) {
  const a = m.match; if (!a || a.pagado) return null;
  const r = markPaid(a.id, metodoDeConcepto(norm(m.concepto)), true); m.estado = "ok"; m.nota = `${nom(patById(a.patientId))}${r.f ? ` · factura ${r.f.numero}` : ""}`; return r;
}
function vFactura(id) {
  const f = S.invoices.find(x => x.id === id), u = me();
  if (!f) return `<p>Factura no encontrada. <a href="#facturacion">Volver</a></p>`;
  if (!canBill(u, f.psi)) return `<div class="lock">🔒 Sin permiso para ver esta factura.</div>`;
  const s = staffById(f.psi), p = patById(f.patientId), a = apptById(f.apptId), C = CENTRO, col = esc(C.color);
  return `<a href="#facturacion" class="muted small">← Facturación</a><div class="ph" style="margin-top:8px"><div><h1>Factura ${f.numero}</h1><p>${cap(fLarga(f.fecha))} · ${esc(f.cliente)}</p></div><button class="btn" data-pdf="${f.id}">⬇ Descargar PDF (A4)</button></div>
  ${f.rectificadaPor ? `<div class="alert warn">Factura anulada por la rectificativa <a href="#factura-${f.rectificadaPor}">${esc(S.invoices.find(x => x.id === f.rectificadaPor)?.numero || "")}</a>.</div>` : ""}
  ${verFact(u) && !f.rectifica && !f.rectificadaPor ? `<details class="card" style="margin-bottom:14px"><summary style="cursor:pointer"><b>Rectificar esta factura</b> <span class="muted small">(error en los datos, sesión anulada, devolución…)</span></summary>
    <p class="muted small">Las facturas no se borran: se emite una rectificativa (serie R) por el importe en negativo. Después la sesión se puede volver a facturar o anular.</p>
    <div class="row" style="flex-wrap:nowrap"><input id="rectMot" placeholder="Motivo (p. ej. sesión anulada, datos del cliente erróneos)" style="flex:1"><button class="btn" data-rectif="${f.id}">Emitir rectificativa</button></div></details>` : ""}
  <div class="inv" style="--b:${col}">
    <div class="inv-top"><div class="inv-brand">${C.logo ? `<img src="${esc(C.logo)}" alt="">` : `<span class="inv-mono">${esc(C.nombre.split(/\s+/).filter(w => w.length > 2).map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span>`}<div><b>${esc(C.nombre)}</b><small>${esc(C.lugar)}</small></div></div>
      <div class="inv-contact">${[C.dir, C.cp, C.tel && `Tel. ${C.tel}`, C.email, C.web].filter(Boolean).map(esc).join("<br>")}</div></div>
    <div class="inv-head"><h2>${f.rectifica ? "FACTURA RECTIFICATIVA" : "FACTURA"}</h2><dl><dt>Nº de factura</dt><dd><b>${f.numero}</b></dd>${f.rectifica ? `<dt>Rectifica a</dt><dd>${esc(S.invoices.find(x => x.id === f.rectifica)?.numero || "")}</dd>` : ""}<dt>Fecha de emisión</dt><dd>${fCorta(f.fecha)}</dd>${a ? `<dt>Fecha del servicio</dt><dd>${fCorta(a.inicio)}</dd>` : ""}<dt>Forma de pago</dt><dd>${MET[f.metodo] || "—"}</dd></dl></div>
    <div class="inv-parties"><div><small>EMISOR</small><b>${esc(C.razon)}</b><span>NIF: ${esc(C.nif)}</span><span>${esc(C.dir)}, ${esc(C.cp)}</span></div>
      <div><small>FACTURADO A</small><b>${esc(f.cliente)}</b><span>NIF/DNI: ${esc(f.nif || "—")}</span>${f.dirCliente ? `<span>${esc(f.dirCliente)}</span>` : ""}${p.tutor ? `<span>Paciente: ${esc(nom(p))} (menor)</span>` : ""}</div></div>
    <table class="inv-t"><thead><tr><th>Descripción</th><th>Profesional</th><th class="r">Cant.</th><th class="r">Precio</th><th class="r">Importe</th></tr></thead>
      <tbody><tr><td>${esc(f.concepto)}<div class="muted small">${TER[p.terapia]}${a ? ` · ${a.dur} min · ${DESP[a.desp]}` : ""}</div></td><td>${esc(nom(s))}${s.col ? `<div class="muted small">Nº col. ${esc(s.col)}</div>` : ""}</td><td class="r">${f.bono || 1}</td><td class="r">${eur(f.base / (f.bono || 1))}</td><td class="r">${eur(f.base)}</td></tr></tbody></table>
    <div class="inv-tot"><div><span>Base imponible</span><span>${eur(f.base)}</span></div><div><span>${f.exenta ? "IVA (exento)" : `IVA ${f.iva}%`}</span><span>${eur(f.ivaImp)}</span></div><div class="t"><span>TOTAL</span><span>${eur(f.total)}</span></div></div>
    <div class="inv-notes">${f.exenta ? `<p><b>Exención de IVA.</b> ${esc(C.exencion)}</p>` : ""}<p><b>Pago.</b> ${f.pagada ? `Pagada mediante ${MET[f.metodo] || "—"}.` : `Pendiente de pago.${C.iban ? ` Transferencia a ${esc(C.iban)}.` : ""}`}</p></div>
    <div class="inv-foot">${esc(C.razon)} · NIF ${esc(C.nif)}${C.registro ? ` · ${esc(C.registro)}` : ""}<br>Sus datos se tratan conforme al RGPD (UE) 2016/679 y la LOPDGDD 3/2018 con la finalidad de gestionar la atención y la facturación.${C.email ? ` Puede ejercer sus derechos en ${esc(C.email)}.` : ""}</div>
  </div>`;
}
// ---------------------------------------------------------------- descargas
let downloads = null;
async function download(filename, data) {
  if (!downloads) { flash = { msg: "La descarga de archivos no está disponible en esta vista.", err: 1 }; render(); return; }
  try { await downloads.save({ filename, data }); } catch (e) { if (e?.code !== "declined") { flash = { msg: "No se pudo descargar el archivo.", err: 1 }; render(); } }
}
function csv(tipo) {
  const u = me(); if (sinFact(u)) return; const scope = fScope(u), mes = factState.mes, num = n => n.toFixed(2).replace(".", ","), q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const rows = tipo === "liquidacion"
    ? ["Psicólogo;Sesiones realizadas;No asistió;Producción (€);Cobrado (€);Pendiente (€);Facturas;Facturado (€)", ...breakdown(mes).filter(f => !scope || f.s.id === scope).map(f => [q(nom(f.s)), f.realizadas, f.noAsistio, num(f.prod), num(f.cobr), num(f.pend), f.nf, num(f.fact)].join(";"))]
    : ["Número;Fecha;Cliente;NIF;Paciente;Psicólogo;Concepto;Base (€);IVA %;Cuota IVA (€);Total (€);Exenta;Método de pago;Pagada", ...invoicesOfMonth(mes, scope).map(f => [f.numero, fCorta(f.fecha), q(f.cliente), q(f.nif), q(nom(patById(f.patientId))), q(nom(staffById(f.psi))), q(f.concepto), num(f.base), num(f.iva), num(f.ivaImp), num(f.total), f.exenta ? "Sí (art. 20.Uno.3º LIVA)" : "No", MET[f.metodo] || "", f.pagada ? "Sí" : "No"].join(";"))];
  download(`${tipo}-${mes}.csv`, "\uFEFF" + rows.join("\r\n"));
}
let pdfLib = null;
const loadPdfLib = () => pdfLib || (pdfLib = new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "vendor/pdf-lib.min.js"; s.onload = () => ok(window.PDFLib); s.onerror = ko; document.head.appendChild(s); }));
async function pdf(id) {
  const f = S.invoices.find(x => x.id === id); if (!f) return;
  let L; try { L = await loadPdfLib(); } catch { flash = { msg: "No se pudo cargar el generador de PDF.", err: 1 }; render(); return; }
  const { PDFDocument, StandardFonts, rgb } = L; const s = staffById(f.psi), p = patById(f.patientId), a = apptById(f.apptId), C = CENTRO;
  const doc = await PDFDocument.create(); doc.setTitle(`Factura ${f.numero}`); doc.setAuthor(C.nombre); doc.setCreator(C.nombre);
  const pg = doc.addPage([595.28, 841.89]), W = 595.28, M = 48;
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const hex = h => { const n = parseInt(String(h).replace("#", ""), 16); return rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  const brand = hex(C.color), ink = rgb(.16, .15, .14), soft = rgb(.42, .4, .37), line = rgb(.86, .84, .8), tint = rgb(.965, .955, .94), white = rgb(1, 1, 1);
  const clean = t => String(t ?? "").replace(/[^\x20-\x7E\xA0-\xFF€—–’‘“”•…]/g, "");
  const T = (t, x, y, o = {}) => pg.drawText(clean(t), { x, y, size: o.size || 9.5, font: o.f || font, color: o.c || ink });
  const wid = (t, o = {}) => (o.f || font).widthOfTextAtSize(clean(t), o.size || 9.5);
  const R = (t, xr, y, o = {}) => T(t, xr - wid(t, o), y, o);
  const wrap = (t, w, o = {}) => { const out = []; let l = ""; for (const w0 of clean(t).split(" ")) { const x = l ? `${l} ${w0}` : w0; if (wid(x, o) > w && l) { out.push(l); l = w0; } else l = x; } if (l) out.push(l); return out; };
  const e = n => eur(n).replace(/\u00a0/g, " ");
  // Membrete
  pg.drawRectangle({ x: 0, y: 835.89, width: W, height: 6, color: brand });
  let lx = M;
  if (C.logo) { try { const bytes = await (await fetch(C.logo)).arrayBuffer(); const img = /\.png($|\?)/i.test(C.logo) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes); const h = 46, w = Math.min(150, img.width * h / img.height); pg.drawImage(img, { x: M, y: 768, width: w, height: h }); lx = M + w + 12; } catch { } }
  if (lx === M) { pg.drawRectangle({ x: M, y: 770, width: 42, height: 42, color: brand }); const ini = C.nombre.split(/\s+/).filter(w => w.length > 2).map(w => w[0]).join("").slice(0, 2).toUpperCase(); T(ini, M + 21 - wid(ini, { f: bold, size: 16 }) / 2, 785, { f: bold, size: 16, c: white }); lx = M + 54; }
  T(C.nombre, lx, 795, { f: bold, size: 16, c: brand }); T(C.lugar, lx, 780, { size: 9.5, c: soft });
  [C.dir, C.cp, C.tel && `Tel. ${C.tel}`, C.email, C.web].filter(Boolean).forEach((l, i) => R(l, W - M, 802 - i * 11.5, { size: 8.5, c: soft }));
  pg.drawLine({ start: { x: M, y: 752 }, end: { x: W - M, y: 752 }, thickness: .8, color: line });
  // Título y datos de la factura
  T(f.rectifica ? "FACTURA RECTIFICATIVA" : "FACTURA", M, 712, { f: bold, size: f.rectifica ? 19 : 24 });
  const meta = [["Nº de factura", f.numero], ...(f.rectifica ? [["Rectifica a", S.invoices.find(x => x.id === f.rectifica)?.numero || ""]] : []), ["Fecha de emisión", fCorta(f.fecha)], ...(a ? [["Fecha del servicio", fCorta(a.inicio)]] : []), ["Forma de pago", MET[f.metodo] || "—"]];
  const bx = W - M - 200; pg.drawRectangle({ x: bx, y: 728 - meta.length * 15, width: 200, height: meta.length * 15 + 14, color: tint });
  meta.forEach(([k, v], i) => { T(k, bx + 10, 726 - (i + 1) * 15 + 8, { size: 8.5, c: soft }); R(v, W - M - 10, 726 - (i + 1) * 15 + 8, { f: i ? font : bold, size: 9.5 }); });
  // Emisor / cliente
  let y = 640; const cw = (W - 2 * M - 16) / 2;
  const party = (x, title, rows) => { pg.drawRectangle({ x, y: y - 74, width: cw, height: 88, borderColor: line, borderWidth: .8 }); T(title, x + 12, y, { f: bold, size: 7.5, c: brand }); let k = 0; rows.filter(Boolean).forEach((r, i) => wrap(r, cw - 24, { size: i ? 9 : 10, f: i ? font : bold }).forEach(l => { T(l, x + 12, y - 16 - k * 13, { f: i ? font : bold, size: i ? 9 : 10 }); k++; })); };
  party(M, "EMISOR", [C.razon, `NIF: ${C.nif}`, `${C.dir}, ${C.cp}`, `Profesional: ${nom(s)}${s.col ? ` (Nº col. ${s.col})` : ""}`]);
  party(M + cw + 16, "FACTURADO A", [f.cliente, `NIF/DNI: ${f.nif || "—"}`, f.dirCliente, p.tutor ? `Paciente: ${nom(p)} (menor)` : null]);
  // Tabla
  y = 530; const cols = [M + 10, M + 236, W - M - 140, W - M - 76, W - M - 10];
  pg.drawRectangle({ x: M, y: y - 7, width: W - 2 * M, height: 24, color: brand });
  [["Descripción", 0], ["Profesional", 1]].forEach(([t, i]) => T(t, cols[i], y, { f: bold, size: 8.5, c: white }));
  R("Cant.", cols[2], y, { f: bold, size: 8.5, c: white }); R("Precio", cols[3], y, { f: bold, size: 8.5, c: white }); R("Importe", cols[4], y, { f: bold, size: 8.5, c: white });
  y -= 26; const desc = wrap(f.concepto, 215); desc.forEach((l, i) => T(l, cols[0], y - i * 12));
  T(`${TER[p.terapia]}${a ? ` · ${a.dur} min · ${DESP[a.desp]}` : ""}`, cols[0], y - desc.length * 12, { size: 8, c: soft });
  const profL = wrap(nom(s), 88); profL.forEach((l, i) => T(l, cols[1], y - i * 12));
  R(String(f.bono || 1), cols[2], y); R(e(f.base / (f.bono || 1)), cols[3], y); R(e(f.base), cols[4], y);
  y -= Math.max(desc.length * 12 + 14, profL.length * 12 + 6, 28); pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .8, color: line });
  // Totales
  y -= 22; const tx = W - M - 210;
  [["Base imponible", e(f.base)], [f.exenta ? "IVA (exento)" : `IVA ${f.iva}%`, e(f.ivaImp)]].forEach(([k, v]) => { T(k, tx + 10, y, { c: soft }); R(v, W - M - 10, y); y -= 17; });
  y -= 10; pg.drawRectangle({ x: tx, y: y - 9, width: 210, height: 28, color: brand }); T("TOTAL", tx + 10, y, { f: bold, size: 11, c: white }); R(e(f.total), W - M - 10, y, { f: bold, size: 13, c: white });
  // Notas legales y pago
  y -= 50;
  const para = (title, text) => { T(title, M, y, { f: bold, size: 8.5 }); y -= 12; wrap(text, W - 2 * M, { size: 8.5 }).forEach(l => { T(l, M, y, { size: 8.5, c: soft }); y -= 11; }); y -= 8; };
  if (f.exenta) para("Exención de IVA", C.exencion);
  para("Pago", f.pagada ? `Factura pagada mediante ${MET[f.metodo] || "—"}.` : `Pendiente de pago.${C.iban ? ` Puede abonarse por transferencia a ${C.iban} indicando el número de factura.` : ""}`);
  // Pie
  pg.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: .6, color: line });
  wrap(`Sus datos se tratan conforme al Reglamento (UE) 2016/679 (RGPD) y la LO 3/2018 (LOPDGDD) con la finalidad de gestionar la atención psicológica y su facturación, y se conservan durante los plazos legales.${C.email ? ` Puede ejercer sus derechos de acceso, rectificación, supresión y demás en ${C.email}.` : ""}`, W - 2 * M, { size: 7 }).forEach((l, i) => T(l, M, 58 - i * 9, { size: 7, c: soft }));
  T(`${C.razon} · NIF ${C.nif}${C.registro ? ` · ${C.registro}` : ""}`, M, 28, { size: 7, c: soft }); R("Página 1 de 1", W - M, 28, { size: 7, c: soft });
  download(`factura-${f.numero}.pdf`, await doc.save());
}

// ---------------------------------------------------------------- asistente de voz
let forceEnd = () => {}, dict = null, listening = false, purpose = "command", heardBuf = "", partial = "", lastRes = null, silenceT = null;
const vp = $("#vp"), vpBody = $("#vpBody");
const EJ = () => ["Nueva cita con Laura Martínez mañana a las 17:00 en el Despacho 2", `Agenda cita para Carlos Ruiz con ${staffById(2).nombre} el jueves a las 11:00 online`, "Marca como pagada por Bizum la sesión de hoy de Laura y genera la factura", `¿Qué citas tiene hoy ${staffById(2).nombre}?`, "¿Qué hay pendiente de cobro?", "Mueve la cita de Andrés del jueves al viernes a las 18"];
function openVP() { vp.hidden = false; }
function vpRender(html) { openVP(); vpBody.innerHTML = html; }
function vpIdle() { lastRes = null; vpRender(`<p class="muted small" style="margin:0">${dict ? "Pulsa el micrófono o <b>Ctrl+M</b> y habla; vuelve a pulsarlo (o calla un momento) para terminar." : "El dictado no está disponible en este navegador: escribe la orden abajo o usa un ejemplo."} Nada se guarda sin tu confirmación.</p>${EJ().map(e => `<button class="ex" data-say="${esc(e)}">«${esc(e)}»</button>`).join("")}`); }
function vpNote() { $("#vpNote").textContent = sampleFn && !claudeOff ? "Intérprete: Claude (con el parser local como respaldo)." : "Intérprete: parser local en español."; }
function showListening() { vpRender(`<div style="text-align:center;padding:10px 0"><div class="mic on" style="position:static;margin:0 auto 12px;width:56px;height:56px">🎙</div><p style="margin:0;min-height:24px">${esc((heardBuf + " " + partial).trim()) || `<span class="muted">${purpose === "confirm" ? "Di «confirmar» o «cancelar»…" : "Te escucho…"}</span>`}</p></div>`); }
function resultHTML(r) {
  const h = r.heard ? `<p class="heard">“${esc(r.heard)}”</p>` : "";
  const eng = `<p class="muted small" style="margin:0">Intérprete: ${r.engine === "claude" ? "Claude" : "parser local"}</p>`;
  if (r.type === "error") return `${h}<div class="alert warn">${esc(r.text)}</div>${r.retryClaude ? `<button class="btn sm sec" data-vclaude>Que lo interprete Claude</button>` : ""}${eng}`;
  if (r.type === "answer") return `${h}<div><h3>${esc(r.title)}</h3><p style="margin:4px 0 8px">${esc(r.text)}${r.extraText ? ` <b>${esc(r.extraText)}</b>` : ""}</p>${r.items?.length ? `<ul class="list ans">${r.items.map(i => `<li>${i.color ? dotc(i.color) : ""}<b>${esc(i.label)}</b>${i.href ? `<a class="wa" href="${esc(i.href)}" target="_blank" rel="noopener">${esc(i.value)}</a>` : `<span>${esc(i.value)}</span>`}</li>`).join("")}</ul>` : ""}${r.extra || ""}${r.sug?.length ? `<div class="alts" style="margin-top:8px">${r.sug.map(([l, t]) => `<button class="btn sm out" data-say="${esc(t)}">${esc(l)}</button>`).join("")}</div>` : ""}</div>${eng}`;
  const blk = !r.action;
  return `${h}<div class="cc ${blk ? "blk" : ""}"><div class="cc-h">${blk ? "No se puede confirmar" : "Revisa antes de confirmar"} · ${esc(r.title)}</div>
    <dl>${r.fields.map(([l, v, em, col]) => `<div><dt>${esc(l)}</dt><dd class="${em ? "em" : ""}">${col ? dotc(col) : ""}${esc(v)}</dd></div>`).join("")}</dl>
    ${r.warnings.length ? `<ul>${r.warnings.map(w => `<li>${w.startsWith("⛔") ? "" : "⚠ "}${esc(w)}</li>`).join("")}</ul>` : ""}
    ${r.alternatives ? `<div class="alts">${r.alternatives.map((a, i) => `<button class="btn sm out" data-alt="${i}">${esc(a.label)}</button>`).join("")}</div>` : ""}
    <div class="acts">${blk ? "" : `<small>${dict ? "Pulsa el micro y di «confirmar» o «cancelar»" : ""}</small>`}<button class="btn out" data-vcancel>Cancelar</button><button class="btn" data-vconfirm ${blk ? "disabled" : ""}>✓ Confirmar</button></div></div>${eng}`;
}
// Respuesta hablada cuando la orden llegó por voz.
let lastFromVoice = false;
function speak(t) {
  if (!lastFromVoice || !window.speechSynthesis || !t) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/⛔|⚠|✓|👏/g, "").slice(0, 260)); u.lang = "es-ES"; const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith("es")); if (v) u.voice = v; speechSynthesis.speak(u); } catch {}
}
const speechFor = r => r.type === "answer" ? r.text + (r.extraText || "") : r.type === "error" ? r.text : r.action ? `${r.title}. ${r.fields.slice(0, 4).map(f => f[1]).join(", ")}. ¿Lo confirmo?` : r.warnings.filter(w => w.startsWith("⛔")).join(" ") || r.warnings[0] || r.title;
// fromGesture: la orden llega de un clic o de Enter (Claude puede pedir permiso); por voz no.
async function runCommand(text, intent, fromGesture = true, forceClaude = false) {
  text = (text || "").trim(); if (!text && !intent) return;
  const my = ++runId; lastFromVoice = !fromGesture;
  let engine = "local", it = intent;
  if (!it) {
    const loc = localParse(text);
    const canClaude = sampleFn && !claudeOff && (fromGesture || claudeGranted);
    if ((loc.type === "desconocido" || forceClaude) && canClaude) {
      vpRender(`<p class="heard">“${esc(text)}”</p><p class="muted"><span class="spin"></span> Interpretando la orden con Claude…</p><button class="btn sm out" data-vstop>Cancelar</button>`);
      const c = await claudeParse(text); if (my !== runId) return;
      if (c) { it = c; engine = "claude"; } else it = loc;
    } else it = loc;
    vpNote();
  }
  try { lastRes = resolve(it, engine, text); } catch (e) { lastRes = err(engine, text, "No se pudo interpretar la orden."); }
  if (lastRes.type === "error" && engine === "local" && sampleFn && !claudeOff && !intent) lastRes.retryClaude = true;
  vpRender(resultHTML(lastRes)); speak(speechFor(lastRes));
  if (lastRes.type === "answer") { const r = lastRes; if (r.go && view() !== r.go) location.hash = r.go; if (r.after) { try { r.after(); } catch {} } }
}
function confirmAction() {
  if (!lastRes || lastRes.type !== "confirm" || !lastRes.action) return;
  try { const r = execute(lastRes.action); lastRes = null; save(); speak(r.msg);
    vpRender(`<div class="alert ok">✓ ${esc(r.msg)}</div>${r.html || ""}${r.invoice ? `<div class="row"><a class="btn sm sec" href="#factura-${r.invoice}">Ver factura</a><button class="btn sm sec" data-pdf="${r.invoice}">⬇ PDF</button></div>` : ""}`);
    if (r.after) { try { r.after(); } catch {} }
    if (r.go && view() !== r.go) location.hash = r.go; else render();
  } catch (e) { vpRender(`<div class="alert bad">${esc(e instanceof DomainError ? e.message : "No se pudo completar la acción.")}</div>`); }
}
function cancelAction() { lastRes = null; speak("Cancelado."); vpRender(`<div class="alert warn">Acción cancelada. No se ha modificado nada.</div>`); }
const isYes = s => /\b(confirmar|confirmo|confirma|si|vale|adelante|correcto|ok|de acuerdo)\b/.test(norm(s));
const isNo = s => /\b(cancelar|cancela|no|anula|olvidalo)\b/.test(norm(s));
function finishListening() {
  const text = (heardBuf + " " + partial).trim(); heardBuf = ""; partial = "";
  if (!text) { if (lastRes) vpRender(resultHTML(lastRes)); else vpIdle(); return; }
  if (purpose === "confirm" && lastRes?.type === "confirm") { if (isYes(text)) return confirmAction(); if (isNo(text)) return cancelAction(); }
  runCommand(text, null, false);
}
function micClick() {
  openVP();
  if (!dict) { if (!lastRes) vpIdle(); $("#vpInput").focus(); return; }
  if (listening || $("#mic").classList.contains("on")) { const t = setTimeout(forceEnd, 4000); dict.stop().catch(() => {}).finally(() => clearTimeout(t)); return; }
  purpose = lastRes?.type === "confirm" && lastRes.action ? "confirm" : "command"; heardBuf = ""; partial = "";
  dict.start({ language: "es" }).catch(e => {
    const m = { not_granted: "Has denegado el micrófono para esta página. Puedes escribir la orden.", dismissed: "No se ha concedido el micrófono. Pulsa de nuevo para volver a intentarlo.", unavailable: "El dictado no está disponible aquí. Escribe la orden abajo.", rate_limited: "El micrófono está ocupado; prueba en unos segundos." }[e?.code];
    if (m) vpRender(`<div class="alert warn">${m}</div>`);
  });
}
function wireDictation(d) {
  dict = d; $("#mic").hidden = false;
  d.onPartial(({ text }) => { partial = text; if (listening) showListening(); clearTimeout(silenceT); });
  d.onFinal(({ text }) => { heardBuf += text; partial = ""; if (listening) showListening(); clearTimeout(silenceT); silenceT = setTimeout(() => { if (listening) { const t = setTimeout(forceEnd, 4000); d.stop().catch(() => {}).finally(() => clearTimeout(t)); } }, 1600); });
  let session = false, watchdog = null;
  const end = () => { if (!session) return; session = false; listening = false; clearTimeout(silenceT); clearTimeout(watchdog); $("#mic").classList.remove("on"); finishListening(); };
  d.onState(({ state }) => {
    listening = state === "listening" || state === "starting";
    $("#mic").classList.toggle("on", listening || state === "finishing");
    if (listening && !session) { session = true; showListening(); }
    if (state === "finishing" && session) { clearTimeout(watchdog); watchdog = setTimeout(end, 4000); }
    if (state === "idle") end();
  });
  forceEnd = end;
}

// ---------------------------------------------------------------- eventos
document.addEventListener("click", e => {
  const t = e.target.closest("button,a"); if (!t) return;
  const d = t.dataset, st = agendaState;
  if (t.id === "mic") return micClick();
  if (t.id === "vpClose") { vp.hidden = true; if (listening) dict?.stop().catch(() => {}); return; }
  if (t.id === "resetBtn") { S = seed(); flash = { msg: "Datos de ejemplo restaurados." }; Object.assign(st, { fecha: today(), sel: null }); save(); render(); return; }
  if (d.say) { runCommand(d.say); return; }
  if ("vstop" in d) { runId++; vpIdle(); return; }
  if ("vclaude" in d && lastRes?.heard) { runCommand(lastRes.heard, null, true, true); return; }
  if ("vconfirm" in d) return confirmAction();
  if ("vcancel" in d) return cancelAction();
  if (d.alt !== undefined && lastRes?.alternatives) { const a = lastRes.alternatives[+d.alt]; runCommand(lastRes.heard, a.intent); return; }
  if (d.pdf) { pdf(+d.pdf); return; }
  if (d.csv) { csv(d.csv); return; }
  if (d.vista) { st.vista = d.vista; st.sel = null; render(); return; }
  if (d.nav !== undefined) { st.fecha = d.nav === "0" ? today() : addDays(st.fecha, (+d.nav) * (st.vista === "semana" ? 7 : 1)); st.sel = null; render(); return; }
  if (d.filtro) { st.filtro = d.filtro; st.sel = null; render(); return; }
  if (d.verag) { Object.assign(st, { filtro: d.verag, vista: "semana", sel: null }); location.hash = "agenda"; return; }
  if (d.day) { st.vista = "dia"; st.fecha = d.day; st.sel = null; render(); return; }
  if (d.appt) { st.sel = +d.appt; render(); return; }
  if ("close" in d) { st.sel = null; render(); return; }
  if (d.goto) { const a = apptById(+d.goto); Object.assign(st, { fecha: a.inicio.slice(0, 10), sel: a.id, filtro: "todos" }); location.hash = "agenda"; return; }
  if (d.newfor) { setTimeout(() => { const det = $("#ncDet"); if (det) { det.open = true; $("#ncPat").value = d.newfor; } }, 50); return; }
  const act = fn => { try { flash = { msg: fn() }; save(); } catch (x) { flash = { msg: x instanceof DomainError ? x.message : "No se pudo completar la operación.", err: 1 }; } render(); };
  const u = me();
  if (d.espcita) { const e = S.espera.find(x => x.id === +d.espcita); if (!e) return; let p = espPac(e);
    if (!p) { const [n0, ...ap] = e.nombre.split(" "); p = { id: S.nextId.pat++, nombre: n0, apellidos: ap.join(" "), dni: null, telefono: e.telefono, email: null, nac: null, dir: null, tutor: e.tutor, tutorTel: e.tutor ? e.telefono : null, terapia: e.terapia || "ADULTOS", psi: +d.psi, compartido: [], consent: false, consentFecha: null, precio: e.terapia === "PAREJAS_FAMILIAS" ? 70 : MENORES.includes(e.terapia) ? 55 : 60, bonoTotal: 0, bonoRest: 0, notasAdmin: "Alta desde la lista de espera.", creado: nowISO() };
      S.patients.push(p); e.patientId = p.id; save(); }
    runCommand(`Cita para ${nom(p)} desde la lista de espera`, { type: "crear_cita", paciente: nom(p), psicologo: nom(staffById(+d.psi)), fecha: d.ini.slice(0, 10), hora: d.ini.slice(11), despacho: d.desp }); return; }
  if (d.espdel) return act(() => { const e = S.espera.find(x => x.id === +d.espdel); e.estado = "RETIRADA"; return `${espNom(e)} quitado/a de la lista de espera.`; });
  if ("telllamar" in d) { telLlamar(); return; }
  if ("telcolgar" in d) { telColgar(); return; }
  if ("telprueba" in d) { const h = new Date().getHours(); telDecir(`${h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches"}, ${CENTRO.nombre}, te atiende ${telNom()}. ¿En qué te puedo ayudar?`); return; }
  if ("telmic" in d) { try { speechSynthesis.cancel(); } catch {} const m = $("#telMic"); if (m) m.checked = true; telEscucha(); return; }
  if (d.telsay) { try { speechSynthesis.cancel(); } catch {} telOye(d.telsay); return; }
  if (d.telok) return act(() => { const l = S.llamadas.find(x => x.id === +d.telok); l.atendida = true; l.atendidaPor = u.id; return `Aviso de ${l.nombre} marcado como atendido.`; });
  if (d.cierredel) return act(() => { const i = S.cierres.findIndex(x => x.id === +d.cierredel), c = S.cierres[i]; if (!c || (!isDir(u) && c.psi !== u.id)) throw new DomainError("Sin permiso."); S.cierres.splice(i, 1); return `Agenda reabierta: ${cierreQuien(c)} ${cierreRango(c)}.`; });
  if (d.urgdel) return act(() => { if (u.rol !== "psicologo") throw new DomainError("Sin permiso."); const [dd, hh] = d.urgdel.split("|"); return urgDel(u, +dd, hh); });
  if (d.confirmall) return act(() => { const cs = between(d.confirmall, d.confirmall, isDir(u) ? null : u.id).filter(c => c.estado === "PROGRAMADA"); cs.forEach(c => setStatus(c.id, "CONFIRMADA")); return cs.length ? `${sp(cs.length, "cita confirmada", "citas confirmadas")} ${deFecha(d.confirmall)}.` : "Ya estaban todas confirmadas."; });
  if (d.estado) return act(() => { const a = apptById(+d.id); if (!canSeeAppt(u, a, patById(a.patientId))) throw new DomainError("Sin permiso sobre esta cita."); setStatus(a.id, d.estado); if (d.estado === "CANCELADA") { const h = huecoLiberado(a.psi, a.inicio, a.dur); if (h) setTimeout(() => vpRender(h), 0); } return "Estado de la cita actualizado."; });
  if (d.pay) return act(() => { const a = apptById(+d.pay); if (!canBill(u, a.psi)) throw new DomainError("Sin permiso para cobrar esta sesión."); const r = markPaid(a.id, $("#payMet").value, $("#payFac").checked); return r.f ? `Pago registrado y factura ${r.f.numero} emitida.` : "Pago registrado."; });
  if (d.facturar) return act(() => { const a = apptById(+d.facturar); if (!canBill(u, a.psi)) throw new DomainError("Sin permiso para facturar esta sesión."); const conIva = document.querySelector(`.fi[data-a="${a.id}"]`).checked; const f = createInvoice(S, a.id, { iva: conIva ? 21 : 0, concepto: document.querySelector(`.fc[data-a="${a.id}"]`).value.trim() || undefined }); return `Factura ${f.numero} emitida${conIva ? " (con IVA 21%)" : " (exenta de IVA)"}.`; });
  if ("factall" in d) { if (!factAll) { factAll = true; render(); setTimeout(() => { if (factAll) { factAll = false; if (view() === "facturacion") render(); } }, 6000); return; }
    factAll = false; return act(() => { if (sinFact(u)) throw new DomainError("Solo Dirección puede facturar en bloque."); const scope = fScope(u); const lista = unbilled(scope).filter(a => a.pagado).sort((a, b) => a.inicio.localeCompare(b.inicio)); const fs = lista.map(a => createInvoice(S, a.id)); return fs.length ? `${fs.length} facturas emitidas (${fs[0].numero} a ${fs[fs.length - 1].numero}).` : "No había sesiones cobradas sin factura."; }); }
  if ("bankdemo" in d) { bank.movs = sampleMovs(); bank.fichero = "Extracto de ejemplo"; render(); return; }
  if (d.bankok) return act(() => { const m = bank.movs.find(x => x.id === +d.bankok); const r = conciliar(m); if (!r) throw new DomainError("Ese movimiento ya no tiene sesión pendiente."); return `Cobro conciliado: ${m.nota}.`; });
  if ("bankall" in d) return act(() => { const ms = bank.movs.filter(m => m.match && m.estado !== "ok"); let n = 0; for (const m of ms) { m.match = matchMov(m); if (m.match && conciliar(m)) n++; } return `${n} cobros conciliados y facturados.`; });
  if (d.mes !== undefined) { factState.mes = d.mes === "0" ? monthOf(today()) : shiftMonth(factState.mes, +d.mes); render(); return; }
  if (d.consent) return act(() => { const p = patById(+d.consent); if (!canAdmin(u, p)) throw new DomainError("Sin permiso."); p.consent = !p.consent; p.consentFecha = p.consent ? today() : null; return p.consent ? "Consentimiento informado registrado como firmado." : "Consentimiento marcado como pendiente."; });
  if (d.bono) return act(() => { const p = patById(+d.bono); if (!canAdmin(u, p)) throw new DomainError("Sin permiso."); const n = +$("#bonoSel").value; if (!n) { p.bonoTotal = 0; p.bonoRest = 0; return "Bono quitado."; }
    const f = venderBono(S, p, n, $("#bonoMet").value); return `Bono de ${n} sesiones vendido (${eur(f.total)}, ${MET[f.metodo]}). Factura ${f.numero} emitida.`; });
  if (d.rectif) return act(() => { if (!verFact(u)) throw new DomainError("Solo Dirección puede emitir facturas rectificativas."); const r = rectificar(+d.rectif, ($("#rectMot")?.value || "").trim()); location.hash = `factura-${r.id}`; return `Factura rectificativa ${r.numero} emitida.`; });
  if (d.equipo) return act(() => { const p = patById(+d.equipo); if (!isDir(u) && p.psi !== u.id) throw new DomainError("Solo Dirección o el psicólogo principal pueden derivar o compartir."); const nuevo = +$("#eqPsi").value; p.psi = nuevo; p.compartido = [...document.querySelectorAll(".eqC:checked")].map(x => +x.value).filter(x => x !== nuevo); return "Equipo terapéutico actualizado."; });
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target, u = me();
  const act = fn => { try { flash = { msg: fn() }; save(); } catch (x) { flash = { msg: x instanceof DomainError ? x.message : "No se pudo completar la operación.", err: 1 }; } render(); };
  if (f.id === "vpForm") { const v = $("#vpInput").value; $("#vpInput").value = ""; if (lastRes?.type === "confirm" && lastRes.action && (!v.trim() || isYes(v) && norm(v).split(" ").length <= 2)) return confirmAction();
    if (lastRes?.type === "confirm" && isNo(v) && norm(v).split(" ").length <= 2) return cancelAction(); runCommand(v); return; }
  if (f.id === "ncForm") return act(() => { const a = createAppt({ patientId: +$("#ncPat").value, psi: +$("#ncPsi").value, inicio: `${$("#ncFecha").value}T${$("#ncHora").value}`, dur: +$("#ncDur").value, desp: $("#ncDesp").value }); agendaState.fecha = a.inicio.slice(0, 10); return `Cita creada para ${patById(a.patientId).nombre} el ${fCorta(a.inicio)} a las ${a.inicio.slice(11)}.`; });
  if (f.id === "telForm") { const v = $("#telIn").value; $("#telIn").value = ""; try { speechSynthesis.cancel(); } catch {} telOye(v); return; }
  if (f.id === "cieForm") { const pv = $("#cieP").value, t = $("#cieT").value, c = { psi: pv ? +pv : null, desde: $("#cieD").value, hasta: $("#cieH").value, hIni: t ? t.split("-")[0] : null, hFin: t ? t.split("-")[1] : null, motivo: $("#cieM").value, nota: $("#cieN").value.trim() };
    if (!c.desde || !c.hasta || c.hasta < c.desde) { flash = { msg: "Revisa las fechas.", err: 1 }; render(); return; }
    if ((c.psi == null || c.psi !== u.id) && !isDir(u)) { flash = { msg: "Sin permiso.", err: 1 }; render(); return; }
    const x = { id: S.nextId.cie++, ...c, creadoPor: u.id }; (S.cierres ||= []).push(x); save(); flash = { msg: `Agenda cerrada: ${cierreTxt(x)}.` }; render(); const h = afectadasHTML(x); if (/data-goto/.test(h)) vpRender(h); return; }
  if (f.id === "urgForm") return act(() => { if (u.rol !== "psicologo") throw new DomainError("Sin permiso."); return urgAdd(u, +$("#urgD").value, $("#urgH").value); });
  if (f.id === "movForm") return act(() => { const a = apptById(+f.dataset.id); if (!canSeeAppt(u, a, patById(a.patientId))) throw new DomainError("Sin permiso sobre esta cita."); const ini = `${$("#mvF").value}T${$("#mvH").value}`, old = a.inicio; moveAppt(a.id, ini, $("#mvD").value); { const h = huecoLiberado(a.psi, old, a.dur); if (h) setTimeout(() => vpRender(h), 0); } agendaState.fecha = ini.slice(0, 10); return `Cita de ${patById(a.patientId).nombre} movida a ${fHumana(ini.slice(0, 10))} a las ${ini.slice(11)} (${DESP[$("#mvD").value]}).`; });
  if (f.id === "noteForm") return act(() => { const p = patById(+f.dataset.pid); if (!canClinical(u, p)) throw new DomainError("Las notas clínicas solo las puede escribir el psicólogo asignado."); addNote(p.id, u.id, $("#noteTxt").value); return "Nota clínica guardada."; });
  if (f.id === "npForm") return act(() => { const n = $("#npN").value.trim(), a = $("#npA").value.trim(), ter = $("#npTer").value, tut = $("#npTut").value.trim();
    if (!n || !a) throw new DomainError("Nombre y apellidos son obligatorios."); if (MENORES.includes(ter) && !tut) throw new DomainError("Para menores es obligatorio indicar el tutor legal.");
    S.patients.push({ id: S.nextId.pat++, nombre: n, apellidos: a, dni: $("#npD").value.trim() || null, telefono: $("#npT").value.trim() || null, email: null, nac: null, dir: null, tutor: tut || null, tutorTel: null, terapia: ter, psi: +$("#npPsi").value, compartido: [], consent: false, consentFecha: null, precio: +$("#npP").value || 60, bonoTotal: 0, bonoRest: 0, notasAdmin: null, creado: nowISO() });
    return `Paciente ${n} ${a} creado.`; });
});
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id && /^mv[FHD]$/.test(id)) { const f = $("#movForm"), a = apptById(+f.dataset.id), box = $("#mvCheck"); const c = conflicts({ inicio: `${$("#mvF").value}T${$("#mvH").value}`, dur: a.dur, desp: $("#mvD").value, psi: a.psi, excl: a.id }); const m = conflictMsgs(c); box.textContent = m.length ? "⚠ " + m.join(" ") : "✓ Hueco libre"; box.style.color = m.length ? "var(--bad, #b4533a)" : "var(--pri)"; f.querySelector("button").disabled = !!m.length; }
  if (id && id.startsWith("nc")) { if (id === "ncPat" && me().rol !== "psicologo") { const p = patById(+e.target.value); if (p) $("#ncPsi").value = p.psi; } checkForm(); }
  if (id === "pq") { pacState.q = e.target.value; clearTimeout(window.__pq); window.__pq = setTimeout(() => { render(); const el = $("#pq"); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 250); }
});
document.addEventListener("change", e => {
  if (e.target.id === "telVozSel") { try { localStorage.setItem("pl-telvoz", e.target.value); } catch {} render(); return; }
  if (e.target.id === "userSel") { userId = +e.target.value; try { localStorage.setItem("pl-user", userId); } catch {} agendaState.filtro = null; agendaState.sel = null; lastRes = null; if (!vp.hidden) vpIdle(); render(); }
  if (e.target.id === "bankFile" && e.target.files[0]) { const file = e.target.files[0]; file.text().then(t => { bank.movs = parseBankCSV(t); bank.fichero = file.name; flash = bank.movs.length ? null : { msg: "No he encontrado movimientos en ese archivo (necesita columnas de fecha, concepto e importe).", err: 1 }; render(); }); }
  if (e.target.id === "pt") { pacState.tipo = e.target.value; render(); }
  if (e.target.id === "pv") { pacState.ver = e.target.value; render(); }
});
document.addEventListener("keydown", e => {
  if (document.body.classList.contains("locked")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "m") { e.preventDefault(); micClick(); }
  else if (e.key === "Escape" && !vp.hidden) { vp.hidden = true; if (listening) dict?.stop().catch(() => {}); }
});
addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });

// ---------------------------------------------------------------- arranque
// Cabecera con los datos del centro
document.title = `${CENTRO.nombre} · Gestión`;
$(".brand-t b").textContent = CENTRO.nombre; $(".brand-t small").textContent = `${CENTRO.lugar} · gestión${window.BRAND ? "" : " (demo)"}`;
if (CENTRO.logo) { const img = Object.assign(document.createElement("img"), { src: CENTRO.logo, alt: "", className: "logo-img" }); $(".brand .logo").replaceWith(img); }
if (window.BRAND?.color) document.documentElement.style.setProperty("--pri", CENTRO.color);
// Pantalla de acceso (solo si brand.js define usuarios). Por defecto la sesión dura mientras la pestaña esté abierta;
// con "Mantener la sesión iniciada" se recuerda en este dispositivo durante 30 días (hasta pulsar "Salir").
const ACCESO = window.BRAND?.acceso;
const RECUERDA_DIAS = 30;
function authGuardado() {
  try {
    const s = sessionStorage.getItem("pl-auth"); if (s && ACCESO[s]) return s;
    const r = JSON.parse(localStorage.getItem("pl-auth-rec") || "null");
    if (r && ACCESO[r.u] && r.hasta > Date.now()) return r.u;
    localStorage.removeItem("pl-auth-rec");
  } catch {}
  return null;
}
function lockScreen() {
  document.body.classList.add("locked");
  const box = document.createElement("div"); box.id = "login"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Acceso");
  box.innerHTML = `<form id="loginForm" class="login-card">${CENTRO.logo ? `<img src="${esc(CENTRO.logo)}" alt="" class="login-logo">` : ""}
    <h1>${esc(CENTRO.nombre)}</h1><p class="muted">Programa de gestión del centro · acceso privado</p>
    <label class="f">Usuario<input id="lgU" name="username" autocomplete="username" autocapitalize="none" required autofocus></label>
    <label class="f">Contraseña<input id="lgP" name="password" type="password" autocomplete="current-password" required></label>
    <label class="lg-rec"><input id="lgR" type="checkbox" checked> Mantener la sesión iniciada en este dispositivo</label>
    <p id="lgErr" class="lg-err" aria-live="polite"></p><button class="btn" style="width:100%">Entrar</button>
    <p class="muted small" style="margin:14px 0 0">${esc(CENTRO.razon)}</p></form>`;
  document.body.append(box);
  box.querySelector("form").addEventListener("submit", async e => {
    e.preventDefault(); e.stopPropagation();
    const u = norm($("#lgU").value).replace(/\s+/g, ""), pw = $("#lgP").value;
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${u}:${pw}`));
    const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    if (ACCESO[u]?.hash === hex) {
      try { sessionStorage.setItem("pl-auth", u); if ($("#lgR").checked) localStorage.setItem("pl-auth-rec", JSON.stringify({ u, hasta: Date.now() + RECUERDA_DIAS * 864e5 })); } catch {}
      // Pide al navegador (Chrome, Edge, Android) que ofrezca guardar la contraseña; Safari/Firefox lo detectan solos por el formulario.
      try { if (window.PasswordCredential && navigator.credentials && !navigator.webdriver) navigator.credentials.store(new PasswordCredential({ id: u, password: pw, name: u })).catch(() => {}); } catch {}
      unlock(u);
    }
    else { $("#lgErr").textContent = "Usuario o contraseña incorrectos."; $("#lgP").value = ""; $("#lgP").focus(); }
  }, true);
}
function unlock(u) {
  $("#login")?.remove(); document.body.classList.remove("locked"); AUTH = u;
  if (ACCESO[u]?.id) { userId = ACCESO[u].id; try { localStorage.setItem("pl-user", userId); } catch {} agendaState.filtro = null; }
  if (!$("#logoutBtn")) { const b = Object.assign(document.createElement("button"), { id: "logoutBtn", type: "button", className: "btn sm out", textContent: "Salir" }); b.onclick = () => { vp.hidden = true; try { sessionStorage.removeItem("pl-auth"); localStorage.removeItem("pl-auth-rec"); navigator.credentials?.preventSilentAccess?.(); } catch {} location.hash = "inicio"; location.reload(); }; $(".top-in").append(b); }
  render();
}
if (ACCESO) { const u = authGuardado(); if (u) unlock(u); else lockScreen(); }
render(); vpNote(); setSave("cargando datos guardados…");
// Fuera de Claude (p. ej. GitHub Pages) se usan equivalentes del navegador:
// dictado con Web Speech API, guardado en localStorage y descarga directa de archivos.
const standalone = !window.claude?.use;
function webSpeechDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
  const h = { p() {}, f() {}, s() {} }; let rec = null, stopRes = null;
  return {
    onPartial: f => h.p = f, onFinal: f => h.f = f, onState: f => h.s = f,
    start() {
      rec = new SR(); rec.lang = "es-ES"; rec.continuous = true; rec.interimResults = true;
      rec.onstart = () => h.s({ state: "listening" });
      rec.onresult = ev => { let interim = ""; for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) h.f({ text: " " + r[0].transcript.trim() }); else interim += r[0].transcript; } h.p({ text: interim }); };
      rec.onend = () => { h.s({ state: "idle", reason: "stopped" }); stopRes?.(); stopRes = null; rec = null; };
      return new Promise((ok, ko) => {
        rec.onerror = e => { const code = e.error === "not-allowed" || e.error === "service-not-allowed" ? "not_granted" : e.error === "no-speech" || e.error === "aborted" ? null : "upstream_error"; if (code) ko(Object.assign(new Error(e.error), { code })); };
        try { h.s({ state: "starting" }); rec.start(); ok(); } catch (e) { ko(Object.assign(e, { code: "unavailable" })); }
      });
    },
    stop() { if (!rec) return Promise.resolve(); h.s({ state: "finishing" }); return new Promise(r => { stopRes = r; try { rec.stop(); } catch { r(); } }); },
  };
}
const localDb = { doc: path => ({
  get: async () => { const raw = localStorage.getItem("pl-" + path); return { exists: raw != null, data: () => JSON.parse(raw), metadata: { fromCache: false } }; },
  set: async v => localStorage.setItem("pl-" + path, JSON.stringify(v)),
}) };
const browserDownloads = { save: async ({ filename, data }) => {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: filename.endsWith(".pdf") ? "application/pdf" : "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
} };
const FALLBACK = { dictation: () => webSpeechDictation(), db: () => { try { localStorage.setItem("pl-t", "1"); return localDb; } catch { return null; } }, downloads: () => browserDownloads };
const use = n => standalone ? Promise.resolve(FALLBACK[n]?.() || null) : window.claude.use(n).catch(() => null);
use("dictation").then(d => { if (d) wireDictation(d); });
use("downloads").then(d => { downloads = d; });
use("sample").then(s => { sampleFn = s; vpNote(); });
use("db").then(async d => {
  db = d; if (!d) { setSave("sin guardado: los cambios se pierden al recargar"); return; }
  const timer = setTimeout(() => setSave("no se pudo leer lo guardado; cambios solo en esta pestaña"), 10000);
  try {
    const snap = await d.doc(DOC).get(); clearTimeout(timer);
    if (snap.exists) { const v = snap.data(); let st = null; try { st = JSON.parse(v.json); } catch {} dbReady = true;
      if (st?.v === DATA_V) { S = st; setSave("datos guardados cargados"); render(); } else setSave("datos de ejemplo actualizados (se guardarán al hacer cambios)"); }
    else if (!snap.metadata?.fromCache) { dbReady = true; setSave("datos de ejemplo (se guardarán al hacer cambios)"); }
    else setSave("sin conexión con el guardado");
  } catch { clearTimeout(timer); setSave("no se pudo leer lo guardado; cambios solo en esta pestaña"); }
});
}
