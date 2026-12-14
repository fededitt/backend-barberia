import mongoose from "mongoose";

const barberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    specialty: { type: String, trim: true, default: "" },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Barber", barberSchema);