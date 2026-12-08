const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Returns all doctors, served from node-cache when available.
 * Sets X-Cache header to HIT or MISS.
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        message: 'Doctors fetched successfully',
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      message: 'Doctors fetched successfully',
      data: doctors,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle a doctor's isAvailable flag and invalidate cache.
 */
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID.',
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate cached doctors list so next GET reflects the change
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor availability updated successfully',
      data: doctor,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  toggleDoctorAvailability,
};
