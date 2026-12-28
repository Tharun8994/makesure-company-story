import { NavLink } from 'react-router-dom';
import { Building2, FileSearch, FileJson } from 'lucide-react';

interface HeaderProps {
  isLoading: boolean;
}

export function Header({ isLoading }: HeaderProps) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-2 focus:rounded-md focus:bg-[#1D4ED8] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <div
        aria-hidden="true"
        className={`fixed top-0 inset-x-0 h-[3px] z-50 pointer-events-none transition-opacity duration-200 print:hidden ${
          isLoading ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="h-full w-1/3 bg-gradient-to-r from-[#1D4ED8] via-[#0284C7] to-[#D97706] animate-top-sweep" />
      </div>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-3">
          <NavLink to="/" className="flex items-center gap-2 text-left group shrink-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7] text-white grid place-items-center font-serif font-bold text-base sm:text-lg tracking-tight shadow-sm group-hover:scale-105 transition-transform">
              M
            </span>
            <span className="flex flex-col">
              <span className="font-serif font-bold text-[15px] sm:text-lg leading-tight text-[#0F172A]">
                MakeSure
              </span>
              <span className="hidden sm:block text-[11.5px] font-medium text-[#475569]">
                Corporate Filing Intelligence
              </span>
            </span>
          </NavLink>

          <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11.5px] sm:text-[13.5px] font-semibold transition-all border whitespace-nowrap ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] shadow-xs'
                    : 'text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`
              }
            >
              <Building2 className="hidden sm:block w-4 h-4" />
              <span>Home</span>
            </NavLink>

            <NavLink
              to="/dossier"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11.5px] sm:text-[13.5px] font-semibold transition-all border whitespace-nowrap ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] shadow-xs'
                    : 'text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`
              }
            >
              <FileSearch className="hidden sm:block w-4 h-4" />
              <span className="sm:hidden">Dossier</span>
              <span className="hidden sm:inline">Tarangini Story</span>
            </NavLink>

            <NavLink
              to="/analyze"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11.5px] sm:text-[13.5px] font-semibold transition-all border whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-sm'
                    : 'text-[#1D4ED8] bg-white border-[#BFDBFE] hover:bg-[#EFF6FF]'
                }`
              }
            >
              <FileJson className="hidden sm:block w-4 h-4" />
              <span className="sm:hidden">Analyze</span>
              <span className="hidden sm:inline">Analyze JSON</span>
            </NavLink>
          </nav>
        </div>
      </header>
    </>
  );
}
