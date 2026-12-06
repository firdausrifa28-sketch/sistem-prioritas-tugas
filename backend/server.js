"use strict";

const express = require("express");
const cors = require("cors");
const path = require("node:path");
const { router: analyzeRouter, initializeHistory } = require("./routes/analyze");

const app = express();
const port = Number(process.env.PORT) || 3000;
const frontendDirectory = path.join(__dirname, "..", "frontend");

app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use("/api", analyzeRouter);
app.use(express.static(frontendDirectory));

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Body request harus berupa JSON yang valid." });
  }

  console.error("Kesalahan server:", error);
  return res.status(500).json({ error: "Terjadi kesalahan pada server." });
});

initializeHistory()
  .then(() => {
    app.listen(port, "0.0.0.0", () => {
      console.log(`Bottleneck Finder berjalan di http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Gagal menyiapkan file riwayat:", error);
    process.exitCode = 1;
  });
