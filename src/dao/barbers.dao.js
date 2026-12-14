import mongoose from "mongoose";
import BarberModel from "../models/barber.model.js";

const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

export default class BarbersDAO {
  async getAll() {
    return BarberModel.find().sort({ name: 1 }).lean();
  }

  async getById(id) {
    if (!isValidId(id)) return null;
    return BarberModel.findById(id).lean();
  }
}