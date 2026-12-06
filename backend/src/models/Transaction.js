const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    amount: { type: Number, required: true },
    type: { type: String, enum: ["debit", "credit"], required: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    status: { type: String, enum: ["success", "failed"], required: true },
    balanceAfter: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
