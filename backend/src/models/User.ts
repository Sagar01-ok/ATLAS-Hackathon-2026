import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash?: string;
  googleId?: string;
  displayName: string;
  preferredCurrency: string;
  monthlyIncomeBudget: number;
  budgetPeriod: 'monthly' | 'weekly';
  financialGoals: string[];
  onboardingCompleted: boolean;
  emailVerified: boolean;
  verificationCodeHash?: string;
  verificationCodeExpires?: Date;
  verificationAttempts: number;
  resetPasswordCodeHash?: string;
  resetPasswordCodeExpires?: Date;
  resetPasswordAttempts: number;
  reminderPreferences: {
    weeklyReportEnabled: boolean;
    budgetAlertsEnabled: boolean;
    browserNotificationsEnabled: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String },
    googleId: { type: String, sparse: true },
    displayName: { type: String, required: true, trim: true },
    preferredCurrency: { type: String, default: 'INR', uppercase: true },
    monthlyIncomeBudget: { type: Number, default: 10000, min: 0 },
    budgetPeriod: { type: String, enum: ['monthly', 'weekly'], default: 'monthly' },
    financialGoals: { type: [String], default: [] },
    onboardingCompleted: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    verificationCodeHash: { type: String },
    verificationCodeExpires: { type: Date },
    verificationAttempts: { type: Number, default: 0 },
    resetPasswordCodeHash: { type: String },
    resetPasswordCodeExpires: { type: Date },
    resetPasswordAttempts: { type: Number, default: 0 },
    reminderPreferences: {
      weeklyReportEnabled: { type: Boolean, default: true },
      budgetAlertsEnabled: { type: Boolean, default: true },
      browserNotificationsEnabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
