
import React from 'react';
import { User } from 'firebase/auth';

interface HeaderProps {
  user?: User | null;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  return (
    <header className="py-6 px-8 flex justify-between items-center border-b border-white/10 bg-slate-900/50 sticky top-0 z-50 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>
          </svg>
        </div>
        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          VoxAudit AI
        </h1>
      </div>
      <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
        <a href="#" className="hover:text-white transition-colors">Forensics</a>
        <a href="#" className="hover:text-white transition-colors">Supported Languages</a>
        <a href="#" className="hover:text-white transition-colors">API Docs</a>
        {user && onLogout ? (
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-500">
              {user.email}
            </span>
            <button 
              onClick={onLogout}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-full transition-all text-xs font-bold uppercase tracking-wider"
            >
              Logout
            </button>
          </div>
        ) : (
          <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full transition-all text-xs font-bold uppercase tracking-wider">
            Enterprise Access
          </button>
        )}
      </nav>
    </header>
  );
};

export default Header;
