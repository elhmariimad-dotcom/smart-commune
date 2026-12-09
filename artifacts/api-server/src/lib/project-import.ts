import { parse } from "csv-parse/sync";
import ExcelJS from "exceljs";

export type ImportedProject = {
  code: string;
  name: string;
  category: string;
  location: string;
  status: string;
  priority: string;
  budget: string;
  spent: string;
  progress: number;
  service: string;
  dueDate: string;
  latitude?: string;
  longitude?: string;
};

export type ParsedImportRow = {
  rowNumber: number;
  rawData: Record<string, string>;
  project: ImportedProject | null;
  errors: string[];
};

const headerAliases: Record<string, keyof ImportedProject> = {
  code: "code", "code projet": "code", "project code": "code",
  nom: "name", "nom projet": "name", "project name": "name", name: "name",
  categorie: "category", category: "category",
  localisation: "location", lieu: "location", location: "location",
  statut: "status", status: "status",
  priorite: "priority", priority: "priority",
  budget: "budget", "montant budget": "budget", amount: "budget",
  depense: "spent", depenses: "spent", spent: "spent", "montant depense": "spent",
  avancement: "progress", progression: "progress", progress: "progress",
  service: "service", department: "service", departement: "service",
  echeance: "dueDate", "date echeance": "dueDate", "date d echeance": "dueDate", deadline: "dueDate", "due date": "dueDate",
  latitude: "latitude", lat: "latitude",
  longitude: "longitude", lon: "longitude", lng: "longitude",
};

const normalizeHeader = (value: string) => value.trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
const clean = (value: unknown) => value == null ? "" : String(value).trim();

function numberValue(value: string, label: string, errors: string[], required = false): number | undefined {
  if (!value) {
    if (required) errors.push(`${label} est obligatoire`);
    return undefined;
  }
  let normalized = value.replace(/[^\d,.\-]/g, "");
  if (normalized.includes(",") && normalized.includes(".")) {
    normalized = normalized.lastIndexOf(",") > normalized.lastIndexOf(".")
      ? normalized.replace(/\./g, "").replace(",", ".")
      : normalized.replace(/,/g, "");
  } else if (normalized.includes(",")) normalized = normalized.replace(",", ".");
  const result = Number(normalized);
  if (!Number.isFinite(result)) errors.push(`${label} est invalide`);
  return Number.isFinite(result) ? result : undefined;
}

function dateValue(value: string, errors: string): string | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  const french = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(value);
  const result = iso ? `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`
    : french ? `${french[3]}-${french[2].padStart(2, "0")}-${french[1].padStart(2, "0")}` : null;
  if (!result || Number.isNaN(new Date(`${result}T00:00:00Z`).getTime())) return null;
  return result;
}

function makeRow(rowNumber: number, rawData: Record<string, string>): ParsedImportRow {
  const values: Partial<Record<keyof ImportedProject, string>> = {};
  for (const [header, value] of Object.entries(rawData)) {
    const field = headerAliases[normalizeHeader(header)];
    if (field) values[field] = clean(value);
  }
  const errors: string[] = [];
  const required = (field: keyof ImportedProject, label: string) => {
    if (!values[field]) errors.push(`${label} est obligatoire`);
  };
  required("code", "Code"); required("name", "Nom"); required("category", "Catégorie");
  required("location", "Localisation"); required("service", "Service");
  const budget = numberValue(values.budget ?? "", "Budget", errors, true);
  const spent = numberValue(values.spent ?? "", "Dépenses", errors) ?? 0;
  const progress = numberValue(values.progress ?? "", "Avancement", errors) ?? 0;
  const dueDate = dateValue(values.dueDate ?? "", "Échéance");
  if (!dueDate) errors.push("Échéance est invalide ou obligatoire");
  if (budget != null && budget < 0) errors.push("Budget doit être positif ou nul");
  if (spent < 0) errors.push("Dépenses doit être positif ou nul");
  if (progress < 0 || progress > 100) errors.push("Avancement doit être entre 0 et 100");
  const latitude = numberValue(values.latitude ?? "", "Latitude", errors);
  const longitude = numberValue(values.longitude ?? "", "Longitude", errors);
  if (latitude != null && (latitude < -90 || latitude > 90)) errors.push("Latitude doit être entre -90 et 90");
  if (longitude != null && (longitude < -180 || longitude > 180)) errors.push("Longitude doit être entre -180 et 180");
  if (errors.length) return { rowNumber, rawData, project: null, errors };
  return {
    rowNumber, rawData, errors, project: {
      code: values.code!, name: values.name!, category: values.category!, location: values.location!,
      status: values.status || "PLANNED", priority: values.priority || "Moyenne",
      budget: budget!.toFixed(2), spent: spent.toFixed(2), progress,
      service: values.service!, dueDate: dueDate!,
      ...(latitude != null ? { latitude: latitude.toString() } : {}),
      ...(longitude != null ? { longitude: longitude.toString() } : {}),
    },
  };
}

export async function parseProjectImport(file: Express.Multer.File): Promise<ParsedImportRow[]> {
  const extension = file.originalname.split(".").pop()?.toLowerCase();
  let records: Record<string, string>[] = [];
  if (extension === "csv" || file.mimetype.includes("csv")) {
    records = parse(file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true, relax_column_count: true, delimiter: [",", ";", "\t"] })
      .map((record: Record<string, unknown>) => Object.fromEntries(Object.entries(record).map(([key, value]) => [key, clean(value)])));
  } else if (extension === "xlsx" || file.mimetype.includes("spreadsheet") || file.mimetype.includes("excel")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.buffer as never);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) throw new Error("Le fichier Excel ne contient aucune feuille");
    const headerValues = worksheet.getRow(1).values;
    const headers: string[] = (Array.isArray(headerValues) ? headerValues.slice(1) : []).map(clean);
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const raw = Object.fromEntries(headers.map((header, index) => [header, clean(row.getCell(index + 1).text)]));
      if (Object.values(raw).some(Boolean)) records.push(raw);
    }
  } else throw new Error("Format non pris en charge : utilisez un fichier CSV ou XLSX");
  return records.map((record, index) => makeRow(index + 2, record));
}