import { z } from "zod";

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

const isRealDate = (value) => {
  if (!DATE_FORMAT.test(value)) return true; // el formato ya lo valida .regex()
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const text = (field) =>
  z
    .string({
      required_error: `${field} es requerido`,
      invalid_type_error: `${field} debe ser texto`,
    })
    .trim()
    .min(1, `${field} no puede estar vacío`);

const objectId = (field) =>
  z
    .string({ required_error: `${field} es requerido` })
    .regex(/^[a-f\d]{24}$/i, `${field} no es un id válido`);

const dateString = (field) =>
  z
    .string({
      required_error: `${field} es requerido`,
      invalid_type_error: `${field} debe ser texto`,
    })
    .regex(DATE_FORMAT, `${field} debe tener formato YYYY-MM-DD`)
    .refine(isRealDate, `${field} no es una fecha válida`);

const email = (field) =>
  z
    .string({
      required_error: `${field} es requerido`,
      invalid_type_error: `${field} debe ser texto`,
    })
    .trim()
    .email(`${field} no es un email válido`);

const statusEnum = z.enum(["pending", "confirmed", "cancelled"], {
  errorMap: () => ({
    message: "status debe ser pending, confirmed o cancelled",
  }),
});

export const createBookingSchema = z.object({
  clientName: text("clientName"),
  clientEmail: email("clientEmail"),
  clientPhone: z
    .string({ invalid_type_error: "clientPhone debe ser texto" })
    .trim()
    .max(30, "clientPhone no puede superar los 30 caracteres")
    .optional(),
  notes: z
    .string({ invalid_type_error: "notes debe ser texto" })
    .trim()
    .max(500, "notes no puede superar los 500 caracteres")
    .optional(),
  date: dateString("date"),
  time: z
    .string({
      required_error: "time es requerido",
      invalid_type_error: "time debe ser texto",
    })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time debe tener formato HH:MM"),
  status: statusEnum.optional(),
  // Opcionales: si se envía barberId, se valida el horario y que esté libre
  barberId: objectId("barberId").optional(),
  serviceId: objectId("serviceId").optional(),
});

export const addServiceToBookingParamsSchema = z.object({
  bid: objectId("bid"),
  sid: objectId("sid"),
});

export const getBookingsQuerySchema = z.object({
  clientEmail: email("clientEmail"),
});

export const availabilityQuerySchema = z.object({
  barberId: objectId("barberId"),
  serviceId: objectId("serviceId"),
  date: dateString("date"),
});

export const updateBookingStatusSchema = z.object({
  status: statusEnum,
});