import { Router, type IRouter } from "express";
import multer from "multer";
import { desc, eq, inArray } from "drizzle-orm";
import { db, importRowLogsTable, importRunsTable, projectsTable } from "@workspace/db";
import {
  CommitProjectImportParams, CommitProjectImportResponse, GetImportRowLogsParams,
  GetImportRowLogsResponse, GetImportRunsResponse, PreviewProjectImportResponse,
} from "@workspace/api-zod";
import { parseProjectImport } from "../lib/project-import";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

router.post("/imports/projects/preview", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) { res.status(400).json({ error: "Un fichier est obligatoire" }); return; }
  const rows = await parseProjectImport(req.file);
  if (!rows.length) { res.status(400).json({ error: "Le fichier ne contient aucune ligne" }); return; }
  const codes = rows.flatMap((row) => row.project ? [row.project.code] : []);
  const existing = codes.length ? await db.select({ code: projectsTable.code }).from(projectsTable).where(inArray(projectsTable.code, codes)) : [];
  const existingCodes = new Set(existing.map((item) => item.code));
  const seen = new Set<string>();
  const rowValues = rows.map((row) => {
    const duplicate = row.project && (seen.has(row.project.code) || existingCodes.has(row.project.code));
    if (row.project) seen.add(row.project.code);
    return { row, status: row.errors.length ? "INVALID" : duplicate ? "DUPLICATE" : "VALID", errors: duplicate ? [...row.errors, "Code déjà présent dans le fichier ou la base"] : row.errors };
  });
  const totals = {
    totalRows: rowValues.length,
    validRows: rowValues.filter(({ status }) => status === "VALID").length,
    invalidRows: rowValues.filter(({ status }) => status === "INVALID").length,
    duplicateRows: rowValues.filter(({ status }) => status === "DUPLICATE").length,
  };
  const result = await db.transaction(async (tx) => {
    const [run] = await tx.insert(importRunsTable).values({ filename: req.file!.originalname, ...totals }).returning();
    const logs = await tx.insert(importRowLogsTable).values(rowValues.map(({ row, status, errors }) => ({
      importRunId: run.id, rowNumber: row.rowNumber, code: row.project?.code ?? null, status, errors,
      rawData: row.rawData, normalizedData: row.project,
    }))).returning();
    return { run, logs };
  });
  req.log.info({ importRunId: result.run.id, ...totals }, "Project import preview created");
  res.json(PreviewProjectImportResponse.parse({ run: result.run, rows: result.logs }));
});

router.get("/imports", async (_req, res): Promise<void> => {
  const runs = await db.select().from(importRunsTable).orderBy(desc(importRunsTable.createdAt));
  res.json(GetImportRunsResponse.parse(runs));
});

router.get("/imports/:id/rows", async (req, res): Promise<void> => {
  const params = GetImportRowLogsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const logs = await db.select().from(importRowLogsTable).where(eq(importRowLogsTable.importRunId, params.data.id)).orderBy(importRowLogsTable.rowNumber);
  res.json(GetImportRowLogsResponse.parse(logs));
});

router.post("/imports/:id/commit", async (req, res): Promise<void> => {
  const params = CommitProjectImportParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const run = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(importRunsTable).where(eq(importRunsTable.id, params.data.id));
    if (!current) return null;
    if (current.status === "COMMITTED") return current;
    const logs = await tx.select().from(importRowLogsTable).where(eq(importRowLogsTable.importRunId, current.id)).orderBy(importRowLogsTable.rowNumber);
    const valid = logs.filter((log) => log.status === "VALID" && log.normalizedData != null);
    const codes = valid.map((log) => log.code).filter((code): code is string => code != null);
    const existing = codes.length ? await tx.select({ code: projectsTable.code }).from(projectsTable).where(inArray(projectsTable.code, codes)) : [];
    const existingCodes = new Set(existing.map((item) => item.code));
    for (const log of valid) {
      if (!log.code || existingCodes.has(log.code)) {
        await tx.update(importRowLogsTable).set({ status: "DUPLICATE", errors: [...log.errors, "Code déjà présent dans la base au moment de la validation"] }).where(eq(importRowLogsTable.id, log.id));
        continue;
      }
      const project = log.normalizedData as Record<string, unknown>;
      const [created] = await tx.insert(projectsTable).values(project as typeof projectsTable.$inferInsert).onConflictDoNothing().returning();
      if (created) {
        existingCodes.add(log.code);
        await tx.update(importRowLogsTable).set({ status: "IMPORTED", projectId: created.id }).where(eq(importRowLogsTable.id, log.id));
      } else {
        await tx.update(importRowLogsTable).set({ status: "DUPLICATE", errors: [...log.errors, "Code déjà présent dans la base au moment de la validation"] }).where(eq(importRowLogsTable.id, log.id));
      }
    }
    const updatedLogs = await tx.select().from(importRowLogsTable).where(eq(importRowLogsTable.importRunId, current.id));
    const importedCount = updatedLogs.filter((log) => log.status === "IMPORTED").length;
    const invalidCount = updatedLogs.filter((log) => log.status === "INVALID").length;
    const duplicateCount = updatedLogs.filter((log) => log.status === "DUPLICATE").length;
    const [updated] = await tx.update(importRunsTable).set({
      status: "COMMITTED", importedRows: importedCount, validRows: importedCount,
      invalidRows: invalidCount, duplicateRows: duplicateCount, committedAt: new Date(),
    }).where(eq(importRunsTable.id, current.id)).returning();
    return updated;
  });
  if (!run) { res.status(404).json({ error: "Import introuvable" }); return; }
  req.log.info({ importRunId: run.id, importedRows: run.importedRows }, "Project import committed");
  res.json(CommitProjectImportResponse.parse(run));
});

export default router;