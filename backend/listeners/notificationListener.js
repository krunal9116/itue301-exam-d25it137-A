const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

const registerNotificationListeners = () => {
  if (isRegistered) {
    return;
  }
  isRegistered = true;

  parcelEvents.on('parcel-booked', (payload) => {
    try {
      const startTime = new Date().toISOString();
      console.log(`[NOTIFY] start ${startTime} | trackingId=${payload?.trackingId} destination=${payload?.destinationCity} email=${payload?.customerEmail}`);

      // Simulate asynchronous 2-second SMS notification without blocking the API response
      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(`[NOTIFY] done ${doneTime} | trackingId=${payload?.trackingId}`);
        } catch (err) {
          console.error('[NOTIFY] error during delayed notification:', err.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[NOTIFY] error in parcel-booked listener:', err.message);
    }
  });

  parcelEvents.on('error', (err) => {
    console.error('[NOTIFY] emitter error:', err.message);
  });
};

module.exports = registerNotificationListeners;
