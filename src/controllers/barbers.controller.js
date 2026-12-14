import BarbersService from "../services/barbers.service.js";

const barbersService = new BarbersService();

export const getBarbers = async (req, res) => {
  try {
    const barbers = await barbersService.getBarbers();
    res.status(200).json({ status: "success", payload: barbers });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};