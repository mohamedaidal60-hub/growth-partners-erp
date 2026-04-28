import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  FileUp, 
  FileText, 
  KeyRound, 
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import '../../styles/growth-partners.css';

const AdminLayout: React.FC = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Tableau de bord', end: true },
    { to: '/admin/agents', icon: Users, label: 'Agents' },
    { to: '/admin/import', icon: FileUp, label: 'Importer pointage' },
    { to: '/admin/report', icon: FileText, label: 'Rapport mensuel' },
    { to: '/admin/password', icon: KeyRound, label: 'Mon mot de passe' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-content">
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2.5rem', padding: '0 0.5rem' }}>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              background: 'var(--primary)', 
              borderRadius: '8px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              marginRight: '12px'
            }}>
              <FileText color="white" size={18} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white' }}>GP Admin</h2>
          </div>

          <nav>
            {navItems.map((item) => (
              <NavLink 
                key={item.to} 
                to={item.to} 
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', padding: '0 0.5rem' }}>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              background: 'rgba(255,255,255,0.1)', 
              borderRadius: '50%',
              marginRight: '10px'
            }} />
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: '600', color: 'white', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                {user?.display_name || user?.email}
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Administrateur</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            style={{ 
              width: '100%', 
              display: 'flex', 
              alignItems: 'center', 
              padding: '0.75rem 1rem', 
              color: 'var(--danger)', 
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              borderRadius: '8px',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <LogOut size={20} style={{ marginRight: '12px' }} />
            <span style={{ fontWeight: '500' }}>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-layout">
        <header style={{ display: 'none', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          {/* Mobile header shown only on small screens */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <h2 style={{ fontSize: '1.125rem' }}>Growth Partners</h2>
        </header>
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 768px) {
          header { display: flex !important; }
        }
      `}</style>
    </div>
  );
};

export default AdminLayout;
