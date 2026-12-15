// Usage: npm run seed
// Replaces ONLY the services collection with the sample data in data.js.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Service = require('./models/Service');
const User = require('./models/User');
const services = require('./data');

(async () => {
    try {
        await connectDB();
        await Service.deleteMany({});
        const created = await Service.insertMany(services);
        console.log(`Seeded ${created.length} services.`);

        // Optional: create the first admin account from .env (never hard-coded here).
        // It is only created if that email does not exist yet; existing users are never changed.
        const adminEmail = (process.env.ADMIN_EMAILS || '').split(',')[0].trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminEmail && adminPassword) {
            const exists = await User.findOne({ email: adminEmail });
            if (exists) {
                console.log(`Admin ${adminEmail} already exists - left unchanged.`);
            } else {
                await User.create({ name: 'PawCare Admin', email: adminEmail, password: adminPassword });
                console.log(`Admin account created: ${adminEmail}`);
            }
        } else {
            console.log('No ADMIN_PASSWORD in .env - no admin account created (sign up normally, then put your email in ADMIN_EMAILS).');
        }
    } catch (err) {
        console.error('Seeding failed:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
