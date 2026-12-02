import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import Navbar from './components/Navbar.jsx';
import DashboardView from './components/DashboardView.jsx';
import { ConfirmDialog, Modal } from './components/Modal.jsx';

const ActivitiesView = lazy(() => import('./components/ActivitiesView.jsx'));
const CollaboratorsView = lazy(() => import('./components/CollaboratorsView.jsx'));
const StudentsView = lazy(() => import('./components/StudentsView.jsx'));
const ReportsView = lazy(() => import('./components/ReportsView.jsx'));
const SettingsView = lazy(() => import('./components/SettingsView.jsx'));
const ActivityModal = lazy(() => import('./components/ActivityModal.jsx'));
const CollaboratorModal = lazy(() => import('./components/CollaboratorModal.jsx'));
const StudentModal = lazy(() => import('./components/StudentModal.jsx'));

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
    }, 2800);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setAllActivities(data.activities || []);
      setCollaborators(data.collaborators || []);
      setStudents(data.students || []);
      setDepartments(data.departments || []);
      setProjects(data.projects || []);
      setCategories(data.categories || []);
      setSettings(data.settings || {});
    } catch (err) {
      showToast(err.message || 'Erro ao carregar dados', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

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

  // Instant 0ms client-side dashboard calculation
  const dashboard = useMemo(() => {
    let periodActs = allActivities;
    if (dashboardMonth) {
      periodActs = allActivities.filter((a) => a.activity_date?.startsWith(dashboardMonth));
    } else if (period !== 'all') {
      const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      const cutoffIso = cutoff.toISOString().slice(0, 10);
      periodActs = allActivities.filter((a) => a.activity_date >= cutoffIso);
    }

    const totalActivities = periodActs.length;
    const totalHours = periodActs.reduce((s, a) => s + Number(a.hours || 0), 0);
    const completedCount = periodActs.filter((a) => a.status === 'concluida').length;
    const activeCollaborators = collaborators.filter((c) => c.status === 'ativo').length;

    const byCollaborator = collaborators
      .map((c) => {
        const cActs = periodActs.filter((a) => a.collaborator_id === c.id);
        const completed = cActs.filter((a) => a.status === 'concluida').length;
        return {
          id: c.id,
          name: c.name,
          role: c.role,
          phone: c.phone || '',
          avatar_color: c.avatar_color,
          avatar_url: c.avatar_url || '',
          weekly_target_hours: c.weekly_target_hours,
          department_name: c.department_name || null,
          activity_count: cActs.length,
          total_hours: cActs.reduce((s, a) => s + Number(a.hours || 0), 0),
          completed_count: completed,
          completion_rate: cActs.length > 0 ? Math.round((completed / cActs.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.total_hours - a.total_hours || a.name.localeCompare(b.name));

    return {
      period,
      totals: {
        total_activities: totalActivities,
        total_hours: totalHours,
        completed_count: completedCount,
        active_collaborators: activeCollaborators,
        completion_rate: totalActivities > 0 ? Math.round((completedCount / totalActivities) * 100) : 0,
      },
      by_collaborator: byCollaborator,
    };
  }, [allActivities, collaborators, period, dashboardMonth]);

  // Instant 0ms client-side activity filtering
  const activities = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return allActivities.filter((a) => {
      if (filters.collaborator_id && String(a.collaborator_id) !== String(filters.collaborator_id)) {
        return false;
      }
      if (filters.project_id && String(a.project_id || '') !== String(filters.project_id)) {
        return false;
      }
      if (filters.category_id && String(a.category_id || '') !== String(filters.category_id)) {
        return false;
      }
      if (filters.status && a.status !== filters.status) return false;
      if (filters.priority && a.priority !== filters.priority) return false;
      if (filters.month) {
        if (!a.activity_date?.startsWith(filters.month)) return false;
      } else {
        if (filters.date_from && a.activity_date < filters.date_from) return false;
        if (filters.date_to && a.activity_date > filters.date_to) return false;
      }
      if (q) {
        return (
          a.title.toLowerCase().includes(q) ||
          (a.description || '').toLowerCase().includes(q) ||
          (a.deliverable || '').toLowerCase().includes(q) ||
          (a.collaborator_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allActivities, filters]);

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
        setAllActivities((prev) => prev.filter((item) => item.id !== act.id));
        setConfirmState({ open: false });
        await api.deleteActivity(act.id);
        showToast('Actividade eliminada.');
        await refreshAll();
      },
    });
  };

  const handleQuickStatusChange = async (id, status) => {
    setAllActivities((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    await api.patchActivityStatus(id, status);
    showToast('Estado actualizado.');
    refreshAll();
  };

  const handleBulkStatusChange = async (ids, status) => {
    const idSet = new Set(ids);
    setAllActivities((prev) => prev.map((a) => (idSet.has(a.id) ? { ...a, status } : a)));
    await api.bulkUpdateActivityStatus(ids, status);
    showToast(`${ids.length} actividade(s) actualizada(s).`);
    refreshAll();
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
    setStudents((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              payment_status: paymentStatus,
              effective_status: paymentStatus,
              paid_amount:
                paymentStatus === 'pago' ? Number(s.monthly_fee || s.paid_amount || 0) : s.paid_amount,
            }
          : s
      )
    );
    await api.patchStudentPayment(id, paymentStatus);
    showToast('Pagamento actualizado.');
    refreshAll();
  };

  const handleDeleteStudent = (s) => {
    setConfirmState({
      open: true,
      title: 'Eliminar Estudante',
      message: `Pretende eliminar o registo de "${s.name}"?`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        setStudents((prev) => prev.filter((item) => item.id !== s.id));
        setConfirmState({ open: false });
        await api.deleteStudent(s.id);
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
      title: 'Repor Dados Iniciais',
      message:
        'Esta acção irá substituir os registos actuais pelos dados iniciais. Pretende continuar?',
      confirmLabel: 'Repor Agora',
      danger: true,
      onConfirm: async () => {
        await api.resetDemoData();
        setConfirmState({ open: false });
        setFilters(INITIAL_FILTERS);
        showToast('Dados iniciais repostos.');
        await refreshAll();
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

      {loading && allActivities.length === 0 && collaborators.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-24 text-sm text-[#5c5e62]">
          A carregar plataforma...
        </div>
      ) : (
        <main className="flex-1">
          <Suspense
            fallback={
              <div className="py-20 text-center text-xs text-[#5c5e62]">A abrir vista...</div>
            }
          >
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
                onRefresh={refreshAll}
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
                onRefresh={refreshAll}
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
          </Suspense>
        </main>
      )}

      {/* Lazy Modals */}
      <Suspense fallback={null}>
        {activityModal.open && (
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
        )}

        {collabModal.open && (
          <CollaboratorModal
            open={collabModal.open}
            onClose={() => setCollabModal({ open: false, data: null })}
            onSave={handleSaveCollaborator}
            initialData={collabModal.data}
            departments={departments}
            defaultWeeklyHours={settings.default_weekly_hours || '40'}
          />
        )}

        {studentModal.open && (
          <StudentModal
            open={studentModal.open}
            onClose={() => setStudentModal({ open: false, data: null })}
            onSave={handleSaveStudent}
            initialData={studentModal.data}
          />
        )}
      </Suspense>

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
            período, gráfico de desempenho por colaborador e actualização rápida de estados.
          </p>
          <p>
            <strong className="text-[#171a20]">Actividades:</strong> Crie, edite, filtre por mês ou
            colaborador, actualize estados e exporte para CSV.
          </p>
          <p>
            <strong className="text-[#171a20]">Colaboradores:</strong> Adicione membros, edite foto
            de perfil (Cloudinary) e acompanhe o desempenho individual.
          </p>
          <p>
            <strong className="text-[#171a20]">Estudantes:</strong> Controle mensalidades e
            identifique quem já pagou ou está em atraso.
          </p>
          <p>
            <strong className="text-[#171a20]">Relatórios & Configurações:</strong> Gere PDF/CSV e
            personalize departamentos, projectos e categorias.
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
