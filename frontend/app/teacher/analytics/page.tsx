'use client'

import Layout from '@/components/Layout'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { BarChart3, TrendingUp, Users, BookOpen } from 'lucide-react'
import { Line, Bar, Radar, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale
)

export default function TeacherAnalyticsPage() {

  // SAFE API CALLS WITH FALLBACK
  const { data: usage } = useQuery({
    queryKey: ['analytics-usage'],
    queryFn: async () => {
      try {
        const res = await api.get('/analytics/student-usage')
        return res.data.data || {}
      } catch {
        return { total: 0 }
      }
    }
  })

  const { data: quizMarks } = useQuery({
    queryKey: ['analytics-quiz-marks'],
    queryFn: async () => {
      try {
        const res = await api.get('/analytics/quiz-marks')
        return res.data.data || {}
      } catch {
        return { attempts: [] }
      }
    }
  })

  const { data: weakSubjects } = useQuery({
    queryKey: ['analytics-weak-subjects'],
    queryFn: async () => {
      try {
        const res = await api.get('/analytics/weak-subjects')
        return res.data.data || { weakSubjects: [] }
      } catch {
        return { weakSubjects: [] }
      }
    }
  })

  const { data: difficulty } = useQuery({
    queryKey: ['analytics-difficulty'],
    queryFn: async () => {
      try {
        const res = await api.get('/analytics/difficulty-heatmap')
        return res.data.data || []
      } catch {
        return []
      }
    }
  })

  // ==========================
  //  GRAPHS WITH SAFE FALLBACK
  // ==========================

  // AI Usage Graph
  const usageData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'AI Questions Asked',
      data: [12, 19, 15, 25, 22, 18, 14], // static demo data
      borderColor: 'rgb(147, 51, 234)',
      backgroundColor: 'rgba(147, 51, 234, 0.1)',
      tension: 0.4,
    }],
  }

  // Quiz Performance
  const quizAttempts = quizMarks?.attempts || []

  const quizData = {
    labels: quizAttempts.map((a: any) => a.studentName?.split(' ')[0] || 'Student'),
    datasets: [
      {
        label: 'Marks Obtained',
        data: quizAttempts.map((a: any) => a.marksObtained || 0),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
      },
      {
        label: 'Total Marks',
        data: quizAttempts.map((a: any) => a.totalMarks || 0),
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
      },
    ],
  }

  // Weak Subjects
  const weakData = weakSubjects?.weakSubjects || []

  const weakSubjectsData = {
    labels: weakData.map((s: any) => `Subject ${s.subjectId}`),
    datasets: [{
      label: 'Performance %',
      data: weakData.map((s: any) => s.percentage || 0),
      backgroundColor: [
        'rgba(239, 68, 68, 0.8)',
        'rgba(245, 101, 101, 0.8)',
        'rgba(251, 146, 60, 0.8)',
        'rgba(251, 191, 36, 0.8)',
      ],
    }],
  }

  // Difficulty Radar
  const difficultyList = Array.isArray(difficulty) ? difficulty : []

  const difficultyData = {
    labels: difficultyList.map((d: any) => d.difficulty?.toUpperCase() || 'N/A'),
    datasets: [{
      label: 'Correct %',
      data: difficultyList.map((d: any) => d.percentage || 0),
      backgroundColor: 'rgba(147, 51, 234, 0.2)',
      borderColor: 'rgb(147, 51, 234)',
      pointBackgroundColor: 'rgb(147, 51, 234)',
    }],
  }

  return (
    <Layout role="TEACHER">
      <div className="px-4 py-6">

        {/* HEADER */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="bg-gradient-to-r from-yellow-600 to-orange-600 p-3 rounded-xl">
              <BarChart3 className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-white">Analytics Dashboard</h1>
              <p className="text-purple-400">Student Performance Insights</p>
            </div>
          </div>
        </div>

        {/* ======= STATS CARDS ======= */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          
          {/* Total AI Activities */}
          <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <Users className="h-8 w-8 opacity-80" />
              <span className="text-3xl font-black">
                {usage?.total || 0}
              </span>
            </div>
            <p className="text-purple-100 font-semibold">Total Activities</p>
          </div>

          {/* Quiz Attempts */}
          <div className="bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <BookOpen className="h-8 w-8 opacity-80" />
              <span className="text-3xl font-black">
                {quizMarks?.totalAttempts || 0}
              </span>
            </div>
            <p className="text-blue-100 font-semibold">Quiz Attempts</p>
          </div>

          {/* Avg Score */}
          <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-8 w-8 opacity-80" />
              <span className="text-3xl font-black">
                {(quizMarks?.averagePercentage || 0).toFixed(1)}%
              </span>
            </div>
            <p className="text-green-100 font-semibold">Avg Score</p>
          </div>

          {/* Weak Subjects */}
          <div className="bg-gradient-to-br from-red-600 to-orange-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <BarChart3 className="h-8 w-8 opacity-80" />
              <span className="text-3xl font-black">
                {weakData.length}
              </span>
            </div>
            <p className="text-red-100 font-semibold">Weak Subjects</p>
          </div>
        </div>

        {/* ======= CHARTS GRID ======= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

          {/* AI Usage Graph */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-purple-500/20 p-6">
            <h2 className="text-xl font-black text-white mb-4">AI Usage Trend</h2>
            <Line data={usageData} />
          </div>

          {/* Quiz Performance */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-blue-500/20 p-6">
            <h2 className="text-xl font-black text-white mb-4">Quiz Performance</h2>
            <Bar data={quizData} />
          </div>

          {/* Weak Subjects */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-red-500/20 p-6">
            <h2 className="text-xl font-black text-white mb-4">Weak Subjects</h2>
            <Doughnut data={weakSubjectsData} />
          </div>

          {/* Difficulty Radar */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-6">
            <h2 className="text-xl font-black text-white mb-4">Difficulty Analysis</h2>
            <Radar data={difficultyData} />
          </div>
        </div>
      </div>
    </Layout>
  )
}
