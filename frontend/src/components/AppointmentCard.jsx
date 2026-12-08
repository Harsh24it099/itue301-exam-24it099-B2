// Colour map for appointment status pills
const STATUS_COLOURS = {
  booked: '#2563eb', // blue
  'checked-in': '#0d9488', // teal
  'in-consultation': '#ea580c', // orange
  completed: '#16a34a', // green
  cancelled: '#6b7280', // grey
};

// Format ISO/UTC date string as DD/MM/YYYY
function formatDate(isoDate) {
  const d = new Date(isoDate);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillColour = STATUS_COLOURS[status] || '#6b7280';

  return (
    <div className="card appointment-card">
      <div className="card-header">
        <strong>{appointmentNo}</strong>
        <div className="badge-group">
          {visitType === 'video' && <span className="tag-video">VIDEO</span>}
          <span className="status-pill" style={{ backgroundColor: pillColour }}>
            {status}
          </span>
        </div>
      </div>

      <p>
        <strong>Doctor:</strong> {doctorName}
      </p>
      <p>
        <strong>Date:</strong> {formatDate(date)} at {timeSlot}
      </p>
      <p>
        <strong>Visit Type:</strong> {visitType}
      </p>
      <p>
        <strong>Fee:</strong> ₹{fee}
      </p>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
