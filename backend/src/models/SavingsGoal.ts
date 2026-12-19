import mongoose, { Document, Schema } from 'mongoose';

export interface IGoalContribution {
  amount: number;
  type: 'contribution' | 'withdrawal';
  note?: string;
  date: Date;
}

export interface ISavingsGoal extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  targetDate: Date;
  description?: string;
  history: IGoalContribution[];
  createdAt: Date;
  updatedAt: Date;
}

const savingsGoalSchema = new Schema<ISavingsGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    targetAmount: { type: Number, required: true, min: 1 },
    currentAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    targetDate: { type: Date, required: true },
    description: { type: String, trim: true, maxlength: 300 },
    history: [
      {
        amount: { type: Number, required: true, min: 0.01 },
        type: { type: String, enum: ['contribution', 'withdrawal'], required: true },
        note: { type: String, maxlength: 200 },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const SavingsGoal = mongoose.model<ISavingsGoal>('SavingsGoal', savingsGoalSchema);
