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
  },
  { timestamps: true }
);

bookingSchema.pre(["updateOne", "updateMany", "replaceOne", "findOneAndUpdate", "findOneAndReplace"], function () {
  const update = this.getUpdate() || {};
  if (
    Object.prototype.hasOwnProperty.call(update, "statusHistory") ||
    "$set" in update && Object.prototype.hasOwnProperty.call(update.$set, "statusHistory") ||
    "$unset" in update && Object.prototype.hasOwnProperty.call(update.$unset, "statusHistory")
  ) {
    throw new Error("Booking statusHistory is append-only");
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
