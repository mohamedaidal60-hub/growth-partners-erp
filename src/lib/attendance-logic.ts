import { RawPunch, DailyAttendance, UserProfile, AttendanceStatus } from '../types/growth-partners';
import { supabase } from './supabase';
import { startOfDay, endOfDay, parseISO, isWithinInterval, differenceInMinutes, format, isFriday, isSaturday } from 'date-fns';

export interface CalculationSettings {
  standardStartTime: string; // "09:00"
  standardEndTime: string;   // "17:00"
  standardHours: number;      // 8
  weekendDays: number[];      // [5, 6] for Friday, Saturday
}

export const calculateAttendance = async (
  rawPunches: RawPunch[],
  profiles: UserProfile[],
  settings: CalculationSettings
) => {
  const attendanceRecords: Partial<DailyAttendance>[] = [];
  const newTemporaryProfiles: Partial<UserProfile>[] = [];

  // Group punches by agent and day
  const groupedByAgent = rawPunches.reduce((acc, punch) => {
    const date = format(new Date(punch.punch_time), 'yyyy-MM-dd');
    const agentId = punch.punch_id;
    
    if (!acc[agentId]) acc[agentId] = {};
    if (!acc[agentId][date]) acc[agentId][date] = [];
    acc[agentId][date].push(punch);
    return acc;
  }, {} as Record<string, Record<string, RawPunch[]>>);

  for (const [punchId, dates] of Object.entries(groupedByAgent)) {
    let profile = profiles.find(p => p.punch_id === punchId);
    
    // Rule: If profile doesn't exist, create temporary
    if (!profile) {
      const punchName = dates[Object.keys(dates)[0]][0].punch_name || 'Inconnu';
      const tempEmail = `agent.${punchId}@growth-partners.com`;
      
      // Check if we already created it in this batch
      const alreadyInBatch = newTemporaryProfiles.find(p => p.punch_id === punchId);
      if (!alreadyInBatch) {
        newTemporaryProfiles.push({
          email: tempEmail,
          display_name: punchName,
          punch_id: punchId,
          punch_name: punchName,
          is_temporary: true,
          is_active: true,
          must_change_password: true,
          monthly_salary: 0
        });
      }
    }

    for (const [dateStr, punches] of Object.entries(dates)) {
      // Sort punches by time
      const sortedPunches = [...punches].sort((a, b) => 
        new Date(a.punch_time).getTime() - new Date(b.punch_time).getTime()
      );

      const firstPunch = sortedPunches[0];
      const lastPunch = sortedPunches[sortedPunches.length - 1];
      
      let checkIn: string | null = null;
      let checkOut: string | null = null;
      let status: AttendanceStatus = 'present';
      let hoursWorked = 0;
      let lateMinutes = 0;
      let isInconsistent = false;

      if (sortedPunches.length === 1) {
        // Rule: If only one punch exists
        const punchHour = new Date(firstPunch.punch_time).getHours();
        if (punchHour < 12) {
          checkIn = firstPunch.punch_time;
          isInconsistent = true;
        } else {
          checkOut = firstPunch.punch_time;
          isInconsistent = true;
        }
      } else {
        checkIn = firstPunch.punch_time;
        checkOut = lastPunch.punch_time;
        
        const durationMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
        hoursWorked = Number((durationMs / (1000 * 60 * 60)).toFixed(2));
      }

      // Calculate Late Minutes
      if (checkIn) {
        const checkInDate = new Date(checkIn);
        const [stdH, stdM] = settings.standardStartTime.split(':').map(Number);
        const standardStart = new Date(checkInDate);
        standardStart.setHours(stdH, stdM, 0, 0);

        if (checkInDate > standardStart) {
          lateMinutes = differenceInMinutes(checkInDate, standardStart);
        }
      }

      // Determine Status
      if (isInconsistent) {
        status = 'incoherent';
      } else if (lateMinutes > 60) {
        status = 'retard_grave';
      } else if (lateMinutes > 0) {
        status = 'retard';
      }

      // Weekend check
      const dateObj = new Date(dateStr);
      const dayOfWeek = dateObj.getDay();
      const isWeekend = settings.weekendDays.includes(dayOfWeek);
      if (isWeekend) status = 'weekend';

      // Salary Calculation
      // Rule: Salary proportional to hours. Salary day = Month / 22 (approx)
      const monthlySalary = profile?.monthly_salary || 0;
      const dailyBaseSalary = monthlySalary / 22; // Assuming 22 working days
      let dailySalary = 0;
      
      if (hoursWorked >= settings.standardHours) {
        dailySalary = dailyBaseSalary;
      } else if (hoursWorked > 0) {
        dailySalary = (hoursWorked / settings.standardHours) * dailyBaseSalary;
      }

      attendanceRecords.push({
        profile_id: profile?.id, // Will be linked after profile creation if temp
        work_date: dateStr,
        check_in: checkIn,
        check_out: checkOut,
        hours_worked: hoursWorked,
        late_minutes: lateMinutes,
        is_absent: hoursWorked === 0 && !isWeekend,
        is_weekend: isWeekend,
        status: status,
        daily_salary: Number(dailySalary.toFixed(2)),
        notes: isInconsistent ? 'Pointage unique - à vérifier' : undefined
      });
    }
  }

  return { attendanceRecords, newTemporaryProfiles };
};
