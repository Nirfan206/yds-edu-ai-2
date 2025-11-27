const Content = require("../models/Content.model");
const AuditLog = require("../models/AuditLog.model");
const { uploadToS3, getSignedUrl, deleteFromS3 } = require("../config/aws");
const { extractTextFromPDF } = require("../utils/pdfExtractor");
const { processContentForEmbedding } = require("../services/ai/doubtSolver.service");

/* ====================================================================
   🔥 UTIL: Extract clean S3 key from full URL
   ==================================================================== */
const extractS3Key = (url) => {
  try {
    const parts = url.split("/");
    return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
  } catch {
    return null;
  }
};

/* ====================================================================
   🟩 1. UPLOAD CONTENT (PDF/Notes/Docs)
   ==================================================================== */
const uploadContent = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "File is required" });
    }

    const {
      title,
      description,
      type,
      subjectId,
      unit,
      year,
      branch,
      semester,
      accessLevel,
    } = req.body;

    if (!title || !subjectId) {
      return res.status(400).json({
        success: false,
        message: "Title and subjectId are required",
      });
    }

    // Upload to S3
    const fileUrl = await uploadToS3(req.file, "content");
    const fileKey = extractS3Key(fileUrl);

    if (!fileKey) {
      return res.status(500).json({
        success: false,
        message: "Failed to parse S3 key",
      });
    }

    // Extract text from PDF (optional, safe)
    let extractedText = "";
    if (type === "pdf" && req.file.mimetype === "application/pdf") {
      try {
        extractedText = await extractTextFromPDF(req.file.buffer);
      } catch (err) {
        console.error("PDF extraction error:", err);
      }
    }

    // Create new content entry
    const content = await Content.create({
      title,
      description,
      type,
      fileUrl,
      fileKey,
      collegeId: req.user.collegeId,
      subjectId,
      unit: Number(unit),
      year: Number(year),
      branch,
      semester: Number(semester),
      uploadedBy: req.user._id,
      extractedText,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      accessLevel: accessLevel || "all",
    });

    // RAG embedding generation (Background)
    if (extractedText && ["pdf", "notes"].includes(type)) {
      processContentForEmbedding(content._id).catch((err) =>
        console.error("Embedding background task failed:", err)
      );
    }

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      collegeId: req.user.collegeId,
      action: "upload",
      resource: "content",
      resourceId: content._id,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: "Content uploaded successfully",
      data: content,
    });
  } catch (error) {
    console.error("Upload content error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to upload content",
    });
  }
};

/* ====================================================================
   🟦 2. GET CONTENT BY ID (ACCESS CONTROL + SIGNED URL)
   ==================================================================== */
const getContent = async (req, res) => {
  try {
    const { id } = req.params;

    const content = await Content.findById(id)
      .populate("subjectId", "name code")
      .populate("uploadedBy", "name email")
      .lean();

    if (!content) {
      return res.status(404).json({ success: false, message: "Content not found" });
    }

    // College-level access restricted
    if (
      content.collegeId.toString() !== req.user.collegeId?.toString() &&
      !req.user.roles.includes("SUPER_ADMIN")
    ) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Student access restriction (verified only)
    if (req.user.roles.includes("STUDENT")) {
      if (!content.isVerified) {
        return res.status(403).json({
          success: false,
          message: "Content is pending verification",
        });
      }
    }

    // Replace fileUrl with a signed URL (temporary)
    content.signedUrl = await getSignedUrl(content.fileKey);

    res.json({ success: true, data: content });
  } catch (error) {
    console.error("Get content error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch content",
    });
  }
};

/* ====================================================================
   🟨 3. GET ALL CONTENT (Filters + Access Rules)
   ==================================================================== */
const getAllContent = async (req, res) => {
  try {
    const {
      subjectId,
      unit,
      year,
      branch,
      semester,
      type,
      page = 1,
      limit = 20,
    } = req.query;

    const query = { collegeId: req.user.collegeId };

    if (subjectId) query.subjectId = subjectId;
    if (unit) query.unit = Number(unit);
    if (year) query.year = Number(year);
    if (branch) query.branch = branch;
    if (semester) query.semester = Number(semester);
    if (type) query.type = type;

    // Students only see verified
    if (req.user.roles.includes("STUDENT")) {
      query.isVerified = true;
    }

    const [contents, total] = await Promise.all([
      Content.find(query)
        .populate("subjectId", "name code")
        .populate("uploadedBy", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Content.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: contents,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get all content error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch content",
    });
  }
};

/* ====================================================================
   🟧 4. VERIFY CONTENT (Teacher/Manager/SuperAdmin Only)
   ==================================================================== */
const verifyContent = async (req, res) => {
  try {
    const { id } = req.params;

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ success: false, message: "Content not found" });
    }

    // Only managers/teachers of SAME college can verify
    const allowed =
      req.user.roles.includes("SUPER_ADMIN") ||
      (req.user.roles.includes("COLLEGE_MANAGER") &&
        content.collegeId.toString() === req.user.collegeId.toString()) ||
      (req.user.roles.includes("TEACHER") &&
        content.collegeId.toString() === req.user.collegeId.toString());

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to verify this content",
      });
    }

    content.isVerified = true;
    content.verifiedBy = req.user._id;
    content.verifiedAt = new Date();
    await content.save();

    res.json({
      success: true,
      message: "Content verified successfully",
      data: content,
    });
  } catch (error) {
    console.error("Verify content error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to verify content",
    });
  }
};

/* ====================================================================
   🟥 5. DELETE CONTENT (Owner + Manager + Super Admin)
   ==================================================================== */
const deleteContent = async (req, res) => {
  try {
    const { id } = req.params;

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ success: false, message: "Content not found" });
    }

    const isOwner = content.uploadedBy.toString() === req.user._id.toString();
    const isManager =
      req.user.roles.includes("COLLEGE_MANAGER") &&
      content.collegeId.toString() === req.user.collegeId.toString();
    const isSuper = req.user.roles.includes("SUPER_ADMIN");

    if (!isOwner && !isManager && !isSuper) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this content",
      });
    }

    // Remove from S3
    if (content.fileKey) await deleteFromS3(content.fileKey);

    await Content.findByIdAndDelete(id);

    res.json({ success: true, message: "Content deleted successfully" });
  } catch (error) {
    console.error("Delete content error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete content",
    });
  }
};

module.exports = {
  uploadContent,
  getContent,
  getAllContent,
  verifyContent,
  deleteContent,
};
