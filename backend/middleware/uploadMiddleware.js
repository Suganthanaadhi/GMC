
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

const uploadDirectory = path.resolve("uploads", "workshops");

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    const extension = allowedTypes[file.mimetype];

    if (!extension) {
      return cb(new Error("Unsupported image format."));
    }

    cb(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!allowedTypes[file.mimetype]) {
      return cb(
        new Error("Only JPG, PNG and WebP images are allowed.")
      );
    }

    cb(null, true);
  },
});

export const uploadWorkshopBanner = (req, res, next) => {
  upload.single("banner")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Banner image must be 5 MB or smaller."
            : error.message || "Unable to upload banner image.",
      });
    }

    next();
  });
};
