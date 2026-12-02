import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Mail, Phone, ArrowUpRight, BarChart3 } from 'lucide-react';
import { COLLABORATOR_STATUS_META, formatDatePt, getInitials } from '../constants.js';
import CollaboratorPerformanceChart from './CollaboratorPerformanceChart.jsx';
import { Modal } from './Modal.jsx';

export default function CollaboratorsView({
  collaborators = [],
  activities = [],
  departments = [],
  onNewCollaborator,
  onEditCollaborator,
  onDeleteCollaborator,
  onViewCollaboratorActivities,
}) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [perfCollab, setPerfCollab] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return collaborators.filter((c) => {
      if (deptFilter && String(c.department_id) !== deptFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      );
    });
  }, [collaborators, search, deptFilter, statusFilter]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-8 pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#171a20] tracking-tight">
            Colaboradores
          </h1>
          <p className="text-sm text-[#5c5e62] mt-0.5">
            {collaborators.length} membro(s) na organização
          </p>
        </div>

        <button
          type="button"
          onClick={onNewCollaborator}
          className="px-5 py-2.5 text-xs font-medium tesla-btn-primary inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Colaborador
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-lg border border-[#e2e3e3] bg-white grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5c5e62] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar nome, número, email ou função..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="tesla-input pl-9"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos os departamentos</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos os estados</option>
          <option value="ativo">Ativo</option>
          <option value="ferias">Férias</option>
          <option value="inativo">Inativo</option>
        </select>
      </div>

      {/* Grid of Collaborators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c) => {
          const st = COLLABORATOR_STATUS_META[c.status] || COLLABORATOR_STATUS_META.ativo;
          const totalHrs = Number(c.total_hours || 0);
          const targetHrs = Number(c.weekly_target_hours || 40);
          const pct = Math.min(100, Math.round((totalHrs / Math.max(1, targetHrs)) * 100));

          return (
            <div
              key={c.id}
              className="p-6 rounded-lg border border-[#e2e3e3] bg-white flex flex-col justify-between hover:border-[#c9cbcf] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-full text-white font-semibold text-base flex items-center justify-center shrink-0"
                      style={{ backgroundColor: c.avatar_color || '#3E6AE1' }}
                    >
                      {getInitials(c.name)}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-[#171a20]">{c.name}</h3>
                      <p className="text-xs text-[#5c5e62]">{c.role}</p>
                    </div>
                  </div>
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${st.color}`}>
                    {st.label}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#5c5e62]">
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{c.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Número:{' '}
                      <strong className="font-medium text-[#171a20]">
                        {c.phone || 'Não definido'}
                      </strong>
                    </span>
                  </p>
                  <p className="pt-1">
                    Departamento:{' '}
                    <span className="font-medium text-[#171a20]">
                      {c.department_name || 'Sem departamento'}
                    </span>
                  </p>
                </div>

                <div className="mt-5 p-3.5 rounded bg-[#f7f7f7] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5c5e62]">Horas acumuladas / Meta</span>
                    <span className="font-semibold text-[#171a20]">
                      {totalHrs.toFixed(1)}h / {targetHrs}h
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#e2e3e3] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: c.avatar_color || '#3E6AE1',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5c5e62]">
                    <span>{c.activity_count || 0} actividades</span>
                    <span>Última: {formatDatePt(c.last_activity_date)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#e2e3e3] flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onViewCollaboratorActivities(c.id)}
                    className="text-xs font-medium text-[#3e6ae1] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Ver actividades <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerfCollab(c)}
                    className="text-xs font-medium text-[#171a20] hover:text-[#3e6ae1] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> Desempenho
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditCollaborator(c)}
                    className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                    title="Editar Colaborador"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCollaborator(c)}
                    className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    title="Eliminar Colaborador"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full py-12 text-center text-sm text-[#5c5e62] border border-dashed border-[#e2e3e3] rounded-lg">
            Nenhum colaborador encontrado.
          </div>
        )}
      </div>

      {/* Team & Individual Performance Chart Section */}
      <CollaboratorPerformanceChart
        collaborators={collaborators}
        activities={activities}
        title="Gráfico de Desempenho da Equipa"
        subtitle="Seleccione qualquer colaborador para analisar evolução diária, horas e categorias"
      />

      {/* Individual Performance Modal */}
      <Modal
        open={Boolean(perfCollab)}
        onClose={() => setPerfCollab(null)}
        title={perfCollab ? `Desempenho — ${perfCollab.name}` : 'Desempenho'}
        subtitle={perfCollab ? `${perfCollab.role} • Nº ${perfCollab.phone || '—'}` : ''}
        maxWidth="max-w-4xl"
      >
        {perfCollab && (
          <CollaboratorPerformanceChart
            collaborators={collaborators}
            activities={activities}
            initialSelectedId={String(perfCollab.id)}
            title={`Desempenho Individual: ${perfCollab.name}`}
            subtitle="Análise detalhada de horas, taxa de conclusão e categorias"
          />
        )}
      </Modal>
    </div>
  );
}
