import mongoose from 'mongoose';
import User from './src/models/user.models.js';
import dotenv from 'dotenv';

dotenv.config();

const enableAdminTwoFactor = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/techwiz');
    console.log('Connected to MongoDB');

    // Admin emails that should have 2FA enabled
    const adminEmails = ['mjservices410@gmail.com', 'ayancoder8@gmail.com'];

    for (const email of adminEmails) {
      const user = await User.findOne({ email });
      
      if (user) {
        // Enable 2FA for this admin user
        user.twoFactorAuth.enabled = true;
        await user.save();
        console.log(`✅ 2FA enabled for admin: ${email}`);
      } else {
        console.log(`❌ Admin user not found: ${email}`);
      }
    }

    console.log('2FA setup completed for admin users');
    process.exit(0);
  } catch (error) {
    console.error('Error enabling 2FA:', error);
    process.exit(1);
  }
};

enableAdminTwoFactor();