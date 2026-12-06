"use strict";

const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { InputValidationError, analyzeTasks } = require("../logic/bottleneckEngine");

const router = express.Router();
const historyFile = path.join(__dirname, "..", "data", "history.json");
let mutationQueue = Promise.resolve();

async function initializeHistory() {
  await fs.mkdir(path.dirname(historyFile), { recursive: true });

  try {
    await fs.access(historyFile);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
    await fs.writeFile(historyFile, "[]\n", "utf8");
  }
}

async function readHistory() {
  await initializeHistory();
  const contents = await fs.readFile(historyFile, "utf8");
  const history = JSON.parse(contents);

  if (!Array.isArray(history)) {
    throw new Error("Format backend/data/history.json harus berupa array JSON.");
  }

  return history;
}

async function writeHistory(history) {
  const temporaryFile = `${historyFile}.${process.pid}.${randomUUID()}.tmp`;
  await fs.writeFile(temporaryFile, `${JSON.stringify(history, null, 2)}\n`, "utf8");
  await fs.rename(temporaryFile, historyFile);
}

function mutateHistory(mutation) {
  const operation = mutationQueue.then(async () => {
    const history = await readHistory();
    const result = mutation(history);

    if (result.persist) {
      await writeHistory(history);
    }

    return result.value;
  });

  mutationQueue = operation.catch(() => {});
  return operation;
}

function handleServerError(res, error) {
  console.error("Kesalahan saat memproses riwayat analisis:", error);
  return res.status(500).json({ error: "Terjadi kesalahan saat mengakses data riwayat." });
}

router.post("/analyze", async (req, res) => {
  try {
    const analysis = analyzeTasks(req.body && req.body.tasks);
    const entry = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      tasks: req.body.tasks.map((task) => ({
        name: task.name.trim(),
        blockingImpact: task.blockingImpact,
        frictionLevel: task.frictionLevel
      })),
      ...analysis
    };

    await mutateHistory((history) => {
      history.unshift(entry);
      return { persist: true, value: entry };
    });

    return res.status(201).json({ analysis: entry });
  } catch (error) {
    if (error instanceof InputValidationError) {
      return res.status(400).json({ error: error.message });
    }
    return handleServerError(res, error);
  }
});

router.get("/history", async (_req, res) => {
  try {
    const history = await readHistory();
    return res.json({ history });
  } catch (error) {
    return handleServerError(res, error);
  }
});

router.delete("/history/:id", async (req, res) => {
  try {
    const deleted = await mutateHistory((history) => {
      const index = history.findIndex((entry) => entry.id === req.params.id);
      if (index === -1) {
        return { persist: false, value: false };
      }

      history.splice(index, 1);
      return { persist: true, value: true };
    });

    if (!deleted) {
      return res.status(404).json({ error: "Riwayat analisis tidak ditemukan." });
    }

    return res.json({ message: "Riwayat analisis berhasil dihapus." });
  } catch (error) {
    return handleServerError(res, error);
  }
});

module.exports = { router, initializeHistory };
