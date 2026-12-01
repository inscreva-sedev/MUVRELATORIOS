import React, { useState } from 'react';
import { HelpCircle, Settings, Plus, Menu, X, FileSpreadsheet } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Painel' },
  { id: 'activities', label: 'Actividades' },
  { id: 'collaborators', label: 'Colaboradores' },
  { id: 'reports', label: 'Relatórios' },
  { id: 'settings', label: 'Configurações' },
];

export default function Navbar({
  activeTab,
  onNavigate,
  companyName = 'MUV',
  onNewActivity,
  onOpenHelp,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 h-14 w-full bg-white/95 backdrop-blur-md border-b border-[#e2e3e3]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-8">
        {/* Left Wordmark — Tesla-style tracked uppercase logo */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
          title="Ir para o Painel"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            className="text-[#171a20] transition-transform duration-200 group-hover:scale-105"
          >
            <path
              d="M3 6.5C7.5 4.8 16.5 4.8 21 6.5L19.5 9.2C15.8 7.9 8.2 7.9 4.5 9.2L3 6.5Z"
              fill="currentColor"
            />
            <path d="M10.7 9.8H13.3L12 20L10.7 9.8Z" fill="currentColor" />
          </svg>
          <span className="text-[15px] font-semibold uppercase tracking-[0.38em] text-[#171a20]">
            {companyName || 'MUV'}
          </span>
        </button>

        {/* Center Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3.5 py-1.5 rounded text-[13.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#f4f4f4] text-[#171a20]'
                    : 'text-[#171a20]/80 hover:bg-[#f4f4f4] hover:text-[#171a20]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onNewActivity}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[13px] font-medium text-white tesla-btn-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Registar
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            title="Relatórios & Exportação"
            className="p-2 rounded-full text-[#171a20]/80 hover:bg-[#f4f4f4] hover:text-[#171a20] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            title="Ajuda & Atalhos"
            className="p-2 rounded-full text-[#171a20]/80 hover:bg-[#f4f4f4] hover:text-[#171a20] transition-colors cursor-pointer"
          >
            <HelpCircle className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title="Configurações"
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#f4f4f4] text-[#171a20]'
                : 'text-[#171a20]/80 hover:bg-[#f4f4f4] hover:text-[#171a20]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded text-[#171a20] hover:bg-[#f4f4f4] cursor-pointer"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-[#e2e3e3] px-4 py-3 space-y-1 shadow-lg">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded text-sm font-medium ${
                activeTab === item.id ? 'bg-[#f4f4f4] text-[#171a20]' : 'text-[#5c5e62]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNewActivity();
            }}
            className="w-full mt-2 py-2 text-sm tesla-btn-primary"
          >
            + Nova Actividade
          </button>
        </div>
      )}
    </header>
  );
}
