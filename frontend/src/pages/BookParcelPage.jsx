import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function BookParcelPage() {
  const { token } = useContext(AuthContext);

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let active = true;

    const fetchHubs = async () => {
      try {
        const data = await apiRequest('/hubs');
        if (active) {
          const list = data.hubs || [];
          setHubs(list);
          if (list.length > 0) {
            setOriginHubId(list[0]._id);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load hubs');
        }
      } finally {
        if (active) {
          setLoadingHubs(false);
        }
      }
    };

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived charge calculated directly during render
  const numericWeight = Number(weightKg);
  const hasValidWeight = weightKg !== '' && Number.isFinite(numericWeight) && numericWeight > 0;
  const estimatedCharge = hasValidWeight
    ? serviceType === 'express'
      ? Math.round((50 + 20 * numericWeight) * 1.5)
      : Math.round(50 + 20 * numericWeight)
    : '___';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
      });
      setBookedTrackingId(data.trackingId || data.parcel?.trackingId || '');
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      setError(err.message || 'Failed to book parcel');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Book a Parcel</h2>

        {error && <div className="error-box">{error}</div>}
        {bookedTrackingId && (
          <div className="success-box">
            Parcel booked successfully! Tracking ID: <strong>{bookedTrackingId}</strong>
          </div>
        )}

        {loadingHubs ? (
          <p>Loading hubs...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="originHubId">Origin Hub</label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                required
              >
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.isOperational ? 'Operational' : 'Non-operational'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Surat"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="0.1 to 30"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">standard</option>
                <option value="express">express</option>
              </select>
            </div>

            <div className="estimate-label">
              Estimated charge: ₹{estimatedCharge}
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book Parcel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
