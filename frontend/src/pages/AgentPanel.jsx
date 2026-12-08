import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const NEXT_STATUS_OPTIONS = ['in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token } = useContext(AuthContext);

  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState('');

  const loadHubs = async () => {
    setHubsLoading(true);
    setHubError('');
    try {
      const data = await apiRequest('/hubs');
      setHubs(data.hubs || []);
    } catch (err) {
      setHubError(err.message || 'Unable to load hubs');
    } finally {
      setHubsLoading(false);
    }
  };

  useEffect(() => {
    loadHubs();
  }, []);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setStatusError('');
    setStatusLoading(true);

    try {
      const data = await apiRequest(`/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setStatusMessage(
        `Updated parcel ${data.parcel.trackingId} to status '${data.parcel.status}'.`
      );
      setParcelId('');
    } catch (err) {
      setStatusError(err.message || 'Failed to update parcel status');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleToggleHub = async (hubId) => {
    setHubError('');
    try {
      const data = await apiRequest(`/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) =>
        prev.map((hub) => (hub._id === data.hub._id ? data.hub : hub))
      );
    } catch (err) {
      setHubError(err.message || 'Failed to toggle hub status');
    }
  };

  return (
    <div className="container">
      <h2>Agent Panel — Parcel Status Updates & Hub Controls</h2>

      <div className="card">
        <h3>Update Parcel Status</h3>
        {statusMessage && <div className="success-box">{statusMessage}</div>}
        {statusError && <div className="error-box">{statusError}</div>}

        <form onSubmit={handleStatusUpdate}>
          <div className="form-group">
            <label htmlFor="parcelId">Parcel Tracking ID or MongoDB ID</label>
            <input
              id="parcelId"
              type="text"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              placeholder="Enter SP tracking ID or parcel _id"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nextStatus">Next Status</label>
            <select
              id="nextStatus"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              {NEXT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-primary" disabled={statusLoading}>
            {statusLoading ? 'Updating...' : 'Update Status'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Hub Operational Status</h3>
        {hubError && <div className="error-box">{hubError}</div>}

        {hubsLoading ? (
          <p>Loading hubs...</p>
        ) : (
          <div>
            {hubs.map((hub) => (
              <div key={hub._id} className="hub-row">
                <div>
                  <strong>{hub.name}</strong> ({hub.city} — {hub.pincode}){' '}
                  <span>
                    [{hub.isOperational ? 'Operational' : 'Non-operational'}]
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleToggleHub(hub._id)}
                >
                  Toggle Status
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
