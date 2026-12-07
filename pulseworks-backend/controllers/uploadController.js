const fs = require("fs/promises");
const File = require("../models/File");

const getUploadedFiles = async (req, res) => {
  try {
    const files = await File.find().sort({ createdAt: -1 }).lean();
    res.status(200).json(
      files.map((file) => ({
        filename: file.filename,
        originalname: file.originalName,
        url: file.url,
        type: file.contentType,
        createdAt: file.createdAt,
      }))
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const uploadFile = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    const savedFile = await File.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      contentType: req.file.mimetype,
      url: `/uploads/${req.file.filename}`,
    });

    return res.status(201).json({
      message: "File uploaded successfully",
      file: {
        filename: savedFile.filename,
        originalname: savedFile.originalName,
        type: savedFile.contentType,
        url: savedFile.url,
      },
    });
  } catch (error) {
    try {
      await fs.unlink(req.file.path);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("Unable to clean up local upload:", cleanupError);
      }
    }

    console.error("Upload metadata save error:", error);
    return res.status(500).json({
      message: error.message || "Unable to save upload metadata",
    });
  }
};

module.exports = { getUploadedFiles, uploadFile };