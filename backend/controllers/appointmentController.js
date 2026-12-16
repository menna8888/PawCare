const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Pet = require('../models/Pet');
const Service = require('../models/Service');
const rules = require('../utils/appointmentRules');
const { isAdmin } = require('../middleware/adminMiddleware');

// ===== Member 4: appointment creation + availability =====
// ===== Member 7: add get / update / cancel BELOW the marker at the bottom (do not edit the code above it) =====

const isId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);
const isText = (v) => typeof v === 'string';

function handleError(res, err, fallback) {
    if (err.name === 'ValidationError') {
        return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join('. ') });
    }
    if (err.name === 'CastError') {
        return res.status(400).json({ message: `Invalid value for "${err.path}"` });
    }
    console.error(fallback, err);
    return res.status(500).json({ message: fallback });
}

const populateOptions = [
    { path: 'service', select: 'name category price duration image' },
    { path: 'pet', select: 'name species breed' }
];

// POST /api/appointments
// body: { service, pet, appointmentDate, appointmentTime, groomer?, notes?, payment? }
async function createAppointment(req, res) {
    try {
        const body = req.body || {};
        const { service: serviceId, pet: petId, appointmentDate, appointmentTime } = body;

        // 1) shape of the input -> 400
        if (!isId(serviceId)) return res.status(400).json({ message: 'A valid service id is required' });
        if (!isId(petId)) return res.status(400).json({ message: 'A valid pet id is required' });
        if (body.groomer !== undefined && body.groomer !== '' && !rules.GROOMERS.includes(body.groomer)) {
            return res.status(400).json({ message: `Groomer must be one of: ${rules.GROOMERS.join(', ')}` });
        }
        if (body.payment !== undefined && !rules.PAYMENTS.includes(body.payment)) {
            return res.status(400).json({ message: `Payment must be one of: ${rules.PAYMENTS.join(', ')}` });
        }
        if (body.notes !== undefined && !isText(body.notes)) {
            return res.status(400).json({ message: 'Notes must be text' });
        }
        const dateError = rules.checkDateTime(appointmentDate, appointmentTime);
        if (dateError) return res.status(400).json({ message: dateError });

        // 2) the service and the pet must exist (a pet that belongs to someone else counts as "not found")
        const service = await Service.findById(serviceId);
        if (!service) return res.status(404).json({ message: 'Service not found' });
        if (service.available === false) return res.status(400).json({ message: 'This service is not available for booking right now' });

        const pet = await Pet.findOne({ _id: petId, owner: req.user._id });
        if (!pet) return res.status(404).json({ message: 'Pet not found' });

        // 3) no double booking (only pending / confirmed visits block a slot)
        const sameSlot = { appointmentDate, appointmentTime, status: { $in: rules.ACTIVE_STATUSES } };

        if (await Appointment.exists({ ...sameSlot, pet: pet._id })) {
            return res.status(409).json({ message: `${pet.name} already has a visit at that time` });
        }

        let groomer = body.groomer || '';
        if (groomer) {
            if (await Appointment.exists({ ...sameSlot, groomer })) {
                return res.status(409).json({ message: `${groomer} is already booked at that time. Choose another time or groomer` });
            }
        } else {
            const busy = await Appointment.find(sameSlot).distinct('groomer');
            groomer = rules.firstFreeGroomer(busy);
            if (!groomer) return res.status(409).json({ message: 'No groomer is free at that time. Choose another time' });
        }

        // 4) save (only whitelisted fields; owner always comes from the token, never from the body)
        const appointment = await Appointment.create({
            owner: req.user._id,
            pet: pet._id,
            service: service._id,
            appointmentDate,
            appointmentTime,
            groomer,
            notes: body.notes || '',
            payment: body.payment || 'At the salon'
        });

        await appointment.populate(populateOptions);
        return res.status(201).json({ message: 'Appointment booked', appointment });
    } catch (err) {
        return handleError(res, err, 'Server error while booking the appointment');
    }
}

// GET /api/appointments/availability?date=YYYY-MM-DD
// Tells the booking page which groomers/times are taken that day. It never returns other people's details.
async function getAvailability(req, res) {
    try {
        const { date } = req.query;
        if (!rules.isRealDate(date)) return res.status(400).json({ message: 'Query "date" must be a real date in the format YYYY-MM-DD' });

        const active = await Appointment.find({ appointmentDate: date, status: { $in: rules.ACTIVE_STATUSES } })
            .select('groomer appointmentTime pet owner');

        return res.status(200).json({
            date,
            slots: rules.SLOTS,
            groomers: rules.GROOMERS,
            busy: active.map((a) => ({ groomer: a.groomer, time: a.appointmentTime })),
            myPets: active.filter((a) => String(a.owner) === String(req.user._id)).map((a) => ({ pet: String(a.pet), time: a.appointmentTime }))
        });
    } catch (err) {
        return handleError(res, err, 'Server error while checking availability');
    }
}

// ===== Member 7: user's appointments (all queries are scoped to req.user._id) =====
async function getMyAppointments(req, res) {
    try {
        const appointments = await Appointment.find({ owner: req.user._id })
            .sort({ appointmentDate: 1, appointmentTime: 1 })
            .populate(populateOptions);
        return res.status(200).json({ appointments });
    } catch (err) {
        return handleError(res, err, 'Server error while loading appointments');
    }
}

async function getAppointmentById(req, res) {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
        const appointment = await Appointment.findOne({ _id: req.params.id, owner: req.user._id }).populate(populateOptions);
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
        return res.status(200).json({ appointment });
    } catch (err) {
        return handleError(res, err, 'Server error while loading appointment');
    }
}

async function updateAppointment(req, res) {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
        const salonUser = isAdmin(req.user);
        const appointmentQuery = salonUser
            ? { _id: req.params.id }
            : { _id: req.params.id, owner: req.user._id };
        const appointment = await Appointment.findOne(appointmentQuery);
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
        const body = req.body || {};
        // Customers may edit booking details, but only salon admins may change
        // status. Customer cancellation remains available through DELETE.
        if (Object.prototype.hasOwnProperty.call(body, 'status') && !salonUser) {
            return res.status(403).json({ message: 'Only salon administrators can change appointment status.' });
        }
        const allowed = salonUser
            ? ['appointmentDate', 'appointmentTime', 'status', 'notes', 'payment']
            : ['appointmentDate', 'appointmentTime', 'notes', 'payment'];
        if (!Object.keys(body).length || Object.keys(body).some((key) => !allowed.includes(key))) {
            return res.status(400).json({ message: 'Provide only appointmentDate, appointmentTime, notes, payment, or (for admins) status' });
        }
        if ((body.appointmentDate !== undefined) !== (body.appointmentTime !== undefined)) {
            return res.status(400).json({ message: 'appointmentDate and appointmentTime must be provided together' });
        }
        if (body.appointmentDate !== undefined) {
            const dateError = rules.checkDateTime(body.appointmentDate, body.appointmentTime);
            if (dateError) return res.status(400).json({ message: dateError });
            const sameSlot = { _id: { $ne: appointment._id }, appointmentDate: body.appointmentDate, appointmentTime: body.appointmentTime, status: { $in: rules.ACTIVE_STATUSES } };
            if (await Appointment.exists({ ...sameSlot, pet: appointment.pet })) {
                return res.status(409).json({ message: 'This pet already has a visit at that time' });
            }
            if (await Appointment.exists({ ...sameSlot, groomer: appointment.groomer })) {
                return res.status(409).json({ message: `${appointment.groomer} is already booked at that time` });
            }
            appointment.appointmentDate = body.appointmentDate;
            appointment.appointmentTime = body.appointmentTime;
            // A rescheduled appointment must be confirmed again by the salon.
            appointment.status = 'pending';
        }
        if (body.status !== undefined) {
            if (!rules.STATUSES.includes(body.status)) return res.status(400).json({ message: `Status must be one of: ${rules.STATUSES.join(', ')}` });
            appointment.status = body.status;
        }
        if (body.notes !== undefined) {
            if (typeof body.notes !== 'string') return res.status(400).json({ message: 'Notes must be text' });
            appointment.notes = body.notes;
        }
        if (body.payment !== undefined) {
            if (!rules.PAYMENTS.includes(body.payment)) return res.status(400).json({ message: `Payment must be one of: ${rules.PAYMENTS.join(', ')}` });
            appointment.payment = body.payment;
        }
        await appointment.save();
        await appointment.populate(populateOptions);
        return res.status(200).json({ message: 'Appointment updated', appointment });
    } catch (err) {
        return handleError(res, err, 'Server error while updating appointment');
    }
}

// DELETE is a soft cancel: retain the appointment history and free its time slot.
async function cancelAppointment(req, res) {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
        const appointment = await Appointment.findOne({ _id: req.params.id, owner: req.user._id });
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
        if (appointment.status === 'done') return res.status(400).json({ message: 'Completed appointments cannot be cancelled' });
        if (appointment.status === 'cancelled') return res.status(200).json({ message: 'Appointment is already cancelled', appointment });
        appointment.status = 'cancelled';
        await appointment.save();
        await appointment.populate(populateOptions);
        return res.status(200).json({ message: 'Appointment cancelled', appointment });
    } catch (err) {
        return handleError(res, err, 'Server error while cancelling appointment');
    }
}

module.exports = { createAppointment, getAvailability, getMyAppointments, getAppointmentById, updateAppointment, cancelAppointment, populateOptions };
