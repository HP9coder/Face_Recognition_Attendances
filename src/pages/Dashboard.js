import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const Dashboard = () => {
  const [totalStudents, setTotalStudents] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const fetchStats = async () => {
      const { data: students } = await api.get('/students');
      setTotalStudents(students.length);

      const { data: todayRecords } = await api.get('/attendance', { params: { date: today } });
      setTodayCount(todayRecords.length);
    };
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page-container">
      <h2>👨‍💼 Admin Dashboard</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{totalStudents}</h3>
          <p>Total Registered Students</p>
        </div>
        <div className="stat-card">
          <h3>{todayCount}</h3>
          <p>Present Today ({today})</p>
        </div>
        <div className="stat-card">
          <h3>{totalStudents - todayCount >= 0 ? totalStudents - todayCount : 0}</h3>
          <p>Absent Today (estimated)</p>
        </div>
      </div>

      <div className="quick-links">
        <a href="/register-student">➕ Register New Student</a>
        <a href="/mark-attendance">📸 Mark Attendance</a>
        <a href="/reports">📊 View Reports</a>
      </div>
    </div>
  );
};

export default Dashboard;
