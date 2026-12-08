const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calculateCharge = require('../utils/calculateCharge');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub does not exist or is currently non-operational',
      });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown',
    });

    return res.status(201).json({
      success: true,
      trackingId: parcel.trackingId,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const updatedParcel = await Parcel.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId: req.user.id,
        status: 'booked',
      },
      {
        $set: { status: 'cancelled' },
      },
      { new: true }
    ).populate('originHubId', 'name city');

    if (updatedParcel) {
      return res.status(200).json({
        success: true,
        parcel: updatedParcel,
      });
    }

    const existingParcel = await Parcel.findById(req.params.id);
    if (!existingParcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (existingParcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels',
      });
    }

    return res.status(400).json({
      success: false,
      message: `Parcel cannot be cancelled when status is '${existingParcel.status}'`,
    });
  } catch (err) {
    return next(err);
  }
};

const buildParcelLookup = (identifier) => {
  if (/^[a-fA-F0-9]{24}$/.test(identifier)) {
    return { _id: identifier };
  }
  if (/^SP\d+$/.test(identifier)) {
    return { trackingId: identifier };
  }
  return null;
};

const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    const identifier = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const lookupQuery = buildParcelLookup(identifier);

    if (!lookupQuery) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel identifier: provide a valid SP tracking ID or MongoDB ObjectId',
      });
    }

    if (!nextStatus || !FLOW.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid target status. Allowed values: ${FLOW.join(', ')}`,
      });
    }

    const existingParcel = await Parcel.findOne(lookupQuery);
    if (!existingParcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (existingParcel.status === 'cancelled' || existingParcel.status === 'delivered') {
      return res.status(400).json({
        success: false,
        message: `Cannot update status from terminal state '${existingParcel.status}'`,
      });
    }

    const currentIndex = FLOW.indexOf(existingParcel.status);
    const nextIndex = FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${existingParcel.status}' to '${nextStatus}'`,
      });
    }

    const updatedParcel = await Parcel.findOneAndUpdate(
      {
        ...lookupQuery,
        status: existingParcel.status,
      },
      {
        $set: { status: nextStatus },
      },
      { new: true }
    ).populate('originHubId', 'name city');

    if (!updatedParcel) {
      return res.status(409).json({
        success: false,
        message: 'Parcel status was updated concurrently; please retry',
      });
    }

    return res.status(200).json({
      success: true,
      parcel: updatedParcel,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
