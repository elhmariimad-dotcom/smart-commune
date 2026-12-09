import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'wouter';
import { Bell, Check, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

/* ------------------------------------------------------------------ */
/* Notifications (toasts)                                              */
/* ------------------------------------------------------------------ */

export function notify(title: string, description?: string, destructive = false) {
  toast({ title, description, variant: destructive ? 'destructive' : 'default' });
}

/** Relance une requête et confirme visuellement le résultat. */
export async function refresh(refetch: () => Promise<{ isError?: boolean }>) {
  try {
    const result = await refetch();
    if (result?.isError) notify('Actualisation impossible', 'Le serveur n’a pas répondu.', true);
    else notify('Données actualisées', 'Les informations viennent d’être rechargées.');
  } catch {
    notify('Actualisation impossible', 'Le serveur n’a pas répondu.', true);
  }
}

/* ------------------------------------------------------------------ */
/* Téléchargements / export / impression                               */
/* ------------------------------------------------------------------ */

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(filename, new Blob([content], { type: mime }));
}

function csvCell(value: unknown, delimiter: string) {
  if (value == null) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return new RegExp(`["\\n\\r${delimiter}]`).test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: Record<string, unknown>[], delimiter = ';') {
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row).filter((key) => key !== 'file'))));
  const lines = [columns.join(delimiter), ...rows.map((row) => columns.map((column) => csvCell(row[column], delimiter)).join(delimiter))];
  return lines.join('\r\n');
}

/** Exporte des lignes en CSV (séparateur « ; » pour s’ouvrir correctement dans Excel en français). */
export function exportRows(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) {
    notify('Rien à exporter', 'Aucune ligne ne correspond à la sélection.', true);
    return;
  }
  downloadText(filename, '\uFEFF' + toCsv(rows), 'text/csv;charset=utf-8');
  notify('Export terminé', `${rows.length} ligne(s) enregistrée(s) dans ${filename}.`);
}

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** Ouvre la boîte d’impression du navigateur (qui permet aussi « Enregistrer au format PDF »). */
export function printHtml(title: string, bodyHtml: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (!doc || !frame.contentWindow) {
    frame.remove();
    notify('Impression impossible', 'Le navigateur a bloqué la fenêtre d’impression.', true);
    return;
  }
  doc.open();
  doc.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    body{font-family:Georgia,'Times New Roman',serif;color:#273e3a;margin:48px;line-height:1.7}
    .eyebrow{font:600 11px/1 Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#8a958d}
    h1{font-size:30px;margin:14px 0 6px} .meta{font:12px Arial,sans-serif;color:#6f7e75;margin-bottom:28px}
    p{font-size:14px} footer{margin-top:48px;border-top:1px solid #ddd;padding-top:12px;font:11px Arial,sans-serif;color:#8a958d}
  </style></head><body>${bodyHtml}</body></html>`);
  doc.close();
  setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  }, 250);
}

export function printReport(report: Record<string, any>, type: string, period: string) {
  const title = String(report.title || type);
  printHtml(
    `${title} – ${period}`,
    `<div class="eyebrow">Smart Commune · Commune de Elmenzel</div><h1>${escapeHtml(title)}</h1>` +
      `<div class="meta">${escapeHtml(type)} · ${escapeHtml(period)} · ${escapeHtml(report.generatedAt || new Date().toLocaleString('fr-FR'))}</div>` +
      `<p>${escapeHtml(report.summary)}</p><footer>Document généré par Smart Commune.</footer>`,
  );
}

/* ------------------------------------------------------------------ */
/* Stockage local simple                                               */
/* ------------------------------------------------------------------ */

export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  const set = (next: T | ((previous: T) => T)) =>
    setValue((previous) => {
      const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      try {
        localStorage.setItem(key, JSON.stringify(resolved));
      } catch {
        /* stockage indisponible : on garde la valeur en mémoire */
      }
      return resolved;
    });
  return [value, set] as const;
}

/* ------------------------------------------------------------------ */
/* Profil utilisateur (partagé entre la barre latérale, l’en-tête…)     */
/* ------------------------------------------------------------------ */

export type Profile = { name: string; role: string; email: string };
const DEFAULT_PROFILE: Profile = { name: 'Imad Elhmari', role: 'Directrice générale', email: 'imad.elhmari@Fes.ma' };
const PROFILE_KEY = 'sc-profile';

let currentProfile: Profile = DEFAULT_PROFILE;
try {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (raw) currentProfile = { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
} catch {
  /* ignore */
}
const profileListeners = new Set<() => void>();

export function setProfile(next: Profile) {
  currentProfile = next;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  profileListeners.forEach((listener) => listener());
}

export function useProfile(): Profile {
  return useSyncExternalStore(
    (callback) => {
      profileListeners.add(callback);
      return () => profileListeners.delete(callback);
    },
    () => currentProfile,
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]!.toUpperCase()).join('') || '?';

/* ------------------------------------------------------------------ */
/* Menus déroulants                                                    */
/* ------------------------------------------------------------------ */

function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close, ref]);
}

export type MenuItem = { label: string; onSelect?: () => void; href?: string; active?: boolean; danger?: boolean };

const itemClass = (item: MenuItem) =>
  `flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-[#eeeade] ${item.danger ? 'text-[#b4503f]' : 'text-[#455951]'}`;

export function DropdownMenu({ trigger, items, testid, className, title, align = 'right' }: { trigger: ReactNode; items: MenuItem[]; testid?: string; className?: string; title?: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-haspopup="menu" aria-expanded={open} data-testid={testid} className={className}>
        {trigger}
      </button>
      {open && (
        <div role="menu" className={`absolute z-40 mt-2 min-w-[200px] overflow-hidden rounded-xl border border-[#e4dfd3] bg-[#fbfaf6] py-1.5 shadow-[0_12px_32px_rgba(38,55,49,.16)] ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {title && <p className="px-3.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[.14em] text-[#9a9e94]">{title}</p>}
          {items.map((item) =>
            item.href ? (
              <Link key={item.label} href={item.href} role="menuitem" onClick={() => setOpen(false)} className={itemClass(item)}>
                {item.label}
              </Link>
            ) : (
              <button key={item.label} type="button" role="menuitem" onClick={() => { item.onSelect?.(); setOpen(false); }} className={itemClass(item)}>
                <span>{item.label}</span>
                {item.active && <Check className="size-3.5 text-[#1f6b64]" />}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cloche de notifications                                             */
/* ------------------------------------------------------------------ */

const notifications = [
  { id: 1, title: '24 demandes citoyennes à traiter', text: 'Plusieurs demandes dépassent le délai de service.', time: 'Il y a 12 min', href: '/citizens' },
  { id: 2, title: 'Projet en alerte', text: 'Un projet présente un risque d’échéance ce trimestre.', time: 'Il y a 1 h', href: '/projects' },
  { id: 3, title: 'Document à signer', text: 'Le décompte provisoire n°118 attend la signature du président.', time: 'Il y a 3 h', href: '/documents' },
  { id: 4, title: 'Dépenses à valider', text: '14 engagements financiers attendent votre validation.', time: 'Hier', href: '/finance' },
];

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useLocalState<number[]>('sc-notifications-read', []);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);
  const unread = notifications.filter((item) => !read.includes(item.id)).length;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label="Notifications" aria-expanded={open} data-testid="button-notifications" className="relative rounded-lg p-2 text-[#687872] hover:bg-[#eeeade]">
        <Bell className="size-[18px]" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[#d96a52]" />}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#e4dfd3] bg-[#fbfaf6] shadow-[0_12px_32px_rgba(38,55,49,.16)]">
          <div className="flex items-center justify-between border-b border-[#e8e3d8] px-4 py-3">
            <p className="font-display text-sm font-bold text-[#334a45]">Notifications {unread > 0 && <span className="ml-1 font-mono-ui text-[10px] text-[#d96a52]">{unread} nouvelle(s)</span>}</p>
            <button type="button" onClick={() => setRead(notifications.map((item) => item.id))} disabled={unread === 0} data-testid="button-mark-all-read" className="text-[11px] font-bold text-[#28736b] hover:underline disabled:opacity-40 disabled:no-underline">
              Tout marquer comme lu
            </button>
          </div>
          <div className="max-h-[360px] divide-y divide-[#eeeade] overflow-y-auto">
            {notifications.map((item) => {
              const isRead = read.includes(item.id);
              return (
                <Link key={item.id} href={item.href} onClick={() => { setRead((list) => (list.includes(item.id) ? list : [...list, item.id])); setOpen(false); }} className="flex gap-3 px-4 py-3 transition-colors hover:bg-[#f1f4ee]">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${isRead ? 'bg-[#d5d9d2]' : 'bg-[#d96a52]'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs ${isRead ? 'font-semibold text-[#6f7e75]' : 'font-bold text-[#334a45]'}`}>{item.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-[#77817a]">{item.text}</span>
                    <span className="mt-1 block font-mono-ui text-[10px] text-[#a2aaa1]">{item.time}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Boîtes de dialogue                                                  */
/* ------------------------------------------------------------------ */

const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-[#dcd8cc] bg-[#fffefa] px-3 text-sm outline-none focus:border-[#73a99c]';

export function Modal({ eyebrow, title, onClose, children }: { eyebrow?: string; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#203a38]/40 p-4 backdrop-blur-sm" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-[#e4dfd3] bg-[#fbfaf6] p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between">
          <div>
            {eyebrow && <p className="font-mono-ui text-[10px] uppercase tracking-[.18em] text-[#9a9e94]">{eyebrow}</p>}
            <h3 className="mt-1 font-display text-xl font-extrabold text-[#273e3a]">{title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-lg p-1.5 text-[#849087] hover:bg-[#eeeade]">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProfileDialog({ onClose }: { onClose: () => void }) {
  const profile = useProfile();
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [email, setEmail] = useState(profile.email);
  return (
    <Modal eyebrow="Mon compte" title="Modifier le profil" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setProfile({ name: name.trim() || profile.name, role: role.trim() || profile.role, email: email.trim() || profile.email });
          notify('Profil mis à jour');
          onClose();
        }}
      >
        <label className="block text-xs font-semibold text-[#53635d]">Nom complet<input required value={name} onChange={(e) => setName(e.target.value)} data-testid="input-profile-name" className={inputClass} /></label>
        <label className="block text-xs font-semibold text-[#53635d]">Fonction<input required value={role} onChange={(e) => setRole(e.target.value)} data-testid="input-profile-role" className={inputClass} /></label>
        <label className="block text-xs font-semibold text-[#53635d]">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-profile-email" className={inputClass} /></label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#d8d4c8] px-4 py-2.5 text-sm font-semibold text-[#53655c] hover:bg-[#eeeade]">Annuler</button>
          <button type="submit" data-testid="button-save-profile" className="rounded-lg bg-[#1f6b64] px-4 py-2.5 text-sm font-bold text-[#f8f4e9]">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}

export function InviteDialog({ onClose, onInvite }: { onClose: () => void; onInvite: (user: string[]) => void }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [access, setAccess] = useState('Lecteur');
  return (
    <Modal eyebrow="Gouvernance" title="Inviter un agent" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onInvite([initials(name), name.trim(), role.trim() || 'Agent communal', access]);
          notify('Agent ajouté', `${name.trim()} a maintenant l’accès « ${access} ».`);
          onClose();
        }}
      >
        <label className="block text-xs font-semibold text-[#53635d]">Nom complet<input required value={name} onChange={(e) => setName(e.target.value)} data-testid="input-invite-name" className={inputClass} /></label>
        <label className="block text-xs font-semibold text-[#53635d]">Fonction<input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Ex. Chargé des marchés" data-testid="input-invite-role" className={inputClass} /></label>
        <label className="block text-xs font-semibold text-[#53635d]">Niveau d’accès
          <select value={access} onChange={(e) => setAccess(e.target.value)} data-testid="select-invite-access" className={inputClass}>
            <option>Administrateur</option>
            <option>Éditeur</option>
            <option>Lecteur</option>
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#d8d4c8] px-4 py-2.5 text-sm font-semibold text-[#53655c] hover:bg-[#eeeade]">Annuler</button>
          <button type="submit" data-testid="button-send-invite" className="rounded-lg bg-[#1f6b64] px-4 py-2.5 text-sm font-bold text-[#f8f4e9]">Ajouter l’agent</button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Sélecteur de fichiers                                               */
/* ------------------------------------------------------------------ */

export function FilePickerButton({ onFiles, accept, multiple, className, testid, children }: { onFiles: (files: File[]) => void; accept?: string; multiple?: boolean; className?: string; testid?: string; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} data-testid={testid} className={className}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={accept}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}
