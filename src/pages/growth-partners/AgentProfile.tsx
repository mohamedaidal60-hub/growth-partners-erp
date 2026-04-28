import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { User, Mail, Hash, DollarSign, KeyRound, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../../styles/growth-partners.css';

const AgentProfile: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <Link to="/agent" style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1rem' }}>
          <ArrowLeft size={18} style={{ marginRight: '8px' }} />
          Retour au tableau de bord
        </Link>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Mon Profil</h1>
      </div>

      <div className="gp-card">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2.5rem' }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            background: 'var(--primary)', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: 'white',
            fontSize: '2rem',
            fontWeight: 'bold',
            marginRight: '1.5rem'
          }}>
            {user?.display_name?.charAt(0) || user?.email.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{user?.display_name}</h2>
            <p style={{ color: 'var(--text-muted)' }}>{user?.role === 'admin' ? 'Administrateur' : 'Agent Growth Partners'}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Mail size={20} color="var(--text-muted)" style={{ marginRight: '1rem' }} />
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Email</p>
              <p style={{ fontWeight: '500' }}>{user?.email}</p>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Hash size={20} color="var(--text-muted)" style={{ marginRight: '1rem' }} />
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Nom de Pointage (ID)</p>
              <p style={{ fontWeight: '500' }}>{user?.punch_name} ({user?.punch_id || 'N/A'})</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center' }}>
            <DollarSign size={20} color="var(--text-muted)" style={{ marginRight: '1rem' }} />
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Salaire Mensuel</p>
              <p style={{ fontWeight: '500' }}>{user?.monthly_salary.toFixed(2)} TND</p>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '3rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
          <Link to="/agent/password" className="btn-primary" style={{ width: '100%' }}>
            <KeyRound size={20} style={{ marginRight: '10px' }} />
            Changer mon mot de passe
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AgentProfile;
