const Counter = require("../models/Counter");

async function generateTrackingNumber() {
  const counter = await Counter.findOneAndUpdate(
    { key: "booking" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const year = new Date().getFullYear();
  return `SH-${year}-${String(counter.seq).padStart(4, "0")}`;
}

module.exports = generateTrackingNumber;
