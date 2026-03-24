import { AppState, Member, AttendanceRecord } from '../types';

const STORAGE_KEY = 'rehoboth_sunday_school_data';

const initialState: AppState = {
  members: [],
  attendance: [],
};

export const loadData = (): AppState => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return initialState;
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to parse stored data', e);
    return initialState;
  }
};

export const saveData = (state: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const addMember = (member: Member) => {
  const state = loadData();
  state.members.push(member);
  saveData(state);
};

export const updateMember = (updatedMember: Member) => {
  const state = loadData();
  state.members = state.members.map(m => m.id === updatedMember.id ? updatedMember : m);
  saveData(state);
};

export const deleteMember = (memberId: string) => {
  const state = loadData();
  state.members = state.members.filter(m => m.id !== memberId);
  state.attendance = state.attendance.filter(a => a.memberId !== memberId);
  saveData(state);
};

export const markAttendance = (record: AttendanceRecord) => {
  const state = loadData();
  // Remove existing record for this member on this date if it exists
  state.attendance = state.attendance.filter(
    a => !(a.memberId === record.memberId && a.date === record.date)
  );
  if (record.present) {
    state.attendance.push(record);
  }
  saveData(state);
};
