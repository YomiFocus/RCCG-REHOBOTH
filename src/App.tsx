import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  CheckCircle2, 
  UserPlus, 
  LayoutDashboard, 
  FileText, 
  Search, 
  Filter, 
  Calendar as CalendarIcon,
  MoreVertical,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Download,
  X
} from 'lucide-react';
import { format, startOfWeek, addDays, isSameDay, parseISO, subWeeks, isSunday } from 'date-fns';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Member, SundaySchoolClass, AttendanceRecord, AppState } from './types';
import { loadData, saveData, addMember, updateMember, deleteMember, markAttendance } from './lib/storage';

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center w-full gap-3 px-4 py-3 rounded-xl transition-all duration-200",
      active 
        ? "bg-blue-700 text-white shadow-lg shadow-blue-200" 
        : "text-blue-600 hover:bg-blue-100 hover:text-blue-800"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={cn("bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden", className)}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default' }: { children: React.ReactNode, variant?: 'default' | 'yaya' | 'adult' | 'teens' }) => {
  const variants = {
    default: "bg-blue-50 text-blue-700",
    yaya: "bg-amber-100 text-amber-700",
    adult: "bg-blue-100 text-blue-700",
    teens: "bg-emerald-100 text-emerald-700"
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider", variants[variant])}>
      {children}
    </span>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'attendance' | 'registration' | 'reports' | 'members'>('dashboard');
  const [state, setState] = useState<AppState>({ members: [], attendance: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<SundaySchoolClass | 'All'>('All');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  // Load data on mount
  useEffect(() => {
    setState(loadData());
  }, []);

  const refreshData = () => {
    setState(loadData());
  };

  const filteredMembers = useMemo(() => {
    return state.members.filter(m => {
      const matchesSearch = m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            m.phoneNumber.includes(searchQuery);
      const matchesClass = classFilter === 'All' || m.className === classFilter;
      return matchesSearch && matchesClass;
    });
  }, [state.members, searchQuery, classFilter]);

  const attendanceStats = useMemo(() => {
    const today = selectedDate;
    const records = state.attendance.filter(a => a.date === today);
    const presentCount = records.length;
    const totalCount = state.members.length;
    const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    const classStats = ['YAYA', 'Adult', 'Teens'].map(cls => {
      const classMembers = state.members.filter(m => m.className === cls);
      const classPresent = records.filter(r => {
        const member = state.members.find(m => m.id === r.memberId);
        return member?.className === cls;
      }).length;
      return {
        name: cls,
        present: classPresent,
        total: classMembers.length,
        percentage: classMembers.length > 0 ? Math.round((classPresent / classMembers.length) * 100) : 0
      };
    });

    return { presentCount, totalCount, percentage, classStats };
  }, [state.attendance, state.members, selectedDate]);

  const handleMarkAttendance = (memberId: string, present: boolean) => {
    const record: AttendanceRecord = {
      memberId,
      date: selectedDate,
      timestamp: new Date().toISOString(),
      present
    };
    markAttendance(record);
    refreshData();
  };

  const handleAddMember = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newMember: Member = {
      id: editingMember?.id || crypto.randomUUID(),
      fullName: formData.get('fullName') as string,
      className: formData.get('className') as SundaySchoolClass,
      phoneNumber: formData.get('phoneNumber') as string,
      dateOfBirth: formData.get('dateOfBirth') as string,
      joinedAt: editingMember?.joinedAt || new Date().toISOString(),
    };

    if (editingMember) {
      updateMember(newMember);
      setEditingMember(null);
    } else {
      addMember(newMember);
    }
    
    refreshData();
    setActiveTab('members');
    e.currentTarget.reset();
  };

  const handleDeleteMember = (id: string) => {
    if (window.confirm('Are you sure you want to delete this member? All their attendance records will be removed.')) {
      deleteMember(id);
      refreshData();
    }
  };

  const exportToCSV = () => {
    const headers = ['Full Name', 'Class', 'Phone Number', 'Date of Birth', 'Joined At'];
    const rows = state.members.map(m => [
      m.fullName,
      m.className,
      m.phoneNumber,
      m.dateOfBirth,
      m.joinedAt
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `rccg_members_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex h-screen bg-white text-slate-900 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 bg-blue-50 border-r border-blue-100 flex flex-col p-6 hidden md:flex">
        <div className="mb-10 flex items-center gap-3">
          <img 
            src="https://raw.githubusercontent.com/YomiFocus/RCCG-REHOBOTH/1f54cf662ed9be624c6011f2ae04b06fb4a7fbb8/RCCG%20LOGO.jfif" 
            alt="RCCG Logo" 
            className="w-10 h-10 object-contain rounded-lg"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="text-xl font-bold text-blue-700 leading-tight">
              RCCG Rehoboth
            </h1>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">Sunday School Dept</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={CheckCircle2} 
            label="Attendance" 
            active={activeTab === 'attendance'} 
            onClick={() => setActiveTab('attendance')} 
          />
          <SidebarItem 
            icon={Users} 
            label="Members" 
            active={activeTab === 'members'} 
            onClick={() => setActiveTab('members')} 
          />
          <SidebarItem 
            icon={UserPlus} 
            label="Registration" 
            active={activeTab === 'registration'} 
            onClick={() => {
              setEditingMember(null);
              setActiveTab('registration');
            }} 
          />
          <SidebarItem 
            icon={FileText} 
            label="Reports" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-blue-100">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center text-white font-bold">
              RP
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-900">Admin User</p>
              <p className="text-xs text-blue-400">Rehoboth Parish</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-bottom border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-3">
            {activeTab === 'dashboard' && (
              <img 
                src="https://raw.githubusercontent.com/YomiFocus/RCCG-REHOBOTH/1f54cf662ed9be624c6011f2ae04b06fb4a7fbb8/RCCG%20LOGO.jfif" 
                alt="RCCG Logo" 
                className="w-10 h-10 object-contain"
                referrerPolicy="no-referrer"
              />
            )}
            <h2 className="text-xl font-bold capitalize">
              {activeTab === 'dashboard' ? 'Overview' : activeTab}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search members..." 
                className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-indigo-500 w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full md:hidden">
              <Search size={20} />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {/* DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6 flex flex-col justify-between h-40 bg-blue-700 text-white border-none">
                      <p className="text-blue-100 text-sm font-medium">Total Members</p>
                      <h3 className="text-4xl font-bold">{state.members.length}</h3>
                      <div className="flex items-center gap-2 text-blue-200 text-xs">
                        <Users size={14} />
                        <span>Registered across all classes</span>
                      </div>
                    </Card>
                    <Card className="p-6 flex flex-col justify-between h-40">
                      <p className="text-blue-600 text-sm font-medium">Today's Attendance</p>
                      <div className="flex items-end gap-3">
                        <h3 className="text-4xl font-bold text-blue-900">{attendanceStats.presentCount}</h3>
                        <span className="text-blue-300 mb-1">/ {state.members.length}</span>
                      </div>
                      <div className="w-full bg-blue-50 h-2 rounded-full mt-2">
                        <div 
                          className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${attendanceStats.percentage}%` }}
                        />
                      </div>
                    </Card>
                    <Card className="p-6 flex flex-col justify-between h-40">
                      <p className="text-blue-600 text-sm font-medium">Attendance Rate</p>
                      <h3 className="text-4xl font-bold text-blue-900">{attendanceStats.percentage}%</h3>
                      <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                        <CheckCircle2 size={14} />
                        <span>Active participation</span>
                      </p>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card className="p-6">
                      <h4 className="font-bold mb-6 text-blue-900">Class Distribution</h4>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={attendanceStats.classStats}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip 
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                            />
                            <Bar dataKey="present" fill="#1d4ed8" radius={[4, 4, 0, 0]} name="Present" />
                            <Bar dataKey="total" fill="#dbeafe" radius={[4, 4, 0, 0]} name="Total" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="font-bold mb-6 text-blue-900">Class Attendance %</h4>
                      <div className="space-y-6">
                        {attendanceStats.classStats.map(cls => (
                          <div key={cls.name}>
                            <div className="flex justify-between mb-2">
                              <span className="text-sm font-semibold text-blue-800">{cls.name}</span>
                              <span className="text-sm font-bold text-blue-700">{cls.percentage}%</span>
                            </div>
                            <div className="w-full bg-blue-50 h-3 rounded-full overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full transition-all duration-500",
                                  cls.name === 'YAYA' ? 'bg-amber-500' : cls.name === 'Adult' ? 'bg-blue-600' : 'bg-emerald-500'
                                )}
                                style={{ width: `${cls.percentage}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* ATTENDANCE */}
              {activeTab === 'attendance' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setSelectedDate(format(addDays(parseISO(selectedDate), -7), 'yyyy-MM-dd'))}
                        className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-indigo-600"
                        title="Previous Sunday"
                      >
                        <ChevronLeft size={24} />
                      </button>
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-blue-200 shadow-sm">
                          <CalendarIcon size={18} className="text-blue-700" />
                          <input 
                            type="date" 
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="border-none focus:ring-0 font-bold text-blue-900"
                          />
                        </div>
                        {!isSunday(parseISO(selectedDate)) && (
                          <span className="text-[10px] font-bold text-amber-600 uppercase mt-1">Not a Sunday</span>
                        )}
                      </div>
                      <button 
                        onClick={() => setSelectedDate(format(addDays(parseISO(selectedDate), 7), 'yyyy-MM-dd'))}
                        className="p-2 hover:bg-blue-100 rounded-full transition-colors text-blue-400 hover:text-blue-700"
                        title="Next Sunday"
                      >
                        <ChevronRight size={24} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Filter size={18} className="text-blue-300" />
                      <select 
                        className="bg-white border border-blue-200 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500"
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value as any)}
                      >
                        <option value="All">All Classes</option>
                        <option value="YAYA">YAYA</option>
                        <option value="Adult">Adult</option>
                        <option value="Teens">Teens</option>
                      </select>
                    </div>
                  </div>

                  <Card>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-blue-50 border-b border-blue-100">
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Member</th>
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Class</th>
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider text-center">Attendance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-blue-50">
                          {filteredMembers.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="px-6 py-12 text-center text-blue-300">
                                No members found. Register members to start marking attendance.
                              </td>
                            </tr>
                          ) : (
                            filteredMembers.map(member => {
                              const isPresent = state.attendance.some(a => a.memberId === member.id && a.date === selectedDate);
                              return (
                                <tr key={member.id} className="hover:bg-blue-50/50 transition-colors group">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                                        {member.fullName.charAt(0)}
                                      </div>
                                      <div>
                                        <p className="font-bold text-blue-900">{member.fullName}</p>
                                        <p className="text-xs text-blue-400">{member.phoneNumber}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <Badge variant={member.className.toLowerCase() as any}>{member.className}</Badge>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    <button
                                      onClick={() => handleMarkAttendance(member.id, !isPresent)}
                                      className={cn(
                                        "w-12 h-6 rounded-full relative transition-all duration-300",
                                        isPresent ? "bg-blue-700" : "bg-blue-100"
                                      )}
                                    >
                                      <div 
                                        className={cn(
                                          "absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 shadow-sm",
                                          isPresent ? "left-7" : "left-1"
                                        )}
                                      />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              )}

              {/* MEMBERS LIST */}
              {activeTab === 'members' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <select 
                        className="bg-white border border-blue-200 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500"
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value as any)}
                      >
                        <option value="All">All Classes</option>
                        <option value="YAYA">YAYA</option>
                        <option value="Adult">Adult</option>
                        <option value="Teens">Teens</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={exportToCSV}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-blue-200 rounded-xl text-sm font-bold hover:bg-blue-50 text-blue-700"
                      >
                        <Download size={18} />
                        Export CSV
                      </button>
                      <button 
                        onClick={() => {
                          setEditingMember(null);
                          setActiveTab('registration');
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-xl text-sm font-bold hover:bg-blue-800 shadow-lg shadow-blue-200"
                      >
                        <UserPlus size={18} />
                        Add Member
                      </button>
                    </div>
                  </div>

                  <Card>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-blue-50 border-b border-blue-100">
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Class</th>
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Phone</th>
                            <th className="px-6 py-4 text-xs font-bold text-blue-400 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-blue-50">
                          {filteredMembers.map(member => (
                            <tr key={member.id} className="hover:bg-blue-50/50 transition-colors">
                              <td className="px-6 py-4">
                                <p className="font-bold text-blue-900">{member.fullName}</p>
                                <p className="text-xs text-blue-400">Joined {format(parseISO(member.joinedAt), 'MMM d, yyyy')}</p>
                              </td>
                              <td className="px-6 py-4">
                                <Badge variant={member.className.toLowerCase() as any}>{member.className}</Badge>
                              </td>
                              <td className="px-6 py-4 text-blue-700 font-medium">{member.phoneNumber}</td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => {
                                      setEditingMember(member);
                                      setActiveTab('registration');
                                    }}
                                    className="p-2 text-blue-400 hover:text-blue-700 hover:bg-blue-100 rounded-lg transition-all"
                                  >
                                    <Edit2 size={18} />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteMember(member.id)}
                                    className="p-2 text-blue-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              )}

              {/* REGISTRATION */}
              {activeTab === 'registration' && (
                <div className="max-w-2xl mx-auto">
                  <Card className="p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-2xl font-bold">{editingMember ? 'Edit Member' : 'Member Registration'}</h3>
                        <p className="text-slate-400 text-sm">Enter the details for the Sunday School member.</p>
                      </div>
                      {editingMember && (
                        <button 
                          onClick={() => {
                            setEditingMember(null);
                            setActiveTab('members');
                          }}
                          className="p-2 hover:bg-slate-100 rounded-full"
                        >
                          <X size={20} />
                        </button>
                      )}
                    </div>

                    <form onSubmit={handleAddMember} className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-blue-700">Full Name</label>
                        <input 
                          name="fullName"
                          required
                          defaultValue={editingMember?.fullName}
                          placeholder="Enter full name"
                          className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-blue-700">Class</label>
                          <select 
                            name="className"
                            required
                            defaultValue={editingMember?.className || 'Adult'}
                            className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white"
                          >
                            <option value="YAYA">YAYA Class</option>
                            <option value="Adult">Adult Class</option>
                            <option value="Teens">Teens Class</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-blue-700">Phone Number</label>
                          <input 
                            name="phoneNumber"
                            required
                            defaultValue={editingMember?.phoneNumber}
                            placeholder="e.g. 08012345678"
                            className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-blue-700">Date of Birth</label>
                        <input 
                          name="dateOfBirth"
                          type="date"
                          required
                          defaultValue={editingMember?.dateOfBirth}
                          className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>

                      <button 
                        type="submit"
                        className="w-full py-4 bg-blue-700 text-white rounded-xl font-bold text-lg hover:bg-blue-800 shadow-xl shadow-blue-200 transition-all transform active:scale-[0.98]"
                      >
                        {editingMember ? 'Update Member' : 'Register Member'}
                      </button>
                    </form>
                  </Card>
                </div>
              )}

              {/* REPORTS */}
              {activeTab === 'reports' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="p-6">
                      <h4 className="font-bold mb-6 text-blue-900">Weekly Attendance Trend</h4>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[
                            { day: 'Sun 1', count: 45 },
                            { day: 'Sun 2', count: 52 },
                            { day: 'Sun 3', count: 48 },
                            { day: 'Sun 4', count: 60 },
                          ]}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="day" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="font-bold mb-6 text-blue-900">Attendance by Class</h4>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'YAYA', value: state.members.filter(m => m.className === 'YAYA').length },
                                { name: 'Adult', value: state.members.filter(m => m.className === 'Adult').length },
                                { name: 'Teens', value: state.members.filter(m => m.className === 'Teens').length },
                              ]}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              <Cell fill="#f59e0b" />
                              <Cell fill="#1d4ed8" />
                              <Cell fill="#10b981" />
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex justify-center gap-4 text-xs font-bold uppercase tracking-wider">
                          <span className="flex items-center gap-1 text-amber-500"><div className="w-2 h-2 rounded-full bg-amber-500" /> YAYA</span>
                          <span className="flex items-center gap-1 text-blue-600"><div className="w-2 h-2 rounded-full bg-blue-600" /> Adult</span>
                          <span className="flex items-center gap-1 text-emerald-500"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Teens</span>
                        </div>
                      </div>
                    </Card>
                  </div>

                  <Card className="p-6">
                    <h4 className="font-bold mb-6 text-blue-900">Recent Activity</h4>
                    <div className="space-y-4">
                      {state.attendance.slice(-5).reverse().map((record, i) => {
                        const member = state.members.find(m => m.id === record.memberId);
                        if (!member) return null;
                        return (
                          <div key={i} className="flex items-center justify-between py-3 border-b border-blue-50 last:border-0">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs">
                                {member.fullName.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-blue-900">{member.fullName}</p>
                                <p className="text-xs text-blue-400">Marked present for {record.date}</p>
                              </div>
                            </div>
                            <Badge variant={member.className.toLowerCase() as any}>{member.className}</Badge>
                          </div>
                        );
                      })}
                      {state.attendance.length === 0 && (
                        <p className="text-center text-blue-300 py-4">No recent activity recorded.</p>
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-blue-100 flex justify-around p-4 z-50">
        <button onClick={() => setActiveTab('dashboard')} className={cn("p-2 rounded-lg", activeTab === 'dashboard' ? "text-blue-700 bg-blue-50" : "text-blue-300")}>
          <LayoutDashboard size={24} />
        </button>
        <button onClick={() => setActiveTab('attendance')} className={cn("p-2 rounded-lg", activeTab === 'attendance' ? "text-blue-700 bg-blue-50" : "text-blue-300")}>
          <CheckCircle2 size={24} />
        </button>
        <button onClick={() => setActiveTab('members')} className={cn("p-2 rounded-lg", activeTab === 'members' ? "text-blue-700 bg-blue-50" : "text-blue-300")}>
          <Users size={24} />
        </button>
        <button onClick={() => setActiveTab('registration')} className={cn("p-2 rounded-lg", activeTab === 'registration' ? "text-blue-700 bg-blue-50" : "text-blue-300")}>
          <UserPlus size={24} />
        </button>
      </div>
    </div>
  );
}
