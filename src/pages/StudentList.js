import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchStudents = async (q = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/students', { params: { q } });
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleSearch = (e) => {
    setQuery(e.target.value);
    fetchStudents(e.target.value);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this student?')) return;
    await api.delete(`/students/${id}`);
    fetchStudents(query);
  };

  return (
    <div className="page-container">
      <h2>🔍 Student Search & List</h2>
      <input
        type="text"
        placeholder="Search by name, roll no, or class..."
        value={query}
        onChange={handleSearch}
        className="search-input"
      />

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Name</th>
              <th>Class</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s._id}>
                <td>{s.rollNo}</td>
                <td>{s.name}</td>
                <td>{s.className}</td>
                <td>{s.email}</td>
                <td>{s.phone}</td>
                <td>
                  <button className="btn-danger" onClick={() => handleDelete(s._id)}>Delete</button>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr><td colSpan="6">No students found.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default StudentList;
