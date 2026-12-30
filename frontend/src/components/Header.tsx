import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Menu, X, CalendarCheck } from 'lucide-react';
import neruLogo from '@/assets/neru-logo-rose.png';

const navLinks = [
  { to: '/',             label: 'Home'        },
  { to: '/services',     label: 'Services'    },
  { to: '/gallery',      label: 'Gallery'     },
  { to: '/beauty-tips',  label: 'Beauty Tips' },
  { to: '/contact',      label: 'Contact Us'  },
];

const Header = () => {
  const [isOpen,   setIsOpen]   = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isLoggedIn = Boolean(localStorage.getItem('neru-customer-auth'));

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => setIsOpen(false), [location.pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300',
        scrolled
          ? 'bg-white/[0.97] backdrop-blur-xl shadow-[0_4px_30px_rgba(244,63,94,0.10)] border-b border-pink-100'
          : 'bg-white/95 backdrop-blur-md border-b border-pink-50',
      )}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 lg:h-[68px]">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <img
              src={neruLogo}
              alt="Neru Beauty – Premium Salon"
              className="h-11 lg:h-[54px] w-auto group-hover:scale-[1.03] transition-transform duration-200"
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map(({ to, label }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'relative px-4 py-2 text-sm rounded-full transition-all duration-200 select-none',
                    active
                      ? 'text-neru-rose font-bold bg-pink-50'
                      : 'text-gray-600 font-medium hover:text-neru-rose hover:bg-pink-50',
                  )}
                >
                  {label}
                  <span
                    className={cn(
                      'absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-gradient-to-r from-neru-rose to-neru-coral transition-all duration-300',
                      active ? 'w-8 opacity-100' : 'w-0 opacity-0',
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          {/* CTA */}
          <div className="hidden lg:flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-neru-rose transition-colors duration-200"
              >
                My Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-neru-rose transition-colors duration-200">
                  Login
                </Link>
                <Link to="/register" className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-neru-rose transition-colors duration-200">
                  Register
                </Link>
              </>
            )}
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 h-10 px-5 text-[13px] font-semibold text-white rounded-full shadow-md hover:shadow-lg hover:shadow-neru-rose/30 hover:-translate-y-0.5 transition-all duration-200"
              style={{ background: 'var(--np-gradient)' }}
            >
              <CalendarCheck size={14} />
              Book Appointment
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-gray-600 hover:bg-pink-50 transition-colors"
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={cn(
          'lg:hidden overflow-hidden transition-all duration-300 ease-in-out',
          isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0',
        )}
      >
        <div className="bg-white border-t border-pink-50 px-4 pt-3 pb-5 space-y-1">
          {navLinks.map(({ to, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                  active
                    ? 'text-neru-rose bg-pink-50 font-semibold'
                    : 'text-gray-700 hover:text-neru-rose hover:bg-pink-50',
                )}
              >
                {active && <span className="w-1.5 h-1.5 rounded-full bg-neru-rose flex-shrink-0" />}
                {label}
              </Link>
            );
          })}
          <div className="pt-3 flex flex-col gap-2">
            {isLoggedIn ? (
              <Link to="/dashboard" className="w-full py-3 text-sm font-medium text-center text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
                My Dashboard
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="py-3 text-sm font-medium text-center text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">Login</Link>
                <Link to="/register" className="py-3 text-sm font-medium text-center text-neru-rose border border-pink-200 rounded-xl hover:bg-pink-50 transition-all">Register</Link>
              </div>
            )}
            <Link
              to="/booking"
              className="w-full py-3 text-sm font-semibold text-center text-white rounded-xl shadow-sm transition-all"
              style={{ background: 'var(--np-gradient)' }}
            >
              Book Appointment
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
