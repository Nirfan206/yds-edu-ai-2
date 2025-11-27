'use client'

import Layout from '@/components/Layout'
import { useState } from 'react'
import { Code, Play, FileCode } from 'lucide-react'

export default function CodingLabPage() {
  const [code, setCode] = useState('print("Hello, World!")')
  const [language, setLanguage] = useState('python')
  const [output, setOutput] = useState('')

  const handleRun = () => {
    if (!code.trim()) {
      setOutput('❗ Please write some code before running.')
      return
    }

    // Temporary placeholder until backend/online compiler is connected
    setOutput(
      `Running ${language.toUpperCase()} code...\n\n` +
      `⏳ Compiler integration coming soon...\n\n` +
      `Your code:\n----------------------\n${code}`
    )
  }

  return (
    <Layout role="STUDENT">
      <div className="px-4 py-6 max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-3 rounded-xl">
              <Code className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-white">AI Coding Lab</h1>
              <p className="text-purple-400">Practice coding with AI assistance</p>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Code Editor */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-green-500/20 p-6">
            <div className="flex items-center justify-between mb-4">

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-4 py-2 bg-black/50 border border-green-500/30 rounded-lg text-white"
              >
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="c">C</option>
                <option value="javascript">JavaScript</option>
                <option value="sql">SQL</option>
              </select>

              <button
                onClick={handleRun}
                className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg hover:shadow-lg font-bold flex items-center space-x-2"
              >
                <Play className="h-4 w-4" />
                <span>Run</span>
              </button>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full h-96 px-4 py-3 bg-black/50 border border-green-500/30 rounded-xl text-white font-mono text-sm"
              placeholder="Write your code here..."
            />
          </div>

          {/* Output */}
          <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-blue-500/20 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <FileCode className="h-6 w-6 text-blue-400" />
              <h2 className="text-xl font-black text-white">Output</h2>
            </div>

            <div className="bg-black/50 rounded-xl p-4 h-96 overflow-auto">
              <pre className="text-gray-300 font-mono text-sm whitespace-pre-wrap">
                {output || 'Output will appear here...'}
              </pre>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  )
}
