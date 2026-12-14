import BookingsRepository from "../repositories/bookings.repository.js";
import ServicesService from "./services.service.js";
import BarbersService from "./barbers.service.js";
import { business, schedule } from "../config/business.config.js";
import {
  ValidationError,
  NotFoundError,
  ConflictError,
} from "../utils/errors.js";
import { toMinutes, overlaps, getDayOfWeek, nowInZone } from "../utils/time.js";

const REQUIRED_FIELDS = ["clientName", "clientEmail", "date", "time"];
const VALID_STATUS = ["pending", "confirmed", "cancelled"];
// Sin caracteres ambiguos (0/O, 1/I)
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export default class BookingsService {
  constructor(
    repository = new BookingsRepository(),
    servicesService = new ServicesService(),
    barbersService = new BarbersService(),
    scheduleConfig = schedule
  ) {
    this.repository = repository;
    this.servicesService = servicesService;
    this.barbersService = barbersService;
    this.schedule = scheduleConfig;
  }

  /* ---------- Reglas de negocio internas ---------- */

  async #generateCode() {
    for (let attempt = 0; attempt < 10; attempt++) {
      let suffix = "";
      for (let i = 0; i < 5; i++) {
        suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      const code = `${business.codePrefix}-${suffix}`;
      if (!(await this.repository.getByCode(code))) return code;
    }
    throw new Error("No se pudo generar un código de reserva único");
  }

  // Día laborable, horario válido, dentro del horario de cierre y no pasado
  #assertBusinessRules(date, time, duration) {
    if (!this.schedule.workingDays.includes(getDayOfWeek(date))) {
      throw new ValidationError("No hay atención el día seleccionado");
    }
    if (!this.schedule.slots.includes(time)) {
      throw new ValidationError("El horario seleccionado no es válido");
    }
    if (toMinutes(time) + duration > toMinutes(this.schedule.closingTime)) {
      throw new ValidationError(
        "El servicio termina después del horario de cierre"
      );
    }
    const now = nowInZone(this.schedule.timeZone);
    if (date < now.date || (date === now.date && time <= now.time)) {
      throw new ValidationError("No se puede reservar un horario que ya pasó");
    }
  }

  // Un barbero no puede tener dos turnos superpuestos
  async #assertSlotFree({ barberId, date, time, duration, excludeId = null }) {
    const taken = await this.repository.getActiveByBarberAndDate(barberId, date);
    const conflict = taken.some(
      (booking) =>
        String(booking._id) !== String(excludeId) &&
        booking.duration > 0 &&
        overlaps(time, duration, booking.time, booking.duration)
    );
    if (conflict) {
      throw new ConflictError("El barbero ya tiene un turno en ese horario");
    }
  }

  /* ---------- Consultas ---------- */

  async getBookings() {
    return this.repository.getAll();
  }

  async getBookingsByEmail(email) {
    return this.repository.getByClientEmail(email);
  }

  // Consulta: devuelve la reserva con los datos completos de cada servicio (populate)
  async getBookingById(id) {
    const booking = await this.repository.getByIdPopulated(id);
    if (!booking) throw new NotFoundError("Reserva no encontrada");
    return booking;
  }

  // Horarios de un barbero en una fecha, según la duración del servicio elegido
  async getAvailability({ barberId, date, serviceId }) {
    const barber = await this.barbersService.getBarberById(barberId);
    const service = await this.servicesService.getServiceById(serviceId);

    if (!this.schedule.workingDays.includes(getDayOfWeek(date))) {
      return { date, workingDay: false, slots: [] };
    }

    const taken = await this.repository.getActiveByBarberAndDate(
      barber._id,
      date
    );
    const now = nowInZone(this.schedule.timeZone);
    const closing = toMinutes(this.schedule.closingTime);

    const slots = this.schedule.slots
      .filter((time) => toMinutes(time) + service.duration <= closing)
      .map((time) => {
        const isPast =
          date < now.date || (date === now.date && time <= now.time);
        const isBusy = taken.some(
          (booking) =>
            booking.duration > 0 &&
            overlaps(time, service.duration, booking.time, booking.duration)
        );
        return {
          time,
          available: !isPast && !isBusy,
          reason: isPast ? "past" : isBusy ? "busy" : null,
        };
      });

    return { date, workingDay: true, duration: service.duration, slots };
  }

  /* ---------- Escritura ---------- */

  async createBooking(data = {}) {
    const missing = REQUIRED_FIELDS.filter(
      (f) => data[f] === undefined || data[f] === null || data[f] === ""
    );

    if (missing.length > 0) {
      throw new ValidationError(
        `Reserva incompleta. Faltan campos: ${missing.join(", ")}`
      );
    }

    const status = data.status ?? "pending";
    if (!VALID_STATUS.includes(status)) {
      throw new ValidationError(
        `status inválido. Valores permitidos: ${VALID_STATUS.join(", ")}`
      );
    }

    let barber = null;
    let service = null;

    if (data.barberId) {
      barber = await this.barbersService.getBarberById(data.barberId);
      if (!barber.available) {
        throw new ValidationError("El barbero seleccionado no está disponible");
      }
    }

    if (data.serviceId) {
      service = await this.servicesService.getServiceById(data.serviceId);
      if (!service.available) {
        throw new ValidationError("El servicio seleccionado no está disponible");
      }
    }

    const duration = service ? service.duration : 0;

    // Si se elige barbero, se valida el horario y que no se pise con otro turno
    if (barber) {
      this.#assertBusinessRules(data.date, data.time, duration);
      await this.#assertSlotFree({
        barberId: barber._id,
        date: data.date,
        time: data.time,
        duration,
      });
    }

    // La reserva guarda solo referencias (ObjectId) a los servicios
    return this.repository.create({
      code: await this.#generateCode(),
      clientName: data.clientName,
      clientEmail: data.clientEmail,
      clientPhone: data.clientPhone ?? "",
      notes: data.notes ?? "",
      date: data.date,
      time: data.time,
      status,
      barber: barber ? barber._id : null,
      duration,
      services: service ? [{ service: service._id, quantity: 1 }] : [],
    });
  }

  async addServiceToBooking(bookingId, serviceId) {
    // Valida que el servicio exista (lanza NotFoundError si no)
    const service = await this.servicesService.getServiceById(serviceId);

    // Sin populate: en la reserva se guardan solo referencias (ObjectId)
    const booking = await this.repository.getById(bookingId);
    if (!booking) throw new NotFoundError("Reserva no encontrada");

    if (booking.status === "cancelled") {
      throw new ValidationError(
        "No se pueden agregar servicios a una reserva cancelada"
      );
    }

    const duration = (booking.duration ?? 0) + service.duration;

    // Con más servicios el turno dura más: no puede pisar al siguiente
    if (booking.barber) {
      await this.#assertSlotFree({
        barberId: booking.barber,
        date: booking.date,
        time: booking.time,
        duration,
        excludeId: booking._id,
      });
    }

    const services = booking.services.map((item) => ({ ...item }));
    const item = services.find(
      (s) => String(s.service) === String(service._id)
    );

    // Regla de negocio: si el servicio ya está, se incrementa quantity
    if (item) {
      item.quantity += 1;
    } else {
      services.push({ service: service._id, quantity: 1 });
    }

    return this.repository.update(booking._id, { services, duration });
  }

  async updateStatus(bookingId, status) {
    const booking = await this.repository.getById(bookingId);
    if (!booking) throw new NotFoundError("Reserva no encontrada");

    // Reactivar una reserva cancelada: el horario tiene que seguir libre
    if (
      booking.status === "cancelled" &&
      status !== "cancelled" &&
      booking.barber &&
      booking.duration > 0
    ) {
      await this.#assertSlotFree({
        barberId: booking.barber,
        date: booking.date,
        time: booking.time,
        duration: booking.duration,
        excludeId: booking._id,
      });
    }

    return this.repository.update(booking._id, { status });
  }
}