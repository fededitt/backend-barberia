import BookingsService from "../services/bookings.service.js";
import {
  ValidationError,
  NotFoundError,
  ConflictError,
} from "../utils/errors.js";

const bookingsService = new BookingsService();

// Convierte documentos de Mongoose (con ObjectId) a objetos simples para Socket.io
const plain = (doc) => JSON.parse(JSON.stringify(doc));

const emit = (req, event, payload) =>
  req.app.get("io")?.emit(event, plain(payload));

// Avisa a los navegadores que cambió la disponibilidad de un barbero en una fecha
const emitSlotsChanged = (req, booking) => {
  if (!booking?.barber) return;
  const barberId = booking.barber._id ?? booking.barber;
  emit(req, "slots:changed", { barberId: String(barberId), date: booking.date });
};

const handleError = (res, error) => {
  if (
    error instanceof ValidationError ||
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({ status: "error", message: error.message });
  }
  if (error instanceof NotFoundError) {
    return res.status(404).json({ status: "error", message: error.message });
  }
  if (error instanceof ConflictError) {
    return res.status(409).json({ status: "error", message: error.message });
  }
  return res.status(500).json({ status: "error", message: error.message });
};

export const getBookings = async (req, res) => {
  try {
    const bookings = await bookingsService.getBookingsByEmail(
      req.validatedQuery.clientEmail
    );
    res.status(200).json({ status: "success", payload: bookings });
  } catch (error) {
    handleError(res, error);
  }
};

export const getAvailability = async (req, res) => {
  try {
    const availability = await bookingsService.getAvailability(
      req.validatedQuery
    );
    res.status(200).json({ status: "success", payload: availability });
  } catch (error) {
    handleError(res, error);
  }
};

export const createBooking = async (req, res) => {
  try {
    const booking = await bookingsService.createBooking(req.body);

    // Se emite la reserva con los datos completos (populate) para el panel
    const full = await bookingsService.getBookingById(booking._id);
    emit(req, "booking:created", full);
    emitSlotsChanged(req, booking);

    res.status(201).json({ status: "success", payload: booking });
  } catch (error) {
    handleError(res, error);
  }
};

export const getBookingById = async (req, res) => {
  try {
    const booking = await bookingsService.getBookingById(req.params.bid);
    res.status(200).json({ status: "success", payload: booking });
  } catch (error) {
    handleError(res, error);
  }
};

export const addServiceToBooking = async (req, res) => {
  try {
    const { bid, sid } = req.params;
    const booking = await bookingsService.addServiceToBooking(bid, sid);

    emit(req, "booking:updated", await bookingsService.getBookingById(bid));
    emitSlotsChanged(req, booking);

    res.status(200).json({ status: "success", payload: booking });
  } catch (error) {
    handleError(res, error);
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const booking = await bookingsService.updateStatus(
      req.params.bid,
      req.body.status
    );

    emit(req, "booking:updated", await bookingsService.getBookingById(req.params.bid));
    emitSlotsChanged(req, booking);

    res.status(200).json({ status: "success", payload: booking });
  } catch (error) {
    handleError(res, error);
  }
};