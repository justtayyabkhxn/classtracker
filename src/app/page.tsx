"use client";

import React, { useEffect, useState, FormEvent, JSX } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Session {
  _id: string;
  studentName: string;
  duration: number;
  date: string;
}

interface FormData {
  studentName: string;
  duration: number;
  date: string;
}

export default function ClassTrackerPage(): JSX.Element {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [editing, setEditing] = useState<Session | null>(null);
  const [form, setForm] = useState<FormData>({
    studentName: "",
    duration: 1,
    date: new Date().toISOString().slice(0, 10),
  });

  const durations: number[] = [0, 1, 1.25, 1.5, 1.75, 2];

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions(): Promise<void> {
    setLoading(true);
    try {
      const res = await fetch("/api/sessions");
      const data: Session[] = await res.json();
      setSessions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function resetForm(): void {
    setForm({
      studentName: "",
      duration: 1,
      date: new Date().toISOString().slice(0, 10),
    });
    setEditing(null);
  }

  async function handleSubmit(e?: FormEvent): Promise<void> {
    e?.preventDefault();
    try {
      if (editing) {
        await fetch(`/api/sessions`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editing._id,
            studentName: form.studentName,
            duration: form.duration,
            date: form.date,
          }),
        });
      } else {
        await fetch(`/api/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      }
      await fetchSessions();
      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/api/sessions`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await fetchSessions();
  }

  function startEdit(session: Session): void {
    setEditing(session);
    setForm({
      studentName: session.studentName,
      duration: session.duration,
      date: new Date(session.date).toISOString().slice(0, 10),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const grouped = sessions.reduce<Record<string, Session[]>>((acc, s) => {
    const iso = new Date(s.date).toISOString().slice(0, 10);
    if (!acc[iso]) acc[iso] = [];
    acc[iso].push(s);
    return acc;
  }, {});

  const dayBadge = (duration: number): string => {
    if (duration === 0)
      return "bg-rose-700/20 text-rose-400 border border-rose-600/30";
    if (duration <= 1)
      return "bg-amber-700/20 text-amber-400 border border-amber-600/30";
    if (duration <= 1.5)
      return "bg-yellow-700/20 text-yellow-400 border border-yellow-600/30";
    if (duration <= 1.75)
      return "bg-blue-700/20 text-blue-400 border border-blue-600/30";
    return "bg-emerald-700/20 text-emerald-400 border border-emerald-600/30";
  };

  const isSunday = (isoDate: string): boolean =>
    new Date(isoDate).getDay() === 0;

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const monthDays: string[] = Array.from({ length: end.getDate() }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth(), i + 1)
      .toISOString()
      .slice(0, 10)
  );

  // Calculate monthly statistics
  const totalAbsences = sessions.filter((s) => s.duration === 0).length;
  const sundaySessions = sessions.filter((s) => {
    const date = new Date(s.date);
    return date.getDay() === 0 && s.duration > 0;
  }).length;
  const netAbsences = Math.max(0, totalAbsences - sundaySessions);
  const totalClasses = sessions.filter((s) => s.duration > 0).length;
  const totalHours = sessions.reduce((sum, s) => sum + s.duration, 0);
  const avgDuration = totalClasses > 0 ? (totalHours / totalClasses).toFixed(2) : "0";

  return (
    <div className="min-h-screen bg-[#0f1115] text-gray-200 p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Class Tracker
            </h1>
            <p className="text-sm text-gray-500">
              Monitor your sessions this month with precision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2 items-center text-xs text-gray-400">
              <span className="px-2 py-1 rounded bg-emerald-700/20 text-emerald-400 border border-emerald-600/30">
                ≥1.75h
              </span>
              <span className="px-2 py-1 rounded bg-blue-700/20 text-blue-400 border border-blue-600/30">
                1.5h
              </span>
              <span className="px-2 py-1 rounded bg-yellow-700/20 text-yellow-400 border border-yellow-600/30">
                &lt;1.5h
              </span>
              <span className="px-2 py-1 rounded bg-rose-700/20 text-rose-400 border border-rose-600/30">
                Absent
              </span>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="ml-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 transition shadow-md"
            >
              + Add Entry
            </button>
          </div>
        </div>

        {/* Monthly Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-indigo-600/20 to-indigo-900/20 rounded-xl p-4 border border-indigo-600/30"
          >
            <div className="text-sm text-indigo-300 mb-1">Total Classes</div>
            <div className="text-3xl font-bold text-white">{totalClasses}</div>
            <div className="text-xs text-indigo-400 mt-1">{totalHours.toFixed(1)} hours total</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-emerald-600/20 to-emerald-900/20 rounded-xl p-4 border border-emerald-600/30"
          >
            <div className="text-sm text-emerald-300 mb-1">Avg Duration</div>
            <div className="text-3xl font-bold text-white">{avgDuration}h</div>
            <div className="text-xs text-emerald-400 mt-1">per class session</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-rose-600/20 to-rose-900/20 rounded-xl p-4 border border-rose-600/30"
          >
            <div className="text-sm text-rose-300 mb-1">Absences</div>
            <div className="text-3xl font-bold text-white">{totalAbsences}</div>
            {sundaySessions > 0 && (
              <div className="text-xs text-rose-400 mt-1">
                {sundaySessions} covered by Sunday
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className={`bg-gradient-to-br rounded-xl p-4 border ${
              netAbsences === 0
                ? "from-emerald-600/20 to-emerald-900/20 border-emerald-600/30"
                : "from-amber-600/20 to-amber-900/20 border-amber-600/30"
            }`}
          >
            <div className={`text-sm mb-1 ${netAbsences === 0 ? "text-emerald-300" : "text-amber-300"}`}>
              Net Absences
            </div>
            <div className="text-3xl font-bold text-white">{netAbsences}</div>
            <div className={`text-xs mt-1 ${netAbsences === 0 ? "text-emerald-400" : "text-amber-400"}`}>
              {netAbsences === 0 ? "All covered!" : "after Sunday coverage"}
            </div>
          </motion.div>
        </div>

        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="bg-[#181b21] rounded-xl p-5 shadow-md border border-gray-700"
            >
              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              >
                {/* Student Name */}
                <input
                  required
                  value={form.studentName}
                  onChange={(e) =>
                    setForm({ ...form, studentName: e.target.value })
                  }
                  placeholder="Student name"
                  className="col-span-1 sm:col-span-2 lg:col-span-2 p-3 rounded-lg border border-gray-700 bg-[#0f1115] text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 outline-none text-sm sm:text-base"
                />

                {/* Duration */}
                <select
                  value={form.duration}
                  onChange={(e) =>
                    setForm({ ...form, duration: parseFloat(e.target.value) })
                  }
                  className="p-3 rounded-lg border border-gray-700 bg-[#0f1115] text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none text-sm sm:text-base"
                >
                  {durations.map((d) => (
                    <option key={d} value={d} className="bg-[#181b21]">
                      {d} {d === 0 ? "(absent)" : d === 1 ? "hour" : "hours"}
                    </option>
                  ))}
                </select>

                {/* Date */}
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="p-3 rounded-lg border border-gray-700 bg-[#0f1115] text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none text-sm sm:text-base"
                />

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row justify-end col-span-1 sm:col-span-2 lg:col-span-4 gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      resetForm();
                    }}
                    className="px-4 py-2 text-sm rounded-lg border border-gray-700 hover:bg-gray-800 w-full sm:w-auto"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition w-full sm:w-auto"
                  >
                    {editing ? "Update" : "Save"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {monthDays.map((isoDate) => {
            const items = grouped[isoDate] || [];
            const dateObj = new Date(isoDate);
            const dayNum = dateObj.getDate();
            const dayName = dateObj.toLocaleDateString("en-IN", {
              weekday: "short",
            });
            const sunday = isSunday(isoDate);
            const best = items.length
              ? Math.max(...items.map((i) => i.duration))
              : null;

            return (
              <motion.div
                key={isoDate}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                whileHover={{ scale: 1.02 }}
                className={`p-4 rounded-xl border shadow-sm transition-all ${
                  sunday
                    ? "bg-[#181b21] text-gray-500 border-gray-700 border-dashed"
                    : "bg-[#1b1e24] border-gray-700 hover:border-indigo-600"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm text-gray-500">{dayName}</div>
                    <div className="text-lg font-semibold text-gray-100">
                      {dayNum}
                    </div>
                    <div className="text-xs text-gray-600">
                      {dateObj.toLocaleDateString("en-IN", {
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>

                  <div>
                    {sunday ? (
                      <span className="text-xs font-medium">Sunday</span>
                    ) : (
                      <motion.span
                        whileHover={{ scale: 1.1 }}
                        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          best === null
                            ? "bg-gray-800 text-gray-600 border border-gray-700"
                            : dayBadge(best)
                        }`}
                      >
                        {best === null ? "No data" : `${best}h`}
                      </motion.span>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {items.length === 0 && !sunday && (
                    <div className="text-xs text-gray-500">
                      No entries for this day
                    </div>
                  )}
                  {items.map((it) => (
                    <div
                      key={it._id}
                      className="flex items-center justify-between bg-[#0f1115] p-2 rounded-lg border border-gray-700"
                    >
                      <div>
                        <div className="text-sm font-medium text-gray-100">
                          {it.studentName}
                        </div>
                        {/* <div className="text-xs text-gray-500">
                          {new Date(it.date).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div> */}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded text-xs ${dayBadge(
                            it.duration
                          )}`}
                        >
                          {it.duration}h
                        </span>
                        <button
                          onClick={() => startEdit(it)}
                          className="text-xs px-2 py-1 border border-gray-700 rounded hover:bg-gray-800"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(it._id)}
                          className="text-xs px-2 py-1 border border-gray-700 rounded text-rose-400 hover:bg-rose-900/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        <p className="text-center text-xs text-gray-500 pt-4">
          Month:{" "}
          {now.toLocaleString("en-IN", { month: "long", year: "numeric" })}—
          Sundays are off.
        </p>
      </div>

      <button
        onClick={() => {
          resetForm();
          setShowForm(true);
        }}
        className="fixed right-6 bottom-6 md:hidden inline-flex items-center justify-center h-14 w-14 rounded-full shadow-lg bg-indigo-600 text-white text-2xl"
      >
        +
      </button>
    </div>
  );
}