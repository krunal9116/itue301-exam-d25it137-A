require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');

const HUBS = [
  {
    name: 'Anand Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Vadodara Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    for (const hubData of HUBS) {
      const existingHub = await Hub.findOne({
        name: hubData.name,
        pincode: hubData.pincode,
      });

      if (!existingHub) {
        await Hub.create(hubData);
        console.log(`Inserted hub: ${hubData.name}`);
      } else {
        console.log(`Hub already exists (skipped): ${hubData.name}`);
      }
    }

    const demoUsers = [
      {
        name: 'Demo Customer',
        email: 'customer@swiftparcel.local',
        password: 'Password@123',
        phone: '9876543210',
        role: 'customer',
      },
      {
        name: 'Demo Agent',
        email: 'agent@swiftparcel.local',
        password: 'Password@123',
        phone: '9876543211',
        role: 'agent',
      },
    ];

    for (const userData of demoUsers) {
      const existingUser = await Customer.findOne({ email: userData.email });
      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        await Customer.create({
          ...userData,
          password: hashedPassword,
        });
        console.log(`Inserted ${userData.role}: ${userData.email}`);
      } else {
        console.log(`User already exists (skipped): ${userData.email}`);
      }
    }

    console.log('Database seed completed.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
