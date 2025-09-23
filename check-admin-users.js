import mongoose from 'mongoose';
import User from './src/models/user.models.js';
import dotenv from 'dotenv';

dotenv.config();

const checkAdminUsers = async () => {
  try {
    // Connect to MongoDB
    const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventsphere";
    await mongoose.connect(URI);
    console.log('Connected to MongoDB');

    // Check specific admin emails
    const adminEmails = ['mjservices410@gmail.com', 'ayancoder8@gmail.com'];
    
    console.log('Checking admin users...\n');
    
    for (const email of adminEmails) {
      const user = await User.findOne({ email });
      
      if (user) {
        console.log(`✅ User found: ${email}`);
        console.log(`   - Role: ${user.role}`);
        console.log(`   - Email Verified: ${user.emailVerified}`);
        console.log(`   - 2FA Enabled: ${user.twoFactorAuth?.enabled || false}`);
        console.log(`   - Username: ${user.username}`);
        console.log(`   - Full Name: ${user.fullName}`);
      } else {
        console.log(`❌ User not found: ${email}`);
      }
      console.log('');
    }
    
    // Show all admin users
    console.log('All admin users in database:');
    const allAdmins = await User.find({ role: 'admin' }, 'email username fullName twoFactorAuth.enabled');
    if (allAdmins.length === 0) {
      console.log('No admin users found in database.');
    } else {
      allAdmins.forEach(admin => {
        console.log(`- ${admin.email} (${admin.username}) - 2FA: ${admin.twoFactorAuth?.enabled || false}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
    process.exit(0);
  }
};

checkAdminUsers();