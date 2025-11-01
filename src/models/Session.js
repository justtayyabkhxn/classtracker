import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true },
    duration: {
      type: Number,
      required: true,
      enum: [0, 1, 1.25, 1.5, 1.75, 2],
    },
    date: { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Session ||
  mongoose.model("Session", sessionSchema);
