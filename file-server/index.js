const express = require("express");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs-extra");
const cors = require('cors')

const app = express();
const PORT = 6000;
const UPLOADS_DIR = path.join(__dirname, "uploads");


const baseUrl = `https://files.engagexpart.com`

app.use(cors())
app.use(express.json());
app.use("/file", express.static(UPLOADS_DIR)); // Serve static files (images, etc.)
// Multer setup - in-memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage });

// POST /upload - Save file to a folder
app.post("/upload", upload.single("file"), async (req, res) => {
    const folder = req.body.folder;
    const file = req.file;

    if (!folder || !file) {
        return res.status(400).json({ message: "Both folder and file are required." });
    }

    const folderPath = path.join(UPLOADS_DIR, folder);
    await fs.ensureDir(folderPath); // create folder if not exists

    const ext = path.extname(file.originalname);
    const uniqueName = uuidv4() + ext;
    const fullPath = path.join(folderPath, uniqueName);

    await fs.writeFile(fullPath, file.buffer); // save file

    const fileUrl = `${baseUrl}/file/${folder}/${uniqueName}`;
    res.status(201).json({ url: fileUrl });
});

// DELETE /file/:folder/:filename - Delete a single file
app.delete("/file/:folder/:filename", async (req, res) => {
    const { folder, filename } = req.params;
    const filePath = path.join(UPLOADS_DIR, folder, filename);

    try {
        await fs.remove(filePath);
        res.json({ message: "File deleted successfully." });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete file", error: err.message });
    }
});

// POST /delete-multiple - Delete multiple files
app.post("/delete-multiple", async (req, res) => {
    const files = req.body.files; // [{ folder: "images", filename: "abc.jpg" }, ...]

    if (!Array.isArray(files)) {
        return res.status(400).json({ message: "files must be an array." });
    }

    const results = [];

    for (const file of files) {
        const filePath = path.join(UPLOADS_DIR, file.folder, file.filename);
        try {
            await fs.remove(filePath);
            results.push({ ...file, status: "deleted" });
        } catch (err) {
            results.push({ ...file, status: "error", error: err.message });
        }
    }

    res.json({ results });
});

app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
});
