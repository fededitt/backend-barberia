import express from "express";
import servicesRouter from "./routes/services.router.js";
import barbersRouter from "./routes/barbers.router.js";
import bookingsRouter from "./routes/bookings.router.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ruta temporal para comprobar que el servidor responde (se reemplaza en el Paso 4)
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "success", message: "API funcionando" });
});

app.use("/api/services", servicesRouter);
app.use("/api/barbers", barbersRouter);
app.use("/api/bookings", bookingsRouter);

export default app;