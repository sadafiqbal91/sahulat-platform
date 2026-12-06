const Service = require("../models/Service");

async function listServices(req, res, next) {
  try {
    const filter = { isActive: true };
    if (req.query.category) {
      const categories = ["home", "health", "tutoring", "bills"];
      if (!categories.includes(req.query.category)) {
        return res.status(400).json({ success: false, message: "Invalid service category" });
      }
      filter.category = req.query.category;
    }

    const services = await Service.find(filter).sort({ category: 1, name: 1 });
    return res.json({ success: true, services });
  } catch (error) {
    next(error);
  }
}

module.exports = { listServices };
