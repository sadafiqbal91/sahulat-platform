const express = require("express");
const { authorize, protect } = require("../middleware/auth");
const uploadProviderDocuments = require("../middleware/providerDocumentUpload");
const {
  listVerifiedProviders,
  getOwnProfile,
  updateOwnProfile,
  uploadOwnDocuments,
} = require("../controllers/providerController");

const router = express.Router();

router.get("/", listVerifiedProviders);
router.get("/me", protect, authorize("provider"), getOwnProfile);
router.put("/me", protect, authorize("provider"), updateOwnProfile);
router.post(
  "/me/documents",
  protect,
  authorize("provider"),
  uploadProviderDocuments,
  uploadOwnDocuments
);

module.exports = router;
