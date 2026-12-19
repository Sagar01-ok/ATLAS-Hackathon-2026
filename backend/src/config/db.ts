import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI is not configured. Please set MONGODB_URI in backend/.env to connect to MongoDB Atlas.'
    );
  }
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB');
}
