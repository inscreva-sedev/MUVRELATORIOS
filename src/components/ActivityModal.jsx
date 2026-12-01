import React, { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function ActivityModal({
  open,
  onClose,
  onSave,
  initialData,
  collaborators = [],
  projects = [],
  categories = [],
  settings = {},
}) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState({
    title: '',
    description: '',
    collaborator_id: '',
    project_id: '',
    category_id: '',
    activity_date: todayIso(),
    hours: '4',
    status: 'concluida',
    priority: 'normal',
    location: 'Presencial',
    deliverable: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        collaborator_id: String(initialData.collaborator_id || collaborators[0]?.id || ''),
        project_id: initialData.project_id ? String(initialData.project_id) : '',
        category_id: initialData.category_id ? String(initialData.category_id) : '',
        activity_date: initialData.activity_date || todayIso(),
        hours: String(initialData.hours ?? 4),
        status: initialData.status || 'concluida',
        priority: initialData.priority || 'normal',
        location: initialData.location || 'Presencial',
        deliverable: initialData.deliverable || '',
        notes: initialData.notes || '',
      });
    } else {
      const defaultStatus = settings.require_approval === 'true' ? 'em_revisao' : 'concluida';
      setForm({
        title: '',
        description: '',
        collaborator_id: String(collaborators[0]?.id || ''),
        project_id: projects[0]?.id ? String(projects[0].id) : '',
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        activity_date: todayIso(),
        hours: settings.workday_hours ? String(Math.min(4, Number(settings.workday_hours))) : '4',
        status: defaultStatus,
        priority: 'normal',
        location: 'Presencial',
        deliverable: '',
        notes: '',
      });
    }
  }, [open, initialData, collaborators, projects, categories, settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (settings.allow_weekend_logs === 'false' && form.activity_date) {
      const day = new Date(`${form.activity_date}T12:00:00`).getDay();
      if (day === 0 || day === 6) {
        setError('As configurações actuais não permitem registos ao fim de semana.');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        collaborator_id: Number(form.collaborator_id),
        project_id: form.project_id ? Number(form.project_id) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        hours: Number(form.hours),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Erro ao guardar actividade.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Actividade' : 'Nova Actividade'}
      subtitle={
        isEditing
          ? `A actualizar registo #${initialData.id}`
          : 'Registe o trabalho realizado, horas dedicadas e entregáveis'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
            Título da Actividade *
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Inspecção de postos de carregamento Norte"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Colaborador *
            </label>
            <select
              required
              value={form.collaborator_id}
              onChange={(e) => setForm({ ...form, collaborator_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Seleccionar colaborador...</option>
              {collaborators.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Projecto</label>
            <select
              value={form.project_id}
              onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Sem projecto associado</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Categoria</label>
            <select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Sem categoria</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Data *</label>
            <input
              type="date"
              required
              value={form.activity_date}
              onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Horas *</label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="24"
              required
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Estado</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="tesla-input"
            >
              <option value="concluida">Concluída</option>
              <option value="em_progresso">Em Progresso</option>
              <option value="em_revisao">Em Revisão</option>
              <option value="pendente">Pendente</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Prioridade</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="tesla-input"
            >
              <option value="baixa">Baixa</option>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Modalidade</label>
            <select
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="tesla-input"
            >
              <option value="Presencial">Presencial</option>
              <option value="Remoto">Remoto</option>
              <option value="Híbrido">Híbrido</option>
              <option value="Campo">Campo</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
            Entregável / Resultado
          </label>
          <input
            type="text"
            placeholder="Ex: Relatório assinado, PR #142, Proposta REV-03"
            value={form.deliverable}
            onChange={(e) => setForm({ ...form, deliverable: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Descrição</label>
          <textarea
            rows={3}
            placeholder="Detalhe o contexto técnico ou operacional da actividade..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="tesla-input resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
            Notas / Observações
          </label>
          <input
            type="text"
            placeholder="Bloqueios, próximos passos ou observações internas"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#e2e3e3]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm tesla-btn-ghost cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm tesla-btn-primary cursor-pointer"
          >
            {saving ? 'A guardar...' : isEditing ? 'Guardar Alterações' : 'Registar Actividade'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
