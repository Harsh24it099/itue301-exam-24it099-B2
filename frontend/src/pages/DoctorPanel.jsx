import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_COLOURS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDate(isoDate) {
  const d = new Date(isoDate);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctorData = async () => {
      setLoading(true);
      setError('');

      try {
        const [apptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/doctors`),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const apptData = await apptRes.json();
        const docData = await docRes.json();

        if (!apptRes.ok) {
          setError(apptData.message || 'Unable to load appointments.');
          return;
        }

        setAppointments(apptData.data || []);
        if (docRes.ok) {
          setDoctors(docData.data || []);
        }
      } catch {
        setError('Unable to load doctor panel data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorData();
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (id, nextStatus) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, status: data.data.status } : item
        )
      );
    } catch {
      setError('Failed to update appointment status.');
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not toggle availability.');
        return;
      }

      setDoctors((prev) =>
        prev.map((doc) => (doc._id === doctorId ? data.data : doc))
      );
    } catch {
      setError('Failed to update doctor availability.');
    }
  };

  return (
    <div className="page-container">
      <h2>Doctor Panel</h2>

      {loading && <p>Loading doctor tools…</p>}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && (
        <>
          <h3>Doctor Availability</h3>
          <div className="cards-grid" style={{ marginBottom: '2rem' }}>
            {doctors.map((doc) => (
              <div key={doc._id} className="card">
                <p>
                  <strong>{doc.name}</strong> ({doc.specialization})
                </p>
                <p>Fee: ₹{doc.consultationFee}</p>
                <p>
                  Status:{' '}
                  <strong>{doc.isAvailable ? 'Available' : 'Unavailable'}</strong>
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleToggleAvailability(doc._id)}
                >
                  {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                </button>
              </div>
            ))}
          </div>

          <h3>Clinic Appointments</h3>
          {appointments.length === 0 ? (
            <p>No appointments scheduled yet.</p>
          ) : (
            <div className="cards-grid">
              {appointments.map((appt) => {
                const nextStatus = NEXT_STATUS[appt.status];
                return (
                  <div key={appt._id} className="card appointment-card">
                    <div className="card-header">
                      <strong>{appt.appointmentNo}</strong>
                      <div className="badge-group">
                        {appt.visitType === 'video' && (
                          <span className="tag-video">VIDEO</span>
                        )}
                        <span
                          className="status-pill"
                          style={{
                            backgroundColor:
                              STATUS_COLOURS[appt.status] || '#6b7280',
                          }}
                        >
                          {appt.status}
                        </span>
                      </div>
                    </div>

                    <p>
                      <strong>Patient:</strong>{' '}
                      {appt.patientId?.name || 'Patient'}
                    </p>
                    <p>
                      <strong>Doctor:</strong>{' '}
                      {appt.doctorId?.name || 'Doctor'}
                    </p>
                    <p>
                      <strong>Date:</strong> {formatDate(appt.date)} at{' '}
                      {appt.timeSlot}
                    </p>
                    <p>
                      <strong>Fee:</strong> ₹{appt.fee}
                    </p>

                    {nextStatus && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          handleAdvanceStatus(appt._id, nextStatus)
                        }
                      >
                        Move to {nextStatus}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
