import mongoose, { Document, Schema } from 'mongoose';

export interface IAIMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  source?: 'gemini' | 'fallback';
}

export interface IAIConversation extends Document {
  userId: mongoose.Types.ObjectId;
  messages: IAIMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const aiConversationSchema = new Schema<IAIConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant'], required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        source: { type: String, enum: ['gemini', 'fallback'] },
      },
    ],
  },
  { timestamps: true }
);

export const AIConversation = mongoose.model<IAIConversation>(
  'AIConversation',
  aiConversationSchema
);
