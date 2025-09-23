import mongoose from 'mongoose';
import User from './src/models/user.models.js';
import dotenv from 'dotenv';

dotenv.config();

const enableTwoFactorForAdmin = async () => {
  try {
    // Connect to MongoDB
    const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventsphere";
    await mongoose.connect(URI);
    console.log('Connected to MongoDB');

    // Specific admin emails that should have 2FA enabled
    const adminEmails = ['mjservices410@gmail.com', 'ayancoder8@gmail.com'];
    
    let enabledCount = 0;
    
    for (const adminEmail of adminEmails) {
      const adminUser = await User.findOne({ email: adminEmail });
      
      if (!adminUser) {
        console.log(`❌ Admin user not found: ${adminEmail}`);
        continue;
      }
      
      // Ensure user is admin role
      if (adminUser.role !== 'admin') {
        adminUser.role = 'admin';
      }
      
      // Enable 2FA for the admin user
      adminUser.twoFactorAuth.enabled = true;
      adminUser.twoFactorAuth.secret = null;
      adminUser.twoFactorAuth.backupCodes = [];
      adminUser.twoFactorAuth.verificationAttempts = 0;
      adminUser.twoFactorAuth.lockedUntil = null;
      
      await adminUser.save();
      
      console.log(`✅ 2FA enabled for admin user: ${adminUser.email}`);
      enabledCount++;
    }
    
    if (enabledCount === 0) {
      console.log('❌ No admin users found with the specified emails.');
      console.log('Available users:');
      const users = await User.find({}, 'email role').limit(10);
      users.forEach(user => console.log(`- ${user.email} (${user.role})`));
    } else {
      console.log(`\n✅ Successfully enabled 2FA for ${enabledCount} admin user(s).`);
      console.log('These admins will now be prompted for 2FA verification when logging in.');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
};

enableTwoFactorForAdmin();