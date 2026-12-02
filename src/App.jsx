import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Navbar from './components/Navbar.jsx';
import DashboardView from './components/DashboardView.jsx';
import ActivitiesView from './components/ActivitiesView.jsx';
import CollaboratorsView from './components/CollaboratorsView.jsx';
import ReportsView from './components/ReportsView.jsx';
import SettingsView from './components/SettingsView.jsx';
import ActivityModal from './components/ActivityModal.jsx';
import CollaboratorModal from './components/CollaboratorModal.jsx';
import StudentsView from './components/StudentsView.jsx';
import StudentModal from './components/StudentModal.jsx';
import { ConfirmDialog, Modal } from './components/Modal.jsx';

const INITIAL_FILTERS = {
  q: '',
  month: '',
  collaborator_id: '',
  project_id: '',
  category_id: '',
  status: '',
  priority: '',
  date_from: '',
  date_to: '',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [period, setPeriod] = useState('30d');
  const [dashboardMonth, setDashboardMonth] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [dashboard, setDashboard] = useState(null);
  const [activities, setActivities] = useState([]);
  const [allActivities, setAllActivities] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals
  const [activityModal, setActivityModal] = useState({ open: false, data: null });
  const [collabModal, setCollabModal] = useState({ open: false, data: null });
  const [studentModal, setStudentModal] = useState({ open: false, data: null });
  const [confirmState, setConfirmState] = useState({ open: false });
  const [helpOpen, setHelpOpen] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(
    async (customPeriod = period, customFilters = filters, customDashMonth = dashboardMonth) => {
      try {
        const [dashRes, actRes, allActRes, colRes, stuRes, deptRes, projRes, catRes, setRes] =
          await Promise.all([
            api.getDashboard(customPeriod, customDashMonth),
            api.getActivities(customFilters),
            api.getActivities({}),
            api.getCollaborators(),
            api.getStudents(),
            api.getDepartments(),
            api.getProjects(),
            api.getCategories(),
            api.getSettings(),
          ]);
        setDashboard(dashRes);
        setActivities(actRes);
        setAllActivities(allActRes);
        setCollaborators(colRes);
        setStudents(stuRes);
        setDepartments(deptRes);
        setProjects(projRes);
        setCategories(catRes);
        setSettings(setRes);
      } catch (err) {
        showToast(err.message || 'Erro ao carregar dados', 'error');
      } finally {
        setLoading(false);
      }
    },
    [period, dashboardMonth, filters, showToast]
  );

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (settings.accent_color) {
      document.documentElement.style.setProperty('--muv-accent', settings.accent_color);
    }
    if (settings.company_name) {
      document.title = `${settings.company_name} — ${settings.portal_subtitle || 'Relatório de Actividades'}`;
    }
  }, [settings]);

  // Activity CRUD handlers
  const handleSaveActivity = async (payload) => {
    if (activityModal.data?.id) {
      await api.updateActivity(activityModal.data.id, payload);
      showToast('Actividade actualizada com sucesso.');
    } else {
      await api.createActivity(payload);
      showToast('Actividade registada com sucesso.');
    }
    await refreshAll();
  };

  const handleDuplicateActivity = (act) => {
    const { id: _ignored, created_at: _c, updated_at: _u, ...clone } = act;
    setActivityModal({
      open: true,
      data: {
        ...clone,
        title: `${act.title} (Cópia)`,
        activity_date: new Date().toISOString().slice(0, 10),
      },
    });
  };

  const handleDeleteActivity = (act) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Actividade',
      message: `Tem a certeza de que pretende eliminar "${act.title}"? Esta acção não pode ser revertida.`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        await api.deleteActivity(act.id);
        setConfirmState({ open: false });
        showToast('Actividade eliminada.');
        await refreshAll();
      },
    });
  };

  const handleQuickStatusChange = async (id, status) => {
    await api.patchActivityStatus(id, status);
    showToast('Estado actualizado.');
    await refreshAll();
  };

  const handleBulkStatusChange = async (ids, status) => {
    await api.bulkUpdateActivityStatus(ids, status);
    showToast(`${ids.length} actividade(s) actualizada(s).`);
    await refreshAll();
  };

  // Collaborator CRUD handlers
  const handleSaveCollaborator = async (payload) => {
    if (collabModal.data?.id) {
      await api.updateCollaborator(collabModal.data.id, payload);
      showToast('Colaborador actualizado.');
    } else {
      await api.createCollaborator(payload);
      showToast('Colaborador adicionado.');
    }
    await refreshAll();
  };

  const handleDeleteCollaborator = (c) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Colaborador',
      message: `Eliminar "${c.name}" irá remover também todas as actividades associadas a este colaborador. Continuar?`,
      confirmLabel: 'Eliminar Colaborador',
      danger: true,
      onConfirm: async () => {
        await api.deleteCollaborator(c.id);
        setConfirmState({ open: false });
        showToast('Colaborador eliminado.');
        await refreshAll();
      },
    });
  };

  // Student CRUD handlers
  const handleSaveStudent = async (payload) => {
    if (studentModal.data?.id) {
      await api.updateStudent(studentModal.data.id, payload);
      showToast('Estudante actualizado.');
    } else {
      await api.createStudent(payload);
      showToast('Estudante adicionado.');
    }
    await refreshAll();
  };

  const handleQuickStudentPayment = async (id, paymentStatus) => {
    await api.patchStudentPayment(id, paymentStatus);
    showToast('Pagamento actualizado.');
    await refreshAll();
  };

  const handleDeleteStudent = (s) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Estudante',
      message: `Pretende eliminar o registo de "${s.name}"?`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        await api.deleteStudent(s.id);
        setConfirmState({ open: false });
        showToast('Estudante eliminado.');
        await refreshAll();
      },
    });
  };

  // Settings & Lookup CRUD
  const handleSaveSettings = async (newSettings) => {
    const updated = await api.updateSettings(newSettings);
    setSettings(updated);
    showToast('Configurações guardadas.');
  };

  const handleSaveDepartment = async (id, payload) => {
    if (id) await api.updateDepartment(id, payload);
    else await api.createDepartment(payload);
    showToast(id ? 'Departamento actualizado.' : 'Departamento criado.');
    await refreshAll();
  };

  const handleDeleteDepartment = (d) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Departamento',
      message: `Pretende eliminar o departamento "${d.name}"? Os colaboradores associados ficarão sem departamento.`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        await api.deleteDepartment(d.id);
        setConfirmState({ open: false });
        showToast('Departamento eliminado.');
        await refreshAll();
      },
    });
  };

  const handleSaveProject = async (id, payload) => {
    if (id) await api.updateProject(id, payload);
    else await api.createProject(payload);
    showToast(id ? 'Projecto actualizado.' : 'Projecto criado.');
    await refreshAll();
  };

  const handleDeleteProject = (p) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Projecto',
      message: `Pretende eliminar o projecto "${p.name}"?`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        await api.deleteProject(p.id);
        setConfirmState({ open: false });
        showToast('Projecto eliminado.');
        await refreshAll();
      },
    });
  };

  const handleSaveCategory = async (id, payload) => {
    if (id) await api.updateCategory(id, payload);
    else await api.createCategory(payload);
    showToast(id ? 'Categoria actualizada.' : 'Categoria criada.');
    await refreshAll();
  };

  const handleDeleteCategory = (cat) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Categoria',
      message: `Pretende eliminar a categoria "${cat.name}"?`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        await api.deleteCategory(cat.id);
        setConfirmState({ open: false });
        showToast('Categoria eliminada.');
        await refreshAll();
      },
    });
  };

  const handleExportBackupJson = async () => {
    const data = await api.exportBackupJson();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muv-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup JSON descarregado.');
  };

  const handleRequestResetDemo = () => {
    setConfirmState({
      open: true,
      title: 'Repor Dados de Demonstração',
      message:
        'Esta acção irá substituir todos os registos actuais pelos dados de exemplo iniciais. Pretende continuar?',
      confirmLabel: 'Repor Agora',
      danger: true,
      onConfirm: async () => {
        await api.resetDemoData();
        setConfirmState({ open: false });
        setFilters(INITIAL_FILTERS);
        showToast('Dados de demonstração repostos.');
        await refreshAll('30d', INITIAL_FILTERS);
      },
    });
  };

  return (
    <div className="min-h-screen bg-white text-[#171a20] flex flex-col">
      <Navbar
        activeTab={activeTab}
        onNavigate={setActiveTab}
        companyName={settings.company_name || 'MUV'}
        onNewActivity={() => setActivityModal({ open: true, data: null })}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {loading && !dashboard ? (
        <div className="flex-1 flex items-center justify-center py-24 text-sm text-[#5c5e62]">
          A carregar plataforma...
        </div>
      ) : (
        <main className="flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView
              dashboard={dashboard}
              recentActivities={allActivities}
              settings={settings}
              period={period}
              month={dashboardMonth}
              onChangePeriod={(p) => {
                setDashboardMonth('');
                setPeriod(p);
              }}
              onChangeMonth={setDashboardMonth}
              onRefresh={() => refreshAll()}
              onNewActivity={() => setActivityModal({ open: true, data: null })}
              onEditActivity={(act) => setActivityModal({ open: true, data: act })}
              onQuickStatusChange={handleQuickStatusChange}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'activities' && (
            <ActivitiesView
              activities={activities}
              collaborators={collaborators}
              projects={projects}
              categories={categories}
              filters={filters}
              onChangeFilters={setFilters}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onRefresh={() => refreshAll()}
              onNewActivity={() => setActivityModal({ open: true, data: null })}
              onEditActivity={(act) => setActivityModal({ open: true, data: act })}
              onDuplicateActivity={handleDuplicateActivity}
              onDeleteActivity={handleDeleteActivity}
              onQuickStatusChange={handleQuickStatusChange}
              onBulkStatusChange={handleBulkStatusChange}
            />
          )}

          {activeTab === 'collaborators' && (
            <CollaboratorsView
              collaborators={collaborators}
              activities={allActivities}
              departments={departments}
              onNewCollaborator={() => setCollabModal({ open: true, data: null })}
              onEditCollaborator={(c) => setCollabModal({ open: true, data: c })}
              onDeleteCollaborator={handleDeleteCollaborator}
              onViewCollaboratorActivities={(collabId) => {
                setFilters({ ...INITIAL_FILTERS, collaborator_id: String(collabId) });
                setActiveTab('activities');
              }}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              students={students}
              onNewStudent={() => setStudentModal({ open: true, data: null })}
              onEditStudent={(s) => setStudentModal({ open: true, data: s })}
              onDeleteStudent={handleDeleteStudent}
              onQuickPaymentChange={handleQuickStudentPayment}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              activities={allActivities}
              collaborators={collaborators}
              departments={departments}
              projects={projects}
              settings={settings}
              onExportBackupJson={handleExportBackupJson}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              departments={departments}
              projects={projects}
              categories={categories}
              onSaveSettings={handleSaveSettings}
              onSaveDepartment={handleSaveDepartment}
              onDeleteDepartment={handleDeleteDepartment}
              onSaveProject={handleSaveProject}
              onDeleteProject={handleDeleteProject}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onExportBackupJson={handleExportBackupJson}
              onRequestResetDemo={handleRequestResetDemo}
            />
          )}
        </main>
      )}

      {/* Modals */}
      <ActivityModal
        open={activityModal.open}
        onClose={() => setActivityModal({ open: false, data: null })}
        onSave={handleSaveActivity}
        initialData={activityModal.data}
        collaborators={collaborators}
        projects={projects}
        categories={categories}
        settings={settings}
      />

      <CollaboratorModal
        open={collabModal.open}
        onClose={() => setCollabModal({ open: false, data: null })}
        onSave={handleSaveCollaborator}
        initialData={collabModal.data}
        departments={departments}
        defaultWeeklyHours={settings.default_weekly_hours || '40'}
      />

      <StudentModal
        open={studentModal.open}
        onClose={() => setStudentModal({ open: false, data: null })}
        onSave={handleSaveStudent}
        initialData={studentModal.data}
      />

      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState({ open: false })}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
      />

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Guia Rápido da Plataforma"
        subtitle="Sistema completo de Relatório de Actividades para Colaboradores"
        maxWidth="max-w-lg"
      >
        <div className="space-y-3 text-xs text-[#5c5e62] leading-relaxed">
          <p>
            <strong className="text-[#171a20]">Painel:</strong> Visão executiva com indicadores do
            período, horas por colaborador vs meta semanal e actualização rápida de estados.
          </p>
          <p>
            <strong className="text-[#171a20]">Actividades (CRUD Completo):</strong> Crie, edite,
            duplique, filtre por colaborador/projecto/data, actualize em massa e exporte para CSV.
          </p>
          <p>
            <strong className="text-[#171a20]">Colaboradores (CRUD Completo):</strong> Adicione novos
            membros, defina metas semanais, departamentos e consulte as actividades individuais.
          </p>
          <p>
            <strong className="text-[#171a20]">Relatórios:</strong> Gere relatórios formatados para
            impressão / PDF e exporte em CSV ou JSON.
          </p>
          <p>
            <strong className="text-[#171a20]">Configurações:</strong> Personalize o nome da empresa,
            títulos do hero, cor principal, regras de fim de semana e faça CRUD completo de
            Departamentos, Projectos e Categorias.
          </p>
        </div>
      </Modal>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print fixed top-16 right-6 z-50 px-4 py-2.5 rounded-md shadow-lg text-xs font-medium text-white transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#171a20]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
