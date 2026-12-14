import ServicesService from "../services/services.service.js";
import BookingsService from "../services/bookings.service.js";
import BarbersService from "../services/barbers.service.js";
import { schedule } from "../config/business.config.js";

// Los controllers de vistas usan las mismas capas que la API: no tienen lógica de negocio,
// solo preparan los datos para mostrarlos.
const servicesService = new ServicesService();
const bookingsService = new BookingsService();
const barbersService = new BarbersService();

const STATUS_LABELS = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
};

// "2026-12-05" -> "05/12/2026"
const formatDate = (date) => {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
};

const toServiceView = (service) => ({ ...service, _id: String(service._id) });

// Datos de una reserva listos para mostrar (clientes y panel)
const toBookingView = (booking) => ({
  _id: String(booking._id),
  code: booking.code ?? "—",
  clientName: booking.clientName,
  clientEmail: booking.clientEmail,
  clientPhone: booking.clientPhone || "—",
  notes: booking.notes,
  date: formatDate(booking.date),
  time: booking.time,
  status: booking.status,
  statusLabel: STATUS_LABELS[booking.status] ?? booking.status,
  canCancel: booking.status !== "cancelled",
  canConfirm: booking.status === "pending",
  barberName: booking.barber?.name ?? "A definir",
  servicesText:
    booking.services
      .map(
        (item) =>
          `${item.service?.name ?? "Servicio eliminado"}${
            item.quantity > 1 ? ` x${item.quantity}` : ""
          }`
      )
      .join(", ") || "Sin servicios",
  total: booking.services.reduce(
    (sum, item) => sum + (item.service?.price ?? 0) * item.quantity,
    0
  ),
});

export const renderHome = (req, res) => {
  res.render("home", { title: "Inicio" });
};

export const renderBooking = async (req, res) => {
  try {
    const [services, barbers] = await Promise.all([
      servicesService.getServices({ available: true }),
      barbersService.getBarbers({ onlyAvailable: true }),
    ]);

    res.render("booking", {
      title: "Reservar turno",
      services: services.map(toServiceView),
      barbers: barbers.map((barber) => ({
        ...barber,
        _id: String(barber._id),
        initial: barber.name.charAt(0).toUpperCase(),
      })),
      workingDays: schedule.workingDays.join(","),
      scripts: ["/js/reservar.js"],
    });
  } catch (error) {
    res.status(500).send("No pudimos cargar la página. Intentá de nuevo en unos minutos.");
  }
};

export const renderMyBookings = async (req, res) => {
  try {
    const email = typeof req.query.email === "string" ? req.query.email.trim() : "";
    let bookings = [];

    if (email) {
      bookings = (await bookingsService.getBookingsByEmail(email)).map(toBookingView);
    }

    res.render("my-bookings", {
      title: "Mis turnos",
      email,
      searched: Boolean(email),
      bookings,
      scripts: [
        "https://cdn.jsdelivr.net/npm/sweetalert2@11",
        "/js/mis-turnos.js",
      ],
    });
  } catch (error) {
    res.status(500).send("No pudimos cargar tus turnos. Intentá de nuevo en unos minutos.");
  }
};

// Panel: servicios (alta, disponibilidad y baja en tiempo real)
export const renderAdminServices = async (req, res) => {
  try {
    const services = await servicesService.getServices();

    res.render("admin-services", {
      title: "Panel · Servicios",
      services: services.map(toServiceView),
      styles: ["/css/admin.css"],
      scripts: [
          "https://cdn.jsdelivr.net/npm/sweetalert2@11",
          "/js/admin.js",
      ],
    });
  } catch (error) {
    res.status(500).send("No pudimos cargar los servicios.");
  }
};

// Panel: reservas (llegan nuevas en tiempo real)
export const renderAdminBookings = async (req, res) => {
  try {
    const bookings = await bookingsService.getBookings();

    res.render("admin-bookings", {
      title: "Panel · Reservas",
      bookings: bookings.map(toBookingView),
      styles: ["/css/admin.css"],
      scripts: [
        "https://cdn.jsdelivr.net/npm/sweetalert2@11",
        "/js/admin.js",
      ],
    });
  } catch (error) {
    res.status(500).send("No pudimos cargar las reservas.");
  }
};


