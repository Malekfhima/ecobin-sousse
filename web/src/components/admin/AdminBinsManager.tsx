import React, { useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Pencil, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Bin, District, WasteType } from '../../types';

interface AdminBinsManagerProps {
  bins: Bin[];
  searchQuery: string;
  onSaveBin: (bin: Omit<Bin, 'status' | 'history24h'>) => void;
  onDeleteBin: (binId: string) => void;
}

const PAGE_SIZE = 7;

export const AdminBinsManager: React.FC<AdminBinsManagerProps> = ({
  bins,
  searchQuery,
  onSaveBin,
  onDeleteBin,
}) => {
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formId, setFormId] = useState('BIN-026');
  const [formAddress, setFormAddress] = useState('');
  const [formDistrict, setFormDistrict] = useState<District>('Centre');
  const [formCapacity, setFormCapacity] = useState<360 | 660 | 1100>(1100);
  const [formWasteType, setFormWasteType] = useState<WasteType>('Ordures ménagères');
  const [formFill, setFormFill] = useState(25);
  const [formLat, setFormLat] = useState(35.8931);
  const [formLng, setFormLng] = useState(10.5942);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const filteredBins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...bins]
      .sort((a, b) => {
        const score = { FIRE: 0, CRITICAL: 1, WARNING: 2, OK: 3 };
        if (score[a.status] !== score[b.status]) return score[a.status] - score[b.status];
        return b.fill - a.fill;
      })
      .filter((b) =>
        q
          ? b.id.toLowerCase().includes(q) ||
            b.address.toLowerCase().includes(q) ||
            b.wasteType.toLowerCase().includes(q) ||
            b.district.toLowerCase().includes(q)
          : true
      );
  }, [bins, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredBins.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleBins = filteredBins.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetForm = () => {
    const nextNum = bins.length + 1;
    setEditingId(null);
    setFormId(`BIN-${String(nextNum).padStart(3, '0')}`);
    setFormAddress('');
    setFormDistrict('Centre');
    setFormCapacity(1100);
    setFormWasteType('Ordures ménagères');
    setFormFill(25);
    setFormLat(35.8931);
    setFormLng(10.5942);
  };

  const handleEdit = (bin: Bin) => {
    setEditingId(bin.id);
    setFormId(bin.id);
    setFormAddress(bin.address);
    setFormDistrict(bin.district);
    setFormCapacity(bin.capacityL);
    setFormWasteType(bin.wasteType);
    setFormFill(bin.fill);
    setFormLat(bin.lat);
    setFormLng(bin.lng);
    setSavedNotice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formId.trim() || !formAddress.trim()) return;
    const existing = bins.find((b) => b.id === formId.trim());
    onSaveBin({
      id: formId.trim().toUpperCase(),
      address: formAddress.trim(),
      district: formDistrict,
      capacityL: formCapacity,
      wasteType: formWasteType,
      fill: Math.min(100, Math.max(0, Number(formFill))),
      temp: existing?.temp ?? 25.0,
      tempDelta: existing?.tempDelta ?? '0,0 °C / min',
      battery: existing?.battery ?? 4.02,
      lastSeen: existing?.lastSeen ?? '14:15',
      lat: formLat,
      lng: formLng,
      x: existing?.x ?? 25 + (bins.length * 7) % 50,
      y: existing?.y ?? 25 + (bins.length * 11) % 50,
    });
    setSavedNotice(`Bac ${formId.trim().toUpperCase()} enregistré.`);
    resetForm();
  };

  const statusBadge = (status: Bin['status']) => {
    if (status === 'FIRE') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold whitespace-nowrap">
          Feu
        </span>
      );
    }
    if (status === 'CRITICAL') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold whitespace-nowrap">
          Critique
        </span>
      );
    }
    if (status === 'WARNING') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold whitespace-nowrap">
          À surveiller
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold whitespace-nowrap">
        Disponible
      </span>
    );
  };

  return (
    <main className="flex-1 p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* DataTable (8 cols) */}
      <section className="lg:col-span-8 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 lg:p-5 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Parc des conteneurs IoT ({filteredBins.length})
            </h1>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Recherche, tri et suivi des capteurs ESP32 à Sousse
            </p>
          </div>
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Page {safePage} sur {totalPages}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ID
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Quartier &amp; Adresse
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Type
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Capacité
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Remplissage
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Statut
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {visibleBins.map((bin) => (
                <tr
                  key={bin.id}
                  className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                    {bin.id}
                  </td>
                  <td className="px-4 py-3 text-sm min-w-[200px]">{bin.address}</td>
                  <td className="px-4 py-3 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {bin.wasteType}
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums text-right whitespace-nowrap">
                    {bin.capacityL.toLocaleString('fr-FR')} L
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-right whitespace-nowrap">
                    {bin.fill} %
                  </td>
                  <td className="px-4 py-3">{statusBadge(bin.status)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(bin)}
                        aria-label={`Modifier ${bin.id}`}
                        className="p-2 rounded-lg border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBin(bin.id)}
                        aria-label={`Supprimer ${bin.id}`}
                        className="p-2 rounded-lg border border-light-outline dark:border-dark-outline text-critical-red hover:bg-critical-container"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {filteredBins.length === 0
              ? '0 résultat'
              : `Affichage ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  filteredBins.length
                )} sur ${filteredBins.length}`}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-light-outline dark:border-dark-outline text-xs font-semibold disabled:opacity-40"
            >
              Précédent
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-light-outline dark:border-dark-outline text-xs font-semibold disabled:opacity-40"
            >
              Suivant
            </button>
          </div>
        </div>
      </section>

      {/* Add / Edit Bin Form (4 cols) */}
      <aside className="lg:col-span-4 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            {editingId ? `Modifier ${editingId}` : 'Ajouter / modifier un bac'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-light-secondary dark:text-dark-secondary hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Nouveau
            </button>
          )}
        </div>

        {savedNotice && (
          <div className="p-2.5 rounded-xl bg-eco-green-container text-on-eco-green-container text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Identifiant ESP32
            </label>
            <input
              type="text"
              value={formId}
              onChange={(e) => setFormId(e.target.value)}
              required
              readOnly={Boolean(editingId)}
              className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Adresse / Emplacement
            </label>
            <input
              type="text"
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
              required
              placeholder="Ex: Port El Kantaoui, Marina"
              className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Quartier
              </label>
              <select
                value={formDistrict}
                onChange={(e) => setFormDistrict(e.target.value as District)}
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
              >
                <option value="Centre">Centre</option>
                <option value="Medina">Médina</option>
                <option value="Boujaafar">Boujaafar</option>
                <option value="Khezama">Khezama</option>
                <option value="Sahloul">Sahloul</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Remplissage (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={formFill}
                onChange={(e) => setFormFill(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Capacité (L)
              </label>
              <select
                value={formCapacity}
                onChange={(e) =>
                  setFormCapacity(Number(e.target.value) as 360 | 660 | 1100)
                }
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
              >
                <option value={1100}>1 100 L</option>
                <option value={660}>660 L</option>
                <option value={360}>360 L</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Type de déchet
              </label>
              <select
                value={formWasteType}
                onChange={(e) => setFormWasteType(e.target.value as WasteType)}
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
              >
                <option value="Ordures ménagères">Ménager</option>
                <option value="Recyclable / Plastique">Plastique</option>
                <option value="Verre">Verre</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Position GPS (Sousse)
            </label>
            <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium tabular-nums">
                {formLat.toFixed(4)}, {formLng.toFixed(4)}
              </span>
              <MapPin className="w-4 h-4 text-smart-accent shrink-0" aria-hidden="true" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95 mt-1"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{editingId ? 'Mettre à jour le bac' : 'Enregistrer le bac'}</span>
          </button>
        </form>
      </aside>
    </main>
  );
};
