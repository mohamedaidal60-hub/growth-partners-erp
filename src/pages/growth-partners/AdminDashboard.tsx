import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  Clock, 
  UserX, 
  DollarSign,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import '../../styles/growth-partners.css';
import { DailyAttendance, UserProfile } from '../../types/growth-partners';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    activeAgents: 0,
    presentToday: 0,
    lateToday: 0,
    absentToday: 0,
    totalPayroll: 0
  });
  const [attendance, setAttendance] = useState<(DailyAttendance & { profile: UserProfile })[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const today = new Date().toISOString().split('T')[0];

      try {
        // 1. Get stats
        const { count: activeCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);

        const { data: todayAttendance } = await supabase
          .from('daily_attendance')
          .select('*, profile:profiles(*)')
          .eq('work_date', today);

        if (todayAttendance) {
          const present = todayAttendance.filter(a => a.status === 'present' || a.status === 'retard' || a.status === 'retard_grave').length;
          const late = todayAttendance.filter(a => a.status === 'retard' || a.status === 'retard_grave').length;
          const absent = todayAttendance.filter(a => a.status === 'absent').length;
          const payroll = todayAttendance.reduce((acc, curr) => acc + Number(curr.daily_salary || 0), 0);

          setStats({
            activeAgents: activeCount || 0,
            presentToday: present,
            lateToday: late,
            absentToday: absent,
            totalPayroll: payroll
          });
          setAttendance(todayAttendance as any);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="gp-card" style={{ display: 'flex', alignItems: 'center' }}>
      <div style={{ 
        width: '48px', 
        height: '48px', 
        background: `rgba(${color}, 0.1)`, 
        borderRadius: '12px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        marginRight: '1rem',
        color: `rgb(${color})`
      }}>
        <Icon size={24} />
      </div>
      <div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{title}</p>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>{value}</h3>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Tableau de bord</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Aujourd'hui, {format(new Date(), 'EEEE d MMMM yyyy', { locale: fr })}
        </p>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '1.5rem',
        marginBottom: '2.5rem'
      }}>
        <StatCard title="Agents Actifs" value={stats.activeAgents} icon={Users} color="37, 99, 235" />
        <StatCard title="Présents" value={stats.presentToday} icon={UserCheck} color="16, 185, 129" />
        <StatCard title="Retards" value={stats.lateToday} icon={Clock} color="245, 158, 11" />
        <StatCard title="Absents" value={stats.absentToday} icon={UserX} color="239, 68, 68" />
        <StatCard title="Masse Salariale (J)" value={`${stats.totalPayroll.toFixed(2)} TND`} icon={DollarSign} color="139, 92, 246" />
      </div>

      <div className="gp-card" style={{ padding: '0' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: '600' }}>Présences en temps réel</h3>
          <button style={{ color: 'var(--primary)', background: 'transparent', border: 'none', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>
            Voir tout
          </button>
        </div>
        
        <div className="gp-table-container">
          <table className="gp-table">
            <thead>
              <tr>
                <th>Agent</th>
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
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>Chargement...</td>
                </tr>
              ) : attendance.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <AlertCircle size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p>Aucune présence enregistrée aujourd'hui</p>
                  </td>
                </tr>
              ) : (
                attendance.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{ width: '32px', height: '32px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', marginRight: '10px' }} />
                        <div>
                          <p style={{ fontWeight: '500' }}>{row.profile?.display_name || row.profile?.email}</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{row.profile?.punch_name || 'N/A'}</p>
                        </div>
                      </div>
                    </td>
                    <td>{row.check_in ? format(new Date(row.check_in), 'HH:mm') : '--:--'}</td>
                    <td>{row.check_out ? format(new Date(row.check_out), 'HH:mm') : '--:--'}</td>
                    <td>{row.hours_worked ? `${row.hours_worked}h` : '0h'}</td>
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

export default AdminDashboard;
