import type { ReactNode } from 'react';
import { 
  Database, LayoutDashboard, Server, BrainCircuit, Box, ShieldCheck, 
  Workflow, ArrowRight, Table2, Layers, CloudCog, Cpu, FileSpreadsheet, ArrowDown
} from 'lucide-react';

function Surface({ children, className = '', ...props }: { children: ReactNode; className?: string; [key: string]: any }) {
  return <section className={`rounded-xl border border-[#e4dfd3] bg-[#fbfaf6] shadow-[0_4px_20px_rgba(38,55,49,0.045)] ${className}`} {...props}>{children}</section>;
}

function SectionTitle({ icon: Icon, title, meta, action }: { icon: any; title: string; meta?: string; action?: ReactNode }) {
  return <div className="flex items-center justify-between border-b border-[#e8e3d8] px-5 py-4"><div className="flex items-center gap-2.5"><span className="grid size-7 place-items-center rounded-md bg-[#e8f0eb] text-[#28736b]"><Icon className="size-4" /></span><h3 className="font-display text-sm font-bold text-[#334a45]">{title}</h3>{meta && <span className="font-mono-ui text-[10px] text-[#a0a59b]">{meta}</span>}</div>{action}</div>;
}

function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <div className="mb-7"><div><p className="mb-2 font-mono-ui text-[10px] uppercase tracking-[.2em] text-[#9a9e94]">{eyebrow || 'Smart Commune'}</p><h2 className="font-display text-[27px] font-extrabold tracking-[-.035em] text-[#273e3a] md:text-[32px]">{title}</h2>{description && <p className="mt-1.5 max-w-2xl text-sm text-[#69756f]">{description}</p>}</div></div>;
}

function ArchNode({ title, desc, icon: Icon, tech, status = 'done' }: any) {
  return (
    <div className={`relative rounded-xl border p-4 ${status === 'done' ? 'border-[#cbe1d7] bg-[#f0f7f4]' : 'border-dashed border-[#d9d4c7] bg-[#fdfcf9]'}`}>
      <div className="flex items-start justify-between mb-3">
        <span className={`grid size-8 place-items-center rounded-lg ${status === 'done' ? 'bg-[#1f6b64] text-[#f8f4e9]' : 'bg-[#e4e0d5] text-[#8a958d]'}`}>
          <Icon className="size-4" />
        </span>
        <span className="font-mono-ui text-[9px] uppercase tracking-widest text-[#65736b]">{tech}</span>
      </div>
      <h4 className="font-display text-sm font-bold text-[#334a45]">{title}</h4>
      <p className="mt-1 text-[11px] leading-relaxed text-[#547168]">{desc}</p>
      {status !== 'done' && <span className="mt-3 inline-block rounded border border-[#d9d4c7] bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#a0a59b]">En projet</span>}
    </div>
  );
}

export function ArchitecturePage() {
  return (
    <>
      <PageHeader 
        eyebrow="Ressource / Ingénierie" 
        title="Architecture Système" 
        description="Une plateforme de gestion robuste, construite sur des standards ouverts pour garantir la sécurité et la pérennité des données communales." 
      />
      
      <div className="grid gap-6">
        <Surface className="overflow-hidden">
          <SectionTitle icon={Layers} title="Stack Technologique Globale" meta="Vue macro" />
          <div className="p-6 md:p-8">
            <div className="grid gap-6 md:grid-cols-4">
              <ArchNode 
                icon={LayoutDashboard} title="Client Web (SPA)" tech="React · Vite · Tailwind"
                desc="Interface responsive, state management via React Query, composants accessibles Radix UI."
              />
              <ArchNode 
                icon={Server} title="Serveur API" tech="Express · Node.js"
                desc="Endpoints RESTful, validation stricte Zod, génération de client OpenAPI (Orval)."
              />
              <ArchNode 
                icon={Database} title="Base de Données" tech="PostgreSQL · Drizzle"
                desc="Persistance relationnelle, contraintes d'intégrité, requêtage performant et typé."
              />
              <ArchNode 
                icon={BrainCircuit} title="Intelligence Artificielle" tech="OpenAI · Managed AI"
                desc="Analyse sémantique (Assistant) et calcul de scores de risques déterministes sur données réelles."
              />
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-[10px] font-mono-ui text-[#8a958d] items-center justify-center bg-[#fbfaf6] py-3 rounded-lg border border-dashed border-[#e4dfd3]">
              <span>Client React</span>
              <ArrowRight className="size-3" />
              <span>Client OpenAPI (Orval)</span>
              <ArrowRight className="size-3" />
              <span>Express + Zod</span>
              <ArrowRight className="size-3" />
              <span>Drizzle ORM</span>
              <ArrowRight className="size-3" />
              <span>PostgreSQL</span>
            </div>
          </div>
        </Surface>

        <Surface className="overflow-hidden">
          <SectionTitle icon={Table2} title="Modèle de Données (municipal.ts)" meta="Schéma relationnel" />
          <div className="p-6 md:p-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { table: 'departments', cols: 'id, name, created_at', rel: 'Référentiel des services' },
                { table: 'users', cols: 'full_name, email, role, department_id', rel: 'Appartient à un département' },
                { table: 'projects', cols: 'code, name, budget, spent, status, due_date', rel: 'Cœur opérationnel' },
                { table: 'suppliers', cols: 'name, category, phone', rel: 'Référentiel fournisseurs' },
                { table: 'expenses', cols: 'reference, amount, category, project_id', rel: 'Lié aux projets et fournisseurs' },
                { table: 'citizen_requests', cols: 'reference, citizen, category, priority', rel: 'Dossiers isolés avec workflow' },
                { table: 'import_runs', cols: 'filename, status, total_rows, valid_rows', rel: 'En-tête de lot ETL' },
                { table: 'import_row_logs', cols: 'import_run_id, project_id, raw_data, normalized_data', rel: 'Traçabilité unitaire de l\'ETL' },
                { table: 'vehicles', cols: 'registration, type, mileage, next_maintenance', rel: 'Gestion de parc' },
                { table: 'documents', cols: 'reference, title, department, file_path', rel: 'Registre documentaire' },
                { table: 'activity_logs', cols: 'user_id, action, entity, created_at', rel: 'Journal des opérations' },
              ].map(t => (
                <div key={t.table} className="rounded-lg border border-[#e8e3d8] bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Table2 className="size-3 text-[#28736b]" />
                    <strong className="font-mono-ui text-xs font-bold text-[#334a45]">{t.table}</strong>
                  </div>
                  <p className="font-mono-ui text-[9px] text-[#718178] mb-2">{t.cols}</p>
                  <p className="text-[10px] text-[#8a958d]">{t.rel}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-[#dce6df] bg-[#f2f7f3] p-4">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[.14em] text-[#577067]">Relations principales</p>
              <div className="flex flex-wrap gap-2 font-mono-ui text-[10px] text-[#52675f]">
                {[
                  'departments.id → users.department_id',
                  'users.id → activity_logs.user_id',
                  'projects.id → expenses.project_id',
                  'suppliers.id → expenses.supplier_id',
                  'import_runs.id → import_row_logs.import_run_id',
                  'projects.id → import_row_logs.project_id',
                ].map(relation => <span key={relation} className="rounded-md border border-[#d5e2d9] bg-white px-2.5 py-1.5">{relation}</span>)}
              </div>
            </div>
          </div>
        </Surface>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <Surface className="overflow-hidden">
            <SectionTitle icon={Workflow} title="Workflow d'Import ETL (Projets)" meta="Implémenté" />
            <div className="p-6 bg-[#f4f1e9] h-full flex flex-col justify-center">
              <div className="space-y-2">
                {[
                  { step: '1. Sélection du Fichier', desc: 'CSV ou XLSX choisi par l\'utilisateur. Vérification du format en frontend.' },
                  { step: '2. Upload & Parsing', desc: 'Multer en mémoire -> csv-parse / ExcelJS. Normalisation des headers (accents, espaces).' },
                  { step: '3. Normalisation & Validation', desc: 'Conversion monétaire, formatage ISO des dates et règles métier (budget positif ou nul).' },
                  { step: '4. Aperçu (Preview)', desc: 'Sauvegarde dans `import_runs` et `import_row_logs`. Statuts: VALID, INVALID, DUPLICATE.' },
                  { step: '5. Validation Utilisateur', desc: 'Le client affiche le log détaillé ligne par ligne et demande confirmation.' },
                  { step: '6. Transaction Commit', desc: 'Transaction Drizzle. Insertion dans `projects`, màj des statuts, onConflictDoNothing.' },
                ].map((s, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#1f6b64] text-[10px] font-bold text-white shadow-sm">{i+1}</span>
                      {i < 5 && <div className="w-px h-6 bg-[#cbe1d7] mt-1" />}
                    </div>
                    <div className="pt-0.5 pb-2">
                      <p className="text-[11px] font-bold text-[#334a45]">{s.step}</p>
                      <p className="text-[10px] text-[#65736b] mt-0.5">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Surface>

          <Surface className="overflow-hidden">
            <SectionTitle icon={CloudCog} title="Extensions Futures" meta="Feuille de route" />
            <div className="p-6 space-y-4">
              <ArchNode 
                icon={ShieldCheck} title="Authentification SSO" tech="OIDC · Keycloak" status="planned"
                desc="Intégration avec l'annuaire de l'État pour un accès sécurisé sans mot de passe local."
              />
              <ArchNode 
                icon={Box} title="SIG & Cartographie" tech="PostGIS · Mapbox" status="planned"
                desc="Remplacement des coordonnées (lat/lon) par des géométries complexes pour le cadastre."
              />
              <ArchNode 
                icon={Cpu} title="IoT & Capteurs" tech="MQTT · InfluxDB" status="planned"
                desc="Remontée temps réel des flottes (GPS véhicules) et remplissage intelligent des poubelles."
              />
            </div>
          </Surface>
        </div>
      </div>
    </>
  );
}
