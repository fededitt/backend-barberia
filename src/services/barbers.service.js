import BarbersRepository from "../repositories/barbers.repository.js";
import { NotFoundError } from "../utils/errors.js";

export default class BarbersService {
  constructor(repository = new BarbersRepository()) {
    this.repository = repository;
  }

  async getBarbers({ onlyAvailable = false } = {}) {
    const barbers = await this.repository.getAll();
    return onlyAvailable ? barbers.filter((b) => b.available) : barbers;
  }

  async getBarberById(id) {
    const barber = await this.repository.getById(id);
    if (!barber) throw new NotFoundError("Barbero no encontrado");
    return barber;
  }
}