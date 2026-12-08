const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Export one shared EventEmitter instance across the backend
module.exports = new AppointmentEvents();
