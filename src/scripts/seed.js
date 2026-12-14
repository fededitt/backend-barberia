import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.config.js";
import ServiceModel from "../models/service.model.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const readJson = async (name) =>
  JSON.parse(await fs.readFile(path.join(__dirname, "..", "data", name), "utf-8"));

const services = await readJson("services.json");

await connectDB();

// Reemplaza los servicios por los iniciales
await ServiceModel.deleteMany({});
await ServiceModel.insertMany(services);

console.log(`${services.length} servicios cargados`);
await mongoose.disconnect();