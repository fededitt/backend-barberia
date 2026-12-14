// "HH:MM" -> minutos desde las 00:00
export const toMinutes = (hhmm) => {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
};

// ¿Se superponen dos turnos? (inicio en "HH:MM" y duración en minutos)
export const overlaps = (startA, durationA, startB, durationB) => {
  const a1 = toMinutes(startA);
  const a2 = a1 + durationA;
  const b1 = toMinutes(startB);
  const b2 = b1 + durationB;
  return a1 < b2 && a2 > b1;
};

// "YYYY-MM-DD" -> día de la semana (0 = domingo ... 6 = sábado), sin depender de la zona horaria
export const getDayOfWeek = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
};

// Fecha y hora actuales en la zona horaria del negocio
export const nowInZone = (timeZone) => {
  const now = new Date();
  return {
    date: now.toLocaleDateString("en-CA", { timeZone }),
    time: now.toLocaleTimeString("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  };
};