import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

/** Where uploaded files are kept on disk. Set UPLOAD_DIR to move them (e.g. a Docker volume). */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Only these file types are accepted. Anything that could run on a server or in a browser (.exe, .html, .js, .svg ...) is refused.
const ALLOWED_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".pdf", ".txt", ".md", ".csv", ".json",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".zip",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  // A random name: the user's file name is never used on disk, so it can't overwrite or escape the folder
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new AppError("This file type is not allowed", 400));
      return;
    }
    cb(null, true);
  },
});

/** Deletes a stored file, ignoring "already gone". */
export const removeStoredFile = async (storedName: string): Promise<void> => {
  await fs.promises.rm(path.join(UPLOAD_DIR, path.basename(storedName)), { force: true });
};