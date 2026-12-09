import { Router, type IRouter } from "express";
import {
  AskAssistantBody,
  AskAssistantResponse,
  GetAiInsightsResponse,
  CreateProjectBody,
  GetAnalyticsResponse,
  GetCitizenRequestsQueryParams,
  GetCitizenRequestsResponse,
  GetDashboardResponse,
  GetDocumentsQueryParams,
  GetDocumentsResponse,
  GetExpensesQueryParams,
  GetExpensesResponse,
  GetProjectParams,
  GetProjectResponse,
  GetProjectsQueryParams,
  GetProjectsResponse,
  GetPurchasesQueryParams,
  GetPurchasesResponse,
  GetVehiclesResponse,
  GenerateReportBody,
  GenerateReportResponse,
  UpdateProjectBody,
  UpdateProjectParams,
} from "@workspace/api-zod";
import { answerAssistant, getAIInsights } from "../services/ai-insights";

const router: IRouter = Router();

const projects = [
  { id: 1, code: "PRJ-2026-001", name: "Réalisation d'un forage d'eau", category: "Eau & assainissement", location: "Douar Tazrout", status: "IN_PROGRESS", priority: "Haute", budget: 780000, spent: 526000, progress: 68, service: "Services techniques", dueDate: "2026-10-18", coordinates: [31.6315, -8.0083] },
  { id: 2, code: "PRJ-2026-002", name: "Réhabilitation de la route communale", category: "Voirie", location: "Aït Ourir", status: "DELAYED", priority: "Critique", budget: 1250000, spent: 1098000, progress: 72, service: "Infrastructures", dueDate: "2026-08-30", coordinates: [31.565, -7.661] },
  { id: 3, code: "PRJ-2026-003", name: "Extension de l'éclairage public", category: "Éclairage public", location: "Centre de la commune", status: "IN_PROGRESS", priority: "Moyenne", budget: 485000, spent: 214000, progress: 44, service: "Services techniques", dueDate: "2026-11-12", coordinates: [31.629, -8.012] },
  { id: 4, code: "PRJ-2026-004", name: "Acquisition d'une ambulance", category: "Santé", location: "Centre de santé communal", status: "COMPLETED", priority: "Haute", budget: 620000, spent: 618500, progress: 100, service: "Affaires sociales", dueDate: "2026-04-22", coordinates: [31.625, -8.017] },
  { id: 5, code: "PRJ-2026-005", name: "Aménagement de l'espace public", category: "Cadre de vie", location: "Place Al Massira", status: "PLANNED", priority: "Moyenne", budget: 390000, spent: 0, progress: 8, service: "Urbanisme", dueDate: "2027-01-20", coordinates: [31.633, -8.005] },
  { id: 6, code: "PRJ-2026-006", name: "Réhabilitation du marché communal", category: "Équipements", location: "Quartier Al Amal", status: "IN_PROGRESS", priority: "Haute", budget: 920000, spent: 404000, progress: 52, service: "Patrimoine", dueDate: "2026-12-15", coordinates: [31.638, -8.014] },
  { id: 7, code: "PRJ-2026-007", name: "Programme de collecte des déchets", category: "Environnement", location: "Territoire communal", status: "IN_PROGRESS", priority: "Haute", budget: 560000, spent: 325000, progress: 61, service: "Environnement", dueDate: "2026-09-25", coordinates: [31.62, -8.002] },
  { id: 8, code: "PRJ-2026-008", name: "Création d'un terrain de proximité", category: "Jeunesse & sports", location: "Douar Aghbalou", status: "PLANNED", priority: "Basse", budget: 745000, spent: 0, progress: 0, service: "Jeunesse et sports", dueDate: "2027-03-30", coordinates: [31.654, -8.043] },
];

const expenses = [
  { id: 1, reference: "DEP-2026-041", date: "2026-08-28", description: "Travaux de terrassement — forage", category: "Travaux", project: "Forage d'eau", supplier: "Atlas BTP", amount: 218000, status: "Payée" },
  { id: 2, reference: "DEP-2026-040", date: "2026-08-24", description: "Fourniture de luminaires LED", category: "Équipement", project: "Éclairage public", supplier: "Lumière du Sud", amount: 126500, status: "En attente" },
  { id: 3, reference: "DEP-2026-039", date: "2026-08-18", description: "Carburant flotte communale", category: "Fonctionnement", project: "—", supplier: "Afriquia SMDC", amount: 48200, status: "Payée" },
  { id: 4, reference: "DEP-2026-038", date: "2026-08-12", description: "Réfection chaussée tranche 2", category: "Travaux", project: "Route communale", supplier: "Marrakech Routes", amount: 354000, status: "Payée" },
  { id: 5, reference: "DEP-2026-037", date: "2026-08-05", description: "Maintenance véhicules utilitaires", category: "Maintenance", project: "—", supplier: "Garage Al Atlas", amount: 28750, status: "Payée" },
  { id: 6, reference: "DEP-2026-036", date: "2026-07-28", description: "Études techniques marché", category: "Études", project: "Marché communal", supplier: "Bureau Sigma", amount: 64000, status: "Payée" },
];

const purchases = [
  { id: 1, reference: "DA-2026-025", date: "2026-08-29", service: "Services techniques", description: "Pompe immergée 10 HP — forage Tazrout", supplier: "Hydro Maroc", amount: 89500, status: "En attente d'approbation", priority: "Haute" },
  { id: 2, reference: "BC-2026-024", date: "2026-08-26", service: "Environnement", description: "Bacs roulants 660 L (50 unités)", supplier: "Propreté Services", amount: 127500, status: "Commande émise", priority: "Moyenne" },
  { id: 3, reference: "DA-2026-023", date: "2026-08-20", service: "Administration", description: "Fournitures bureautiques — T4", supplier: "Bureau Plus", amount: 18400, status: "Livrée", priority: "Basse" },
  { id: 4, reference: "BC-2026-022", date: "2026-08-14", service: "Voirie", description: "Enrobé à froid et signalisation", supplier: "Marrakech Routes", amount: 208000, status: "En cours", priority: "Critique" },
  { id: 5, reference: "DA-2026-021", date: "2026-08-09", service: "Affaires sociales", description: "Consommables médicaux ambulance", supplier: "Santé Distribution", amount: 32600, status: "Validée", priority: "Haute" },
];

const vehicles = [
  { id: 1, registration: "23-A-45678", type: "Véhicule utilitaire", brand: "Dacia", model: "Dokker", mileage: 84220, condition: "Bon", service: "Services techniques", nextMaintenance: "2026-09-08", status: "Maintenance à prévoir" },
  { id: 2, registration: "23-B-10234", type: "Camion benne", brand: "Isuzu", model: "NPR", mileage: 126840, condition: "À surveiller", service: "Environnement", nextMaintenance: "2026-08-31", status: "En retard" },
  { id: 3, registration: "23-A-78221", type: "Ambulance", brand: "Mercedes", model: "Sprinter", mileage: 45210, condition: "Excellent", service: "Centre de santé", nextMaintenance: "2026-11-14", status: "À jour" },
  { id: 4, registration: "23-C-01890", type: "Camion plateau", brand: "Mitsubishi", model: "Canter", mileage: 98400, condition: "Bon", service: "Voirie", nextMaintenance: "2026-10-21", status: "À jour" },
  { id: 5, registration: "23-A-66312", type: "Véhicule de fonction", brand: "Dacia", model: "Logan", mileage: 67540, condition: "Bon", service: "Présidence", nextMaintenance: "2027-01-05", status: "À jour" },
];

const documents = [
  { id: 1, reference: "DOC-2026-118", title: "Procès-verbal de la commission d'appel d'offres", type: "Procès-verbal", author: "Direction générale", department: "Administration", date: "2026-08-30", status: "En attente", signature: "Président" },
  { id: 2, reference: "DOC-2026-117", title: "Ordre de service — route communale", type: "Ordre de service", author: "Imad Elhmari", department: "Services techniques", date: "2026-08-28", status: "Signé", signature: "Signé le 29/08" },
  { id: 3, reference: "DOC-2026-116", title: "Demande d'autorisation de voirie", type: "Demande", author: "Youssef Benali", department: "Urbanisme", date: "2026-08-26", status: "Brouillon", signature: "—" },
  { id: 4, reference: "DOC-2026-115", title: "Convention de partenariat — éclairage", type: "Convention", author: "Direction générale", department: "Patrimoine", date: "2026-08-22", status: "Archivé", signature: "Signé le 25/08" },
  { id: 5, reference: "DOC-2026-114", title: "Rapport mensuel des dépenses", type: "Rapport", author: "Service financier", department: "Finances", date: "2026-08-20", status: "Signé", signature: "Signé le 21/08" },
];

const citizenRequests = [
  { id: 1, reference: "REQ-2026-284", citizen: "Fatima Zahra Alaoui", category: "Éclairage public", description: "Lampadaire hors service depuis deux semaines", location: "Hay Al Wifaq", priority: "Haute", department: "Services techniques", status: "En cours", date: "2026-08-30" },
  { id: 2, reference: "REQ-2026-283", citizen: "Mohamed Amine Rahmani", category: "Voirie", description: "Nid-de-poule important devant l'école", location: "Douar Tazrout", priority: "Critique", department: "Voirie", status: "Assignée", date: "2026-08-29" },
  { id: 3, reference: "REQ-2026-282", citizen: "Amina Chafik", category: "Déchets", description: "Collecte irrégulière dans le quartier", location: "Al Amal", priority: "Moyenne", department: "Environnement", status: "En revue", date: "2026-08-28" },
  { id: 4, reference: "REQ-2026-281", citizen: "Abdelkrim Tazi", category: "Eau", description: "Baisse de pression dans le réseau", location: "Aït Ourir", priority: "Haute", department: "Eau & assainissement", status: "Résolue", date: "2026-08-26" },
  { id: 5, reference: "REQ-2026-280", citizen: "Salma Idrissi", category: "Administratif", description: "Demande de certificat de résidence", location: "Centre commune", priority: "Basse", department: "État civil", status: "Clôturée", date: "2026-08-25" },
];

const matchSearch = (value: string, search?: string) => !search || value.toLowerCase().includes(search.toLowerCase());

router.get("/dashboard", (_req, res): void => {
  const data = {
    kpis: [
      { label: "Projets actifs", value: "24", delta: "+8,3%", tone: "positive" },
      { label: "Budget annuel", value: "4,50 M DH", delta: "63,3% consommé", tone: "neutral" },
      { label: "Dépenses engagées", value: "2,85 M DH", delta: "+12,4% vs. 2025", tone: "warning" },
      { label: "Demandes en attente", value: "18", delta: "5 prioritaires", tone: "danger" },
    ],
    monthlyExpenses: [
      { month: "Jan", amount: 320000, budget: 390000 }, { month: "Fév", amount: 410000, budget: 420000 },
      { month: "Mar", amount: 285000, budget: 390000 }, { month: "Avr", amount: 510000, budget: 470000 },
      { month: "Mai", amount: 375000, budget: 420000 }, { month: "Juin", amount: 450000, budget: 460000 },
      { month: "Juil", amount: 312000, budget: 410000 }, { month: "Août", amount: 188000, budget: 400000 },
    ],
    statusBreakdown: [
      { label: "En cours", count: 12, color: "#0d6b6b" }, { label: "Planifiés", count: 6, color: "#8da9a9" },
      { label: "Terminés", count: 3, color: "#c9963e" }, { label: "En retard", count: 3, color: "#ba5a52" },
    ],
    recentActivity: [
      { title: "Bon de commande créé", description: "BC-2026-024 · Propreté Services", time: "Il y a 32 min", type: "purchase" },
      { title: "Projet mis à jour", description: "Forage d'eau · avancement 68%", time: "Il y a 1 h", type: "project" },
      { title: "Maintenance enregistrée", description: "23-A-45678 · vidange et contrôle", time: "Il y a 3 h", type: "vehicle" },
      { title: "Document à signer", description: "PV commission d'appel d'offres", time: "Hier, 16:42", type: "document" },
    ],
    alerts: [
      { title: "Projet en retard", description: "Réhabilitation de la route communale · 18 jours", tone: "danger" },
      { title: "Maintenance à prévoir", description: "Camion 23-B-10234 · échéance dépassée", tone: "warning" },
      { title: "Seuil budgétaire", description: "Voirie · 87% du budget consommé", tone: "warning" },
    ],
  };
  res.json(GetDashboardResponse.parse(data));
});

router.get("/projects", (req, res): void => {
  const query = GetProjectsQueryParams.parse(req.query);
  const filtered = projects.filter((project) => matchSearch(`${project.name} ${project.location} ${project.code}`, query.search) && (!query.status || project.status === query.status));
  res.json(GetProjectsResponse.parse(filtered));
});

router.post("/projects", (req, res): void => {
  const body = CreateProjectBody.parse(req.body);
  if (!Number.isFinite(body.budget) || body.budget < 0) {
    res.status(400).json({ error: "Le budget doit être un nombre positif ou nul" });
    return;
  }
  const project = { id: projects.length + 1, code: `PRJ-2026-${String(projects.length + 1).padStart(3, "0")}`, ...body, spent: 0, progress: 0, status: "PLANNED", priority: "Moyenne", dueDate: "2027-03-30", coordinates: [31.63, -8.01] };
  projects.push(project);
  res.status(201).json(GetProjectsResponse.element.parse(project));
});

router.get("/projects/:id", (req, res): void => {
  const { id } = GetProjectParams.parse(req.params);
  const project = projects.find((item) => item.id === id);
  if (!project) { res.status(404).json({ error: "Projet introuvable" }); return; }
  res.json(GetProjectResponse.parse(project));
});

router.patch("/projects/:id", (req, res): void => {
  const { id } = UpdateProjectParams.parse(req.params);
  const index = projects.findIndex((item) => item.id === id);
  if (index === -1) { res.status(404).json({ error: "Projet introuvable" }); return; }
  const body = UpdateProjectBody.parse(req.body);
  if (Object.keys(body).length === 0) {
    res.status(400).json({ error: "Au moins un champ doit être modifié" });
    return;
  }
  projects[index] = { ...projects[index], ...body };
  res.json(GetProjectResponse.parse(projects[index]));
});

router.get("/finance/expenses", (req, res): void => {
  const { search } = GetExpensesQueryParams.parse(req.query);
  res.json(GetExpensesResponse.parse(expenses.filter((item) => matchSearch(`${item.reference} ${item.description} ${item.project} ${item.supplier}`, search))));
});

router.get("/purchases", (req, res): void => {
  const { search } = GetPurchasesQueryParams.parse(req.query);
  res.json(GetPurchasesResponse.parse(purchases.filter((item) => matchSearch(`${item.reference} ${item.description} ${item.supplier} ${item.service}`, search))));
});

router.get("/vehicles", (_req, res): void => { res.json(GetVehiclesResponse.parse(vehicles)); });
router.get("/documents", (req, res): void => {
  const { search } = GetDocumentsQueryParams.parse(req.query);
  res.json(GetDocumentsResponse.parse(documents.filter((item) => matchSearch(`${item.reference} ${item.title} ${item.type} ${item.department}`, search))));
});
router.get("/citizen-requests", (req, res): void => {
  const { search } = GetCitizenRequestsQueryParams.parse(req.query);
  res.json(GetCitizenRequestsResponse.parse(citizenRequests.filter((item) => matchSearch(`${item.reference} ${item.citizen} ${item.category} ${item.description}`, search))));
});

router.get("/analytics", (_req, res): void => {
  res.json(GetAnalyticsResponse.parse({
    projectPerformance: projects.map((item) => ({ label: item.name.replace("Réalisation d'un ", "").replace("Réhabilitation de la ", ""), value: item.progress, secondary: Math.round((item.spent / item.budget) * 100) })),
    categories: [{ label: "Voirie", value: 32, secondary: 6 }, { label: "Eau", value: 24, secondary: 4 }, { label: "Éclairage", value: 17, secondary: 5 }, { label: "Environnement", value: 14, secondary: 3 }, { label: "Autres", value: 13, secondary: 6 }],
    departments: [{ label: "Services techniques", value: 860000, secondary: 8 }, { label: "Voirie", value: 648000, secondary: 4 }, { label: "Environnement", value: 325000, secondary: 3 }, { label: "Patrimoine", value: 284000, secondary: 3 }],
    suppliers: [{ label: "Atlas BTP", value: 526000, secondary: 4 }, { label: "Marrakech Routes", value: 562000, secondary: 6 }, { label: "Lumière du Sud", value: 214000, secondary: 3 }, { label: "Garage Al Atlas", value: 148000, secondary: 12 }],
  }));
});

router.post("/assistant/ask", async (req, res): Promise<void> => {
  const parsed = AskAssistantBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.question.trim()) {
    req.log.warn("Invalid assistant question");
    res.status(400).json({ error: "La question ne peut pas être vide" });
    return;
  }
  const result = await answerAssistant(parsed.data.question.trim());
  req.log.info({ scope: result.scope }, "Answered assistant request");
  res.json(AskAssistantResponse.parse(result));
});

router.get("/ai/insights", async (req, res): Promise<void> => {
  const insights = await getAIInsights();
  req.log.info({ projectCount: insights.portfolio.projectCount }, "Generated deterministic AI insights");
  res.json(GetAiInsightsResponse.parse(insights));
});

router.post("/reports", (req, res): void => {
  const body = GenerateReportBody.parse(req.body);
  const labels: Record<string, string> = {
    "Synthèse exécutive": "Synthèse exécutive",
    "Suivi budgétaire": "Rapport financier",
    "Portefeuille projets": "Rapport des projets",
    "Relation citoyen": "Rapport des demandes citoyennes",
    projects: "Rapport des projets",
    finance: "Rapport financier",
    purchases: "Rapport des achats",
    fleet: "Rapport de la flotte",
    citizens: "Rapport des demandes citoyennes",
  };
  res.json(GenerateReportResponse.parse({ title: labels[body.type], generatedAt: "01 septembre 2026 à 09:42", summary: "Le rapport a été préparé à partir des données consolidées de Smart Commune. Il est prêt à être exporté." }));
});

export default router;