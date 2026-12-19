import mongoose, { Document, Schema } from 'mongoose';

export interface IUnexpectedExpense {
  description: string;
  amount: number;
  date: Date;
  notes?: string;
}

export interface IEmergencyPlan extends Document {
  userId: mongoose.Types.ObjectId;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  monthlyContributionPlan: number;
  unexpectedExpenses: IUnexpectedExpense[];
  createdAt: Date;
  updatedAt: Date;
}

const emergencyPlanSchema = new Schema<IEmergencyPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    targetAmount: { type: Number, default: 5000, min: 0 },
    currentAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    monthlyContributionPlan: { type: Number, default: 500, min: 0 },
    unexpectedExpenses: [
      {
        description: { type: String, required: true, maxlength: 200 },
        amount: { type: Number, required: true, min: 0.01 },
        date: { type: Date, default: Date.now },
        notes: { type: String, maxlength: 300 },
      },
    ],
  },
  { timestamps: true }
);

export const EmergencyPlan = mongoose.model<IEmergencyPlan>(
  'EmergencyPlan',
  emergencyPlanSchema
);
