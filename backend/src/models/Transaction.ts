import mongoose, { Document, Schema } from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Entertainment',
  'Shopping',
  'Subscriptions',
  'Health',
  'Personal care',
  'Travel',
  'Miscellaneous',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  description: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  date: Date;
  notes?: string;
  isRecurring: boolean;
  aiSuggested: boolean;
  aiConfidence?: 'high' | 'medium' | 'low';
  aiExplanation?: string;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, required: true, default: 'INR', uppercase: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true, default: 'Miscellaneous' },
    date: { type: Date, required: true, default: Date.now, index: true },
    notes: { type: String, trim: true, maxlength: 500 },
    isRecurring: { type: Boolean, default: false },
    aiSuggested: { type: Boolean, default: false },
    aiConfidence: { type: String, enum: ['high', 'medium', 'low'] },
    aiExplanation: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
