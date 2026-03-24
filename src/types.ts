export type SundaySchoolClass = 'YAYA' | 'Adult' | 'Teens';

export interface Member {
  id: string;
  fullName: string;
  className: SundaySchoolClass;
  phoneNumber: string;
  dateOfBirth: string;
  joinedAt: string;
}

export interface AttendanceRecord {
  memberId: string;
  date: string; // ISO date string (YYYY-MM-DD)
  timestamp: string; // ISO full timestamp
  present: boolean;
}

export interface AppState {
  members: Member[];
  attendance: AttendanceRecord[];
}
