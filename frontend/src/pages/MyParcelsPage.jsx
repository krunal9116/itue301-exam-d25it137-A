import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchParcels = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await apiRequest('/parcels/my', { token });
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setCancelError('');
    const targetParcel = parcels.find((p) => p.trackingId === trackingId);
    if (!targetParcel) {
      return;
    }

    try {
      const data = await apiRequest(`/parcels/${targetParcel._id}/cancel`, {
        method: 'PATCH',
        token,
      });

      const updatedParcel = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p._id === updatedParcel._id ? updatedParcel : p))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setCancelError(err.message || 'Unable to cancel parcel');
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <div className="container">
      <h2>My Parcels</h2>

      <div className="filter-bar">
        <label htmlFor="statusFilter">
          <strong>Filter by Status:</strong>
        </label>
        <select
          id="statusFilter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {cancelError && <div className="error-box">{cancelError}</div>}

      {loading && <p>Loading your parcels...</p>}

      {!loading && error && <div className="error-box">{error}</div>}

      {!loading && !error && parcels.length === 0 && (
        <div className="card">You have not booked any parcels yet.</div>
      )}

      {!loading && !error && parcels.length > 0 && filteredParcels.length === 0 && (
        <div className="card">No parcels match the selected status filter.</div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-list">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
