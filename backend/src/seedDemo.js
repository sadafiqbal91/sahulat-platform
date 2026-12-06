const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Booking = require("./models/Booking");
const ProviderProfile = require("./models/ProviderProfile");
const Service = require("./models/Service");
const Transaction = require("./models/Transaction");
const User = require("./models/User");
const generateTrackingNumber = require("./utils/generateTrackingNumber");

const categories = ["home", "health", "tutoring", "bills"];
const statuses = ["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];
const areas = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad"];
const demoCount = 25;

function makeHistory(targetStatus, customerId, providerId, index, createdAt) {
  const history = [{
    status: "Requested",
    changedBy: customerId,
    changedByRole: "customer",
    note: "Demo data",
    at: createdAt,
  }];
  const transitions = {
    Accepted: ["Accepted"],
    "On the way": ["Accepted", "On the way"],
    "In Progress": ["Accepted", "On the way", "In Progress"],
    Completed: ["Accepted", "On the way", "In Progress", "Completed"],
  };
  const path = transitions[targetStatus] || [];

  path.forEach((status, step) => {
    history.push({
      status,
      changedBy: providerId,
      changedByRole: "provider",
      note: "Demo data",
      at: new Date(createdAt.getTime() + (step + 1) * 5 * 60 * 1000),
    });
  });

  if (targetStatus === "Cancelled") {
    if (providerId && index % 3 === 0) {
      history.push({
        status: "Cancelled",
        changedBy: providerId,
        changedByRole: "provider",
        note: "Demo data",
        at: new Date(createdAt.getTime() + 5 * 60 * 1000),
      });
    } else if (providerId && index % 3 === 1) {
      history.push({
        status: "Accepted",
        changedBy: providerId,
        changedByRole: "provider",
        note: "Demo data",
        at: new Date(createdAt.getTime() + 5 * 60 * 1000),
      });
      history.push({
        status: "Cancelled",
        changedBy: customerId,
        changedByRole: "customer",
        note: "Demo data",
        at: new Date(createdAt.getTime() + 10 * 60 * 1000),
      });
    } else {
      history.push({
        status: "Cancelled",
        changedBy: customerId,
        changedByRole: "customer",
        note: "Demo data",
        at: new Date(createdAt.getTime() + 5 * 60 * 1000),
      });
    }
  }
  return history;
}

async function seedDemo() {
  await connectDB();

  const customers = await User.find({ role: "customer", isActive: true }).sort({ email: 1 }).limit(2);
  const services = await Service.find({ isActive: true }).sort({ name: 1 });
  const profiles = await ProviderProfile.find({ verificationStatus: "verified" })
    .populate({ path: "user", select: "role isActive" });
  const providersByCategory = new Map(
    profiles
      .filter((profile) => profile.user && profile.user.role === "provider" && profile.user.isActive)
      .map((profile) => [profile.category, profile.user._id])
  );
  const servicesByCategory = new Map(
    categories.map((category) => [category, services.filter((service) => service.category === category)])
  );

  if (customers.length === 0) throw new Error("Run the base seed first; no active customer accounts were found.");
  for (const category of categories) {
    if (!servicesByCategory.get(category)?.length) {
      throw new Error(`Run the base seed first; no active ${category} service was found.`);
    }
  }

  let createdCount = 0;
  let ensuredPayments = 0;
  for (let index = 0; index < demoCount; index += 1) {
    const number = index + 1;
    const category = categories[index % categories.length];
    const serviceList = servicesByCategory.get(category);
    const service = serviceList[Math.floor(index / categories.length) % serviceList.length];
    const customer = customers[index % customers.length];
    const providerId = providersByCategory.get(category);
    const plannedStatus = statuses[index % statuses.length];
    const status = !providerId && !["Requested", "Cancelled"].includes(plannedStatus)
      ? "Requested"
      : plannedStatus;
    const address = `DEMO ONLY - Sample address ${String(number).padStart(2, "0")}`;

    let booking = await Booking.findOne({ address, notes: "Demo data" });
    if (!booking) {
      const createdAt = new Date(Date.now() - (demoCount - number) * 30 * 60 * 1000);
      const scheduledAt = ["Completed", "Cancelled"].includes(status)
        ? new Date(createdAt.getTime() - 24 * 60 * 60 * 1000)
        : new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
      const paid = status === "Completed";
      const statusHistory = makeHistory(status, customer._id, providerId, index, createdAt);
      let trackingNumber;
      do {
        trackingNumber = await generateTrackingNumber();
      } while (await Booking.exists({ trackingNumber }));
      booking = new Booking({
        trackingNumber,
        customer: customer._id,
        ...(providerId ? { provider: providerId } : {}),
        service: service._id,
        address,
        area: areas[index % areas.length],
        scheduledAt,
        notes: "Demo data",
        price: service.basePrice,
        status,
        statusHistory,
        paymentStatus: paid ? "paid" : "unpaid",
        ...(paid ? { paidAt: new Date(statusHistory[statusHistory.length - 1].at.getTime() + 60 * 1000) } : {}),
        createdAt,
        updatedAt: paid
          ? new Date(statusHistory[statusHistory.length - 1].at.getTime() + 60 * 1000)
          : statusHistory[statusHistory.length - 1].at,
      });
      await booking.save({ timestamps: false });
      createdCount += 1;
    }

    if (booking.paymentStatus === "paid") {
      const idempotencyKey = `demo-booking-payment:${booking.trackingNumber}`;
      let transaction = await Transaction.findOne({ idempotencyKey });
      if (!transaction) {
        transaction = await Transaction.create({
          user: booking.customer,
          booking: booking._id,
          amount: booking.price,
          type: "debit",
          idempotencyKey,
          status: "success",
        });
        ensuredPayments += 1;
      }
      if (!booking.transaction || String(booking.transaction) !== String(transaction._id)) {
        booking.transaction = transaction._id;
        await booking.save();
      }
    }
  }

  console.log(`Demo seed complete. Created bookings: ${createdCount}; ensured demo payment transactions: ${ensuredPayments}.`);
}

seedDemo()
  .catch((error) => {
    console.error("Demo seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
