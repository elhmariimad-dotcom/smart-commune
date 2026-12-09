const fs = require('fs');
let code = fs.readFileSync('artifacts/smart-commune/src/App.tsx', 'utf8');

const importRegex = /useUpdateProject, type ReportInputType,/;
code = code.replace(
  importRegex,
  "useUpdateProject, type ReportInputType, usePreviewProjectImport, useGetImportRuns, useCommitProjectImport, useGetImportRowLogs, getGetImportRunsQueryKey, getGetImportRowLogsQueryKey,"
);

const oldTabContent = `{tab === 'Import de données' && <div className="p-8 text-center"><input ref={importRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e => setImportFile(e.target.files?.[0]?.name || '')} /><Upload className="mx-auto mb-3 size-8 text-[#7fa69a]" /><h3 className="font-display font-bold text-[#425950]">Importer un référentiel</h3><p className="mx-auto mt-2 max-w-md text-sm text-[#7c8980]">Déposez un fichier CSV pour actualiser vos projets, fournisseurs ou équipements.</p><button onClick={() => importRef.current?.click()} data-testid="button-select-import" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1f6b64] px-4 py-2.5 text-xs font-bold text-[#f8f4e9]"><Upload className="size-3.5" /> Choisir un fichier</button>{importFile && <p className="mt-3 text-[11px] text-[#6e8b7d]">Fichier sélectionné : {importFile}</p>}</div>}`;

const newTabContent = `{tab === 'Import de données' && <AdminImportTab />}`;

if (code.includes(oldTabContent)) {
  console.log("Found old tab, replacing...");
  code = code.replace(oldTabContent, newTabContent);
} else {
  console.log("Old tab not found!");
}

const adminImportTabCode = `
function AdminImportTab() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { data: runs, isLoading: loadingRuns, isError: errorRuns, refetch: refetchRuns } = useGetImportRuns();
  const previewImport = usePreviewProjectImport();
  const commitImport = useCommitProjectImport();
  
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  
  const { data: rowLogs, isLoading: loadingLogs } = useGetImportRowLogs(selectedRunId!, {
    query: { enabled: !!selectedRunId, queryKey: getGetImportRowLogsQueryKey(selectedRunId!) }
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    previewImport.mutate(
      { data: { file } },
      {
        onSuccess: (previewData) => {
          queryClient.invalidateQueries({ queryKey: getGetImportRunsQueryKey() });
          setSelectedRunId(previewData.run.id);
        }
      }
    );
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const handleCommit = (runId: number) => {
    commitImport.mutate(
      { id: runId },
      {
        onSuccess: (updatedRun) => {
          queryClient.setQueryData(getGetImportRunsQueryKey(), (old: any) => 
            old ? old.map((r: any) => r.id === runId ? updatedRun : r) : old
          );
          if (selectedRunId === runId) {
             queryClient.invalidateQueries({ queryKey: getGetImportRowLogsQueryKey(runId) });
          }
        }
      }
    );
  };
  
  const selectedRun = runs?.find(r => r.id === selectedRunId);

  return (
    <div className="flex flex-col md:flex-row min-h-[500px] divide-y md:divide-y-0 md:divide-x divide-[#e4dfd3]">
      {/* Sidebar: History */}
      <div className="w-full md:w-80 shrink-0 bg-[#fdfcf9] p-5">
         <div className="mb-5 flex items-center justify-between">
           <h3 className="font-display text-sm font-bold text-[#334a45]">Historique</h3>
           <input type="file" ref={fileInputRef} className="hidden" accept=".csv,.xlsx" onChange={handleFileChange} />
           <button 
             onClick={() => fileInputRef.current?.click()}
             disabled={previewImport.isPending}
             className="inline-flex items-center gap-2 rounded-lg bg-[#273e3a] px-3 py-1.5 text-xs font-bold text-white transition-all hover:bg-[#1f312e] disabled:opacity-50"
           >
             {previewImport.isPending ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
             Importer
           </button>
         </div>

         {loadingRuns ? (
           <div className="space-y-3"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
         ) : errorRuns ? (
           <div className="rounded-lg bg-[#fff7f3] p-4 text-center border border-[#e8c7bd]">
             <p className="text-xs text-[#c45e4c]">Erreur de chargement.</p>
             <button onClick={() => refetchRuns()} className="mt-2 text-xs font-bold underline text-[#c45e4c]">Réessayer</button>
           </div>
         ) : !runs || runs.length === 0 ? (
           <div className="rounded-lg border border-dashed border-[#d9d4c7] p-6 text-center">
             <p className="text-xs text-[#77817a]">Aucun import récent</p>
           </div>
         ) : (
           <div className="space-y-2 overflow-y-auto thin-scroll max-h-[500px] pr-2">
             {runs.map(run => (
               <button 
                 key={run.id} 
                 onClick={() => setSelectedRunId(run.id)}
                 className={\`w-full text-left rounded-lg p-3 border transition-colors \${selectedRunId === run.id ? 'bg-[#f4f1e9] border-[#d8d4c8]' : 'bg-[#fbfaf6] border-transparent hover:bg-[#f4f1e9]'}\`}
               >
                 <div className="flex items-start justify-between gap-2">
                   <p className="text-xs font-bold text-[#334a45] truncate" title={run.filename}>{run.filename}</p>
                   {run.status === 'COMMITTED' ? <Badge tone="success">Validé</Badge> : <Badge tone="warning">Aperçu</Badge>}
                 </div>
                 <div className="mt-1 flex items-center justify-between text-[10px] text-[#77817a]">
                   <span>{new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(run.createdAt))}</span>
                   <span className="font-mono-ui font-medium text-[#53635d]">{run.totalRows} lg</span>
                 </div>
               </button>
             ))}
           </div>
         )}
      </div>

      {/* Main Area: Details */}
      <div className="flex-1 bg-[#fbfaf6] flex flex-col min-w-0">
        {!selectedRunId || !selectedRun ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Database className="mb-4 size-10 text-[#d9d4c7]" />
            <h3 className="mb-1 font-display text-lg font-bold text-[#273e3a]">Console d'importation</h3>
            <p className="max-w-md text-sm text-[#69756f]">Sélectionnez un import dans l'historique ou chargez un nouveau fichier CSV/XLSX.</p>
            <p className="mt-6 rounded-lg bg-[#f0f4ee] px-4 py-2 text-xs font-medium text-[#2c665e]">Colonnes attendues : code, name, category, location, status, priority, budget, spent, progress, service, dueDate, lat, lng</p>
          </div>
        ) : (
          <div className="flex flex-col flex-1 h-[600px]">
            <div className="border-b border-[#e4dfd3] bg-[#fdfcf9] px-6 py-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#273e3a] truncate max-w-[300px]" title={selectedRun.filename}>{selectedRun.filename}</h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#69756f]">
                    <span>{new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(selectedRun.createdAt))}</span>
                    <span className="h-1 w-1 rounded-full bg-[#d8d4c8]" />
                    <span>{selectedRun.status === 'COMMITTED' ? \`Validé le \${selectedRun.committedAt ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(new Date(selectedRun.committedAt)) : ''}\` : 'En attente de validation'}</span>
                  </div>
                </div>
                {selectedRun.status === 'PREVIEW' && (
                  <button 
                    onClick={() => handleCommit(selectedRun.id)}
                    disabled={commitImport.isPending || selectedRun.validRows === 0}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1f6b64] px-4 py-2 text-sm font-bold text-white transition-all hover:bg-[#185951] disabled:opacity-50"
                  >
                    {commitImport.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                    Valider l'import
                  </button>
                )}
              </div>
              
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-[#e4dfd3] bg-white p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#77817a]">Lignes</p>
                  <p className="mt-1 font-mono-ui text-xl font-medium text-[#273e3a]">{selectedRun.totalRows}</p>
                </div>
                <div className="rounded-lg border border-[#cfe0d6] bg-[#f2f7f4] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2c685d]">Valides</p>
                  <p className="mt-1 font-mono-ui text-xl font-medium text-[#216548]">{selectedRun.validRows}</p>
                </div>
                <div className="rounded-lg border border-[#e8c7bd] bg-[#fff7f3] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a44b3c]">Erreurs</p>
                  <p className="mt-1 font-mono-ui text-xl font-medium text-[#c45e4c]">{selectedRun.invalidRows}</p>
                </div>
                <div className="rounded-lg border border-[#e3d1b8] bg-[#fbf5eb] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#976820]">Doublons</p>
                  <p className="mt-1 font-mono-ui text-xl font-medium text-[#ad7430]">{selectedRun.duplicateRows}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#fbfaf6] p-6 thin-scroll">
              <h4 className="mb-4 font-display text-sm font-bold text-[#334a45]">Détail des lignes</h4>
              {loadingLogs ? (
                <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
              ) : !rowLogs || rowLogs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#d9d4c7] p-8 text-center text-sm text-[#77817a]">Les détails de cet import ne sont pas disponibles.</div>
              ) : (
                <div className="rounded-lg border border-[#e4dfd3] bg-white overflow-hidden shadow-sm">
                  <div className="overflow-x-auto thin-scroll">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#e8e3d8] bg-[#fdfcf9] font-semibold text-[#8b958d]">
                        <tr>
                          <th className="px-4 py-3 whitespace-nowrap">Ligne</th>
                          <th className="px-4 py-3 whitespace-nowrap">Statut</th>
                          <th className="px-4 py-3 whitespace-nowrap">Identifiant</th>
                          <th className="px-4 py-3 min-w-[300px]">Données & Erreurs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eeeade]">
                        {rowLogs.map(log => {
                          const data = log.normalizedData || log.rawData;
                          const name = (data as any)?.name || '-';
                          return (
                            <tr key={log.id} className="hover:bg-[#fbfaf6]">
                              <td className="px-4 py-3 font-mono-ui text-[#53635d]">{log.rowNumber}</td>
                              <td className="px-4 py-3">
                                {log.status === 'VALID' && <Badge tone="success">Valide</Badge>}
                                {log.status === 'INVALID' && <Badge tone="danger">Erreur</Badge>}
                                {log.status === 'DUPLICATE' && <Badge tone="warning">Doublon</Badge>}
                                {log.status === 'IMPORTED' && <Badge tone="success">Importé</Badge>}
                              </td>
                              <td className="px-4 py-3">
                                <span className="block font-bold text-[#334a45]">{log.code || '-'}</span>
                                <span className="block truncate max-w-[150px] text-[10px] text-[#77817a]" title={name}>
                                  {name}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                {log.errors && log.errors.length > 0 ? (
                                  <ul className="list-disc pl-4 text-[10px] text-[#c45e4c]">
                                    {log.errors.map((err, i) => <li key={i}>{err}</li>)}
                                  </ul>
                                ) : (
                                  <div className="text-[10px] text-[#77817a] line-clamp-2 max-w-[400px]">
                                    {Object.entries(data as any).map(([k, v]) => \`\${k}: \${v}\`).join(', ')}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
`;

code = code.replace("function AdminPage() {", adminImportTabCode + "\n\nfunction AdminPage() {");

fs.writeFileSync('artifacts/smart-commune/src/App.tsx', code);
