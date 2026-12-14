import ServicesService from "../services/services.service.js";
import BarbersService from "../services/barbers.service.js";
import { schedule } from "../config/business.config.js";

// Los controllers de vistas usan las mismas capas que la API: no tienen lógica de negocio,
// solo preparan los datos para mostrarlos.
const servicesService = new ServicesService();
const barbersService = new BarbersService();

const toServiceView = (service) => ({ ...service, _id: String(service._id) });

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