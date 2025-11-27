const Content = require('../../models/Content.model');
const Chat = require('../../models/Chat.model');
const { generateEmbedding, chatCompletion } = require('../../config/ai');
const { extractTextFromPDF, chunkText } = require('../../utils/pdfExtractor');

/* ============================================================
   🔹 COSINE SIMILARITY
============================================================ */
const cosineSimilarity = (A, B) => {
  if (!A || !B || A.length !== B.length) return 0;

  let dot = 0, normA = 0, normB = 0;

  for (let i = 0; i < A.length; i++) {
    dot += A[i] * B[i];
    normA += A[i] * A[i];
    normB += B[i] * B[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
};

/* ============================================================
   🔹 FIND RELEVANT CONTENT
============================================================ */
const findRelevantChunks = async (
  queryEmbedding,
  collegeId,
  subjectId,
  unit,
  limit = 5
) => {
  try {
    const filter = { collegeId, isEmbedded: true };
    if (subjectId) filter.subjectId = subjectId;
    if (unit) filter.unit = unit;

    const contents = await Content.find(filter).lean();

    const results = [];

    for (const item of contents) {
      if (!item.embeddings?.length) continue;

      for (const emb of item.embeddings) {
        if (!emb.embedding) continue;

        const similarity = cosineSimilarity(queryEmbedding, emb.embedding);

        results.push({
          contentId: item._id,
          chunk: emb.chunk,
          similarity,
          title: item.title,
          unit: item.unit,
        });
      }
    }

    results.sort((a, b) => b.similarity - a.similarity);
    return results.slice(0, limit);
  } catch (err) {
    console.error('findRelevantChunks() Error:', err);
    return [];
  }
};

/* ============================================================
   🔹 PROCESS AND EMBED CONTENT
============================================================ */
const processContentForEmbedding = async (contentId) => {
  try {
    const content = await Content.findById(contentId);
    if (!content) throw new Error('Content not found');

    let text = '';

    if (content.type === 'pdf' && content.extractedText) {
      text = content.extractedText;
    } else if (content.type === 'notes') {
      text = content.description || '';
    } else {
      text = content.description || content.title;
    }

    if (!text?.trim()) throw new Error('No text found to embed');

    const chunks = chunkText(text, 1000, 200); // chunk size 1k

    const embeddings = [];
    for (const chunk of chunks) {
      try {
        const embedding = await generateEmbedding(chunk.text);
        embeddings.push({
          chunk: chunk.text,
          embedding,
          startIndex: chunk.startIndex,
          endIndex: chunk.endIndex
        });
      } catch (err) {
        console.error('Embedding error (chunk skipped):', err);
      }
    }

    content.embeddings = embeddings;
    content.isEmbedded = true;
    await content.save();

    return { success: true, chunksProcessed: embeddings.length };
  } catch (err) {
    console.error('processContentForEmbedding() Error:', err);
    throw err;
  }
};

/* ============================================================
   🔹 ANSWER STUDENT DOUBT (RAG)
============================================================ */
const answerDoubt = async (question, studentId, collegeId, subjectId, unit) => {
  try {
    if (!question || question.trim().length === 0) {
      return {
        answer: "Please enter a valid question.",
        sources: [],
        confidence: 0
      };
    }

    const questionEmbedding = await generateEmbedding(question);

    const relevantChunks = await findRelevantChunks(
      questionEmbedding,
      collegeId,
      subjectId,
      unit,
      5
    );

    if (
      !relevantChunks.length ||
      relevantChunks[0].similarity < 0.5
    ) {
      return {
        answer: "Teacher has not uploaded this topic yet.",
        sources: [],
        confidence: relevantChunks[0]?.similarity || 0
      };
    }

    const context = relevantChunks
      .map((c, i) => `[${i + 1}] ${c.chunk}`)
      .join('\n\n');

    const messages = [
      {
        role: "system",
        content:
          "You are an AI Teaching Assistant. Answer ONLY using the provided context. If the answer is not in the context, reply: 'Teacher has not uploaded this topic yet.'"
      },
      {
        role: "user",
        content: `Context:\n${context}\n\nQuestion: ${question}`
      }
    ];

    const answer = await chatCompletion(messages, {
      temperature: 0.6,
      maxTokens: 600
    });

    return {
      answer,
      sources: relevantChunks.map((r) => ({
        contentId: r.contentId,
        title: r.title,
        unit: r.unit,
        relevanceScore: r.similarity
      })),
      confidence: relevantChunks[0].similarity
    };
  } catch (err) {
    console.error('answerDoubt() Error:', err);
    throw new Error('Failed to answer doubt');
  }
};

/* ============================================================
   🔹 EXPORT
============================================================ */
module.exports = {
  processContentForEmbedding,
  answerDoubt,
  findRelevantChunks,
};
