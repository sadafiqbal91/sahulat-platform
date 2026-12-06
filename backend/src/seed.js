const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const User = require("./models/User");
const ProviderProfile = require("./models/ProviderProfile");
const Service = require("./models/Service");
const Counter = require("./models/Counter");

const SEED_EMAILS = [
  "admin@sahulat.test",
  "customer1@sahulat.test",
  "customer2@sahulat.test",
  "provider1@sahulat.test",
  "provider2@sahulat.test",
  "provider3@sahulat.test",
];

const SEED_SERVICE_NAMES = [
  "AC Repair",
  "House Cleaning",
  "General Physician Consultation",
  "Home Nursing",
  "Home Tuition",
  "Computer Science Tutoring",
  "Electricity Bill Assistance",
  "Mobile Wallet Bill Payment",
];

async function seed() {
  await connectDB();

  const existingUsers = await User.find({ email: { $in: SEED_EMAILS } }).select("_id");
  if (existingUsers.length > 0) {
    await ProviderProfile.deleteMany({
      user: { $in: existingUsers.map((user) => user._id) },
    });
  }
  await User.deleteMany({ email: { $in: SEED_EMAILS } });
  await Service.deleteMany({ name: { $in: SEED_SERVICE_NAMES } });

  const password = await bcrypt.hash(process.env.SEED_PASSWORD || "Sahulat@123", 10);

  const users = await User.insertMany([
    {
      name: "Sahulat Admin",
      email: "admin@sahulat.test",
      password,
      role: "admin",
      phone: "0300-0000001",
      area: "Karachi",
      walletBalance: 0,
    },
    {
      name: "Ali Customer",
      email: "customer1@sahulat.test",
      password,
      role: "customer",
      phone: "0300-0000002",
      area: "Lahore",
      walletBalance: 5000,
    },
    {
      name: "Sara Customer",
      email: "customer2@sahulat.test",
      password,
      role: "customer",
      phone: "0300-0000003",
      area: "Islamabad",
      walletBalance: 5000,
    },
    {
      name: "Usman Electrician",
      email: "provider1@sahulat.test",
      password,
      role: "provider",
      phone: "0300-0000004",
      area: "Lahore",
      walletBalance: 0,
    },
    {
      name: "Dr. Hina Clinic",
      email: "provider2@sahulat.test",
      password,
      role: "provider",
      phone: "0300-0000005",
      area: "Islamabad",
      walletBalance: 0,
    },
    {
      name: "Ayesha Tutor",
      email: "provider3@sahulat.test",
      password,
      role: "provider",
      phone: "0300-0000006",
      area: "Karachi",
      walletBalance: 0,
    },
  ]);

  const byEmail = Object.fromEntries(users.map((user) => [user.email, user]));
  const admin = byEmail["admin@sahulat.test"];

  const profiles = await ProviderProfile.insertMany([
    {
      user: byEmail["provider1@sahulat.test"]._id,
      category: "home",
      bio: "Experienced AC and home appliance technician.",
      area: "Lahore",
      verificationStatus: "verified",
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    },
    {
      user: byEmail["provider2@sahulat.test"]._id,
      category: "health",
      bio: "General physician providing in-person appointments.",
      area: "Islamabad",
      verificationStatus: "verified",
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    },
    {
      user: byEmail["provider3@sahulat.test"]._id,
      category: "tutoring",
      bio: "Math and computer science tutor for students.",
      area: "Karachi",
      verificationStatus: "pending",
    },
  ]);

  const services = await Service.insertMany([
    { name: "AC Repair", category: "home", description: "Inspection, repair and servicing of split and window AC units.", basePrice: 2500, isActive: true },
    { name: "House Cleaning", category: "home", description: "Room and kitchen cleaning with basic equipment.", basePrice: 3000, isActive: true },
    { name: "General Physician Consultation", category: "health", description: "General health checkup and consultation.", basePrice: 1800, isActive: true },
    { name: "Home Nursing", category: "health", description: "Basic nursing care and vital monitoring at home.", basePrice: 2200, isActive: true },
    { name: "Home Tuition", category: "tutoring", description: "One-on-one tuition for school and college subjects.", basePrice: 2500, isActive: true },
    { name: "Computer Science Tutoring", category: "tutoring", description: "Programming, exam preparation and practical coaching.", basePrice: 3000, isActive: true },
    { name: "Electricity Bill Assistance", category: "bills", description: "Help with bill review, duplicate copies and payment guidance.", basePrice: 300, isActive: true },
    { name: "Mobile Wallet Bill Payment", category: "bills", description: "Assistance paying utility and mobile bills securely.", basePrice: 200, isActive: true },
  ]);

  await Counter.updateOne(
    { key: "booking" },
    { $set: { seq: 0 } },
    { upsert: true }
  );

  console.log("Seed completed");
  console.log(`Created users: ${users.length}`);
  console.log(`Created provider profiles: ${profiles.length}`);
  console.log(`Created services: ${services.length}`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    const mongoose = require("mongoose");
    mongoose.disconnect();
  });