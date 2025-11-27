'use client'

import { useState } from 'react'
import { Brain, Code, BookOpen, ArrowRight, Sparkles, Rocket } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function PublicPage() {
  /* ----------------------------------------
     STATES
  ---------------------------------------- */

  // Doubt Solver
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [doubtLoading, setDoubtLoading] = useState(false)

  // Coding Lab
  const [code, setCode] = useState('print("Hello, World!")')
  const [language, setLanguage] = useState('python')
  const [output, setOutput] = useState('')
  const [codeLoading, setCodeLoading] = useState(false)

  // Quizzes
  const [quizzes, setQuizzes] = useState<any[]>([])
  const [quizLoading, setQuizLoading] = useState(false)
  const [selectedQuiz, setSelectedQuiz] = useState<any>(null)
  const [quizAnswers, setQuizAnswers] = useState<any>({})
  const [quizResult, setQuizResult] = useState<any>(null)

  // Career Guidance
  const [interests, setInterests] = useState('')
  const [skills, setSkills] = useState('')
  const [education, setEducation] = useState('')
  const [guidance, setGuidance] = useState('')
  const [guidanceLoading, setGuidanceLoading] = useState(false)

  /* ----------------------------------------
     AI DOUBT SOLVER
  ---------------------------------------- */

  const handleDoubtSolver = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!question.trim()) {
      toast.error('Please enter a question')
      return
    }

    setDoubtLoading(true)

    try {
      const res = await api.post('/public/doubt-solver', { question })
      const data = res.data || {}

      const answerText =
        data.data?.answer ||
        data.answer ||
        data.output ||
        'Answer received!'

      setAnswer(answerText)
      toast.success('Answer received!')
    } catch (error: any) {
      const errMsg =
        error.response?.data?.message ||
        'Failed to get answer'

      toast.error(errMsg)
      setAnswer('Sorry, I could not process your question.')
    } finally {
      setDoubtLoading(false)
    }
  }

  /* ----------------------------------------
     CODING LAB
  ---------------------------------------- */

  const handleRunCode = async () => {
    if (!code.trim()) {
      toast.error("Please enter some code")
      return
    }

    setOutput('')
    setCodeLoading(true)

    try {
      const res = await api.post('/public/coding-lab', {
        code,
        language,
        input: '',
      })

      const data = res.data || {}

      const result =
        data.stdout ||
        data.output ||
        data.data?.output ||
        data.data?.stdout ||
        data.message ||
        'Code executed successfully!'

      setOutput(result)
      toast.success('Code executed!')
    } catch (error: any) {
      const errMsg = error.response?.data?.message || 'Code execution failed'
      toast.error(errMsg)
      setOutput('Error: ' + errMsg)
    } finally {
      setCodeLoading(false)
    }
  }

  /* ----------------------------------------
     QUIZZES - SAMPLE
  ---------------------------------------- */

  const loadQuizzes = () => {
    setQuizLoading(true)

    const sample = [
      {
        id: 1,
        title: 'General Knowledge Quiz',
        questions: [
          {
            id: 1,
            question: 'What is the capital of India?',
            options: ['Mumbai', 'Delhi', 'Kolkata', 'Chennai'],
            correct: 1
          },
          {
            id: 2,
            question: 'Who wrote "Romeo and Juliet"?',
            options: ['Shakespeare', 'Dickens', 'Tolstoy', 'Hemingway'],
            correct: 0
          }
        ]
      },
      {
        id: 2,
        title: 'Science Quiz',
        questions: [
          {
            id: 1,
            question: 'Chemical symbol for water?',
            options: ['H2O', 'CO2', 'O2', 'NaCl'],
            correct: 0
          }
        ]
      }
    ]

    setQuizzes(sample)
    setQuizLoading(false)
    toast.success('Quizzes loaded!')
  }

  const startQuiz = (quiz: any) => {
    setSelectedQuiz(quiz)
    setQuizAnswers({})
    setQuizResult(null)
  }

  const submitQuiz = () => {
    if (!selectedQuiz) return

    let score = 0
    let total = selectedQuiz.questions.length

    selectedQuiz.questions.forEach((q: any) => {
      if (quizAnswers[q.id] === q.correct) {
        score++
      }
    })

    const percentage = Math.round((score / total) * 100)
    setQuizResult({ score, total, percentage })

    toast.success(`Score: ${score}/${total} (${percentage}%)`)
  }

  /* ----------------------------------------
     CAREER GUIDANCE
  ---------------------------------------- */

  const handleCareerGuidance = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!interests.trim() || !skills.trim() || !education.trim()) {
      toast.error("Fill all fields")
      return
    }

    setGuidanceLoading(true)

    try {
      const res = await api.post('/public/career-guidance', {
        interests,
        skills,
        education,
      })

      const data = res.data || {}

      const result =
        data.data?.guidance ||
        data.guidance ||
        data.output ||
        'Guidance received!'

      setGuidance(result)
      toast.success('Career guidance generated!')
    } catch (error: any) {
      const errMsg =
        error.response?.data?.message ||
        'Failed to get career guidance'

      toast.error(errMsg)
      setGuidance('Sorry, I could not generate guidance.')
    } finally {
      setGuidanceLoading(false)
    }
  }

  /* ----------------------------------------
     UI (No Changes Made)
  ---------------------------------------- */

  return (
    <div className="min-h-screen bg-black text-white">

      {/* Navigation */}
      <nav className="bg-black/80 backdrop-blur-xl border-b border-purple-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">

            <Link href="/" className="flex items-center space-x-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl blur opacity-75 animate-pulse"></div>
                <div className="relative bg-gradient-to-r from-purple-600 to-pink-600 p-3 rounded-xl">
                  <Brain className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
                  YDS EduAI
                </span>
                <p className="text-xs text-purple-400">Free Student Mode</p>
              </div>
            </Link>

            <Link
              href="/auth/login"
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl hover:shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all font-bold"
            >
              Login
            </Link>

          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 px-6 py-3 rounded-full mb-8">
            <Sparkles className="h-5 w-5 text-yellow-400" />
            <span className="text-yellow-400 font-bold">Free Access - No Login Required</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-black mb-6">
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
              Free Student Mode
            </span>
          </h1>

          <p className="text-2xl text-gray-300 mb-8">
            Access AI-powered learning tools for free. Perfect for students across India.
          </p>
        </div>
      </section>

      {/* SERVICES */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">

          {/* AI Doubt Solver */}
          <Link href="/public/doubt-solver" className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-purple-500/20 p-8 hover:border-purple-500/50 transition group">
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Brain className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4">AI Doubt Solver</h3>
            <p className="text-gray-400 mb-6">Get instant answers to your educational questions</p>
            <div className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl hover:shadow-lg font-bold text-center">
              Open Doubt Solver →
            </div>
          </Link>

          {/* Coding Lab */}
          <Link href="/public/coding-lab" className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-blue-500/20 p-8 hover:border-blue-500/50 transition group">
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Code className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4">Coding Lab</h3>
            <p className="text-gray-400 mb-6">Practice coding with AI assistance</p>
            <div className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl hover:shadow-lg font-bold text-center">
              Open Coding Lab →
            </div>
          </Link>

          {/* Free Quizzes */}
          <Link href="/public/quizzes" className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-8 hover:border-green-500/50 transition group">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <BookOpen className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4">Free Quizzes</h3>
            <p className="text-gray-400 mb-6">Test your knowledge with free quizzes</p>
            <div className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl hover:shadow-lg font-bold text-center">
              Open Quizzes →
            </div>
          </Link>

          {/* Career Guidance */}
          <Link href="/public/career-guidance" className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-yellow-500/20 p-8 hover:border-yellow-500/50 transition group">
            <div className="bg-gradient-to-r from-yellow-600 to-orange-600 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Rocket className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white mb-4">Career Guidance</h3>
            <p className="text-gray-400 mb-6">Get personalized career advice</p>
            <div className="w-full px-6 py-3 bg-gradient-to-r from-yellow-600 to-orange-600 rounded-xl hover:shadow-lg font-bold text-center">
              Open Career Guidance →
            </div>
          </Link>

        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 rounded-3xl p-12 text-center">
          <h2 className="text-4xl font-black text-white mb-4">Want Full Access?</h2>
          <p className="text-xl text-white/90 mb-8">Login to access all 15 AI services</p>

          <Link
            href="/auth/login"
            className="inline-flex items-center space-x-2 px-8 py-4 bg-white text-purple-600 rounded-xl hover:shadow-2xl font-black"
          >
            <span>Get Full Access</span>
            <ArrowRight className="h-5 w-5" />
          </Link>

        </div>
      </section>

    </div>
  )
}
