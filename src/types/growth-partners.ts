export type Role = 'admin' | 'agent';

export interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  display_name: string | null;
  punch_id: string | null;
  punch_name: string | null;
  monthly_salary: number;
  must_change_password: boolean;
  is_temporary: boolean;
  is_active: boolean;
  role: Role;
}

export interface RawPunch {
  id: string;
  profile_id: string | null;
  punch_id: string;
  punch_name: string | null;
  punch_time: string;
  raw_type: string | null;
  import_id: string | null;
  created_at: string;
}

export type AttendanceStatus = 
  | 'present' 
  | 'retard' 
  | 'retard_grave' 
  | 'absent' 
  | 'weekend' 
  | 'incoherent' 
  | 'non_pointé';

export interface DailyAttendance {
  id: string;
  profile_id: string;
  work_date: string;
  check_in: string | null;
  check_out: string | null;
  hours_worked: number;
  late_minutes: number;
  is_absent: boolean;
  is_weekend: boolean;
  status: AttendanceStatus;
  daily_salary: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PayrollSettings {
  id: string;
  standard_start_time: string;
  standard_end_time: string;
  standard_daily_hours: number;
  weekend_days: number[];
  currency: string;
}

export interface ImportLog {
  id: string;
  filename: string;
  imported_by: string;
  total_rows: number;
  processed_rows: number;
  unknown_names_count: number;
  inconsistent_rows_count: number;
  created_at: string;
}
