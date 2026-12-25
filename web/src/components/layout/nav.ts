import type { LucideIcon } from 'lucide-react';

export interface NavItem<R extends string> {
  id: R;
  label: string;
  icon: LucideIcon;
  /** Absent : la page n'a pas de recherche. */
  search?: string;
  /** Libelle court pour la barre du bas (telephone). Absent : page accessible par le menu. */
  short?: string;
}
