import React, { useState, useEffect } from 'react';
import { 
  Search, 
  UserPlus, 
  Edit2, 
  Trash2, 
  MoreVertical,
  ShieldCheck,
  UserX,
  AlertTriangle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { UserProfile } from '../../types/growth-partners';
import { toast } from 'sonner';
import '../../styles/growth-partners.css';

const AdminAgents: React.FC = () => {
  const [agents, setAgents] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [editingAgent, setEditingAgent] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    setIsLoading(true);
    try {
      // Join profiles with user_roles
      const { data, error } = await supabase
        .from('profiles')
        .select('*, user_roles(role)');

      if (error) throw error;
      
      const mapped = data.map(p => ({
        ...p,
        role: p.user_roles?.[0]?.role || 'agent'
      }));
      setAgents(mapped);
    } catch (err) {
      toast.error("Erreur lors du chargement des agents");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAgentStatus = async (agent: UserProfile) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: !agent.is_active })
        .eq('id', agent.id);

      if (error) throw error;
      toast.success(`Agent ${agent.is_active ? 'désactivé' : 'activé'}`);
      fetchAgents();
    } catch (err) {
      toast.error("Une erreur est survenue");
    }
  };

  const filteredAgents = agents.filter(a => 
    (a.display_name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (a.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (a.punch_id?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Gestion des Agents</h1>
          <p style={{ color: 'var(--text-muted)' }}>Consultez et modifiez les informations des agents de l'entreprise.</p>
        </div>
        <button className="btn-primary" style={{ display: 'flex', alignItems: 'center' }}>
          <UserPlus size={20} style={{ marginRight: '8px' }} />
          Nouvel Agent
        </button>
      </div>

      <div className="gp-card" style={{ padding: '0' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={18} />
            <input 
              type="text" 
              placeholder="Rechercher par nom, email ou ID pointage..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                padding: '0.625rem 1rem 0.625rem 2.5rem',
                borderRadius: '8px',
                color: 'white',
                outline: 'none'
              }}
            />
          </div>
          <select style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border)',
            padding: '0 1rem',
            borderRadius: '8px',
            color: 'white',
            outline: 'none'
          }}>
            <option value="all">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="inactive">Inactif</option>
            <option value="temporary">Temporaire</option>
          </select>
        </div>

        <div className="gp-table-container">
          <table className="gp-table">
            <thead>
              <tr>
                <th>Nom / Email</th>
                <th>ID Pointage</th>
                <th>Salaire Mensuel</th>
                <th>Statut</th>
                <th>Rôle</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>Chargement...</td></tr>
              ) : filteredAgents.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Aucun agent trouvé</td></tr>
              ) : (
                filteredAgents.map((agent) => (
                  <tr key={agent.id}>
                    <td>
                      <div>
                        <p style={{ fontWeight: '600' }}>
                          {agent.display_name || "Nom non défini"}
                          {agent.is_temporary && (
                            <span style={{ marginLeft: '8px', fontSize: '10px', background: 'var(--warning)', color: 'black', padding: '1px 6px', borderRadius: '4px', verticalAlign: 'middle' }}>TEMP</span>
                          )}
                        </p>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{agent.email}</p>
                      </div>
                    </td>
                    <td><code style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>{agent.punch_id || '---'}</code></td>
                    <td style={{ fontWeight: '500' }}>{agent.monthly_salary.toFixed(2)} TND</td>
                    <td>
                      <span className={`badge ${agent.is_active ? 'badge-present' : 'badge-absent'}`}>
                        {agent.is_active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem' }}>
                        {agent.role === 'admin' ? <ShieldCheck size={14} style={{ marginRight: '4px', color: 'var(--primary)' }} /> : null}
                        {agent.role.toUpperCase()}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn-primary" 
                          style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          className="btn-primary" 
                          style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', color: agent.is_active ? 'var(--danger)' : 'var(--success)' }}
                          title={agent.is_active ? "Désactiver" : "Activer"}
                          onClick={() => toggleAgentStatus(agent)}
                        >
                          {agent.is_active ? <UserX size={16} /> : <UserPlus size={16} />}
                        </button>
                      </div>
                    </td>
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

export default AdminAgents;
