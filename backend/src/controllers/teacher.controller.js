const Upload = require('../models/Upload.model');
const Embedding = require('../models/Embedding.model');
const Content = require('../models/Content.model');
const { uploadToS3 } = require('../config/aws');
const { extractTextFromPDF } = require('../utils/pdfExtractor');
const { processContentForEmbedding } = require('../services/ai/doubtSolver.service');

/* ============================================================
   📌 UPLOAD MATERIAL (Teacher / Manager)
============================================================== */
const uploadMaterial = async (req, res) => {
  try {
    const { subject, subjectId, unit, title, description, type } = req.body;

    if (!req.file) {
      return res.status(400).json({
        ok: false,
        message: 'No file provided',
      });
    }

    const teacherId = req.user._id;
    const teacherEmail = req.user.email;

    /* -----------------------------
         1️⃣ Upload to S3
    ------------------------------ */
    let fileUrl = '';
    let fileKey = '';

    try {
      fileUrl = await uploadToS3(req.file, 'content');
      fileKey = fileUrl.split('/').slice(-2).join('/');
    } catch (err) {
      console.error('S3 Upload Failed:', err);

      // fallback local (optional)
      fileUrl = `/uploads/${req.file.originalname}`;
    }

    /* -----------------------------
         2️⃣ Extract Text (PDF Only)
    ------------------------------ */
    let extractedText = 'EXTRACT_PLACEHOLDER';

    const isPDF =
      type === 'pdf' ||
      req.file.mimetype === 'application/pdf';

    if (isPDF) {
      try {
        extractedText = await extractTextFromPDF(req.file.buffer);
      } catch (err) {
        console.error('PDF Extraction Failed:', err);
      }
    }

    /* -----------------------------
         3️⃣ Save Upload Record
    ------------------------------ */
    const upload = await Upload.create({
      teacherId,
      teacherEmail,
      originalName: req.file.originalname,
      path: fileUrl,
      fileUrl,
      fileKey,
      subject: subject || subjectId,
      unit: parseInt(unit) || 1,
      collegeId: req.user.collegeId,
    });

    /* -----------------------------
         4️⃣ Create Content Record
    ------------------------------ */
    const content = await Content.create({
      title: title || req.file.originalname,
      description: description || '',
      type: type || 'pdf',
      fileUrl,
      fileKey,
      collegeId: req.user.collegeId,
      subjectId: subjectId || subject,
      unit: parseInt(unit) || 1,
      uploadedBy: teacherId,
      extractedText,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });

    /* -----------------------------
         5️⃣ Create Embedding Record
    ------------------------------ */
    const embedding = await Embedding.create({
      docId: upload._id,
      contentId: content._id,
      teacherId,
      teacherEmail,
      subject: subject || subjectId,
      unit: parseInt(unit) || 1,
      textExtracted: extractedText,
      collegeId: req.user.collegeId,
      isProcessed: false,
    });

    /* -----------------------------
         6️⃣ Background Embedding Process
    ------------------------------ */
    if (extractedText !== 'EXTRACT_PLACEHOLDER') {
      processContentForEmbedding(content._id).catch((err) =>
        console.error('Embedding background error:', err)
      );
    }

    /* -----------------------------
         7️⃣ Response
    ------------------------------ */
    res.json({
      ok: true,
      message: 'Material uploaded successfully',
      data: {
        uploadId: upload._id,
        contentId: content._id,
        embeddingId: embedding._id,
      },
    });
  } catch (error) {
    console.error('Upload Material Error:', error);
    res.status(500).json({
      ok: false,
      message: 'Failed to upload material',
      error: error.message,
    });
  }
};

/* ============================================================
   📌 MANUAL EMBEDDING PROCESS
============================================================== */
const processEmbedding = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await processContentForEmbedding(id);

    res.json({
      success: true,
      message: 'Content processed for AI successfully',
      data: result,
    });
  } catch (error) {
    console.error('Embedding Process Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process content',
    });
  }
};

module.exports = {
  uploadMaterial,
  processEmbedding,
};
