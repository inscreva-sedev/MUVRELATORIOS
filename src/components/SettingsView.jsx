import React, { useEffect, useState } from 'react';
import {
  Building2,
  FolderKanban,
  Tags,
  Sliders,
  Database,
  Plus,
  Pencil,
  Trash2,
  Download,
  RotateCcw,
  Check,
} from 'lucide-react';
import { Modal } from './Modal.jsx';
import { PROJECT_STATUS_META } from '../constants.js';

const SETTINGS_TABS = [
  { id: 'general', label: 'Geral & Identidade', icon: Sliders },
  { id: 'departments', label: 'Departamentos', icon: Building2 },
  { id: 'projects', label: 'Projectos', icon: FolderKanban },
  { id: 'categories', label: 'Categorias', icon: Tags },
  { id: 'system', label: 'Sistema & Backup', icon: Database },
];

const ACCENT_PRESETS = ['#3E6AE1', '#171A20', '#0D9488', '#2563EB', '#4F46E5', '#B45309'];

export default function SettingsView({
  settings = {},
  departments = [],
  projects = [],
  categories = [],
  onSaveSettings,
  onSaveDepartment,
  onDeleteDepartment,
  onSaveProject,
  onDeleteProject,
  onSaveCategory,
  onDeleteCategory,
  onExportBackupJson,
  onRequestResetDemo,
}) {
  const [tab, setTab] = useState('general');
  const [formSettings, setFormSettings] = useState(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  // Modals for lookup CRUD
  const [deptModal, setDeptModal] = useState({ open: false, data: null });
  const [projModal, setProjModal] = useState({ open: false, data: null });
  const [catModal, setCatModal] = useState({ open: false, data: null });

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    await onSaveSettings(formSettings);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 pb-28 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-[#171a20] tracking-tight">Configurações</h1>
        <p className="text-sm text-[#5c5e62] mt-1">
          Personalize a identidade da plataforma, regras operacionais, departamentos, projectos e
          categorias
        </p>
      </div>

      {/* Horizontal Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#e2e3e3] pb-3">
        {SETTINGS_TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#171a20] text-white'
                  : 'bg-[#f4f4f4] text-[#5c5e62] hover:text-[#171a20]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: GENERAL SETTINGS */}
      {tab === 'general' && (
        <form
          onSubmit={handleSaveGeneral}
          className="p-6 sm:p-8 rounded-lg border border-[#e2e3e3] bg-white space-y-6 max-w-4xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Nome da Organização (Wordmark)
              </label>
              <input
                type="text"
                value={formSettings.company_name || ''}
                onChange={(e) => setFormSettings({ ...formSettings, company_name: e.target.value })}
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Subtítulo do Portal
              </label>
              <input
                type="text"
                value={formSettings.portal_subtitle || ''}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, portal_subtitle: e.target.value })
                }
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Título Principal do Hero
              </label>
              <input
                type="text"
                value={formSettings.hero_title || ''}
                onChange={(e) => setFormSettings({ ...formSettings, hero_title: e.target.value })}
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Subtítulo do Hero
              </label>
              <input
                type="text"
                value={formSettings.hero_subtitle || ''}
                onChange={(e) => setFormSettings({ ...formSettings, hero_subtitle: e.target.value })}
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Meta Semanal Padrão (horas)
              </label>
              <input
                type="number"
                min="1"
                max="80"
                value={formSettings.default_weekly_hours || '40'}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, default_weekly_hours: e.target.value })
                }
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Jornada Diária Padrão (horas)
              </label>
              <input
                type="number"
                min="1"
                max="24"
                value={formSettings.workday_hours || '8'}
                onChange={(e) => setFormSettings({ ...formSettings, workday_hours: e.target.value })}
                className="tesla-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
                Período Padrão do Painel
              </label>
              <select
                value={formSettings.default_period || '30d'}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, default_period: e.target.value })
                }
                className="tesla-input"
              >
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="90d">Últimos 90 dias</option>
                <option value="all">Todo o histórico</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5c5e62] mb-2">
                Cor Primária dos Botões
              </label>
              <div className="flex items-center gap-2.5">
                {ACCENT_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormSettings({ ...formSettings, accent_color: c })}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      formSettings.accent_color === c
                        ? 'ring-2 ring-offset-2 ring-[#171a20] scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Rodapé dos Relatórios Impressos
            </label>
            <input
              type="text"
              value={formSettings.report_footer_note || ''}
              onChange={(e) =>
                setFormSettings({ ...formSettings, report_footer_note: e.target.value })
              }
              className="tesla-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="flex items-center justify-between p-4 rounded border border-[#e2e3e3] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#171a20]">Exigir Revisão Inicial</p>
                <p className="text-xs text-[#5c5e62]">
                  Novos registos entram como &ldquo;Em Revisão&rdquo; por defeito
                </p>
              </div>
              <input
                type="checkbox"
                checked={formSettings.require_approval === 'true'}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    require_approval: e.target.checked ? 'true' : 'false',
                  })
                }
                className="w-4 h-4 accent-[#3e6ae1]"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded border border-[#e2e3e3] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#171a20]">Permitir Fins de Semana</p>
                <p className="text-xs text-[#5c5e62]">
                  Autorizar submissão de actividades aos sábados e domingos
                </p>
              </div>
              <input
                type="checkbox"
                checked={formSettings.allow_weekend_logs !== 'false'}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    allow_weekend_logs: e.target.checked ? 'true' : 'false',
                  })
                }
                className="w-4 h-4 accent-[#3e6ae1]"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[#e2e3e3] flex items-center justify-between">
            <div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Check className="w-4 h-4" /> Configurações guardadas com sucesso.
                </span>
              )}
            </div>
            <button type="submit" className="px-6 py-2.5 text-sm tesla-btn-primary cursor-pointer">
              Guardar Configurações
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: DEPARTMENTS CRUD */}
      {tab === 'departments' && (
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e3e3] flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#171a20]">Departamentos</h2>
              <p className="text-xs text-[#5c5e62]">Organize os colaboradores por área funcional</p>
            </div>
            <button
              type="button"
              onClick={() => setDeptModal({ open: true, data: null })}
              className="px-4 py-2 text-xs tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Departamento
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
                <tr>
                  <th className="px-6 py-3">Código</th>
                  <th className="px-4 py-3">Departamento</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3">Colaboradores</th>
                  <th className="px-6 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-[#fafafa]">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold">{d.code}</td>
                    <td className="px-4 py-3.5 font-medium flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: d.color || '#3E6AE1' }}
                      />
                      {d.name}
                    </td>
                    <td className="px-4 py-3.5 text-[#5c5e62]">{d.manager_name || '—'}</td>
                    <td className="px-4 py-3.5">{d.collaborator_count || 0}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeptModal({ open: true, data: d })}
                        className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDepartment(d)}
                        className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROJECTS CRUD */}
      {tab === 'projects' && (
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e3e3] flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#171a20]">Projectos</h2>
              <p className="text-xs text-[#5c5e62]">Controle orçamento de horas e clientes</p>
            </div>
            <button
              type="button"
              onClick={() => setProjModal({ open: true, data: null })}
              className="px-4 py-2 text-xs tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Projecto
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
                <tr>
                  <th className="px-6 py-3">Código</th>
                  <th className="px-4 py-3">Nome do Projecto</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Horas / Orçamento</th>
                  <th className="px-6 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {projects.map((p) => {
                  const st = PROJECT_STATUS_META[p.status] || PROJECT_STATUS_META.ativo;
                  return (
                    <tr key={p.id} className="hover:bg-[#fafafa]">
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold">{p.code}</td>
                      <td className="px-4 py-3.5 font-medium">{p.name}</td>
                      <td className="px-4 py-3.5 text-[#5c5e62]">{p.client || '—'}</td>
                      <td className="px-4 py-3.5">
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${st.color}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="font-semibold">{Number(p.logged_hours || 0).toFixed(1)}h</span>{' '}
                        <span className="text-[#5c5e62]">/ {p.budget_hours}h</span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setProjModal({ open: true, data: p })}
                          className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(p)}
                          className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CATEGORIES CRUD */}
      {tab === 'categories' && (
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e3e3] flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#171a20]">Categorias de Actividade</h2>
              <p className="text-xs text-[#5c5e62]">Classificação de trabalho e facturação</p>
            </div>
            <button
              type="button"
              onClick={() => setCatModal({ open: true, data: null })}
              className="px-4 py-2 text-xs tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Categoria
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
                <tr>
                  <th className="px-6 py-3">Nome</th>
                  <th className="px-4 py-3">Facturável</th>
                  <th className="px-4 py-3">Actividades</th>
                  <th className="px-6 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#fafafa]">
                    <td className="px-6 py-3.5 font-medium flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color || '#171A20' }}
                      />
                      {cat.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {cat.billable_default ? 'Sim' : 'Interno'}
                    </td>
                    <td className="px-4 py-3.5">{cat.activity_count || 0}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setCatModal({ open: true, data: cat })}
                        className="p-1.5 rounded text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat)}
                        className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: SYSTEM & BACKUP */}
      {tab === 'system' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          <div className="p-6 rounded-lg border border-[#e2e3e3] bg-white flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#171a20]">Cópia de Segurança (JSON)</h3>
              <p className="text-xs text-[#5c5e62] mt-1">
                Descarregue todos os colaboradores, actividades, projectos, departamentos e
                configurações num ficheiro JSON estruturado.
              </p>
            </div>
            <button
              type="button"
              onClick={onExportBackupJson}
              className="px-4 py-2.5 text-xs tesla-btn-primary inline-flex items-center gap-2 self-start cursor-pointer"
            >
              <Download className="w-4 h-4" /> Descarregar Backup JSON
            </button>
          </div>

          <div className="p-6 rounded-lg border border-[#e2e3e3] bg-white flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#171a20]">
                Repor Dados Iniciais
              </h3>
              <p className="text-xs text-[#5c5e62] mt-1">
                Restaura a base de dados MongoDB para a configuração inicial (mantendo apenas Afonso
                Domingos e as categorias base).
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestResetDemo}
              className="px-4 py-2.5 text-xs rounded font-medium bg-red-50 text-red-700 hover:bg-red-100 inline-flex items-center gap-2 self-start cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Repor Base de Dados
            </button>
          </div>
        </div>
      )}

      {/* Department Modal */}
      <DepartmentFormModal
        open={deptModal.open}
        data={deptModal.data}
        onClose={() => setDeptModal({ open: false, data: null })}
        onSave={onSaveDepartment}
      />

      {/* Project Modal */}
      <ProjectFormModal
        open={projModal.open}
        data={projModal.data}
        onClose={() => setProjModal({ open: false, data: null })}
        onSave={onSaveProject}
      />

      {/* Category Modal */}
      <CategoryFormModal
        open={catModal.open}
        data={catModal.data}
        onClose={() => setCatModal({ open: false, data: null })}
        onSave={onSaveCategory}
      />
    </div>
  );
}

function DepartmentFormModal({ open, data, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', code: '', manager_name: '', color: '#3E6AE1' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      name: data?.name || '',
      code: data?.code || '',
      manager_name: data?.manager_name || '',
      color: data?.color || '#3E6AE1',
    });
  }, [open, data]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await onSave(data?.id, form);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={data ? 'Editar Departamento' : 'Novo Departamento'}
      maxWidth="max-w-md"
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1">Nome *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="tesla-input"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Código *</label>
            <input
              required
              placeholder="EX: OPS"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="tesla-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Cor</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="h-10 w-full rounded bg-[#f4f4f4] p-1 cursor-pointer"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1">Responsável</label>
          <input
            value={form.manager_name}
            onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
            className="tesla-input"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs tesla-btn-ghost cursor-pointer">
            Cancelar
          </button>
          <button type="submit" className="px-5 py-2 text-xs tesla-btn-primary cursor-pointer">
            Guardar
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectFormModal({ open, data, onClose, onSave }) {
  const [form, setForm] = useState({
    code: '',
    name: '',
    client: '',
    status: 'ativo',
    budget_hours: '160',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      code: data?.code || '',
      name: data?.name || '',
      client: data?.client || '',
      status: data?.status || 'ativo',
      budget_hours: String(data?.budget_hours ?? 160),
    });
  }, [open, data]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await onSave(data?.id, { ...form, budget_hours: Number(form.budget_hours) || 160 });
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={data ? 'Editar Projecto' : 'Novo Projecto'}
      maxWidth="max-w-md"
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Código *</label>
            <input
              required
              placeholder="MUV-01"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="tesla-input"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Nome *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1">Cliente / Área</label>
          <input
            value={form.client}
            onChange={(e) => setForm({ ...form, client: e.target.value })}
            className="tesla-input"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Estado</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="tesla-input"
            >
              <option value="ativo">Ativo</option>
              <option value="planeado">Planeado</option>
              <option value="pausado">Pausado</option>
              <option value="concluido">Concluído</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Orçamento (h)</label>
            <input
              type="number"
              min="1"
              value={form.budget_hours}
              onChange={(e) => setForm({ ...form, budget_hours: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs tesla-btn-ghost cursor-pointer">
            Cancelar
          </button>
          <button type="submit" className="px-5 py-2 text-xs tesla-btn-primary cursor-pointer">
            Guardar
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CategoryFormModal({ open, data, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', color: '#171A20', billable_default: true });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      name: data?.name || '',
      color: data?.color || '#171A20',
      billable_default: data ? Boolean(data.billable_default) : true,
    });
  }, [open, data]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await onSave(data?.id, form);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={data ? 'Editar Categoria' : 'Nova Categoria'}
      maxWidth="max-w-md"
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1">Nome *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="tesla-input"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1">Cor</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="h-10 w-full rounded bg-[#f4f4f4] p-1 cursor-pointer"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#171a20] pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={form.billable_default}
              onChange={(e) => setForm({ ...form, billable_default: e.target.checked })}
              className="w-4 h-4 accent-[#3e6ae1]"
            />
            Categoria facturável
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs tesla-btn-ghost cursor-pointer">
            Cancelar
          </button>
          <button type="submit" className="px-5 py-2 text-xs tesla-btn-primary cursor-pointer">
            Guardar
          </button>
        </div>
      </form>
    </Modal>
  );
}
