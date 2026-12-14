import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    // Código corto para que el cliente identifique su reserva (ej. BH-7K2M9)
    code: { type: String, index: { unique: true, sparse: true } },
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, required: true, trim: true, lowercase: true },
    clientPhone: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    date: { type: String, required: true },
    time: { type: String, required: true },
    barber: { type: mongoose.Schema.Types.ObjectId, ref: "Barber", default: null },
    // Minutos que ocupa la reserva (suma de la duración de sus servicios)
    duration: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "pending",
    },
    // Solo referencias: populate se usa para consultar, nunca para guardar
    services: [
      {
        _id: false,
        service: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Service",
          required: true,
        },
        quantity: { type: Number, default: 1, min: 1 },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);