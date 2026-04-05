/**
 * IWL Digital Records System — Seed Script
 * Run once to create the first admin account:
 *   node seed.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existing = await User.findOne({ email: 'admin@iwl.org' });
    if (existing) {
      console.log('⚠️  Admin user already exists. Email: admin@iwl.org');
      process.exit(0);
    }

    await User.create({
      name: 'IWL Administrator',
      email: 'admin@iwl.org',
      password: 'iwl@2026',
      role: 'admin'
    });

    console.log('');
    console.log('🎉 Admin user created successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Email   : admin@iwl.org');
    console.log('  Password: iwl@2026');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('⚠️  Please change this password after first login!');
    console.log('');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();