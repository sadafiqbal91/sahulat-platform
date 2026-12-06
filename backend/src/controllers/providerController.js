const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { Readable } = require("stream");
const cloudinary = require("cloudinary").v2;
const mongoose = require("mongoose");
const ProviderProfile = require("../models/ProviderProfile");
const User = require("../models/User");

const categories = ["home", "health", "tutoring", "bills"];
const extensions = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listVerifiedProviders(req, res, next) {
  try {
    const filter = { verificationStatus: "verified" };
    if (req.query.category) {
      if (!categories.includes(req.query.category)) {
        return res.status(400).json({ success: false, message: "Invalid provider category" });
      }
      filter.category = req.query.category;
    }
    if (req.query.area) {
      const area = String(req.query.area).trim().slice(0, 100);
      if (area) filter.area = new RegExp(escapeRegex(area), "i");
    }

    const profiles = await ProviderProfile.find(filter)
      .select("user category bio area verificationStatus")
      .populate({ path: "user", select: "name" })
      .sort({ createdAt: -1 });
    const providers = profiles
      .filter((profile) => profile.user)
      .map((profile) => ({
        _id: profile._id,
        userId: String(profile.user._id),
        name: profile.user.name,
        category: profile.category,
        bio: profile.bio,
        area: profile.area,
        verified: true,
      }));

    return res.json({ success: true, providers });
  } catch (error) {
    next(error);
  }
}

async function getOwnProfile(req, res, next) {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user.id });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Provider profile not found" });
    }
    return res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
}

async function updateOwnProfile(req, res, next) {
  try {
    const updates = {};
    for (const field of ["category", "bio", "area"]) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "Provide category, bio, or area to update" });
    }
    if (updates.category !== undefined && !categories.includes(updates.category)) {
      return res.status(400).json({ success: false, message: "Invalid provider category" });
    }
    for (const field of ["bio", "area"]) {
      if (updates[field] !== undefined && typeof updates[field] !== "string") {
        return res.status(400).json({ success: false, message: `${field} must be a string` });
      }
      if (typeof updates[field] === "string") updates[field] = updates[field].trim();
    }

    const profile = await ProviderProfile.findOneAndUpdate(
      { user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!profile) {
      return res.status(404).json({ success: false, message: "Provider profile not found" });
    }
    return res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
}

function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

function uploadToCloudinary(file) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "sahulat/provider-documents", resource_type: "auto" },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url) {
          return reject(new Error("Cloudinary did not return a secure document URL"));
        }
        return resolve(result.secure_url);
      }
    );
    Readable.from([file.buffer]).pipe(stream);
  });
}

async function saveLocally(file) {
  const uploadsDirectory = path.resolve(__dirname, "..", "..", "uploads");
  await fs.mkdir(uploadsDirectory, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString("hex")}${extensions[file.mimetype]}`;
  await fs.writeFile(path.join(uploadsDirectory, filename), file.buffer, { flag: "wx" });
  return `/uploads/${filename}`;
}

async function uploadOwnDocuments(req, res, next) {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "Choose at least one document to upload" });
    }

    const profile = await ProviderProfile.findOne({ user: req.user.id });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Provider profile not found" });
    }

    const newDocuments = [];
    for (const file of req.files) {
      const url = cloudinaryConfigured()
        ? await uploadToCloudinary(file)
        : await saveLocally(file);
      newDocuments.push({
        url,
        originalName: file.originalname,
        uploadedAt: new Date(),
      });
    }

    profile.documents.push(...newDocuments);
    if (profile.verificationStatus === "rejected") {
      profile.verificationStatus = "pending";
      profile.rejectionReason = undefined;
      profile.verifiedBy = undefined;
      profile.verifiedAt = undefined;
    }
    await profile.save();

    return res.status(201).json({
      success: true,
      message: "Documents uploaded successfully",
      profile,
    });
  } catch (error) {
    next(error);
  }
}

async function listProviderApplications(req, res, next) {
  try {
    const allowedStatuses = ["pending", "verified", "rejected"];
    const filter = {};
    if (req.query.status) {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({ success: false, message: "Invalid verification status" });
      }
      filter.verificationStatus = req.query.status;
    }

    const profiles = await ProviderProfile.find(filter)
      .select("user category bio area documents verificationStatus rejectionReason verifiedAt createdAt")
      .populate({ path: "user", select: "name email" })
      .sort({ createdAt: -1 });
    return res.json({
      success: true,
      providers: profiles.filter((profile) => profile.user),
    });
  } catch (error) {
    next(error);
  }
}

async function getApplication(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid provider profile id" });
  }
  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) {
    return res.status(404).json({ success: false, message: "Provider profile not found" });
  }
  return profile;
}

async function verifyProvider(req, res, next) {
  try {
    const profile = await getApplication(req, res, next);
    if (!profile) return;

    profile.verificationStatus = "verified";
    profile.verifiedBy = req.user.id;
    profile.verifiedAt = new Date();
    profile.rejectionReason = undefined;
    await profile.save();
    return res.json({ success: true, message: "Provider verified", profile });
  } catch (error) {
    next(error);
  }
}

async function rejectProvider(req, res, next) {
  try {
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
    if (!reason) {
      return res.status(400).json({ success: false, message: "A rejection reason is required" });
    }

    const profile = await getApplication(req, res, next);
    if (!profile) return;

    profile.verificationStatus = "rejected";
    profile.rejectionReason = reason;
    profile.verifiedBy = undefined;
    profile.verifiedAt = undefined;
    await profile.save();
    return res.json({ success: true, message: "Provider application rejected", profile });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listVerifiedProviders,
  getOwnProfile,
  updateOwnProfile,
  uploadOwnDocuments,
  listProviderApplications,
  verifyProvider,
  rejectProvider,
};
