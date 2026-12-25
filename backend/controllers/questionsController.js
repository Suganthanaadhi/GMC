
import pool from "../config/db.js";

// GET /api/questions
// Browse and search questions (free)
export const getQuestions = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      50
    );
    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();

    const result = await pool.query(
      `SELECT
          q.id,
          q.title,
          q.content,
          q.status,
          q.views,
          q.accepted_answer_id,
          q.created_at,
          q.updated_at,
          u.full_name AS author_name,
          (
            SELECT COUNT(*)::int
            FROM answers a
            WHERE a.question_id = q.id
          ) AS answer_count
       FROM questions q
       JOIN users u ON u.id = q.user_id
       WHERE q.status = 'published'
         AND (
           $1 = ''
           OR q.title ILIKE '%' || $1 || '%'
           OR q.content ILIKE '%' || $1 || '%'
         )
       ORDER BY q.created_at DESC
       LIMIT $2 OFFSET $3`,
      [search, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM questions q
       WHERE q.status = 'published'
         AND (
           $1 = ''
           OR q.title ILIKE '%' || $1 || '%'
           OR q.content ILIKE '%' || $1 || '%'
         )`,
      [search]
    );

    const total = countResult.rows[0].total;

    return res.status(200).json({
      success: true,
      questions: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};


const POSTING_COST = 1;

// POST /api/questions
// Create a question and deduct 1 credit
export const createQuestion = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { title, content } = req.body;
    const userId = req.user.id;

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title and content are required.",
      });
    }

    await client.query("BEGIN");

    // Lock wallet to prevent simultaneous spending
    const walletResult = await client.query(
      `SELECT id, balance
       FROM credit_wallets
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (walletResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Credit wallet not found.",
      });
    }

    const wallet = walletResult.rows[0];

    if (wallet.balance < POSTING_COST) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Insufficient credits. You need 1 credit to post a question.",
        wallet_balance: wallet.balance,
      });
    }

    // Create question
    const questionResult = await client.query(
      `INSERT INTO questions
        (user_id, title, content, status)
       VALUES ($1, $2, $3, 'published')
       RETURNING id, title, content, status, created_at`,
      [userId, title.trim(), content.trim()]
    );

    // Deduct credit
    await client.query(
      `UPDATE credit_wallets
       SET balance = balance - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [POSTING_COST, wallet.id]
    );

    // Record transaction
    await client.query(
      `INSERT INTO credit_transactions
        (wallet_id, amount, transaction_type, description, reference_id)
       VALUES ($1, $2, 'question_post', $3, $4)`,
      [
        wallet.id,
        -POSTING_COST,
        "1 credit deducted for posting a question",
        questionResult.rows[0].id,
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Question posted successfully.",
      question: questionResult.rows[0],
      wallet_balance: wallet.balance - POSTING_COST,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
};


// POST /api/questions/:questionId/answers
// Create an answer and deduct 1 credit
export const createAnswer = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { questionId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Answer content is required.",
      });
    }

    await client.query("BEGIN");

    // Check that the question exists and is published
    const questionResult = await client.query(
      `SELECT id
       FROM questions
       WHERE id = $1 AND status = 'published'
       FOR SHARE`,
      [questionId]
    );

    if (questionResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Lock wallet
    const walletResult = await client.query(
      `SELECT id, balance
       FROM credit_wallets
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (walletResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Credit wallet not found.",
      });
    }

    const wallet = walletResult.rows[0];

    if (wallet.balance < POSTING_COST) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Insufficient credits. You need 1 credit to post an answer.",
        wallet_balance: wallet.balance,
      });
    }

    // Create answer
    const answerResult = await client.query(
      `INSERT INTO answers
        (question_id, user_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, question_id, user_id, content, created_at`,
      [questionId, userId, content.trim()]
    );

    // Deduct credit
    await client.query(
      `UPDATE credit_wallets
       SET balance = balance - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [POSTING_COST, wallet.id]
    );

    // Record transaction
    await client.query(
      `INSERT INTO credit_transactions
        (wallet_id, amount, transaction_type, description, reference_id)
       VALUES ($1, $2, 'answer_post', $3, $4)`,
      [
        wallet.id,
        -POSTING_COST,
        "1 credit deducted for posting an answer",
        answerResult.rows[0].id,
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Answer posted successfully.",
      answer: answerResult.rows[0],
      wallet_balance: wallet.balance - POSTING_COST,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
};


export const getQuestionById = async (req, res, next) => {
  try {
    const { questionId } = req.params;

    // Increment views whenever the detail page is opened
    const viewResult = await pool.query(
      `UPDATE questions
       SET views = COALESCE(views, 0) + 1
       WHERE id = $1 AND status = 'published'
       RETURNING id`,
      [questionId]
    );

    if (viewResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    const questionResult = await pool.query(
      `SELECT
          q.id,
          q.title,
          q.content,
          q.status,
          q.views,
          q.accepted_answer_id,
          q.created_at,
          q.updated_at,
          q.user_id,
          u.full_name AS author_name
       FROM questions q
       JOIN users u ON u.id = q.user_id
       WHERE q.id = $1`,
      [questionId]
    );

    const answersResult = await pool.query(
      `SELECT
          a.id,
          a.question_id,
          a.user_id,
          a.content,
          a.created_at,
          u.full_name AS author_name
       FROM answers a
       JOIN users u ON u.id = a.user_id
       WHERE a.question_id = $1
       ORDER BY a.created_at ASC`,
      [questionId]
    );

    return res.status(200).json({
      success: true,
      question: questionResult.rows[0],
      answers: answersResult.rows,
    });
  } catch (error) {
    next(error);
  }
};


// GET /api/questions/:questionId
// Fetch answers without incrementing the question's view count
export const getQuestionAnswers = async (req, res, next) => {
  try {
    const { questionId } = req.params;

    const questionResult = await pool.query(
      `SELECT id
       FROM questions
       WHERE id = $1 AND status = 'published'`,
      [questionId]
    );

    if (questionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    const answersResult = await pool.query(
      `SELECT
          a.id,
          a.question_id,
          a.user_id,
          a.content,
          a.created_at,
          u.full_name AS author_name
       FROM answers a
       JOIN users u ON u.id = a.user_id
       WHERE a.question_id = $1
       ORDER BY a.created_at ASC`,
      [questionId]
    );

    return res.status(200).json({
      success: true,
      answers: answersResult.rows,
    });
  } catch (error) {
    next(error);
  }
};
