import mongoose from 'mongoose';
import User from './src/models/user.models.js';
import dotenv from 'dotenv';

dotenv.config();

const checkAdmin2FAStatus = async () => {
  try {
    // Connect to MongoDB
    const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventsphere";
    await mongoose.connect(URI);
    console.log('Connected to MongoDB');

    // Find all admin users
    const adminUsers = await User.find({ role: 'admin' }, 'email username fullName twoFactorAuth emailVerified');

    if (adminUsers.length === 0) {
      console.log('❌ No admin users found in the database.');
      process.exit(1);
    }

    console.log('📋 Admin Users and their 2FA Status:');
    console.log('=====================================');
    
    adminUsers.forEach((admin, index) => {
      console.log(`${index + 1}. ${admin.fullName} (${admin.email})`);
      console.log(`   Username: ${admin.username}`);
      console.log(`   Email Verified: ${admin.emailVerified ? '✅' : '❌'}`);
      console.log(`   2FA Enabled: ${admin.twoFactorAuth.enabled ? '✅' : '❌'}`);
      if (admin.twoFactorAuth.enabled) {
        console.log(`   Backup Codes: ${admin.twoFactorAuth.backupCodes.length}`);
        console.log(`   Verification Attempts: ${admin.twoFactorAuth.verificationAttempts}`);
        console.log(`   Locked Until: ${admin.twoFactorAuth.lockedUntil || 'Not locked'}`);
      }
      console.log('');
    });

    console.log('💡 To enable 2FA for an admin user, run: node enable-2fa-for-admin.js');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
};

checkAdmin2FAStatus();