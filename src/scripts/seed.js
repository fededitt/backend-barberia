import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.config.js";
import ServiceModel from "../models/service.model.js";
import BarberModel from "../models/barber.model.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const readJson = async (name) =>
  JSON.parse(await fs.readFile(path.join(__dirname, "..", "data", name), "utf-8"));

const services = await readJson("services.json");
const barbers = await readJson("barbers.json");

await connectDB();

// Reemplaza servicios y barberos. Las reservas no se tocan.
await ServiceModel.deleteMany({});
await BarberModel.deleteMany({});
await ServiceModel.insertMany(services);
await BarberModel.insertMany(barbers);

console.log(`${services.length} servicios y ${barbers.length} barberos cargados`);
await mongoose.disconnect();