import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const AttendanceReport = () => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState([]);
  const [mode, setMode] = useState('daily'); // daily | monthly
  const [month, setMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [loading, setLoading] = useState(false);

  const fetchDaily = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance', { params: { date } });
      setRecords(data);
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthly = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance/monthly', { params: { month, year } });
      setRecords(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'daily') fetchDaily();
    else fetchMonthly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleExport = () => {
    const token = localStorage.getItem('token');
    const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const url = `${base}/attendance/export/excel?date=${mode === 'daily' ? date : ''}`;
    // Excel export requires auth header, so open with token as query isn't supported by default route.
    // Simplest approach: fetch as blob and trigger download.
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = `attendance_${date}.xlsx`;
        link.click();
      });
  };

  return (
    <div className="page-container">
      <h2>📊 Attendance Report</h2>

      <div className="report-controls">
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="monthly">Monthly</option>
        </select>

        {mode === 'daily' ? (
          <>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <button onClick={fetchDaily}>Load</button>
          </>
        ) : (
          <>
            <input type="text" placeholder="MM" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: 50 }} />
            <input type="text" placeholder="YYYY" value={year} onChange={(e) => setYear(e.target.value)} style={{ width: 70 }} />
            <button onClick={fetchMonthly}>Load</button>
          </>
        )}
        <button onClick={handleExport}>📥 Export Excel</button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Name</th>
              <th>Class</th>
              <th>Date</th>
              <th>Time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r._id} className={!r.student ? 'orphan-row' : ''}>
                <td>{r.student?.rollNo || '—'}</td>
                <td>{r.student ? r.student.name : '(Deleted Student)'}</td>
                <td>{r.student?.className || '—'}</td>
                <td>{r.date}</td>
                <td>{r.time}</td>
                <td>{r.status}</td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr><td colSpan="6">No attendance records found.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AttendanceReport;
