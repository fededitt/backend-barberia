import "./env.config.js"; // asegura que el .env ya esté cargado

// Datos de la marca: para cambiar de negocio alcanza con editar el .env
export const business = {
  name: process.env.BUSINESS_NAME || "Blade House",
  tagline: "Estilo, precisión y actitud. Tu barbería de confianza.",
  address: process.env.BUSINESS_ADDRESS || "Buenos Aires, Argentina",
  phone: process.env.BUSINESS_PHONE || "+54 11 1234-5678",
  email: process.env.BUSINESS_EMAIL || "contacto@bladehouse.com",
  codePrefix: process.env.BUSINESS_CODE_PREFIX || "BH",
};

// Horarios de atención (0 = domingo ... 6 = sábado)
export const schedule = {
  timeZone: "America/Argentina/Buenos_Aires",
  workingDays: [1, 2, 3, 4, 5, 6],
  slots: [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00",
    "17:30", "18:00", "18:30", "19:00",
  ],
  closingTime: "19:00",
};