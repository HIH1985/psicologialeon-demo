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
  // Acceso: usuario y contraseña (solo se guarda la huella SHA-256, no la contraseña).
  acceso: {
    secretaria: { id: 1, hash: "3033a3b72821fb5862e6248d169b89ecaee9d21eecfcaa46676e340bd94e73e8" },
    anamaria: { id: 5, hash: "31c412194c03003f3880a8a69423b7d3b301c2e7c531102780aa0f21a828d4c6" },
    esther: { id: 2, hash: "66ab65b240b73f0b9592d780ba8352dd60f1c3ca837185063446ee5eaa2fb2e2" },
    maria: { id: 3, hash: "23d6f6f85e660aa4b318854141219c47c4201122d810b81acfb233db52c16636" },
    raquel: { id: 4, hash: "11ca28296c4ddd5f951f40b06fd073fe8c7df78b633acd55cc5c3607211e3b08" },
    sara: { id: 6, hash: "487468a814374aea0707b4faf705806430386b7ff534e83ec8d786b93a026a65" },
  },
  equipo: [
    { id: 1, nombre: "Secretaría", apellidos: "", etiqueta: "Secretaría / Dirección", esp: "Agenda, cobros y facturación" },
    { id: 2, nombre: "Esther", apellidos: "Rodríguez Torres", etiqueta: "Esther Rodríguez", esp: "Adultos · Terapeuta EMDR · Trauma y apego", terapias: ["ADULTOS", "EMDR"], col: "M-40798", color: "#6E9E7E", bio: "Graduada en Psicología (UAM) y Máster en Psicología General Sanitaria. Psicoterapia integral con elementos cognitivo-conductuales y EMDR (niveles I y II). Formación en trauma, apego, disociación y trastorno por juego de azar." },
    { id: 3, nombre: "María", apellidos: "Cobos Campoy", etiqueta: "María Cobos", esp: "Niños, adolescentes y familias · Terapeuta EMDR", terapias: ["NINOS", "ADOLESCENTES", "PAREJAS_FAMILIAS", "ADULTOS", "EMDR"], col: "CL-06578", color: "#D98E68", bio: "Graduada en Psicología con diploma en Terapia Familiar y Máster en Psicología General Sanitaria (Univ. Internacional Villanueva). Enfoque integrador; acompañamiento emocional de niños, adolescentes, adultos y familias. EMDR nivel I." },
    { id: 4, nombre: "Raquel", apellidos: "López Hernández", etiqueta: "Raquel López", esp: "Pareja y familia · TCA · Talleres de vida consagrada · EMDR", terapias: ["PAREJAS_FAMILIAS", "ADULTOS", "ADOLESCENTES", "CONSAGRADOS", "FORMACION", "EMDR"], col: "CL-06072", color: "#6F93C0", bio: "Graduada en Psicología y Máster en Psicología General Sanitaria (Univ. Francisco de Vitoria). Experta en Trastornos de la Conducta Alimentaria. Perspectiva holística con terapia sistémica y EMDR (niveles I y II)." },
    { id: 5, nombre: "Ana María", apellidos: "Rodríguez López", etiqueta: "Ana María Rodríguez · Directora", direccion: true, esp: "Directora · Consultora EMDR · Vida consagrada · Personalidad y trauma", terapias: ["ADULTOS", "ADOLESCENTES", "CONSAGRADOS", "EMDR", "FORMACION"], col: "", color: "#B0708C", bio: "Directora de PsicologíaLeón desde 2004. Licenciada en Psicología, Consultora EMDR Europa. Experta en trastornos de la personalidad, apego y trauma; atención a consagrados desde 2014 y docente en la Universidad de León." },
    { id: 6, nombre: "Sara", apellidos: "Posado Turrado", etiqueta: "Sara Posado", esp: "Niños y adolescentes · Clínica EMDR · Duelo y dolor crónico", terapias: ["NINOS", "ADOLESCENTES", "ADULTOS", "EMDR"], col: "", color: "#C9A243", bio: "Licenciada en Psicología y Máster en Psicooncología (UCM). Clínica EMDR en niños y adolescentes. Especialista en duelo, dolor crónico, final de la vida y terapia conductual." },
  ],
};
