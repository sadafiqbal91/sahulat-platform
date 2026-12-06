const Booking = require("../models/Booking");
const ProviderProfile = require("../models/ProviderProfile");
const User = require("../models/User");

const bookingStatuses = ["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];
const categories = ["home", "health", "tutoring", "bills"];
const paymentStatuses = ["unpaid", "paid"];
const allowedBookingQuery = new Set([
  "page",
  "limit",
  "search",
  "status",
  "category",
  "area",
  "paymentStatus",
  "startDate",
  "endDate",
]);

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readQueryString(query, key, maxLength) {
  const value = query[key];
  if (value === undefined) return "";
  if (typeof value !== "string") throw httpError(400, `${key} must be a single string value`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength) throw httpError(400, `${key} must be at most ${maxLength} characters`);
  return trimmed;
}

function parseInteger(query, key, defaultValue, maximum) {
  if (query[key] === undefined) return defaultValue;
  if (typeof query[key] !== "string" || !/^\d+$/.test(query[key])) {
    throw httpError(400, `${key} must be a positive whole number`);
  }
  const value = Number(query[key]);
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw httpError(400, `${key} must be between 1 and ${maximum}`);
  }
  return value;
}

function parseDate(query, key, isEndDate) {
  const value = readQueryString(query, key, 10);
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, `${key} must use YYYY-MM-DD format`);
  }
  const date = new Date(`${value}T${isEndDate ? "23:59:59.999" : "00:00:00.000"}Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw httpError(400, `${key} must be a valid calendar date`);
  }
  return date;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getAdminStats(req, res, next) {
  try {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endExclusive = new Date(today);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    const startDate = new Date(today);
    startDate.setUTCDate(startDate.getUTCDate() - 13);

    const [
      totalBookings,
      statusCounts,
      categoryCounts,
      areaCounts,
      revenueResult,
      totalCustomers,
      totalProviders,
      activeProviders,
      verifiedProviders,
      dailyCounts,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Booking.aggregate([
        { $lookup: { from: "services", localField: "service", foreignField: "_id", as: "service" } },
        { $unwind: "$service" },
        { $group: { _id: "$service.category", count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $group: { _id: "$area", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Booking.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$price" } } },
      ]),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "provider" }),
      User.countDocuments({ role: "provider", isActive: true }),
      ProviderProfile.countDocuments({ verificationStatus: "verified" }),
      Booking.aggregate([
        { $match: { createdAt: { $gte: startDate, $lt: endExclusive } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const statusMap = new Map(statusCounts.map((entry) => [entry._id, entry.count]));
    const categoryMap = new Map(categoryCounts.map((entry) => [entry._id, entry.count]));
    const dailyMap = new Map(dailyCounts.map((entry) => [entry._id, entry.count]));
    const bookingsPerDay = [];
    for (let offset = 0; offset < 14; offset += 1) {
      const date = new Date(startDate);
      date.setUTCDate(date.getUTCDate() + offset);
      const key = date.toISOString().slice(0, 10);
      bookingsPerDay.push({ date: key, count: dailyMap.get(key) || 0 });
    }

    return res.json({
      success: true,
      stats: {
        totalBookings,
        bookingsByStatus: bookingStatuses.map((status) => ({ status, count: statusMap.get(status) || 0 })),
        bookingsByCategory: categories.map((category) => ({ category, count: categoryMap.get(category) || 0 })),
        bookingsByArea: areaCounts.map((entry) => ({ area: entry._id || "Not specified", count: entry.count })),
        revenue: revenueResult[0]?.total || 0,
        totalCustomers,
        totalProviders,
        activeProviders,
        verifiedProviders,
        bookingsPerDay,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function listAdminBookings(req, res, next) {
  try {
    for (const key of Object.keys(req.query)) {
      if (!allowedBookingQuery.has(key)) throw httpError(400, `Unsupported query parameter: ${key}`);
    }

    const page = parseInteger(req.query, "page", 1, 1000000);
    const limit = parseInteger(req.query, "limit", 10, 100);
    const search = readQueryString(req.query, "search", 100);
    const status = readQueryString(req.query, "status", 30);
    const category = readQueryString(req.query, "category", 20);
    const area = readQueryString(req.query, "area", 100);
    const paymentStatus = readQueryString(req.query, "paymentStatus", 20);
    const startDate = parseDate(req.query, "startDate", false);
    const endDate = parseDate(req.query, "endDate", true);

    if (status && !bookingStatuses.includes(status)) throw httpError(400, "Invalid booking status");
    if (category && !categories.includes(category)) throw httpError(400, "Invalid service category");
    if (paymentStatus && !paymentStatuses.includes(paymentStatus)) throw httpError(400, "Invalid payment status");
    if (startDate && endDate && startDate > endDate) {
      throw httpError(400, "startDate must be on or before endDate");
    }

    const match = {};
    if (status) match.status = status;
    if (paymentStatus) match.paymentStatus = paymentStatus;
    if (area) match.area = { $regex: escapeRegex(area), $options: "i" };
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = startDate;
      if (endDate) match.createdAt.$lte = endDate;
    }

    const pipeline = [
      { $match: match },
      { $lookup: { from: "services", localField: "service", foreignField: "_id", as: "serviceDoc" } },
      { $unwind: { path: "$serviceDoc", preserveNullAndEmptyArrays: true } },
      { $lookup: { from: "users", localField: "customer", foreignField: "_id", as: "customerDoc" } },
      { $unwind: { path: "$customerDoc", preserveNullAndEmptyArrays: true } },
      { $lookup: { from: "users", localField: "provider", foreignField: "_id", as: "providerDoc" } },
      { $unwind: { path: "$providerDoc", preserveNullAndEmptyArrays: true } },
    ];

    if (category) pipeline.push({ $match: { "serviceDoc.category": category } });
    if (search) {
      const expression = { $regex: escapeRegex(search), $options: "i" };
      pipeline.push({
        $match: {
          $or: [
            { trackingNumber: expression },
            { "customerDoc.name": expression },
            { "providerDoc.name": expression },
            { area: expression },
          ],
        },
      });
    }

    pipeline.push({
      $facet: {
        bookings: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              trackingNumber: 1,
              area: 1,
              scheduledAt: 1,
              createdAt: 1,
              status: 1,
              paymentStatus: 1,
              price: 1,
              service: { _id: "$serviceDoc._id", name: "$serviceDoc.name", category: "$serviceDoc.category" },
              customer: { _id: "$customerDoc._id", name: "$customerDoc.name" },
              provider: { _id: "$providerDoc._id", name: "$providerDoc.name" },
            },
          },
        ],
        metadata: [{ $count: "total" }],
      },
    });

    const [result] = await Booking.aggregate(pipeline);
    const total = result?.metadata[0]?.total || 0;
    return res.json({
      success: true,
      bookings: result?.bookings || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAdminStats, listAdminBookings };
