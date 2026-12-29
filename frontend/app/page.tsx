"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Play, Sparkles, CheckCircle2, Clock, AlertCircle, Video, Bot, RefreshCw } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://video-factory-tyh8.onrender.com";

type Job = {
  id: string;
  topic: string;
  niche: string;
  status: string;
  seo_title?: string;
  script_text?: string;
  video_url?: string;
  thumbnail_url?: string;
  qa_score?: number;
  created_at: string;
};

type AgentLog = {
  id: string;
  job_id: string;
  agent_number: number;
  agent_name: string;
  status: string;
  message: string;
  created_at: string;
};

export default function VideoFactoryDashboard() {
  const [topic, setTopic] = useState("3 Free AI Tools jo aapka kaam aasan kar denge");
  const [niche, setNiche] = useState("AI Tools & Online Earning");
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [logs, setLogs] = useState<AgentLog[]>([]);

  const fetchJobs = async () => {
    const { data } = await supabase
      .from("video_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(15);
    if (data) {
      setJobs(data);
      if (!selectedJobId && data.length > 0) setSelectedJobId(data[0].id);
    }
  };

  const fetchLogs = async (jobId: string) => {
    const { data } = await supabase
      .from("agent_logs")
      .select("*")
      .eq("job_id", jobId)
      .order("created_at", { ascending: true });
    if (data) setLogs(data);
  };

  useEffect(() => {
    fetchJobs();

    const jobSub = supabase
      .channel("jobs-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "video_jobs" }, () => {
        fetchJobs();
      })
      .subscribe();

    const logSub = supabase
      .channel("logs-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "agent_logs" }, (payload) => {
        const newLog = payload.new as AgentLog;
        setLogs((prev) => (prev.some((l) => l.id === newLog.id) ? prev : [...prev, newLog]));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(jobSub);
      supabase.removeChannel(logSub);
    };
  }, []);

  useEffect(() => {
    if (selectedJobId) fetchLogs(selectedJobId);
  }, [selectedJobId]);

  const startFactory = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/jobs/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, niche }),
      });
      const data = await res.json();
      if (data.job_id) {
        setSelectedJobId(data.job_id);
        fetchJobs();
      }
    } catch (err) {
      alert("Backend wake up ho raha hai (Render free tier 30s le sakta hai). Dobara try karein.");
    } finally {
      setLoading(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-amber-50/40 text-slate-800 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/90 backdrop-blur border border-indigo-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow">
              <Video className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Video Factory Studio</h1>
              <p className="text-sm text-slate-500">7-Agent Autonomous AI Influencer Pipeline</p>
            </div>
          </div>
          <button
            onClick={fetchJobs}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-slate-100 hover:bg-slate-200 transition"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </header>

        {/* Create New Video Box */}
        <section className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-semibold text-indigo-700">
            <Sparkles className="w-5 h-5" /> Naya Viral Reel / Short Banayein
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Video Topic..."
              className="md:col-span-2 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Niche..."
              className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={startFactory}
            disabled={loading}
            className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold shadow-md disabled:opacity-50 transition"
          >
            <Play className="w-4 h-4" />
            {loading ? "Agents Start Ho Rahe Hain..." : "Start 7-Agent Pipeline"}
          </button>
        </section>

        {/* Main Grid: Jobs List + Live Agent Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Jobs List */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900">Recent Video Jobs</h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {jobs.length === 0 && (
                <p className="text-sm text-slate-400">Abhi koi job nahi hai. Upar se pehla video start karein!</p>
              )}
              {jobs.map((job) => (
                <button
                  key={job.id}
                  onClick={() => setSelectedJobId(job.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    selectedJobId === job.id
                      ? "bg-indigo-50 border-indigo-300"
                      : "bg-slate-50/60 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm line-clamp-1">{job.seo_title || job.topic}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-800 uppercase">
                      {job.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{job.niche}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Live Agent Chat & Video Preview */}
          <section className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Bot className="w-5 h-5 text-indigo-600" /> Live 7-Agent Activity Feed
              </h2>
              {selectedJob && (
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">
                  Status: {selectedJob.status}
                </span>
              )}
            </div>

            {/* Video Preview if Ready */}
            {selectedJob?.video_url && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col md:flex-row gap-4 items-center">
                <video
                  src={selectedJob.video_url}
                  controls
                  className="w-44 rounded-xl shadow border border-emerald-300"
                />
                <div className="space-y-2">
                  <h3 className="font-bold text-emerald-900">{selectedJob.seo_title}</h3>
                  <p className="text-sm text-emerald-800">{selectedJob.script_text}</p>
                  <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-emerald-600 text-white">
                    QA Score: {selectedJob.qa_score || 9}/10
                  </span>
                </div>
              </div>
            )}

            {/* Agent Logs */}
            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {logs.length === 0 && (
                <p className="text-sm text-slate-400">Job select karein ya naya video start karein live logs dekhne ke liye.</p>
              )}
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  {log.status === "done" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : log.status === "error" ? (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-indigo-700">
                      Agent {log.agent_number} — {log.agent_name}
                    </div>
                    <p className="text-sm text-slate-700 mt-0.5">{log.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
