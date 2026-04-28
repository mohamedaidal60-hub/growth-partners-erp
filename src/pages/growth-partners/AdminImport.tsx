import React, { useState } from 'react';
import { FileUp, FileText, CheckCircle2, AlertCircle, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';
import { calculateAttendance, CalculationSettings } from '../../lib/attendance-logic';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import '../../styles/growth-partners.css';

const AdminImport: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const { user } = useAuth();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResults(null);
    }
  };

  const processFile = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);

        // Map Excel headers to RawPunch structure
        // Assuming headers are: ID, Nom, Temps, Type
        const rawPunches = json.map(row => ({
          punch_id: String(row['ID'] || row['Id'] || row['id'] || row['User ID']),
          punch_name: row['Nom'] || row['Name'] || row['User Name'],
          punch_time: row['Temps'] || row['Time'] || row['Date/Time'],
          raw_type: row['Type'] || null
        })).filter(p => p.punch_id && p.punch_time);

        // 1. Get existing profiles
        const { data: profiles } = await supabase.from('profiles').select('*');
        
        // 2. Settings (In real app, fetch from payroll_settings table)
        const settings: CalculationSettings = {
          standardStartTime: "09:00",
          standardEndTime: "17:00",
          standardHours: 8,
          weekendDays: [5, 6] // Vendredi, Samedi
        };

        // 3. Run logic
        const { attendanceRecords, newTemporaryProfiles } = await calculateAttendance(
          rawPunches as any,
          profiles || [],
          settings
        );

        // 4. Save to Database
        // Note: For temporary profiles, we'd need to create auth users first.
        // For this demo, we'll assume they are inserted into profiles but auth is handled separately or via a trigger.
        // In a real Supabase setup, you need to use the Admin API to create users.

        // Insert Logs
        const { data: logData } = await supabase.from('import_log').insert({
          filename: file.name,
          imported_by: user?.id,
          total_rows: rawPunches.length,
          processed_rows: attendanceRecords.length,
          unknown_names_count: newTemporaryProfiles.length
        }).select().single();

        // Insert Attendance (using upsert on profile_id + work_date)
        if (attendanceRecords.length > 0) {
          const validRecords = attendanceRecords.filter(r => r.profile_id);
          if (validRecords.length > 0) {
            await supabase.from('daily_attendance').upsert(validRecords);
          }
        }

        setResults({
          processed: attendanceRecords.length,
          unknown: newTemporaryProfiles.length,
          punches: rawPunches.length
        });
        toast.success("Import terminé avec succès");
      };
      reader.readAsBinaryString(file);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'import");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Importer Pointage</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Téléchargez votre fichier Excel ou CSV pour calculer automatiquement les présences et salaires.
        </p>
      </div>

      <div className="gp-card" style={{ textAlign: 'center', padding: '3rem 2rem', borderStyle: 'dashed', borderWidth: '2px' }}>
        <div style={{ 
          width: '64px', 
          height: '64px', 
          background: 'rgba(37, 99, 235, 0.1)', 
          borderRadius: '50%', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          margin: '0 auto 1.5rem auto',
          color: 'var(--primary)'
        }}>
          <Upload size={32} />
        </div>
        
        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>
          {file ? file.name : "Sélectionner un fichier"}
        </h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.875rem' }}>
          Formats acceptés : .xlsx, .xls, .csv
        </p>

        <input 
          type="file" 
          id="file-upload" 
          hidden 
          accept=".xlsx,.xls,.csv" 
          onChange={handleFileChange}
        />
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <label htmlFor="file-upload" className="btn-primary" style={{ background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid var(--border)' }}>
            Parcourir
          </label>
          <button 
            className="btn-primary" 
            disabled={!file || isProcessing}
            onClick={processFile}
          >
            {isProcessing ? "Traitement..." : "Lancer l'import"}
          </button>
        </div>
      </div>

      {results && (
        <div className="gp-card" style={{ marginTop: '2rem', background: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
            <CheckCircle2 color="var(--success)" style={{ marginRight: '12px' }} />
            <h3 style={{ fontWeight: 'bold' }}>Résultats de l'import</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Lignes brutes</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{results.punches}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Présences calculées</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{results.processed}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Nouveaux agents (TEMP)</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: results.unknown > 0 ? 'var(--warning)' : 'inherit' }}>{results.unknown}</p>
            </div>
          </div>
          {results.unknown > 0 && (
            <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', color: 'var(--warning)', fontSize: '0.875rem' }}>
              <AlertCircle size={16} style={{ marginRight: '8px' }} />
              <span>{results.unknown} noms inconnus ont été détectés. Des comptes temporaires seront créés.</span>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: '3rem' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1.5rem' }}>Règles appliquées</h3>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {[
            "Entrée standard : 09:00 | Sortie standard : 17:00",
            "Calcul du retard à partir de 09:01",
            "Salaire calculé au prorata des heures travaillées",
            "Doublons de pointage ignorés (première entrée/dernière sortie)",
            "Un pointage unique est marqué comme incohérent et à vérifier"
          ].map((text, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              <div style={{ width: '6px', height: '6px', background: 'var(--primary)', borderRadius: '50%', marginRight: '12px' }} />
              {text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminImport;
