'use client'

import Layout from '@/components/Layout'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import api from '@/lib/api'
import { Clock, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function QuizPage() {
  const params = useParams()
  const router = useRouter()

  const [answers, setAnswers] = useState<any>({})
  const [timeLeft, setTimeLeft] = useState(0)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [cheatingEvents, setCheatingEvents] = useState<any[]>([])

  const quizId = params?.id

  // Fetch Quiz Safely
  const { data: quiz } = useQuery({
    queryKey: ['quiz', quizId],
    enabled: !!quizId,
    queryFn: () =>
      api.get(`/quiz/${quizId}`).then(res => res?.data?.data || {}),
  })

  // Start Quiz
  const startQuiz = useMutation({
    mutationFn: () => api.post(`/quiz/${quizId}/start`),
    onSuccess: (response) => {
      const data = response?.data?.data
      if (!data?._id) return toast.error("Could not start quiz")

      setAttemptId(data._id)

      const duration = quiz?.settings?.duration || 60
      setTimeLeft(duration * 60)

      toast.success("Quiz started!")
    },
    onError: () => toast.error("Failed to start quiz"),
  })

  // Anti-Cheat
  useEffect(() => {
    if (!attemptId) return

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"

    const sendEvent = (eventType: string, details: string) => {
      const payload = {
        attemptId,
        eventType,
        details,
        time: Date.now(),
      }

      try {
        navigator.sendBeacon(`${API_BASE}/quiz/anti-cheat`, JSON.stringify(payload))
      } catch (_) {}

      setCheatingEvents(prev => [...prev, { ...payload, timestamp: new Date() }])
    }

    const handleVisibility = () => {
      if (document.hidden) sendEvent("tab_hidden", "Switched tab")
      else sendEvent("tab_visible", "Returned to tab")
    }

    const handleBlur = () => sendEvent("window_blur", "Window lost focus")

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault()
      sendEvent("copy_attempt", "Copy blocked")
    }

    const handleRightClick = (e: MouseEvent) => {
      e.preventDefault()
      sendEvent("right_click", "Right click blocked")
    }

    document.addEventListener("visibilitychange", handleVisibility)
    window.addEventListener("blur", handleBlur)
    document.addEventListener("copy", handleCopy)
    document.addEventListener("contextmenu", handleRightClick)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility)
      window.removeEventListener("blur", handleBlur)
      document.removeEventListener("copy", handleCopy)
      document.removeEventListener("contextmenu", handleRightClick)
    }
  }, [attemptId])

  // Timer
  useEffect(() => {
    if (!attemptId || timeLeft <= 0) return

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleAutoSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [attemptId, timeLeft])

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  // Submit Quiz
  const submitQuiz = useMutation({
    mutationFn: () =>
      api.post(`/quiz/${attemptId}/submit`, {
        answers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId,
          answer,
        })),
        cheatingEvents,
      }),
    onSuccess: () => {
      toast.success("Quiz submitted!")
      router.push('/student/quiz')
    },
    onError: () => toast.error("Failed to submit quiz"),
  })

  const handleAutoSubmit = () => {
    toast.error("Time up! Auto submitting...")
    submitQuiz.mutate()
  }

  if (!quiz)
    return (
      <Layout role="STUDENT">
        <div className="p-6 text-white">Loading quiz...</div>
      </Layout>
    )

  // Start page
  if (!attemptId) {
    return (
      <Layout role="STUDENT">
        <div className="px-4 py-6 max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-purple-500/20 p-8">
            <h1 className="text-3xl font-black text-white mb-4">{quiz.title}</h1>
            <p className="text-gray-400 mb-6">{quiz.description}</p>

            <div className="space-y-3 text-gray-300 mb-8">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-purple-400" />
                <span>Duration: {quiz.settings?.duration || 60} mins</span>
              </div>
              <div>Questions: {quiz.questions?.length || 0}</div>
              <div>Total Marks: {quiz.settings?.totalMarks || 0}</div>
            </div>

            <button
              onClick={() => startQuiz.mutate()}
              disabled={startQuiz.isPending}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-bold"
            >
              {startQuiz.isPending ? "Starting..." : "Start Quiz"}
            </button>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout role="STUDENT">
      <div className="px-4 py-6 max-w-4xl mx-auto">

        {/* Timer + cheat warnings */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center bg-red-600/30 px-6 py-3 rounded-xl space-x-3">
            <Clock className="h-6 w-6 text-white" />
            <span className="text-2xl font-black">{formatTime(timeLeft)}</span>
          </div>

          {cheatingEvents.length > 0 && (
            <div className="flex items-center space-x-2 bg-red-500/20 border border-red-500/50 px-4 py-2 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-red-400" />
              <span className="text-red-400 font-bold">
                {cheatingEvents.length} warning(s)
              </span>
            </div>
          )}
        </div>

        {/* Questions */}
        <div className="space-y-6">
          {quiz.questions?.map((q: any, index: number) => (
            <div key={q._id} className="bg-gradient-to-br from-gray-900 to-black border border-purple-500/20 p-6 rounded-xl">

              <div className="flex justify-between mb-4">
                <h3 className="text-xl font-bold text-white">
                  Question {index + 1}: {q.question}
                </h3>
                <span className="text-purple-400 font-bold">{q.marks} marks</span>
              </div>

              {/* MCQ */}
              {q.type === 'mcq' ? (
                <div className="space-y-3">
                  {q.options?.map((opt: string, idx: number) => (
                    <label
                      key={idx}
                      className="flex items-center p-3 rounded-lg bg-black/40 border border-purple-500/20 cursor-pointer hover:bg-purple-500/10"
                    >
                      <input
                        type="radio"
                        name={q._id}
                        value={opt}
                        checked={answers[q._id] === opt}
                        onChange={(e) =>
                          setAnswers({ ...answers, [q._id]: e.target.value })
                        }
                        className="mr-3"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  value={answers[q._id] || ''}
                  onChange={(e) =>
                    setAnswers({ ...answers, [q._id]: e.target.value })
                  }
                  className="w-full bg-black/40 border border-purple-500/30 rounded-lg px-4 py-3"
                  rows={4}
                  placeholder="Your answer..."
                />
              )}
            </div>
          ))}
        </div>

        {/* Submit */}
        <button
          onClick={() => submitQuiz.mutate()}
          disabled={submitQuiz.isPending}
          className="w-full py-4 mt-8 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl font-bold"
        >
          {submitQuiz.isPending ? "Submitting..." : "Submit Quiz"}
        </button>
      </div>
    </Layout>
  )
}
