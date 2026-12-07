import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Search, User as UserIcon, UserPen, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { disconnectSocket } from '../../lib/socket';
import { authService } from '../../services/apiServices';
import { useAuthStore } from '../../store/authStore';

export function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const dashboardPath =
    user?.listerProfile || user?.role === 'LISTER' ? '/lister/dashboard' : '/my-rentals';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await authService.logout();
    disconnectSocket();
    clearAuth();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur border-b border-taupe/30">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-2xl tracking-[0.14em] text-espresso font-medium">
          RENTIQUE
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-espresso">
          <Link to="/explore" className="hover:text-mocha transition-colors">Explore</Link>
          <Link to="/how-it-works" className="hover:text-mocha transition-colors">How It Works</Link>
        </nav>

        <div className="hidden md:flex items-center gap-5">
          <button
            aria-label="Search"
            onClick={() => navigate('/explore')}
            className="text-espresso hover:text-mocha transition-colors"
          >
            <Search size={19} strokeWidth={1.6} />
          </button>
          {(!user || user.role === 'USER') && (
            <Link to="/wishlist" aria-label="Wishlist" className="text-espresso hover:text-mocha transition-colors">
              <Heart size={19} strokeWidth={1.6} />
            </Link>
          )}
          {(!user || user.role === 'LISTER') && (
            <Link
              to={user ? '/lister/products/new' : '/register'}
              className="text-xs uppercase tracking-wider font-medium border border-taupe px-3.5 py-2 rounded-btn text-espresso hover:bg-champagne/50 transition-colors"
            >
              List an Item
            </Link>
          )}

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 text-sm text-espresso hover:text-mocha transition-colors py-1.5 px-2 rounded-btn hover:bg-champagne/40"
              >
                <UserIcon size={18} strokeWidth={1.6} />
                <span>{user.full_name.split(' ')[0]}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-150 ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 bg-white border border-taupe/35 rounded-modal shadow-card py-1.5 z-50"
                >
                  <Link
                    to="/profile/edit"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-espresso hover:bg-champagne/40 transition-colors"
                  >
                    <UserPen size={15} strokeWidth={1.6} />
                    <span>Edit Profile</span>
                  </Link>
                  <Link
                    to={dashboardPath}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-espresso hover:bg-champagne/40 transition-colors"
                  >
                    <LayoutDashboard size={15} strokeWidth={1.6} />
                    <span>Dashboard</span>
                  </Link>
                  <div className="my-1 border-t border-taupe/25" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#A6534B] hover:bg-champagne/40 transition-colors text-left"
                  >
                    <LogOut size={15} strokeWidth={1.6} />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="text-sm font-medium text-mocha hover:underline">
              Login
            </Link>
          )}
        </div>

        <button
          className="md:hidden text-espresso"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-taupe/30 bg-ivory px-5 py-4 flex flex-col gap-3 text-sm">
          <Link to="/explore" onClick={() => setMobileOpen(false)}>Explore</Link>
          <Link to="/how-it-works" onClick={() => setMobileOpen(false)}>How It Works</Link>
          {(!user || user.role === 'USER') && (
            <Link to="/wishlist" onClick={() => setMobileOpen(false)}>Wishlist</Link>
          )}
          {(!user || user.role === 'LISTER') && (
            <Link to={user ? '/lister/products/new' : '/register'} onClick={() => setMobileOpen(false)}>
              List an Item
            </Link>
          )}
          {user ? (
            <>
              <Link to="/profile/edit" onClick={() => setMobileOpen(false)}>Edit Profile</Link>
              <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>Dashboard</Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-left text-[#A6534B]"
              >
                Log Out
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMobileOpen(false)}>Login</Link>
          )}
        </div>
      )}
    </header>
  );
}
