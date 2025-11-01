import connectDB from "@/lib/mongodb";
import Session from "@/models/Session";

export async function GET(req) {
  await connectDB();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const sessions = await Session.find({
    date: { $gte: startOfMonth, $lte: endOfMonth },
  }).sort({ date: 1 });

  return Response.json(sessions);
}

export async function POST(req) {
  await connectDB();
  const { studentName, duration, date } = await req.json();
  const newSession = await Session.create({ studentName, duration, date });
  return Response.json(newSession);
}

export async function PUT(req) {
  await connectDB();
  const { id, duration } = await req.json();
  const updated = await Session.findByIdAndUpdate(id, { duration }, { new: true });
  return Response.json(updated);
}

export async function DELETE(req) {
  await connectDB();
  const { id } = await req.json();
  await Session.findByIdAndDelete(id);
  return Response.json({ success: true });
}
