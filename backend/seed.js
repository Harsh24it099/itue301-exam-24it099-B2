require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedData = async () => {
  await connectDB();

  try {
    // Reset and seed doctors (at least 3, with one unavailable)
    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Aarav Mehta',
        specialization: 'General Physician',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Priya Sharma',
        specialization: 'Dermatologist',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Vikram Patel',
        specialization: 'Cardiologist',
        consultationFee: 1200,
        isAvailable: false,
      },
    ]);

    // Seed one doctor User login with hashed password
    const doctorEmail = 'doctor@medislot.com';
    const hashedPassword = await bcrypt.hash('Doctor@123', 10);

    await User.findOneAndUpdate(
      { email: doctorEmail },
      {
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log(`Seeded ${doctors.length} doctors (1 unavailable).`);
    console.log(`Seeded doctor login: ${doctorEmail} / Doctor@123`);
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedData();
