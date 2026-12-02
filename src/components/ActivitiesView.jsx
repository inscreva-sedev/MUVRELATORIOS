import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Copy,
  Eye,
  LayoutGrid,
  List,
  RotateCcw,
  RefreshCw,
  Clock,
  MapPin,
} from 'lucide-react';
import {
  ACTIVITY_STATUS_META,
  PRIORITY_META,
  downloadCsv,
  formatDatePt,
  getInitials,
} from '../constants.js';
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
  const [viewMode, setViewMode] = useState('table');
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
    const headers = [
      'ID',
      'Data',
      'Título',
      'Colaborador',
      'Departamento',
      'Projecto',
      'Categoria',
      'Horas',
      'Estado',
      'Prioridade',
      'Modalidade',
      'Entregável',
      'Descrição',
    ];
    const rows = activities.map((a) => [
      a.id,
      a.activity_date,
      a.title,
      a.collaborator_name,
      a.department_name || '',
      a.project_name || '',
      a.category_name || '',
      a.hours,
      ACTIVITY_STATUS_META[a.status]?.label || a.status,
      PRIORITY_META[a.priority]?.label || a.priority,
      a.location || '',
      a.deliverable || '',
      a.description || '',
    ]);
    downloadCsv(`muv-actividades-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 pb-28 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-[#171a20] tracking-tight">Actividades</h1>
          <p className="text-sm text-[#5c5e62] mt-1">
            {activities.length} registo(s) encontrado(s) • Total de{' '}
            <span className="font-semibold text-[#171a20]">{totalHoursFiltered.toFixed(1)}h</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 bg-[#f4f4f4] rounded">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded cursor-pointer ${
                viewMode === 'table' ? 'bg-white shadow-xs text-[#171a20]' : 'text-[#5c5e62]'
              }`}
              title="Vista de Tabela"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded cursor-pointer ${
                viewMode === 'cards' ? 'bg-white shadow-xs text-[#171a20]' : 'text-[#5c5e62]'
              }`}
              title="Vista de Cartões"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
              title="Actualizar lista de actividades"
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

      {/* Filters Toolbar */}
      <div className="p-4 rounded-lg border border-[#e2e3e3] bg-white space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#5c5e62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar título, entregável, colaborador..."
              value={filters.q}
              onChange={(e) => onChangeFilters({ ...filters, q: e.target.value })}
              className="tesla-input pl-9"
            />
          </div>

          <select
            value={filters.collaborator_id}
            onChange={(e) => onChangeFilters({ ...filters, collaborator_id: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todos os colaboradores</option>
            {collaborators.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={filters.project_id}
            onChange={(e) => onChangeFilters({ ...filters, project_id: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todos os projectos</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={filters.category_id}
            onChange={(e) => onChangeFilters({ ...filters, category_id: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => onChangeFilters({ ...filters, status: e.target.value })}
            className="tesla-input"
          >
            <option value="">Todos os estados</option>
            <option value="concluida">Concluída</option>
            <option value="em_progresso">Em Progresso</option>
            <option value="em_revisao">Em Revisão</option>
            <option value="pendente">Pendente</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-[#5c5e62]">
              <span className="font-medium text-[#171a20]">Mês:</span>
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
                className="tesla-input !w-auto"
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
                className="px-2.5 py-2 rounded text-[11px] font-medium tesla-btn-ghost cursor-pointer"
              >
                Este mês
              </button>
            </div>

            <select
              value={filters.priority}
              onChange={(e) => onChangeFilters({ ...filters, priority: e.target.value })}
              className="tesla-input !w-auto min-w-[150px]"
            >
              <option value="">Todas prioridades</option>
              <option value="baixa">Baixa</option>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica</option>
            </select>

            <div className="flex items-center gap-2 text-xs text-[#5c5e62]">
              <span>De</span>
              <input
                type="date"
                value={filters.date_from}
                onChange={(e) =>
                  onChangeFilters({ ...filters, date_from: e.target.value, month: '' })
                }
                className="tesla-input !w-auto"
              />
              <span>a</span>
              <input
                type="date"
                value={filters.date_to}
                onChange={(e) =>
                  onChangeFilters({ ...filters, date_to: e.target.value, month: '' })
                }
                className="tesla-input !w-auto"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="px-3 py-1.5 text-xs text-[#5c5e62] hover:text-[#171a20] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpar filtros
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3 px-4 rounded-lg bg-[#171a20] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
          <span className="text-xs font-medium">
            {selectedIds.length} actividade(s) seleccionada(s)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-white/70 mr-1">Alterar estado:</span>
            {Object.entries(ACTIVITY_STATUS_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleBulk(key)}
                className="px-3 py-1 rounded text-xs font-medium bg-white/15 hover:bg-white/25 transition cursor-pointer"
              >
                {meta.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="ml-2 text-xs text-white/70 hover:text-white underline cursor-pointer"
            >
              Desmarcar
            </button>
          </div>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' ? (
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
                <tr>
                  <th className="pl-5 pr-2 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="rounded border-gray-300 cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3 font-medium">Actividade & Entregável</th>
                  <th className="px-4 py-3 font-medium">Colaborador</th>
                  <th className="px-4 py-3 font-medium">Projecto / Categoria</th>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Horas</th>
                  <th className="px-4 py-3 font-medium">Prioridade</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-5 py-3 text-right font-medium">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {activities.map((act) => {
                  const st = ACTIVITY_STATUS_META[act.status] || ACTIVITY_STATUS_META.pendente;
                  const pr = PRIORITY_META[act.priority] || PRIORITY_META.normal;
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
                      <td className="px-4 py-3.5 max-w-[300px]">
                        <button
                          type="button"
                          onClick={() => setDetailItem(act)}
                          className="text-left font-medium text-[#171a20] hover:text-[#3e6ae1] transition-colors cursor-pointer"
                        >
                          {act.title}
                        </button>
                        {act.deliverable && (
                          <p className="text-xs text-[#5c5e62] truncate mt-0.5">{act.deliverable}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-7 h-7 rounded-full text-[11px] font-semibold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: act.collaborator_color || '#3E6AE1' }}
                          >
                            {getInitials(act.collaborator_name)}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-[#171a20]">
                              {act.collaborator_name}
                            </p>
                            <p className="text-[11px] text-[#5c5e62]">{act.location}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-medium text-[#171a20]">
                          {act.project_code ? `${act.project_code} — ${act.project_name}` : '—'}
                        </p>
                        {act.category_name && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#5c5e62] mt-0.5">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: act.category_color || '#171A20' }}
                            />
                            {act.category_name}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5c5e62] whitespace-nowrap">
                        {formatDatePt(act.activity_date)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#171a20] whitespace-nowrap">
                        {Number(act.hours).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full ${pr.color}`}
                        >
                          {pr.label}
                        </span>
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
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailItem(act)}
                            className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                            title="Ver Detalhes"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditActivity(act)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#171a20] bg-[#f4f4f4] hover:bg-[#e8e9ea] cursor-pointer"
                            title="Editar e actualizar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateActivity(act)}
                            className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                            title="Duplicar"
                          >
                            <Copy className="w-4 h-4" />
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
                    <td colSpan={9} className="py-12 text-center text-sm text-[#5c5e62]">
                      Nenhuma actividade corresponde aos filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activities.map((act) => {
            const st = ACTIVITY_STATUS_META[act.status] || ACTIVITY_STATUS_META.pendente;
            const pr = PRIORITY_META[act.priority] || PRIORITY_META.normal;
            return (
              <div
                key={act.id}
                className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex flex-col justify-between hover:border-[#c9cbcf] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${st.bg} ${st.text} ${st.border}`}
                    >
                      {st.label}
                    </span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${pr.color}`}>
                      {pr.label}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-[#171a20]">{act.title}</h3>
                  {act.description && (
                    <p className="mt-1.5 text-xs text-[#5c5e62] line-clamp-2">{act.description}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#5c5e62]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {Number(act.hours).toFixed(1)}h
                    </span>
                    <span>• {formatDatePt(act.activity_date)}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {act.location}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#e2e3e3] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-6 h-6 rounded-full text-[10px] font-semibold text-white flex items-center justify-center"
                      style={{ backgroundColor: act.collaborator_color || '#3E6AE1' }}
                    >
                      {getInitials(act.collaborator_name)}
                    </span>
                    <span className="text-xs font-medium text-[#171a20]">
                      {act.collaborator_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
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
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Activity Detail Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.title || 'Detalhe da Actividade'}
        subtitle={
          detailItem
            ? `Registo #${detailItem.id} • ${formatDatePt(detailItem.activity_date)}`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {detailItem && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 p-4 rounded bg-[#f7f7f7]">
              <div>
                <p className="text-xs text-[#5c5e62]">Colaborador</p>
                <p className="font-medium text-[#171a20]">{detailItem.collaborator_name}</p>
              </div>
              <div>
                <p className="text-xs text-[#5c5e62]">Duração</p>
                <p className="font-medium text-[#171a20]">{Number(detailItem.hours).toFixed(2)}h</p>
              </div>
              <div>
                <p className="text-xs text-[#5c5e62]">Projecto</p>
                <p className="font-medium text-[#171a20]">
                  {detailItem.project_name || 'Sem projecto'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5c5e62]">Categoria</p>
                <p className="font-medium text-[#171a20]">
                  {detailItem.category_name || 'Sem categoria'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5c5e62]">Estado</p>
                <p className="font-medium text-[#171a20]">
                  {ACTIVITY_STATUS_META[detailItem.status]?.label || detailItem.status}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5c5e62]">Modalidade</p>
                <p className="font-medium text-[#171a20]">{detailItem.location}</p>
              </div>
            </div>

            {detailItem.deliverable && (
              <div>
                <p className="text-xs font-medium text-[#5c5e62] uppercase tracking-wider">
                  Entregável
                </p>
                <p className="mt-1 text-[#171a20]">{detailItem.deliverable}</p>
              </div>
            )}

            {detailItem.description && (
              <div>
                <p className="text-xs font-medium text-[#5c5e62] uppercase tracking-wider">
                  Descrição
                </p>
                <p className="mt-1 text-[#171a20] whitespace-pre-line">{detailItem.description}</p>
              </div>
            )}

            {detailItem.notes && (
              <div>
                <p className="text-xs font-medium text-[#5c5e62] uppercase tracking-wider">Notas</p>
                <p className="mt-1 text-[#5c5e62]">{detailItem.notes}</p>
              </div>
            )}

            <div className="pt-4 flex items-center justify-end gap-2 border-t border-[#e2e3e3]">
              <button
                type="button"
                onClick={() => {
                  const target = detailItem;
                  setDetailItem(null);
                  onEditActivity(target);
                }}
                className="px-4 py-2 text-xs tesla-btn-primary cursor-pointer"
              >
                Editar Registo
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
