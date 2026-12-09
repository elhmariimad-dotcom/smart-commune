import { useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { downloadText, notify } from '@/components/action-helpers';
import {
  getGetImportRunsQueryKey,
  getGetProjectsQueryKey,
  useCommitProjectImport,
  useGetImportRuns,
  usePreviewProjectImport,
} from '@workspace/api-client-react';
import type { ImportPreview, ImportRowLog } from '@workspace/api-client-react';

const statusTone = (status: string) => {
  const value = status.toLowerCase();
  if (value.includes('valid') || value.includes('import') || value.includes('commit')) return 'bg-[#e2f0e8] text-[#216548]';
  if (value.includes('invalid') || value.includes('error') || value.includes('duplicate')) return 'bg-[#f7e2dc] text-[#a44b3c]';
  return 'bg-[#eeeade] text-[#5b665f]';
};

const formatValues = (values: Record<string, unknown> | null) => {
  if (!values) return 'Aucune valeur normalisée';
  return Object.entries(values).map(([key, value]) => `${key}: ${String(value ?? '—')}`).join(' · ');
};

const TEMPLATE_CSV = [
  'code,nom,categorie,localisation,statut,priorite,budget,depenses,avancement,service,echeance,latitude,longitude',
  'PRJ-2026-101,Rénovation de l’école Al Massira,Équipements,Elmenzel Centre,PLANNED,Moyenne,1500000,0,0,Direction technique,2027-06-30,35.5785,-5.3684',
  'PRJ-2026-102,Réfection de la voirie Avenue Mohammed V,Voirie,Martil,IN_PROGRESS,Haute,2400000,600000,25,Services urbains,2027-03-15,35.6178,-5.2735',
].join('\r\n');

const mutationError = (error: unknown) => error instanceof Error ? error.message : 'Une erreur est survenue lors du traitement du fichier.';

function RowDetail({ row }: { row: ImportRowLog }) {
  return <div className="border-b border-[#eeeade] px-4 py-3 last:border-0">
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono-ui text-[10px] font-semibold text-[#7b877f]">Ligne {row.rowNumber}</span>
      {row.code && <span className="font-mono-ui text-[10px] text-[#9a9e94]">{row.code}</span>}
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusTone(row.status)}`}>{row.status}</span>
    </div>
    {row.errors.length > 0 && <p className="mt-1.5 text-[11px] leading-relaxed text-[#a44b3c]">{row.errors.join(' · ')}</p>}
    <p className="mt-1.5 break-words text-[11px] leading-relaxed text-[#69756f]"><span className="font-semibold text-[#50645a]">Valeurs normalisées : </span>{formatValues(row.normalizedData)}</p>
  </div>;
}

export function AdminImportTab() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [selectionError, setSelectionError] = useState('');
  const previewImport = usePreviewProjectImport();
  const commitImport = useCommitProjectImport();
  const history = useGetImportRuns();

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: getGetImportRunsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetProjectsQueryKey() });
  };

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) return;
    if (!/\.(csv|xlsx)$/i.test(selected.name)) {
      setFile(null);
      setSelectionError('Sélectionnez un fichier au format CSV ou XLSX.');
      return;
    }
    setFile(selected);
    setPreview(null);
    setSelectionError('');
  };

  const createPreview = () => {
    if (!file) {
      setSelectionError('Choisissez un fichier avant de lancer la vérification.');
      return;
    }
    previewImport.mutate({ data: { file } }, {
      onSuccess: (result) => {
        setPreview(result);
        invalidateData();
        notify('Fichier vérifié', `${result.run.validRows} ligne(s) valide(s) sur ${result.run.totalRows}.`);
      },
    });
  };

  const commitPreview = () => {
    if (!preview) return;
    commitImport.mutate({ id: preview.run.id }, {
      onSuccess: (run) => {
        setPreview(current => current ? { ...current, run } : current);
        invalidateData();
        notify('Import terminé', `${run.importedRows} projet(s) importé(s).`);
      },
    });
  };

  const run = preview?.run;
  const canCommit = run && run.validRows > 0 && !run.committedAt && !commitImport.isPending;

  return <div className="p-5 md:p-6">
    <div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
      <section className="rounded-xl border border-[#e4dfd3] bg-[#fdfcf9] p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-[#e8f0eb] text-[#28736b]"><FileSpreadsheet className="size-4" /></span>
          <div><h3 className="font-display text-sm font-bold text-[#334a45]">Importer des projets</h3><p className="mt-1 text-xs leading-relaxed text-[#77817a]">Chargez un référentiel CSV ou XLSX. Les lignes sont vérifiées avant toute écriture.</p></div>
        </div>
        <label className="mt-5 block cursor-pointer rounded-xl border border-dashed border-[#b8c8bd] bg-[#f3f7f2] p-5 text-center transition-colors hover:border-[#5f9386]">
          <Upload className="mx-auto size-5 text-[#3e8074]" />
          <span className="mt-2 block text-xs font-bold text-[#426158]">{file ? file.name : 'Sélectionner un fichier CSV ou XLSX'}</span>
          <span className="mt-1 block font-mono-ui text-[10px] text-[#849087]">{file ? `${Math.ceil(file.size / 1024)} Ko` : 'Formats acceptés : .csv, .xlsx'}</span>
          <input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={selectFile} className="sr-only" data-testid="input-project-import-file" />
        </label>
        {selectionError && <p className="mt-3 flex items-center gap-1.5 text-xs text-[#a44b3c]"><AlertCircle className="size-3.5" />{selectionError}</p>}
        {previewImport.isError && <p className="mt-3 flex items-center gap-1.5 text-xs text-[#a44b3c]"><AlertCircle className="size-3.5" />{mutationError(previewImport.error)}</p>}
        <button onClick={createPreview} disabled={!file || previewImport.isPending} data-testid="button-preview-project-import" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1f6b64] px-4 py-2.5 text-xs font-bold text-[#f8f4e9] disabled:cursor-not-allowed disabled:opacity-60">
          {previewImport.isPending && <Loader2 className="size-4 animate-spin" />} Vérifier le fichier
        </button>
        <button type="button" onClick={() => downloadText('modele-import-projets.csv', '\uFEFF' + TEMPLATE_CSV, 'text/csv;charset=utf-8')} data-testid="button-download-import-template" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#d8d4c8] bg-[#fbfaf6] px-4 py-2.5 text-xs font-bold text-[#53655c] hover:bg-[#eeeade]">
          <Download className="size-4" /> Télécharger le modèle CSV
        </button>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#e4dfd3] bg-[#fdfcf9]">
        <div className="border-b border-[#e8e3d8] px-5 py-4"><h3 className="font-display text-sm font-bold text-[#334a45]">Aperçu de l’import</h3><p className="mt-1 text-[11px] text-[#87928a]">{run ? `Exécution #${run.id} · ${run.filename}` : 'Lancez une vérification pour afficher les résultats.'}</p></div>
        {run ? <div className="p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Total', run.totalRows], ['Valides', run.validRows], ['Invalides', run.invalidRows], ['Doublons', run.duplicateRows]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-[#f2f1eb] p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-[#87928a]">{label}</p><p className="mt-1 font-mono-ui text-lg font-semibold text-[#334a45]">{value}</p></div>)}
          </div>
          {commitImport.isError && <p className="mt-3 flex items-center gap-1.5 text-xs text-[#a44b3c]"><AlertCircle className="size-3.5" />{mutationError(commitImport.error)}</p>}
          {run.committedAt ? <p className="mt-4 flex items-center gap-2 rounded-lg bg-[#e2f0e8] px-3 py-2 text-xs font-semibold text-[#216548]"><Check className="size-4" />Import validé : {run.importedRows} projet(s) importé(s).</p> : <button onClick={commitPreview} disabled={!canCommit} data-testid="button-commit-project-import" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#e3a24d] px-4 py-2.5 text-xs font-bold text-[#203a38] disabled:cursor-not-allowed disabled:opacity-50">{commitImport.isPending && <Loader2 className="size-4 animate-spin" />}Importer les lignes valides</button>}
        </div> : <div className="p-8 text-center text-xs text-[#89948c]">Aucun aperçu disponible.</div>}
      </section>
    </div>

    {preview && <section className="mt-5 overflow-hidden rounded-xl border border-[#e4dfd3] bg-[#fdfcf9]"><div className="border-b border-[#e8e3d8] px-5 py-4"><h3 className="font-display text-sm font-bold text-[#334a45]">Détail des lignes</h3><p className="mt-1 text-[11px] text-[#87928a]">Statut, erreurs de validation et données normalisées.</p></div><div className="thin-scroll max-h-[360px] overflow-y-auto">{preview.rows.map(row => <RowDetail key={row.id} row={row} />)}</div></section>}

    <section className="mt-5 overflow-hidden rounded-xl border border-[#e4dfd3] bg-[#fdfcf9]">
      <div className="flex items-center justify-between border-b border-[#e8e3d8] px-5 py-4"><div><h3 className="font-display text-sm font-bold text-[#334a45]">Historique des imports</h3><p className="mt-1 text-[11px] text-[#87928a]">Les exécutions restent disponibles après rechargement.</p></div><button onClick={() => history.refetch().then(() => notify('Historique actualisé'))} className="text-xs font-bold text-[#28736b] hover:underline">Actualiser</button></div>
      {history.isLoading ? <div className="p-5 text-xs text-[#849087]">Chargement de l’historique…</div> : history.isError ? <div className="p-5 text-xs text-[#a44b3c]">Impossible de charger l’historique des imports.</div> : history.data?.length ? <div className="divide-y divide-[#eeeade]">{history.data.map(item => <div key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5"><div className="min-w-[180px] flex-1"><p className="text-xs font-bold text-[#435850]">{item.filename}</p><p className="mt-0.5 font-mono-ui text-[10px] text-[#9a9e94]">{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.createdAt))}</p></div><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusTone(item.status)}`}>{item.status}</span><span className="text-[11px] text-[#718078]">{item.importedRows}/{item.validRows} lignes importées</span></div>)}</div> : <div className="p-5 text-xs text-[#849087]">Aucun import n’a encore été enregistré.</div>}
    </section>
  </div>;
}