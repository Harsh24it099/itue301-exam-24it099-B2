const appointmentEvents = require('../events/appointmentEvents');

/**
 * Registers the listener for 'appointment-booked' events.
 * Simulates an asynchronous 2-second SMS reminder without blocking the HTTP response.
 */
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} (${appointmentNo})`);

    // Simulate external SMS gateway delay (2 seconds)
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const dateLabel = new Date(date).toISOString().split('T')[0];
    console.log(
      `[REMINDER] done ${new Date().toISOString()} - SMS sent for ${appointmentNo} with ${doctorName} on ${dateLabel} at ${timeSlot}`
    );
  } catch (err) {
    // Catch errors so background listener failures never crash the server
    console.error(`[REMINDER] failed for ${appointmentNo}:`, err.message);
  }
});
