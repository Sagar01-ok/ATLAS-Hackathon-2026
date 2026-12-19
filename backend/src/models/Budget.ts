import mongoose, { Document, Schema } from 'mongoose';
import { EXPENSE_CATEGORIES, ExpenseCategory } from './Transaction.js';

export interface ICategoryLimit {
  category: ExpenseCategory;
  limit: number;
}

export interface IBudget extends Document {
  userId: mongoose.Types.ObjectId;
  month: string; // Format: YYYY-MM
  totalLimit: number;
  alertThresholdPercent: number;
  categoryLimits: ICategoryLimit[];
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    totalLimit: { type: Number, required: true, min: 0 },
    alertThresholdPercent: { type: Number, default: 80, min: 10, max: 100 },
    categoryLimits: [
      {
        category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
        limit: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, month: 1 }, { unique: true });

export const Budget = mongoose.model<IBudget>('Budget', budgetSchema);
