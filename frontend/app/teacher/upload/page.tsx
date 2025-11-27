'use client'

import Layout from '@/components/Layout'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import api from '@/lib/api'
import { Upload, FileText } from 'lucide-react'
import toast from 'react-hot-toast'

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'pdf',
    subjectId: '',
    unit: '',
    year: '',
    branch: '',
    semester: '',
  })

  const upload = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await api.post('/teacher/upload-material', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return response.data
    },
    onSuccess: () => {
      toast.success('Material uploaded! AI is processing it...')
      setFile(null)
      setFormData({
        title: '',
        description: '',
        type: 'pdf',
        subjectId: '',
        unit: '',
        year: '',
        branch: '',
        semester: '',
      })
    },
    onError: () => toast.error('Upload failed'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!file) return toast.error('Please select a file')

    const data = new FormData()
    data.append('file', file)
    Object.entries(formData).forEach(([k, v]) => data.append(k, v))

    upload.mutate(data)
  }

  return (
    <Layout role="TEACHER">
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-black text-white mb-2">Upload Material</h1>
          <p className="text-purple-400">Upload content for AI Doubt Solver</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-gradient-to-br from-gray-900 to-black rounded-2xl border border-purple-500/20 p-8 space-y-6"
        >
          {/* FILE UPLOAD */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              File
            </label>

            <div
              className="border-2 border-dashed border-purple-500/30 rounded-xl p-8 text-center hover:border-purple-500/50 transition cursor-pointer"
            >
              <input
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                id="file-upload"
                className="hidden"
              />

              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="h-12 w-12 text-purple-400 mx-auto mb-4" />
                <p className="text-gray-400 mb-2">
                  {file ? file.name : 'Click to upload or drag and drop'}
                </p>
                <p className="text-sm text-gray-500">PDF, PPT, DOC, TXT</p>
              </label>
            </div>
          </div>

          {/* TITLE */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
              required
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
              rows={3}
              required
            />
          </div>

          {/* TYPE */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
            >
              <option value="pdf">PDF</option>
              <option value="ppt">PPT</option>
              <option value="notes">Notes</option>
              <option value="video">Video</option>
            </select>
          </div>

          {/* SUBJECT */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Subject ID
            </label>
            <input
              type="text"
              value={formData.subjectId}
              onChange={(e) =>
                setFormData({ ...formData, subjectId: e.target.value })
              }
              className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
              required
            />
          </div>

          {/* UNIT */}
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Unit
            </label>
            <input
              type="number"
              value={formData.unit}
              onChange={(e) =>
                setFormData({ ...formData, unit: e.target.value })
              }
              className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
              required
            />
          </div>

          {/* ROW: Year, Branch, Semester */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* YEAR */}
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">
                Year
              </label>
              <input
                type="text"
                value={formData.year}
                onChange={(e) =>
                  setFormData({ ...formData, year: e.target.value })
                }
                className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
                required
              />
            </div>

            {/* BRANCH */}
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">
                Branch
              </label>
              <input
                type="text"
                value={formData.branch}
                onChange={(e) =>
                  setFormData({ ...formData, branch: e.target.value })
                }
                className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
                required
              />
            </div>

            {/* SEMESTER */}
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">
                Semester
              </label>
              <input
                type="text"
                value={formData.semester}
                onChange={(e) =>
                  setFormData({ ...formData, semester: e.target.value })
                }
                className="w-full px-4 py-3 bg-black/50 border border-purple-500/30 rounded-xl text-white"
                required
              />
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={upload.isPending || !file}
            className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl hover:shadow-lg font-bold disabled:opacity-50"
          >
            {upload.isPending ? 'Uploading...' : 'Upload & Process for AI'}
          </button>
        </form>
      </div>
    </Layout>
  )
}
