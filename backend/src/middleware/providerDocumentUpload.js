const multer = require("multer");

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 3,
  },
  fileFilter(req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error("Only PDF, JPG, and PNG documents are allowed");
      error.statusCode = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

function uploadProviderDocuments(req, res, next) {
  upload.array("documents", 3)(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Each document must be no larger than 5 MB",
      });
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "A maximum of 3 documents may be uploaded at once",
      });
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: "Use the documents field and upload no more than 3 files",
      });
    }
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Invalid document upload",
    });
  });
}

module.exports = uploadProviderDocuments;
