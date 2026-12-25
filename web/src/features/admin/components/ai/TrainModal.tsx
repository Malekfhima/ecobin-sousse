import { useState } from 'react';
import { FormModal } from '@/components/ui';

export function TrainModal({ syntheticAllowed, onTrain, onClose }: {
  syntheticAllowed: boolean;
  onTrain: (source: 'measurements' | 'synthetic') => Promise<void>;
  onClose: () => void;
}) {
  const [source, setSource] = useState<'measurements' | 'synthetic'>('measurements');
  const options = [
    { value: 'measurements', label: 'Mesures enregistrées', hint: 'Au moins 14 jours de mesures.' },
    ...(syntheticAllowed ? [{ value: 'synthetic', label: 'Données simulées', hint: 'Pour essayer la fonction. Résultats sans valeur réelle.' }] : []),
  ] as const;
  return (
    <FormModal title="Entraîner le modèle" submitLabel="Entraîner" onClose={onClose} onSubmit={() => onTrain(source)}>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-on-surface-variant mb-2">Données utilisées</legend>
        {options.map((o) => (
          <label key={o.value} className="flex items-start gap-3 p-3 rounded-xl border border-outline-variant cursor-pointer has-checked:border-primary">
            <input type="radio" name="source" className="accent-primary mt-1" checked={source === o.value} onChange={() => setSource(o.value as typeof source)} />
            <span className="text-sm"><span className="block font-semibold">{o.label}</span><span className="text-on-surface-variant">{o.hint}</span></span>
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-on-surface-variant">Quatre méthodes sont comparées et la plus précise est gardée. Cela prend moins d’une minute en général.</p>
    </FormModal>
  );
}
