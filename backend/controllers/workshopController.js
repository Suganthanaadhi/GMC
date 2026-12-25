import pool from "../config/db.js";
import Razorpay from "razorpay";
import razorpay from "../config/razorpay.js";
import crypto from "crypto";

// GET /api/workshops
// List upcoming and previous workshops
export const getWorkshops = async (req, res) => {
  try {
    const { type = "all" } = req.query;

    if (!["all", "upcoming", "previous"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop type.",
      });
    }

    let dateCondition = "";

    if (type === "upcoming") {
      dateCondition = `
        AND w.status = 'published'
        AND w.start_at >= NOW()
      `;
    } else if (type === "previous") {
      dateCondition = `
        AND w.status = 'completed'
      `;
    } else {
      dateCondition = `
        AND (
          (w.status = 'published' AND w.start_at >= NOW())
          OR w.status = 'completed'
        )
      `;
    }

    const query = `
      SELECT
        w.id,
        w.title,
        w.description,
        w.resource_person,
        w.venue,
        w.start_at,
        w.end_at,
        w.registration_fee,
        w.capacity,
        w.banner_image,
        w.status,
        w.created_at,

        COUNT(wr.id) FILTER (
          WHERE wr.registration_status IN ('confirmed', 'attended')
        )::INTEGER AS registered_count,

        CASE
          WHEN w.capacity IS NULL THEN NULL
          ELSE GREATEST(
            w.capacity - COUNT(wr.id) FILTER (
              WHERE wr.registration_status IN ('confirmed', 'attended')
            ),
            0
          )::INTEGER
        END AS available_seats

      FROM workshops w

      LEFT JOIN workshop_registrations wr
        ON wr.workshop_id = w.id

      WHERE 1 = 1
      ${dateCondition}

      GROUP BY w.id

      ORDER BY
        CASE WHEN w.status = 'published' THEN 0 ELSE 1 END,
        w.start_at ASC NULLS LAST
    `;

    const result = await pool.query(query);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      workshops: result.rows,
    });

  } catch (error) {
    console.error("Get workshops error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch workshops.",
    });
  }
};

// GET /api/workshops/:id
// Get individual workshop details and gallery
export const getWorkshopById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    const workshopQuery = `
      SELECT
        w.id,
        w.title,
        w.description,
        w.resource_person,
        w.venue,
        w.start_at,
        w.end_at,
        w.registration_fee,
        w.capacity,
        w.banner_image,
        w.status,

        COUNT(wr.id) FILTER (
          WHERE wr.registration_status IN ('confirmed', 'attended')
        )::INTEGER AS registered_count,

        CASE
          WHEN w.capacity IS NULL THEN NULL
          ELSE GREATEST(
            w.capacity - COUNT(wr.id) FILTER (
              WHERE wr.registration_status IN ('confirmed', 'attended')
            ),
            0
          )::INTEGER
        END AS available_seats

      FROM workshops w

      LEFT JOIN workshop_registrations wr
        ON wr.workshop_id = w.id

      WHERE w.id = $1
        AND w.status IN ('published', 'completed')

      GROUP BY w.id
    `;

    const workshopResult = await pool.query(workshopQuery, [id]);

    if (workshopResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    const mediaQuery = `
      SELECT
        id,
        media_type,
        file_path,
        caption,
        created_at
      FROM workshop_media
      WHERE workshop_id = $1
      ORDER BY created_at ASC
    `;

    const mediaResult = await pool.query(mediaQuery, [id]);

    return res.status(200).json({
      success: true,
      workshop: {
        ...workshopResult.rows[0],
        media: mediaResult.rows,
      },
    });

  } catch (error) {
    console.error("Get workshop details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch workshop details.",
    });
  }
};


// POST /api/workshops/:id/create-order
// Create a workshop registration and Razorpay order
export const createWorkshopOrder = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const userId = req.user.id;

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    await client.query("BEGIN");

    // Lock workshop row to prevent concurrent capacity checks
    const workshopResult = await client.query(
      `SELECT id, title, registration_fee, capacity, start_at, status
       FROM workshops
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (workshopResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    const workshop = workshopResult.rows[0];

    if (
      workshop.status !== "published" ||
      !workshop.start_at ||
      new Date(workshop.start_at) <= new Date()
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Workshop registration is not available.",
      });
    }

    const amountInRupees = Number(workshop.registration_fee);

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Invalid workshop registration fee.",
      });
    }

    // Check previous registration
    const existingResult = await client.query(
      `SELECT id, registration_status, payment_status
       FROM workshop_registrations
       WHERE workshop_id = $1 AND user_id = $2
       FOR UPDATE`,
      [id, userId]
    );

    let registrationId;

    if (existingResult.rows.length > 0) {
      const existing = existingResult.rows[0];

      if (
        ["confirmed", "attended"].includes(existing.registration_status) ||
        existing.payment_status === "paid"
      ) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "You are already registered for this workshop.",
        });
      }

      if (existing.registration_status === "cancelled") {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Your previous registration was cancelled. Contact the administrator.",
        });
      }

      registrationId = existing.id;

      await client.query(
        `UPDATE workshop_registrations
         SET payment_status = 'pending',
             registration_status = 'pending'
         WHERE id = $1`,
        [registrationId]
      );
    } else {
      // Check available seats
      if (workshop.capacity !== null) {
        const countResult = await client.query(
          `SELECT COUNT(*)::INTEGER AS total
           FROM workshop_registrations
           WHERE workshop_id = $1
             AND registration_status IN ('confirmed', 'attended')`,
          [id]
        );

        if (countResult.rows[0].total >= workshop.capacity) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            success: false,
            message: "This workshop is fully booked.",
          });
        }
      }

      const registrationResult = await client.query(
        `INSERT INTO workshop_registrations
          (workshop_id, user_id, registration_status, payment_status)
         VALUES ($1, $2, 'pending', 'pending')
         RETURNING id`,
        [id, userId]
      );

      registrationId = registrationResult.rows[0].id;
    }

    // Convert rupees to paise
    const amountInPaise = Math.round(amountInRupees * 100);

    // Generate a unique receipt
    const receipt = `GMC-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt,
      notes: {
        project: "GMC-WORKSHOP",
        workshop_id: id,
        registration_id: registrationId,
        user_id: userId,
      },
    });

    // Save payment record
    await client.query(
      `INSERT INTO payments (
        user_id,
        workshop_registration_id,
        amount,
        currency,
        provider,
        provider_order_id,
        status
      )
      VALUES ($1, $2, $3, 'INR', 'razorpay', $4, 'created')`,
      [userId, registrationId, amountInRupees, order.id]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Razorpay order created successfully.",
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      keyId: process.env.RAZORPAY_KEY_ID,
      registrationId,
      workshopTitle: workshop.title,
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create workshop order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create workshop payment order.",
    });
  } finally {
    client.release();
  }
};


// POST /api/workshops/verify-payment
// Verify Razorpay payment and confirm workshop registration
export const verifyWorkshopPayment = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    // Validate request
    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required.",
      });
    }

    // Find the payment record belonging to this user
    const paymentResult = await pool.query(
      `SELECT
        id,
        user_id,
        workshop_registration_id,
        amount,
        currency,
        provider_order_id,
        status
       FROM payments
       WHERE provider_order_id = $1
         AND user_id = $2
         AND provider = 'razorpay'
         AND workshop_registration_id IS NOT NULL`,
      [razorpay_order_id, userId]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    const paymentRecord = paymentResult.rows[0];

    // Verify Razorpay checkout signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const receivedBuffer = Buffer.from(razorpay_signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    // Fetch actual payment details from Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    // Confirm this payment belongs to the expected order
    if (razorpayPayment.order_id !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Payment does not belong to this order.",
      });
    }

    const expectedAmount = Math.round(
      Number(paymentRecord.amount) * 100
    );

    if (
      razorpayPayment.amount !== expectedAmount ||
      razorpayPayment.currency !== paymentRecord.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount or currency mismatch.",
      });
    }

    // Only captured payments can confirm registration
    if (razorpayPayment.status !== "captured") {
      return res.status(409).json({
        success: false,
        message: `Payment is not captured. Current status: ${razorpayPayment.status}`,
      });
    }

    await client.query("BEGIN");

    // Lock payment record to prevent duplicate updates
    const lockedPayment = await client.query(
      `SELECT *
       FROM payments
       WHERE id = $1
       FOR UPDATE`,
      [paymentRecord.id]
    );

    if (lockedPayment.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    const currentPayment = lockedPayment.rows[0];

    // Handle repeated verification requests safely
    if (currentPayment.status === "paid") {
      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Payment has already been verified.",
        registrationStatus: "confirmed",
      });
    }

    // Lock registration record
    const registrationResult = await client.query(
      `SELECT id, registration_status, payment_status
       FROM workshop_registrations
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [currentPayment.workshop_registration_id, userId]
    );

    if (registrationResult.rows.length === 0) {
      throw new Error("Workshop registration not found.");
    }

    const registration = registrationResult.rows[0];

    if (registration.registration_status === "cancelled") {
      throw new Error(
        "This registration was cancelled. Contact the administrator."
      );
    }

    // Update payment record
    await client.query(
      `UPDATE payments
       SET status = 'paid',
           provider_payment_id = $1,
           verified_at = NOW()
       WHERE id = $2`,
      [razorpay_payment_id, currentPayment.id]
    );

    // Confirm workshop registration
    await client.query(
      `UPDATE workshop_registrations
       SET registration_status = 'confirmed',
           payment_status = 'paid'
       WHERE id = $1`,
      [currentPayment.workshop_registration_id]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Payment verified and workshop registration confirmed.",
      registrationId: currentPayment.workshop_registration_id,
      registrationStatus: "confirmed",
      paymentStatus: "paid",
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Workshop payment verification error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Payment verification failed.",
    });
  } finally {
    client.release();
  }
};
