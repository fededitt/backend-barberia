import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { engine } from "express-handlebars";
import { business } from "./config/business.config.js";
import servicesRouter from "./routes/services.router.js";
import barbersRouter from "./routes/barbers.router.js";
import bookingsRouter from "./routes/bookings.router.js";
import viewsRouter from "./routes/views.router.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.engine("handlebars", engine());
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Datos disponibles en todas las vistas (marca y link activo del menú)
app.use((req, res, next) => {
  res.locals.business = business;
  res.locals.year = new Date().getFullYear();
  res.locals.nav = {
    home: req.path === "/",
    reservar: req.path.startsWith("/reservar"),
    misTurnos: req.path.startsWith("/mis-turnos"),
    panel: req.path.startsWith("/views"),
  };
  next();
});

app.use("/api/services", servicesRouter);
app.use("/api/barbers", barbersRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/", viewsRouter);

export default app;