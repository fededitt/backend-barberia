import mongoose from "mongoose";
import BookingModel from "../models/booking.model.js";

const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

// Consulta con los datos completos del servicio y del barbero (solo lectura)
const withRelations = (query) =>
  query.populate("services.service").populate("barber");

export default class BookingsDAO {
  async getAll() {
    return withRelations(BookingModel.find()).sort({ createdAt: -1 }).lean();
  }

  async getByClientEmail(email) {
    return withRelations(
      BookingModel.find({ clientEmail: String(email).trim().toLowerCase() })
    )
      .sort({ date: -1, time: -1 })
      .lean();
  }

  // Reservas no canceladas de un barbero en una fecha (para detectar horarios ocupados)
  async getActiveByBarberAndDate(barberId, date) {
    if (!isValidId(barberId)) return [];
    return BookingModel.find({
      barber: barberId,
      date,
      status: { $ne: "cancelled" },
    }).lean();
  }

  async getByCode(code) {
    return BookingModel.findOne({ code }).lean();
  }

  async create(data) {
    const created = await BookingModel.create(data);
    return created.toObject();
  }

  // Sin populate: para uso interno (por ejemplo, al agregar un servicio)
  async getById(id) {
    if (!isValidId(id)) return null;
    return BookingModel.findById(id).lean();
  }

  // Con populate: devuelve los datos completos de cada servicio (solo para consultar)
  async getByIdPopulated(id) {
    if (!isValidId(id)) return null;
    return withRelations(BookingModel.findById(id)).lean();
  }

  async update(id, data) {
    if (!isValidId(id)) return null;
    return BookingModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).lean();
  }
}