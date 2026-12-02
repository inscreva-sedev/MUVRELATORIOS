import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Copy,
  SlidersHorizontal,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import {
  ACTIVITY_STATUS_META,
  PRIORITY_META,
  downloadCsv,
  formatDatePt,
} from '../constants.js';
import Avatar from './Avatar.jsx';
import { Modal } from './Modal.jsx';

export default function ActivitiesView({
  activities = [],
  collaborators = [],
  projects = [],
  categories = [],
  filters,
  onChangeFilters,
  onResetFilters,
  onRefresh,
  onNewActivity,
  onEditActivity,
  onDuplicateActivity,
  onDeleteActivity,
  onQuickStatusChange,
  onBulkStatusChange,
}) {
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailItem, setDetailItem] = useState(null);

  const totalHoursFiltered = useMemo(
    () => activities.reduce((acc, a) => acc + Number(a.hours || 0), 0),
    [activities]
  );

  const allSelected = activities.length > 0 && selectedIds.length === activities.length;

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(activities.map((a) => a.id));
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulk = async (status) => {
    if (!selectedIds.length) return;
    await onBulkStatusChange(selectedIds, status);
    setSelectedIds([]);
  };

  const handleExportCsv = () => {
    const headers = ['Data', 'Título', 'Colaborador', 'Categoria', 'Horas', 'Estado'];
    const rows = activities.map((a) => [
      a.activity_date,
      a.title,
      a.collaborator_name,
      a.category_name || '',
      a.hours,
      ACTIVITY_STATUS_META[a.status]?.label || a.status,
    ]);
    downloadCsv(`muv-actividades-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-8 pb-16 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#171a20] tracking-tight">
            Actividades
          </h1>
          <p className="text-sm text-[#5c5e62] mt-0.5">
            {activities.length} registo(s) •{' '}
            <span className="font-semibold text-[#171a20]">{totalHoursFiltered.toFixed(1)}h</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
              title="Actualizar"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Actualizar
            </button>
          )}

          <button
            type="button"
            onClick={onNewActivity}
            className="px-5 py-2 text-xs font-medium tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova Actividade
          </button>
        </div>
      </div>

      {/* Simple Primary Filter Bar */}
      <div className="p-4 rounded-lg border border-[#e2e3e3] bg-white space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5c5e62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar actividade..."
              value={filters.q}
              onChange={(e) => onChangeFilters({ ...filters, q: e.target.value })}
              className="tesla-input pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="month"
              value={filters.month || ''}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  month: e.target.value,
                  date_from: '',
                  date_to: '',
                })
              }
              className="tesla-input"
              aria-label="Filtrar actividades por mês"
            />
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  month: new Date().toISOString().slice(0, 7),
                  date_from: '',
                  date_to: '',
                })
              }
              className="px-2.5 py-2.5 rounded text-[11px] font-medium tesla-btn-ghost whitespace-nowrap cursor-pointer"
            >
              Este mês
            </button>
          </div>

          <select
            value={filters.collaborator_id}
            onChange={(e) => onChangeFilters({ ...filters, collaborator_id: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todos colaboradores</option>
            {collaborators.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => onChangeFilters({ ...filters, status: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todos estados</option>
            <option value="concluida">Concluída</option>
            <option value="em_progresso">Em Progresso</option>
            <option value="em_revisao">Em Revisão</option>
            <option value="pendente">Pendente</option>
            <option value="adiada">Adiada</option>
          </select>
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className="text-xs font-medium text-[#5c5e62] hover:text-[#171a20] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showMoreFilters ? 'Menos filtros' : 'Mais filtros'}
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs text-[#5c5e62] hover:text-[#171a20] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpar
          </button>
        </div>

        {showMoreFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#e2e3e3]">
            <select
              value={filters.category_id}
              onChange={(e) => onChangeFilters({ ...filters, category_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Todas categorias</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={filters.project_id}
              onChange={(e) => onChangeFilters({ ...filters, project_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Todos projectos</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={filters.date_from}
              onChange={(e) =>
                onChangeFilters({ ...filters, date_from: e.target.value, month: '' })
              }
              className="tesla-input"
              title="Data início"
            />

            <input
              type="date"
              value={filters.date_to}
              onChange={(e) =>
                onChangeFilters({ ...filters, date_to: e.target.value, month: '' })
              }
              className="tesla-input"
              title="Data fim"
            />
          </div>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3 px-4 rounded-lg bg-[#171a20] text-white flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium">{selectedIds.length} seleccionada(s)</span>
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(ACTIVITY_STATUS_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleBulk(key)}
                className="px-3 py-1 rounded text-xs bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                {meta.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean 5-Column Table */}
      <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
              <tr>
                <th className="pl-5 pr-2 py-3 w-9">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="rounded border-gray-300 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 font-medium">Actividade</th>
                <th className="px-4 py-3 font-medium">Colaborador</th>
                <th className="px-4 py-3 font-medium">Data & Horas</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 text-right font-medium">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e3e3]">
              {activities.map((act) => {
                const st = ACTIVITY_STATUS_META[act.status] || ACTIVITY_STATUS_META.pendente;
                return (
                  <tr key={act.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="pl-5 pr-2 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(act.id)}
                        onChange={() => toggleOne(act.id)}
                        className="rounded border-gray-300 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3.5 max-w-[360px]">
                      <button
                        type="button"
                        onClick={() => setDetailItem(act)}
                        className="text-left font-medium text-[#171a20] hover:text-[#3e6ae1] transition-colors cursor-pointer"
                      >
                        {act.title}
                      </button>
                      {(act.category_name || act.project_code) && (
                        <p className="text-xs text-[#5c5e62] mt-0.5">
                          {[act.category_name, act.project_code].filter(Boolean).join(' • ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Avatar
                          src={act.collaborator_avatar_url}
                          name={act.collaborator_name}
                          color={act.collaborator_color}
                          sizeClass="w-6 h-6 text-[10px]"
                        />
                        <span className="text-sm text-[#171a20]">{act.collaborator_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5c5e62] whitespace-nowrap">
                      {formatDatePt(act.activity_date)} •{' '}
                      <strong className="text-[#171a20]">{Number(act.hours).toFixed(1)}h</strong>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        value={act.status}
                        onChange={(e) => onQuickStatusChange(act.id, e.target.value)}
                        className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${st.bg} ${st.text} ${st.border}`}
                      >
                        <option value="concluida">Concluída</option>
                        <option value="em_progresso">Em Progresso</option>
                        <option value="em_revisao">Em Revisão</option>
                        <option value="pendente">Pendente</option>
                        <option value="adiada">Adiada</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#171a20] bg-[#f4f4f4] hover:bg-[#e8e9ea] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteActivity(act)}
                          className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {activities.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5c5e62]">
                    Nenhuma actividade encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Detail Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.title || 'Detalhes'}
        subtitle={detailItem ? `${formatDatePt(detailItem.activity_date)} • ${Number(detailItem.hours).toFixed(1)}h` : ''}
        maxWidth="max-w-md"
      >
        {detailItem && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded bg-[#f7f7f7] text-xs">
              <div>
                <p className="text-[#5c5e62]">Colaborador</p>
                <p className="font-medium text-[#171a20]">{detailItem.collaborator_name}</p>
              </div>
              <div>
                <p className="text-[#5c5e62]">Categoria</p>
                <p className="font-medium text-[#171a20]">{detailItem.category_name || '—'}</p>
              </div>
              <div>
                <p className="text-[#5c5e62]">Estado</p>
                <p className="font-medium text-[#171a20]">
                  {ACTIVITY_STATUS_META[detailItem.status]?.label || detailItem.status}
                </p>
              </div>
              <div>
                <p className="text-[#5c5e62]">Prioridade</p>
                <p className="font-medium text-[#171a20]">
                  {PRIORITY_META[detailItem.priority]?.label || detailItem.priority}
                </p>
              </div>
            </div>

            {detailItem.deliverable && (
              <p className="text-xs text-[#171a20]">
                <strong>Resultado:</strong> {detailItem.deliverable}
              </p>
            )}
            {detailItem.description && (
              <p className="text-xs text-[#5c5e62] whitespace-pre-line">{detailItem.description}</p>
            )}
            {detailItem.notes && (
              <p className="text-xs text-[#5c5e62]">
                <strong>Notas:</strong> {detailItem.notes}
              </p>
            )}

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#e2e3e3]">
              <button
                type="button"
                onClick={() => {
                  const target = detailItem;
                  setDetailItem(null);
                  onDuplicateActivity(target);
                }}
                className="px-3.5 py-2 text-xs tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicar
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailItem;
                  setDetailItem(null);
                  onEditActivity(target);
                }}
                className="px-4 py-2 text-xs tesla-btn-primary cursor-pointer"
              >
                Editar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
