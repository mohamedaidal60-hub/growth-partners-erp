import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  UserCheck, 
  Clock, 
  Calendar,
  AlertCircle,
  KeyRound,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { DailyAttendance } from '../../types/growth-partners';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useNavigate, Link } from 'react-router-dom';
import '../../styles/growth-partners.css';

const AgentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [attendance, setAttendance] = useState<DailyAttendance[]>([]);
  const [stats, setStats] = useState({
    estimatedSalary: 0,
    presentDays: 0,
    lates: 0,
    absences: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      fetchAgentData();
    }
  }, [user]);

  const fetchAgentData = async () => {
    setIsLoading(true);
    const today = new Date();
    const start = startOfMonth(today).toISOString();
    const end = endOfMonth(today).toISOString();

    try {
      const { data, error } = await supabase
        .from('daily_attendance')
        .select('*')
        .eq('profile_id', user?.id)
        .gte('work_date', start)
        .lte('work_date', end)
        .order('work_date', { ascending: false });

      if (data) {
        setAttendance(data);
        
        const present = data.filter(a => a.status === 'present' || a.status === 'retard' || a.status === 'retard_grave').length;
        const lates = data.filter(a => a.status === 'retard' || a.status === 'retard_grave').length;
        const absences = data.filter(a => a.status === 'absent').length;
        const salary = data.reduce((acc, curr) => acc + Number(curr.daily_salary || 0), 0);

        setStats({
          estimatedSalary: salary,
          presentDays: present,
          lates: lates,
          absences: absences
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Bonjour, {user?.display_name || user?.first_name || 'Agent'}</h1>
          <p style={{ color: 'var(--text-muted)' }}>Mois de {format(new Date(), 'MMMM yyyy', { locale: fr })}</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/agent/profile" className="btn-primary" style={{ background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid var(--border)' }}>
            <UserIcon size={20} style={{ marginRight: '8px' }} />
            Mon Profil
          </Link>
          <button onClick={handleLogout} className="btn-primary" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: 'none' }}>
            <LogOut size={20} style={{ marginRight: '8px' }} />
            Déconnexion
          </button>
        </div>
      </header>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '1.5rem',
        marginBottom: '3rem'
      }}>
        <div className="gp-card">
          <DollarSign size={24} color="var(--success)" style={{ marginBottom: '1rem' }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Salaire Estimé (Mois)</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>{stats.estimatedSalary.toFixed(2)} TND</h3>
        </div>
        <div className="gp-card">
          <UserCheck size={24} color="var(--primary)" style={{ marginBottom: '1rem' }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Jours Présents</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>{stats.presentDays} Jours</h3>
        </div>
        <div className="gp-card">
          <Clock size={24} color="var(--warning)" style={{ marginBottom: '1rem' }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Retards</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>{stats.lates}</h3>
        </div>
        <div className="gp-card">
          <AlertCircle size={24} color="var(--danger)" style={{ marginBottom: '1rem' }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Absences</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>{stats.absences}</h3>
        </div>
      </div>

      <div className="gp-card" style={{ padding: '0' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Historique de pointage</h3>
        </div>
        <div className="gp-table-container">
          <table className="gp-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Entrée</th>
                <th>Sortie</th>
                <th>Heures</th>
                <th>Retard</th>
                <th>Statut</th>
                <th>Salaire Jour</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>Chargement...</td></tr>
              ) : attendance.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Aucun pointage ce mois-ci</td></tr>
              ) : (
                attendance.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: '500' }}>{format(new Date(row.work_date), 'dd MMMM yyyy', { locale: fr })}</td>
                    <td>{row.check_in ? format(new Date(row.check_in), 'HH:mm') : '--:--'}</td>
                    <td>{row.check_out ? format(new Date(row.check_out), 'HH:mm') : '--:--'}</td>
                    <td>{row.hours_worked}h</td>
                    <td style={{ color: row.late_minutes > 0 ? 'var(--warning)' : 'inherit' }}>
                      {row.late_minutes > 0 ? `${row.late_minutes} min` : '-'}
                    </td>
                    <td>
                      <span className={`badge badge-${row.status}`}>
                        {row.status === 'present' ? 'Présent' : 
                         row.status === 'retard' ? 'Retard' : 
                         row.status === 'retard_grave' ? 'Retard Grave' :
                         row.status === 'absent' ? 'Absent' :
                         row.status === 'weekend' ? 'Weekend' :
                         row.status === 'incoherent' ? 'Incohérent' : 'Non pointé'}
                      </span>
                    </td>
                    <td style={{ fontWeight: '600' }}>{Number(row.daily_salary).toFixed(2)} TND</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;
