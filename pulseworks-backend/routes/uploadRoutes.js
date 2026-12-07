const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");
const { getUploadedFiles, uploadFile } = require("../controllers/uploadController");

router.get("/", getUploadedFiles);
router.post("/", upload.single("file"), uploadFile);

module.exports = router;