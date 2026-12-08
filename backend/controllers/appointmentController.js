const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const { calculateFee } = require('../utils/fee');

// Forward-only allowed status transitions
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * POST /api/v1/appointments
 * Books a new appointment for the authenticated patient.
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const date = req.normalizedDate; // Midnight UTC date set by validateAppointment

    // (a) Verify doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor does not exist or is currently unavailable.',
      });
    }

    // (b) Check for slot clash (ignore previously cancelled appointments)
    const clash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (clash) {
      return res.status(409).json({
        success: false,
        message: 'Selected time slot is already booked.',
      });
    }

    // (c) Compute fee strictly on the server (ignore any fee from client)
    const fee = calculateFee(doctor.consultationFee, visitType);

    // (d) Generate unique appointment number: 'MS' + timestamp + random 3 digits
    const randomThreeDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomThreeDigits}`;

    // (e) Save appointment with midnight UTC date
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // Emit event AFTER successful save; listener runs asynchronously without blocking response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments/my
 * Lists appointments belonging to the logged-in user, sorted newest date first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointments fetched successfully',
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments
 * Doctor-only endpoint to view all clinic appointments for the Doctor Panel.
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: 'All appointments fetched successfully',
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels a booked appointment belonging to the requesting patient.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only endpoint for forward-only consultation status updates:
 * booked -> checked-in -> in-consultation -> completed
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (!status || NEXT_STATUS[appointment.status] !== status) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${status || ''}".`,
      });
    }

    appointment.status = status;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment status updated successfully',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
