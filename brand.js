// Datos reales del centro: cabecera, facturas y equipo.
// (Los pacientes, citas y facturas de la demo son ficticios.)
window.BRAND = {
  nombre: "PsicologíaLeón",
  lugar: "Centro de Psicología · León",
  razon: "PSICOLOGÍALEÓN, S.L.U.",
  nif: "B56660723",
  dir: "Avda. Padre Isla 30, portal 2, 1ºC",
  cp: "24002 León",
  tel: "626 953 811",
  email: "secretaria.psicologialeon@gmail.com",
  web: "psicologialeon.com",
  color: "#C47474",
  logo: "brand/logo.png",
  iban: "",
  registro: "Reg. Mercantil de León, T. 1380, F. 64, H. LE-28309 · Centro sanitario 24-C22-0109",
  equipo: [
    { id: 1, nombre: "Secretaría", apellidos: "", etiqueta: "Secretaría / Dirección", esp: "Agenda, cobros y facturación" },
    { id: 2, nombre: "Esther", apellidos: "Rodríguez Torres", etiqueta: "Esther Rodríguez", esp: "Adultos · Terapeuta EMDR · Trauma y apego", terapias: ["ADULTOS", "EMDR"], col: "M-40798", color: "#6E9E7E", bio: "Graduada en Psicología (UAM) y Máster en Psicología General Sanitaria. Psicoterapia integral con elementos cognitivo-conductuales y EMDR (niveles I y II). Formación en trauma, apego, disociación y trastorno por juego de azar." },
    { id: 3, nombre: "María", apellidos: "Cobos Campoy", etiqueta: "María Cobos", esp: "Niños, adolescentes y familias · Terapeuta EMDR", terapias: ["NINOS", "ADOLESCENTES", "PAREJAS_FAMILIAS", "ADULTOS", "EMDR"], col: "CL-06578", color: "#D98E68", bio: "Graduada en Psicología con diploma en Terapia Familiar y Máster en Psicología General Sanitaria (Univ. Internacional Villanueva). Enfoque integrador; acompañamiento emocional de niños, adolescentes, adultos y familias. EMDR nivel I." },
    { id: 4, nombre: "Raquel", apellidos: "López Hernández", etiqueta: "Raquel López", esp: "Pareja y familia · TCA · Talleres de vida consagrada · EMDR", terapias: ["PAREJAS_FAMILIAS", "ADULTOS", "ADOLESCENTES", "CONSAGRADOS", "FORMACION", "EMDR"], col: "CL-06072", color: "#6F93C0", bio: "Graduada en Psicología y Máster en Psicología General Sanitaria (Univ. Francisco de Vitoria). Experta en Trastornos de la Conducta Alimentaria. Perspectiva holística con terapia sistémica y EMDR (niveles I y II)." },
    { id: 5, nombre: "Ana María", apellidos: "Rodríguez López", etiqueta: "Ana María Rodríguez · Directora", direccion: true, esp: "Directora · Consultora EMDR · Vida consagrada · Personalidad y trauma", terapias: ["ADULTOS", "ADOLESCENTES", "CONSAGRADOS", "EMDR", "FORMACION"], col: "", color: "#B0708C", bio: "Directora de PsicologíaLeón desde 2004. Licenciada en Psicología, Consultora EMDR Europa. Experta en trastornos de la personalidad, apego y trauma; atención a consagrados desde 2014 y docente en la Universidad de León." },
    { id: 6, nombre: "Sara", apellidos: "Posado Turrado", etiqueta: "Sara Posado", esp: "Niños y adolescentes · Clínica EMDR · Duelo y dolor crónico", terapias: ["NINOS", "ADOLESCENTES", "ADULTOS", "EMDR"], col: "", color: "#C9A243", bio: "Licenciada en Psicología y Máster en Psicooncología (UCM). Clínica EMDR en niños y adolescentes. Especialista en duelo, dolor crónico, final de la vida y terapia conductual." },
  ],
};
