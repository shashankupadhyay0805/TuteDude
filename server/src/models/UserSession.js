import mongoose from 'mongoose'

const UserSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true, unique: true },
    lastSeenAt: { type: Date, required: true },
    lastPosition: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
  },
  { timestamps: true }
)

export const UserSession =
  mongoose.models.UserSession ?? mongoose.model('UserSession', UserSessionSchema)

