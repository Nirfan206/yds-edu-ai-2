'use client'

import { useState, useEffect } from 'react'
import { Code, ArrowLeft, Play, CheckCircle2, Copy } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function CodingLabPage() {
  const [code, setCode] = useState('print("Hello, World!")')
  const [language, setLanguage] = useState('python')
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [isHtml, setIsHtml] = useState(false)
  const [codeHistory, setCodeHistory] = useState<
    Array<{ code: string; language: string; output: string }>
  >([])

  useEffect(() => {
    console.log('Output changed:', output)
  }, [output])

  const templates: any = {
    python: 'print("Hello, World!")\n\n# Write your Python code here',
    java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}',
    c: '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}',
    cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}',
    javascript: 'console.log("Hello, World!");\n\n// Write your JavaScript code here',
    node: 'console.log("Hello, World!");\n\n// Write your Node.js code here',
    html: '<!DOCTYPE html>\n<html>\n<head>\n<title>Hello</title>\n</head>\n<body>\n<h1>Hello, World!</h1>\n</body>\n</html>',
    sql: 'SELECT * FROM users;',
    mongodb: 'db.users.find({})',
    jquery: '$("#app").text("Hello World");'
  }

  // ==================================================
  // ✅ FIXED FULL WORKING handleRunCode
  // ==================================================
  const handleRunCode = async () => {
    if (!code.trim()) return toast.error('Please write some code')

    setLoading(true)
    setOutput('')
    setIsHtml(false)

    try {
      const res = await api.post('/public/coding-lab', {
        code,
        language,
        input: ''
      })

      const data: any = res.data || {}
      console.log('Execution Response:', data)

      let result = ''
      let isError = false

      // ========== HTML OUTPUT ==========
      if (data.output_type === 'html' || data.html || language === 'html') {
        setIsHtml(true)
        result = data.html || data.stdout || data.output || ''
        toast.success('HTML generated!')
      }

      // ========== ERROR OUTPUT ==========
      else if (
        (data.stderr && data.stderr.trim()) ||
        (data.error && data.error.trim()) ||
        (data.data?.error && data.data.error.trim())
      ) {
        isError = true
        result = `Error:\n${data.stderr || data.error || data.data?.error}`
        toast.error('Code execution error')
      }

      // ========== NORMAL OUTPUT ==========
      else {
        result =
          data.stdout ||
          data.output ||
          data.data?.output ||
          data.data?.stdout ||
          data.data?.output_text ||
          'Code executed successfully (no output)'
        toast.success('Code executed!')
      }

      // ========== DISPLAY OUTPUT ==========
      setOutput('')
      setTimeout(() => setOutput(result), 20)

      // ========== SAVE HISTORY ==========
      setCodeHistory(prev => {
        const item = { code, language, output: result }
        return [item, ...prev].slice(0, 5)
      })
    } catch (err: any) {
      console.error('Execution error:', err)

      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        'Execution failed'

      setOutput(`Error:\n${msg}`)
      toast.error('Execution failed')
    } finally {
      setLoading(false)
    }
  }

  const handleTemplate = () => {
    setCode(templates[language] || '')
  }

  const copyCode = () => {
    navigator.clipboard.writeText(code)
    toast.success('Code copied!')
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Navigation */}
      <nav className="bg-black/80 backdrop-blur-xl border-b border-blue-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/public" className="flex items-center space-x-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl blur opacity-75 animate-pulse"></div>
                <div className="relative bg-gradient-to-r from-blue-600 to-cyan-600 p-3 rounded-xl">
                  <Code className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black bg-gradient-to-r from-blue-400 via-cyan-400 to-green-400 bg-clip-text text-transparent">
                  YDS EduAI
                </span>
                <p className="text-xs text-blue-400">Free Student Mode</p>
              </div>
            </Link>
            <Link
              href="/auth/login"
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl hover:shadow-2xl hover:shadow-blue-500/50 transform hover:scale-105 transition-all font-bold"
            >
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link
          href="/public"
          className="inline-flex items-center space-x-2 text-blue-400 hover:text-blue-300 mb-8"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Back to Services</span>
        </Link>

        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl mb-6">
              <Code className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-5xl font-black mb-4">
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-green-400 bg-clip-text text-transparent">
                Coding Lab
              </span>
            </h1>
            <p className="text-xl text-gray-300">
              Practice coding with AI assistance. Write, run, and test your code online.
            </p>
          </div>

          {/* Main Card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Code Editor */}
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-blue-500/20 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <select
                    value={language}
                    onChange={e => {
                      setLanguage(e.target.value)
                      setCode(templates[e.target.value] || '')
                    }}
                    className="px-4 py-2 bg-black/50 border border-blue-500/30 rounded-lg text-white font-bold"
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="node">Node.js</option>
                    <option value="java">Java</option>
                    <option value="c">C</option>
                    <option value="cpp">C++</option>
                    <option value="html">HTML/CSS/JS</option>
                    <option value="sql">SQL</option>
                    <option value="mongodb">MongoDB</option>
                    <option value="jquery">jQuery</option>
                  </select>

                  <button
                    onClick={handleTemplate}
                    className="px-4 py-2 bg-blue-500/20 border border-blue-500/30 rounded-lg text-blue-400 hover:bg-blue-500/30 text-sm font-bold"
                  >
                    Template
                  </button>
                </div>

                <button
                  onClick={copyCode}
                  className="p-2 hover:bg-blue-500/20 rounded-lg transition"
                >
                  <Copy className="h-5 w-5 text-blue-400" />
                </button>
              </div>

              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                className="w-full h-96 px-4 py-3 bg-black/50 border border-blue-500/30 rounded-xl text-white font-mono text-sm focus:ring-2 focus:ring-blue-500"
                placeholder="Write your code here..."
              />

              <button
                onClick={handleRunCode}
                disabled={loading || !code.trim()}
                className="mt-4 w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl hover:shadow-2xl hover:shadow-blue-500/50 transform hover:scale-[1.02] transition-all font-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" />
                    <span>Run Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Output */}
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <CheckCircle2 className="h-6 w-6 text-green-400" />
                <h3 className="text-xl font-black text-white">Output</h3>

                {output && (
                  <span className="text-xs text-gray-500 ml-auto">{output.length} chars</span>
                )}
              </div>

              <div className="h-96 bg-black/50 rounded-xl p-4 border border-green-500/20 overflow-auto">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-400 mx-auto mb-4"></div>
                      <p className="text-gray-400">Executing code...</p>
                    </div>
                  </div>
                ) : output ? (
                  isHtml ? (
                    <div className="h-full">
                      <div className="mb-2 text-xs text-gray-400">HTML Preview:</div>
                      <iframe
                        srcDoc={output}
                        className="w-full h-[calc(100%-2rem)] border border-green-500/20 rounded bg-white"
                      />
                    </div>
                  ) : (
                    <pre
                      className={`font-mono text-sm whitespace-pre-wrap break-words ${
                        output.startsWith('Error:') ? 'text-red-400' : 'text-green-400'
                      }`}
                    >
                      {output}
                    </pre>
                  )
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <p>Output will appear here after running code...</p>
                      <p className="text-xs mt-2 text-gray-600">
                        Write code and click "Run Code"
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* History */}
          {codeHistory.length > 0 && (
            <div className="mt-8 bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-blue-500/20 p-6">
              <h3 className="text-xl font-black text-white mb-4">Recent Executions</h3>
              <div className="space-y-3">
                {codeHistory.map((item, i) => (
                  <div key={i} className="p-4 bg-black/50 rounded-xl border border-blue-500/10">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-blue-400 font-bold text-sm">
                        {item.language.toUpperCase()}
                      </span>
                      <span className="text-gray-500 text-xs">
                        {new Date().toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-gray-300 text-sm font-mono line-clamp-2 mb-2">
                      {item.code}
                    </p>
                    <p className="text-green-400 text-xs font-mono line-clamp-1">
                      {item.output}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
