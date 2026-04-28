import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  FileText, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  TrendingUp,
  Clock,
  UserCheck
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend } from 'date-fns';
import { fr } from 'date-fns/locale';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import '../../styles/growth-partners.css';

const AdminReport: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [reportData, setReportData] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalPayroll: 0,
    totalHours: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [selectedMonth]);

  const fetchReport = async () => {
    setIsLoading(true);
    const start = startOfMonth(selectedMonth).toISOString();
    const end = endOfMonth(selectedMonth).toISOString();

    try {
      const { data: attendance } = await supabase
        .from('daily_attendance')
        .select('*, profile:profiles(*)')
        .gte('work_date', start)
        .lte('work_date', end);

      if (attendance) {
        // Group by agent
        const grouped = attendance.reduce((acc, curr) => {
          const id = curr.profile_id;
          if (!acc[id]) {
            acc[id] = {
              agent: curr.profile?.display_name || curr.profile?.email,
              present: 0,
              absent: 0,
              late: 0,
              hours: 0,
              theoreticalSalary: curr.profile?.monthly_salary || 0,
              calculatedSalary: 0
            };
          }
          if (curr.status === 'present' || curr.status === 'retard' || curr.status === 'retard_grave') acc[id].present++;
          if (curr.status === 'absent') acc[id].absent++;
          if (curr.status === 'retard' || curr.status === 'retard_grave') acc[id].late++;
          acc[id].hours += Number(curr.hours_worked || 0);
          acc[id].calculatedSalary += Number(curr.daily_salary || 0);
          return acc;
        }, {} as Record<string, any>);

        const tableData = Object.values(grouped);
        setReportData(tableData);

        // Summary
        setSummary({
          totalPresent: tableData.reduce((a, b) => a + b.present, 0),
          totalAbsent: tableData.reduce((a, b) => a + b.absent, 0),
          totalLate: tableData.reduce((a, b) => a + b.late, 0),
          totalPayroll: tableData.reduce((a, b) => a + b.calculatedSalary, 0),
          totalHours: tableData.reduce((a, b) => a + b.hours, 0)
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const monthYear = format(selectedMonth, 'MMMM yyyy', { locale: fr });
    
    doc.setFontSize(20);
    doc.text('Rapport Mensuel Growth Partners', 14, 22);
    doc.setFontSize(12);
    doc.text(`Mois : ${monthYear}`, 14, 32);
    doc.text(`Date de génération : ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 40);

    // Summary section in PDF
    doc.setDrawColor(200);
    doc.line(14, 45, 196, 45);
    doc.text(`Masse salariale totale : ${summary.totalPayroll.toFixed(2)} TND`, 14, 55);
    doc.text(`Total heures travaillées : ${summary.totalHours.toFixed(1)}h`, 14, 62);
    doc.text(`Nombre de retards total : ${summary.totalLate}`, 14, 69);

    const tableHeaders = [['Agent', 'Présent', 'Absent', 'Retards', 'Heures', 'Sal. Théorique', 'Sal. Calculé']];
    const tableRows = reportData.map(d => [
      d.agent,
      d.present,
      d.absent,
      d.late,
      `${d.hours.toFixed(1)}h`,
      `${d.theoreticalSalary.toFixed(2)}`,
      `${d.calculatedSalary.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      head: tableHeaders,
      body: tableRows,
      startY: 80,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] }
    });

    doc.save(`Rapport_GP_${format(selectedMonth, 'yyyy_MM')}.pdf`);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Rapport Mensuel</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              onClick={() => setSelectedMonth(new Date(selectedMonth.setMonth(selectedMonth.getMonth() - 1)))}
              style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}
            >
              <ChevronLeft />
            </button>
            <span style={{ fontWeight: '600', fontSize: '1.125rem', minWidth: '150px', textAlign: 'center', textTransform: 'capitalize' }}>
              {format(selectedMonth, 'MMMM yyyy', { locale: fr })}
            </span>
            <button 
              onClick={() => setSelectedMonth(new Date(selectedMonth.setMonth(selectedMonth.getMonth() + 1)))}
              style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <button className="btn-primary" onClick={generatePDF} disabled={reportData.length === 0}>
          <Download size={20} style={{ marginRight: '8px' }} />
          Générer PDF
        </button>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '1.5rem',
        marginBottom: '2.5rem'
      }}>
        <div className="gp-card">
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Masse Salariale</p>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{summary.totalPayroll.toFixed(2)} TND</h3>
          <TrendingUp size={16} color="var(--success)" style={{ marginTop: '0.5rem' }} />
        </div>
        <div className="gp-card">
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total Heures</p>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{summary.totalHours.toFixed(1)}h</h3>
          <Clock size={16} color="var(--primary)" style={{ marginTop: '0.5rem' }} />
        </div>
        <div className="gp-card">
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Taux de Présence</p>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
            {reportData.length > 0 ? ((summary.totalPresent / (summary.totalPresent + summary.totalAbsent)) * 100).toFixed(1) : 0}%
          </h3>
          <UserCheck size={16} color="var(--success)" style={{ marginTop: '0.5rem' }} />
        </div>
      </div>

      <div className="gp-card" style={{ padding: '0' }}>
        <div className="gp-table-container">
          <table className="gp-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Présent</th>
                <th>Absent</th>
                <th>Retards</th>
                <th>Total Heures</th>
                <th>Salaire Théorique</th>
                <th>Salaire Calculé</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>Chargement...</td></tr>
              ) : reportData.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Aucune donnée pour ce mois</td></tr>
              ) : (
                reportData.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: '600' }}>{row.agent}</td>
                    <td>{row.present}j</td>
                    <td>{row.absent}j</td>
                    <td style={{ color: row.late > 0 ? 'var(--warning)' : 'inherit' }}>{row.late}</td>
                    <td>{row.hours.toFixed(1)}h</td>
                    <td>{row.theoreticalSalary.toFixed(2)} TND</td>
                    <td style={{ fontWeight: 'bold', color: 'var(--success)' }}>{row.calculatedSalary.toFixed(2)} TND</td>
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

export default AdminReport;
