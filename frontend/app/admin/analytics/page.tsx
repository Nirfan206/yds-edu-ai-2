"use client";

import Layout from "@/components/Layout";
import { BarChart3, Users, Brain } from "lucide-react";
import { Bar, Line } from "react-chartjs-2";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

// ------------------------
// MAIN COMPONENT
// ------------------------

export default function AdminAnalyticsPage() {
  // BAR CHART — system statistics
  const systemData = {
    labels: ["Colleges", "Students", "Teachers", "Content", "Quizzes"],
    datasets: [
      {
        label: "System Statistics",
        data: [25, 1250, 150, 500, 200],
        backgroundColor: [
          "rgba(147, 51, 234, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(34, 197, 94, 0.8)",
          "rgba(251, 191, 36, 0.8)",
          "rgba(239, 68, 68, 0.8)",
        ],
        borderRadius: 8,
      },
    ],
  };

  // LINE CHART — AI usage
  const usageTrend = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "AI Usage",
        data: [1200, 1900, 1500, 2500, 2200, 3000],
        borderColor: "#9333EA",
        backgroundColor: "rgba(147, 51, 234, 0.2)",
        tension: 0.4,
        borderWidth: 3,
        pointRadius: 4,
        pointBackgroundColor: "#9333EA",
      },
    ],
  };

  return (
    <Layout role="SUPER_ADMIN">
      <div className="px-4 py-6">

        {/* PAGE HEADER */}
        <div className="flex items-center space-x-3 mb-8">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-3 rounded-xl shadow-lg shadow-purple-500/30">
            <BarChart3 className="h-7 w-7 text-white" />
          </div>

          <div>
            <h1 className="text-4xl font-black text-white">System Analytics</h1>
            <p className="text-purple-400 text-sm">Complete platform overview</p>
          </div>
        </div>

        {/* STAT CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <StatCard number="25" label="Colleges" color="from-purple-600 to-pink-600" icon={<Users />} />
          <StatCard number="1,250" label="Students" color="from-blue-600 to-cyan-600" icon={<Users />} />
          <StatCard number="150" label="Teachers" color="from-green-600 to-emerald-600" icon={<Users />} />
          <StatCard number="12.5K" label="AI Queries" color="from-yellow-600 to-orange-600" icon={<Brain />} />
        </div>

        {/* CHART GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="System Statistics">
            <Bar
              data={systemData}
              options={{
                plugins: { legend: { labels: { color: "#fff" } } },
                scales: {
                  x: { ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
                  y: { ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
                },
              }}
            />
          </ChartCard>

          <ChartCard title="AI Usage Trend">
            <Line
              data={usageTrend}
              options={{
                plugins: { legend: { labels: { color: "#fff" } } },
                scales: {
                  x: { ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
                  y: { ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
                },
              }}
            />
          </ChartCard>
        </div>

      </div>
    </Layout>
  );
}

// ------------------------
// REUSABLE COMPONENTS
// ------------------------

interface StatCardProps {
  number: string;
  label: string;
  color: string;
  icon: React.ReactNode;
}

function StatCard({ number, label, color, icon }: StatCardProps) {
  return (
    <div className={`bg-gradient-to-br ${color} rounded-2xl p-6 text-white shadow-lg shadow-purple-500/20`}>
      <div className="mb-2 opacity-80">{icon}</div>
      <div className="text-3xl font-black">{number}</div>
      <p className="text-white/70">{label}</p>
    </div>
  );
}

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
}

function ChartCard({ title, children }: ChartCardProps) {
  return (
    <div className="bg-gradient-to-br from-gray-900 to-black p-6 rounded-2xl border border-purple-500/20 shadow-xl">
      <h2 className="text-xl font-black text-white mb-4">{title}</h2>
      {children}
    </div>
  );
}
