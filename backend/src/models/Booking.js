const mongoose = require("mongoose");

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true, immutable: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    changedByRole: { type: String, required: true, immutable: true },
    note: { type: String, trim: true, immutable: true },
    at: { type: Date, required: true, default: Date.now, immutable: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      match: /^SH-\d{4}-\d{4}$/,
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    address: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, required: true },
    notes: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"],
      default: "Requested",
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },
    paidAt: { type: Date },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction" },
  },
  { timestamps: true }
);

bookingSchema.pre(["updateOne", "updateMany", "replaceOne", "findOneAndUpdate", "findOneAndReplace"], function () {
  const update = this.getUpdate() || {};
  if (Array.isArray(update) || this.op === "replaceOne" || this.op === "findOneAndReplace") {
    throw new Error("Booking statusHistory is append-only");
  }

  const paths = Object.keys(update);
  for (const operator of paths) {
    if (!operator.startsWith("$")) {
      if (operator === "statusHistory" || operator.startsWith("statusHistory.")) {
        throw new Error("Booking statusHistory is append-only");
      }
      continue;
    }

    const values = update[operator];
    if (!values || typeof values !== "object") continue;
    for (const [path, value] of Object.entries(values)) {
      if (path === "statusHistory" && operator === "$push") {
        if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => key.startsWith("$"))) {
          throw new Error("Booking statusHistory only supports appending one new entry");
        }
        continue;
      }
      if (path === "statusHistory" || path.startsWith("statusHistory.") || value === "statusHistory") {
        throw new Error("Booking statusHistory is append-only");
      }
    }
  }
});

bookingSchema.pre("save", async function () {
  if (!this.isNew && this.isModified("statusHistory")) {
    const existing = await mongoose.model("Booking")
      .findById(this._id)
      .select("statusHistory")
      .lean();
    if (!existing) {
      throw new Error("Booking not found");
    }

    const original = existing.statusHistory.map((entry) => JSON.stringify({
      status: entry.status,
      changedBy: String(entry.changedBy),
      changedByRole: entry.changedByRole,
      note: entry.note,
      at: new Date(entry.at).toISOString(),
    }));
    const current = this.statusHistory.map((entry) => JSON.stringify({
      status: entry.status,
      changedBy: String(entry.changedBy),
      changedByRole: entry.changedByRole,
      note: entry.note,
      at: new Date(entry.at).toISOString(),
    }));

    const existingEntriesChanged =
      current.length < original.length ||
      original.some((entry, index) => current[index] !== entry);
    if (existingEntriesChanged) {
      throw new Error("Booking statusHistory is append-only");
    }
  }
});

module.exports = mongoose.model("Booking", bookingSchema);
