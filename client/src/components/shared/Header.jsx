import { School, Settings, Navigation } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';

export default function Header({ title, subtitle, children }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <header className="glass border-b border-surface-700/40 px-4 py-3 flex items-center justify-between shrink-0 z-50">
      <div className="flex items-center gap-3">
        {/* Logo */}
        <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-primary-500/20">
          <School size={18} className="text-white" />
        </div>

        <div>
          <h1 className="text-sm font-bold text-surface-50 leading-tight">
            {title || '학교 길찾기'}
          </h1>
          {subtitle && (
            <p className="text-xs text-surface-400 leading-tight">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {children}

        {/* Admin / Navi toggle */}
        <Link
          to={isAdmin ? '/navi' : '/admin'}
          className="p-2 rounded-lg hover:bg-surface-800 transition-colors text-surface-400 hover:text-surface-200"
          title={isAdmin ? '내비게이션 보기' : '관리자 페이지'}
        >
          {isAdmin ? <Navigation size={18} /> : <Settings size={18} />}
        </Link>
      </div>
    </header>
  );
}
