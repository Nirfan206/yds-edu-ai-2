'use client'

import { useState, useEffect } from 'react'
import { BookOpen, ArrowLeft, CheckCircle2, XCircle, Trophy, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedQuiz, setSelectedQuiz] = useState<any>(null)
  const [quizAnswers, setQuizAnswers] = useState<any>({})
  const [quizResult, setQuizResult] = useState<any>(null)
  const [timeStarted, setTimeStarted] = useState<Date | null>(null)

  useEffect(() => {
    loadQuizzes()
  }, [])

  const loadQuizzes = async () => {
    setLoading(true)
    try {
      const res = await api.get('/public/quizzes')
      const data = res.data || {}

      // Unified backend parsing
      const quizList =
        data.data?.quizzes ||
        data.data ||
        data.quizzes ||
        []

      setQuizzes(Array.isArray(quizList) ? quizList : [])

      if (quizList.length > 0) {
        toast.success(`${quizList.length} quizzes loaded!`)
      }
    } catch (error: any) {
      console.log("Quiz Load Error:", error.message)

      // fallback quizzes
      const fallback = [
        {
          id: 1,
          title: 'General Knowledge Quiz',
          description: 'Test your general knowledge',
          questions: [
            { id: 1, question: 'What is the capital of India?', options: ['Mumbai', 'Delhi', 'Kolkata', 'Chennai'], correct: 1 },
            { id: 2, question: 'Who wrote "Romeo and Juliet"?', options: ['Shakespeare', 'Dickens', 'Tolstoy', 'Hemingway'], correct: 0 },
            { id: 3, question: 'What is 2 + 2?', options: ['3', '4', '5', '6'], correct: 1 },
          ],
        },
        {
          id: 2,
          title: 'Science Quiz',
          description: 'Test your science knowledge',
          questions: [
            { id: 1, question: 'Chemical symbol of water?', options: ['H2O', 'CO2', 'O2', 'NaCl'], correct: 0 },
            { id: 2, question: 'The Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], correct: 1 },
            { id: 3, question: 'Speed of light?', options: ['300,000 km/s', '150,000 km/s', '450,000 km/s', '600,000 km/s'], correct: 0 },
          ],
        }
      ]

      setQuizzes(fallback)
      toast.error("Unable to load quizzes. Showing sample quizzes.")
    } finally {
      setLoading(false)
    }
  }

  const startQuiz = (quiz: any) => {
    setSelectedQuiz(quiz)
    setQuizAnswers({})
    setQuizResult(null)
    setTimeStarted(new Date())
  }

  const submitQuiz = () => {
    if (!selectedQuiz) return

    let score = 0
    const total = selectedQuiz.questions.length
    const correctAnswers: any = {}

    selectedQuiz.questions.forEach((q: any) => {
      correctAnswers[q.id] = q.correct
      if (quizAnswers[q.id] === q.correct) {
        score++
      }
    })

    const percentage = Math.round((score / total) * 100)
    const timeTaken = timeStarted
      ? Math.round((new Date().getTime() - timeStarted.getTime()) / 1000)
      : 0

    setQuizResult({
      score,
      total,
      percentage,
      correctAnswers,
      timeTaken,
    })

    let msg = `Quiz completed! Score: ${score}/${total} (${percentage}%)`
    if (percentage >= 80) msg += ' 🎉 Excellent!'
    else if (percentage >= 60) msg += ' 👍 Good job!'
    else msg += ' 💪 Keep practicing!'

    toast.success(msg)
  }

  const resetQuiz = () => {
    setSelectedQuiz(null)
    setQuizAnswers({})
    setQuizResult(null)
    setTimeStarted(null)
  }

  return (
    <div className="min-h-screen bg-black text-white">

      {/* NAVBAR */}
      <nav className="bg-black/80 backdrop-blur-xl border-b border-green-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/public" className="flex items-center space-x-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl blur opacity-75 animate-pulse"></div>
                <div className="relative bg-gradient-to-r from-green-600 to-emerald-600 p-3 rounded-xl">
                  <BookOpen className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
                  YDS EduAI
                </span>
                <p className="text-xs text-green-400">Free Student Mode</p>
              </div>
            </Link>

            <Link
              href="/auth/login"
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl hover:shadow-2xl hover:shadow-green-500/50 transform hover:scale-105 transition-all font-bold"
            >
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* MAIN */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* BACK LINK */}
        <Link
          href="/public"
          className="inline-flex items-center space-x-2 text-green-400 hover:text-green-300 mb-8"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Back to Services</span>
        </Link>

        <div className="max-w-4xl mx-auto">

          {/* HEADER */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl mb-6">
              <BookOpen className="h-10 w-10 text-white" />
            </div>

            <h1 className="text-5xl font-black mb-4">
              <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
                Free Quizzes
              </span>
            </h1>

            <p className="text-xl text-gray-300">
              Test your knowledge with free interactive quizzes
            </p>
          </div>

          {/* LIST - TAKE - RESULT */}
          {!selectedQuiz ? (
            <QuizList
              quizzes={quizzes}
              loading={loading}
              startQuiz={startQuiz}
            />
          ) : quizResult ? (
            <QuizResults
              quiz={selectedQuiz}
              quizAnswers={quizAnswers}
              quizResult={quizResult}
              resetQuiz={resetQuiz}
            />
          ) : (
            <QuizTaking
              selectedQuiz={selectedQuiz}
              quizAnswers={quizAnswers}
              setQuizAnswers={setQuizAnswers}
              submitQuiz={submitQuiz}
              resetQuiz={resetQuiz}
            />
          )}

        </div>
      </div>
    </div>
  )
}

/*----------------------------------------*/
/* COMPONENTS (NO UI CHANGES)             */
/*----------------------------------------*/

function QuizList({ quizzes, loading, startQuiz }: any) {
  return (
    <div className="space-y-6">
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-400 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading quizzes...</p>
        </div>
      ) : quizzes.length > 0 ? (
        quizzes.map((quiz: any) => (
          <div
            key={quiz.id}
            className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-6 hover:border-green-500/50 transition cursor-pointer"
            onClick={() => startQuiz(quiz)}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">{quiz.title}</h3>
                <p className="text-gray-400 mb-4">{quiz.description}</p>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span>{quiz.questions?.length || 0} questions</span>
                  <span>•</span>
                  <span>Free</span>
                </div>
              </div>
              <div className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl font-bold">
                Start Quiz
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-400">No quizzes available.</p>
        </div>
      )}
    </div>
  )
}

function QuizTaking({ selectedQuiz, quizAnswers, setQuizAnswers, submitQuiz, resetQuiz }: any) {
  return (
    <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-black text-white mb-2">{selectedQuiz.title}</h2>
          <p className="text-gray-400">{selectedQuiz.questions.length} questions</p>
        </div>
        <button
          onClick={resetQuiz}
          className="px-4 py-2 bg-gray-800 rounded-lg text-gray-400 hover:text-white transition"
        >
          Back
        </button>
      </div>

      <div className="space-y-6 mb-8">
        {selectedQuiz.questions.map((q: any, index: number) => (
          <div key={q.id} className="p-6 bg-black/50 rounded-xl border border-green-500/20">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center font-bold text-white">
                {index + 1}
              </div>
              <p className="text-xl font-bold text-white">{q.question}</p>
            </div>

            <div className="space-y-2">
              {q.options.map((opt: string, idx: number) => (
                <label
                  key={idx}
                  className={`flex items-center space-x-3 p-4 rounded-lg cursor-pointer transition ${
                    quizAnswers[q.id] === idx
                      ? 'bg-green-500/20 border-2 border-green-500'
                      : 'bg-gray-800 border-2 border-transparent hover:bg-gray-700'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${q.id}`}
                    value={idx}
                    checked={quizAnswers[q.id] === idx}
                    onChange={() =>
                      setQuizAnswers({ ...quizAnswers, [q.id]: idx })
                    }
                  />
                  <span className="text-gray-300 flex-1">{opt}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={submitQuiz}
        disabled={
          Object.keys(quizAnswers).length < selectedQuiz.questions.length
        }
        className="w-full px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl hover:shadow-2xl hover:shadow-green-500/50 transform hover:scale-[1.02] transition-all font-black text-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Submit Quiz
      </button>
    </div>
  )
}

function QuizResults({ quiz, quizAnswers, quizResult, resetQuiz }: any) {
  return (
    <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-8">
      <div className="text-center mb-8">
        <div
          className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 ${
            quizResult.percentage >= 80
              ? 'bg-green-500/20'
              : quizResult.percentage >= 60
              ? 'bg-yellow-500/20'
              : 'bg-red-500/20'
          }`}
        >
          <Trophy
            className={`h-12 w-12 ${
              quizResult.percentage >= 80
                ? 'text-green-400'
                : quizResult.percentage >= 60
                ? 'text-yellow-400'
                : 'text-red-400'
            }`}
          />
        </div>

        <h2 className="text-4xl font-black text-white mb-4">
          Quiz Complete!
        </h2>

        <div className="text-6xl font-black mb-2">
          <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
            {quizResult.percentage}%
          </span>
        </div>

        <div className="text-2xl text-gray-300 mb-6">
          {quizResult.score} / {quizResult.total} Correct
        </div>

        {quizResult.timeTaken && (
          <div className="text-gray-400 mb-6">
            Time taken: {Math.floor(quizResult.timeTaken / 60)}m{' '}
            {quizResult.timeTaken % 60}s
          </div>
        )}
      </div>

      {/* Review answers */}
      <div className="space-y-4 mb-8">
        {quiz.questions.map((q: any) => {
          const isCorrect = quizAnswers[q.id] === q.correct

          return (
            <div
              key={q.id}
              className={`p-4 rounded-xl border ${
                isCorrect
                  ? 'bg-green-500/10 border-green-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}
            >
              <div className="flex items-start space-x-3">
                {isCorrect ? (
                  <CheckCircle2 className="h-6 w-6 text-green-400 mt-1" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-400 mt-1" />
                )}

                <div className="flex-1">
                  <p className="font-semibold text-white mb-2">{q.question}</p>

                  <div className="space-y-1">
                    {q.options.map((opt: string, idx: number) => (
                      <div
                        key={idx}
                        className={`p-2 rounded ${
                          idx === q.correct
                            ? 'bg-green-500/20 text-green-400 font-bold'
                            : idx === quizAnswers[q.id] && !isCorrect
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-gray-800 text-gray-400'
                        }`}
                      >
                        {opt} {idx === q.correct && '✓'}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex space-x-4">
        <button
          onClick={resetQuiz}
          className="flex-1 px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl hover:shadow-lg font-bold flex items-center justify-center space-x-2"
        >
          <RotateCcw className="h-5 w-5" />
          <span>Try Another Quiz</span>
        </button>
      </div>
    </div>
  )
}
