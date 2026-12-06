"use strict";

class InputValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputValidationError";
  }
}

function validateTasks(tasks) {
  if (!Array.isArray(tasks) || tasks.length < 2 || tasks.length > 8) {
    throw new InputValidationError("Daftar tugas harus berisi 2 sampai 8 item.");
  }

  tasks.forEach((task, index) => {
    const itemNumber = index + 1;

    if (!task || typeof task !== "object" || Array.isArray(task)) {
      throw new InputValidationError(`Item tugas ke-${itemNumber} tidak valid.`);
    }

    if (typeof task.name !== "string" || task.name.trim().length === 0) {
      throw new InputValidationError(`Nama tugas ke-${itemNumber} wajib diisi.`);
    }

    if (!Number.isInteger(task.blockingImpact) || task.blockingImpact < 1 || task.blockingImpact > 3) {
      throw new InputValidationError(`Dampak hambatan tugas ke-${itemNumber} harus bernilai 1, 2, atau 3.`);
    }

    if (!Number.isInteger(task.frictionLevel) || task.frictionLevel < 1 || task.frictionLevel > 3) {
      throw new InputValidationError(`Tingkat friksi tugas ke-${itemNumber} harus bernilai 1, 2, atau 3.`);
    }
  });
}

function analyzeTasks(tasks) {
  validateTasks(tasks);

  const scoredTasks = tasks.map((task, index) => ({
    name: task.name.trim(),
    blockingImpact: task.blockingImpact,
    frictionLevel: task.frictionLevel,
    score: task.blockingImpact * 2 + task.frictionLevel,
    originalIndex: index
  }));

  const primaryIndex = scoredTasks.reduce((bestIndex, task, index, list) => (
    task.score > list[bestIndex].score ? index : bestIndex
  ), 0);
  const primaryTask = scoredTasks[primaryIndex];
  const impactLabel = ["", "rendah", "sedang", "tinggi"][primaryTask.blockingImpact];
  const frictionLabel = ["", "rendah", "sedang", "tinggi"][primaryTask.frictionLevel];
  const primaryBottleneck = {
    ...primaryTask,
    reason: `Dampak hambatannya ${impactLabel} dan tingkat friksinya ${frictionLabel}. Kombinasi ini menghasilkan skor ${primaryTask.score}, tertinggi dalam daftar.`
  };

  const remainingTasks = scoredTasks.filter((_, index) => index !== primaryIndex);
  const quickWins = remainingTasks
    .filter((task) => task.score <= 4)
    .sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);
  const scheduled = remainingTasks
    .filter((task) => task.score > 4)
    .sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);

  const publicTask = (task) => ({
    name: task.name,
    blockingImpact: task.blockingImpact,
    frictionLevel: task.frictionLevel,
    score: task.score
  });

  const publicPrimary = {
    ...publicTask(primaryBottleneck),
    reason: primaryBottleneck.reason
  };
  const publicQuickWins = quickWins.map(publicTask);
  const publicScheduled = scheduled.map(publicTask);
  const executionOrder = [
    { ...publicPrimary, group: "Titik Macet Utama" },
    ...publicQuickWins.map((task) => ({ ...task, group: "Quick Wins" })),
    ...publicScheduled.map((task) => ({ ...task, group: "Terjadwal" }))
  ];

  return {
    primaryBottleneck: publicPrimary,
    quickWins: publicQuickWins,
    scheduled: publicScheduled,
    executionOrder
  };
}

module.exports = {
  InputValidationError,
  analyzeTasks
};
