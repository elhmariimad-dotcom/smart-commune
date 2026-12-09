import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface KpiTooltipProps {
  label: string;
  definition: string;
  formula: string;
  interpretation: string;
}

export function KpiLabelWithTooltip({ label, definition, formula, interpretation }: KpiTooltipProps) {
  return (
    <div className="relative flex items-center gap-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-[.13em] text-[#7b877f]">{label}</p>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <button className="text-[#a0a79f] hover:text-[#28736b] focus:outline-none" aria-label={`Information sur ${label}`}>
            <Info className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent 
          side="top" 
          align="start" 
          className="z-50 w-72 space-y-2.5 rounded-xl border border-[#cbe1d7] bg-[#f0f7f4] p-4 text-[#3c564e] shadow-lg"
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#28736b]">Définition</span>
            <p className="mt-0.5 text-xs leading-relaxed">{definition}</p>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#28736b]">Source / Formule</span>
            <p className="mt-0.5 font-mono-ui text-[10px] text-[#547168]">{formula}</p>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#28736b]">Interprétation</span>
            <p className="mt-0.5 text-xs italic leading-relaxed text-[#547168]">{interpretation}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export const kpiDictionary: Record<string, Omit<KpiTooltipProps, 'label'>> = {
  'Budget annuel': {
    definition: "Enveloppe budgétaire consolidée disponible pour l'exercice communal.",
    formula: "Agrégat API /dashboard · somme des budgets approuvés pour l’exercice",
    interpretation: "Sert de référence pour comparer les engagements et mesurer la marge budgétaire restante."
  },
  'Dépenses engagées': {
    definition: "Montant cumulé des dépenses enregistrées ou engagées sur l'exercice.",
    formula: "Agrégat API /dashboard · somme des dépenses retenues dans le suivi financier",
    interpretation: "À rapprocher du budget annuel et de l’avancement physique afin d’identifier une consommation trop rapide."
  },
  'Demandes en attente': {
    definition: "Nombre de demandes citoyennes qui ne sont pas encore clôturées.",
    formula: "Agrégat API /dashboard · demandes dont le statut reste ouvert",
    interpretation: "Un volume ou une ancienneté en hausse signale une pression sur la capacité de traitement des services."
  },
  'Budget engagé': {
    definition: "Montant total des dépenses validées ou en cours de paiement sur l'exercice.",
    formula: "Agrégat API /dashboard · dépenses validées ou payées",
    interpretation: "Une accélération soudaine peut signaler la clôture de plusieurs marchés ou alerter sur une surconsommation."
  },
  'Projets actifs': {
    definition: "Chantiers et initiatives dont l'exécution a démarré mais n'est pas encore réceptionnée.",
    formula: "Agrégat API /dashboard · projets dont le statut est actif",
    interpretation: "Un nombre élevé traduit un fort dynamisme opérationnel, mais nécessite une vigilance accrue sur les ressources internes."
  },
  'Demandes citoyennes': {
    definition: "Réclamations et requêtes des administrés enregistrées via le portail de la commune.",
    formula: "Agrégat API /dashboard · demandes dont le statut reste ouvert",
    interpretation: "Indicateur clé de la réactivité du service public. Une baisse des demandes en attente est un signe de performance."
  },
  'Taux d’exécution': {
    definition: "Ratio d'avancement opérationnel pondéré de l'ensemble du portefeuille de projets.",
    formula: "Agrégat API /dashboard · moyenne pondérée de l’avancement",
    interpretation: "Permet de s'assurer que la planification annuelle est respectée et que les livrables seront tenus."
  }
};
