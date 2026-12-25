
import pool from "../config/db.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const WORKSHOP_STATUSES = ["draft", "published", "completed", "cancelled"];
const MEDIA_TYPES = ["image", "video", "document"];
const SUGGESTION_STATUSES = ["submitted", "reviewed", "accepted", "rejected"];

const APPLICATION_STATUSES = [
  "submitted",
  "under_review",
  "approved",
  "rejected",
];

const isUuid = (value) => UUID_REGEX.test(String(value || ""));

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  return { page, limit, offset: (page - 1) * limit };
};

const sendServerError = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({
    success: false,
    message,
  });
};

// GET /api/admin/dashboard
export const getAdminDashboard = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*)::INTEGER FROM users) AS total_users,
        (SELECT COUNT(*)::INTEGER FROM workshops) AS total_workshops,
        (
          SELECT COUNT(*)::INTEGER
          FROM workshops
          WHERE status = 'published'
        ) AS published_workshops,
        (
          SELECT COUNT(*)::INTEGER
          FROM workshop_registrations
        ) AS total_workshop_registrations,
        (
          SELECT COUNT(*)::INTEGER
          FROM workshop_registrations
          WHERE registration_status IN ('confirmed', 'attended')
        ) AS confirmed_registrations,
        (
          SELECT COUNT(*)::INTEGER
          FROM membership_applications
          WHERE status IN ('submitted', 'under_review')
        ) AS pending_membership_applications,
        (
          SELECT COUNT(*)::INTEGER
          FROM memberships
          WHERE status = 'active'
            AND (end_date IS NULL OR end_date >= NOW())
        ) AS active_memberships,
        (
          SELECT COUNT(*)::INTEGER
          FROM payments
          WHERE status = 'paid'
        ) AS successful_payments,
        (
          SELECT COALESCE(SUM(amount), 0)
          FROM payments
          WHERE status = 'paid'
        ) AS total_payment_amount,
        (
          SELECT COUNT(*)::INTEGER
          FROM workshop_suggestions
          WHERE status = 'submitted'
        ) AS pending_workshop_suggestions
    `);

    return res.status(200).json({
      success: true,
      dashboard: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to load admin dashboard.");
  }
};

// GET /api/admin/workshops
export const getAdminWorkshops = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const status = req.query.status;

    if (status && !WORKSHOP_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop status filter.",
      });
    }

    const values = [];
    let whereClause = "";

    if (status) {
      values.push(status);
      whereClause = `WHERE w.status = $${values.length}`;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*)::INTEGER AS total FROM workshops w ${whereClause}`,
      values
    );

    values.push(limit, offset);

    const result = await pool.query(
      `
        SELECT
          w.*,
          COUNT(wr.id) FILTER (
            WHERE wr.registration_status IN ('confirmed', 'attended')
          )::INTEGER AS registered_count,
          COUNT(wr.id)::INTEGER AS total_registration_records,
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
        ${whereClause}
        GROUP BY w.id
        ORDER BY w.created_at DESC
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
      `,
      values
    );

    return res.status(200).json({
      success: true,
      workshops: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to fetch admin workshops.");
  }
};

// POST /api/admin/workshops
export const createAdminWorkshop = async (req, res) => {
  try {
    const {
      title,
      description = null,
      resource_person = null,
      venue = null,
      start_at = null,
      end_at = null,
      registration_fee = 0,
      capacity = null,
      status = "draft",
    } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workshop title is required.",
      });
    }

    if (title.trim().length > 250) {
      return res.status(400).json({
        success: false,
        message: "Workshop title cannot exceed 250 characters.",
      });
    }

    if (!WORKSHOP_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop status.",
      });
    }

    const fee = Number(registration_fee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 99999999.99) {
      return res.status(400).json({
        success: false,
        message: "Registration fee must be a valid non-negative amount.",
      });
    }

    let parsedCapacity = null;
    if (capacity !== null && capacity !== "") {
      parsedCapacity = Number(capacity);

      if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive whole number or null.",
        });
      }
    }

    const startDate = start_at ? new Date(start_at) : null;
    const endDate = end_at ? new Date(end_at) : null;

    if (
      (start_at && Number.isNaN(startDate.getTime())) ||
      (end_at && Number.isNaN(endDate.getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop date or time.",
      });
    }

    if (startDate && endDate && endDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: "Workshop end time must be after its start time.",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO workshops (
          title,
          description,
          resource_person,
          venue,
          start_at,
          end_at,
          registration_fee,
          capacity,
          banner_image,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `,
      [
        title.trim(),
        description,
        resource_person,
        venue,
        start_at || null,
        end_at || null,
        fee,
        parsedCapacity,
        req.file
  ? `/uploads/workshops/${req.file.filename}`
  : null,
        status,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Workshop created successfully.",
      workshop: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to create workshop.");
  }
};

// PUT /api/admin/workshops/:id
export const updateAdminWorkshop = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    console.log("Workshop banner upload:", {
  fileReceived: !!req.file,
  filename: req.file?.filename,
  bodyFields: Object.keys(req.body || {}),
});

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "resource_person",
      "venue",
      "start_at",
      "end_at",
      "registration_fee",
      "capacity",
      "banner_image",
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;

      let value = req.body[field];

      if (field === "title") {
        if (typeof value !== "string" || !value.trim() || value.trim().length > 250) {
          return res.status(400).json({
            success: false,
            message: "Title must contain 1–250 characters.",
          });
        }
        value = value.trim();
      }

      if (field === "registration_fee") {
        value = Number(value);
        if (!Number.isFinite(value) || value < 0 || value > 99999999.99) {
          return res.status(400).json({
            success: false,
            message: "Invalid registration fee.",
          });
        }
      }

      if (field === "capacity") {
        if (value === "" || value === null) {
          value = null;
        } else {
          value = Number(value);
          if (!Number.isInteger(value) || value <= 0) {
            return res.status(400).json({
              success: false,
              message: "Capacity must be a positive whole number or null.",
            });
          }
        }
      }

      if (field === "start_at" || field === "end_at") {
        if (value === "") value = null;
        if (value !== null && Number.isNaN(new Date(value).getTime())) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field} value.`,
          });
        }
      }

      values.push(value);
      updates.push(`${field} = $${values.length}`);
    }
    if (req.file) {
  values.push(`/uploads/workshops/${req.file.filename}`);
  updates.push(`banner_image = $${values.length}`);
}

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid workshop fields were supplied.",
      });
    }

    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT * FROM workshops WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (existingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    const existing = existingResult.rows[0];
    const proposed = { ...existing, ...req.body };

    const startDate = proposed.start_at ? new Date(proposed.start_at) : null;
    const endDate = proposed.end_at ? new Date(proposed.end_at) : null;

    if (
      startDate &&
      endDate &&
      (Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= startDate)
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Workshop end time must be after its start time.",
      });
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "capacity")) {
      const confirmedResult = await client.query(
        `
          SELECT COUNT(*)::INTEGER AS total
          FROM workshop_registrations
          WHERE workshop_id = $1
            AND registration_status IN ('confirmed', 'attended')
        `,
        [id]
      );

      const confirmedCount = confirmedResult.rows[0].total;

      if (proposed.capacity !== null && proposed.capacity < confirmedCount) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: `Capacity cannot be lower than the ${confirmedCount} confirmed or attended registrations.`,
        });
      }
    }

    values.push(id);

    const result = await client.query(
      `
        UPDATE workshops
        SET ${updates.join(", ")}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `,
      values
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Workshop updated successfully.",
      workshop: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return sendServerError(res, error, "Unable to update workshop.");
  } finally {
    client.release();
  }
};

// PATCH /api/admin/workshops/:id/status
export const updateAdminWorkshopStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    if (!WORKSHOP_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop status.",
      });
    }

    const result = await pool.query(
      `
        UPDATE workshops
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workshop status updated.",
      workshop: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to update workshop status.");
  }
};

// GET /api/admin/workshop-registrations
export const getAdminWorkshopRegistrations = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { workshop_id, registration_status, payment_status } = req.query;

    if (workshop_id && !isUuid(workshop_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    const registrationStatuses = ["pending", "confirmed", "cancelled", "attended"];
    const paymentStatuses = ["not_required", "pending", "paid", "failed", "refunded"];

    if (registration_status && !registrationStatuses.includes(registration_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration status.",
      });
    }

    if (payment_status && !paymentStatuses.includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    const conditions = [];
    const values = [];

    if (workshop_id) {
      values.push(workshop_id);
      conditions.push(`wr.workshop_id = $${values.length}`);
    }
    if (registration_status) {
      values.push(registration_status);
      conditions.push(`wr.registration_status = $${values.length}`);
    }
    if (payment_status) {
      values.push(payment_status);
      conditions.push(`wr.payment_status = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `
        SELECT COUNT(*)::INTEGER AS total
        FROM workshop_registrations wr
        ${whereClause}
      `,
      values
    );

    values.push(limit, offset);

    const result = await pool.query(
      `
        SELECT
          wr.id,
          wr.workshop_id,
          wr.user_id,
          wr.registration_status,
          wr.payment_status,
          wr.created_at,
          w.title AS workshop_title,
          w.start_at,
          u.full_name,
          u.email,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', p.id,
                  'amount', p.amount,
                  'currency', p.currency,
                  'status', p.status,
                  'provider', p.provider,
                  'provider_order_id', p.provider_order_id,
                  'provider_payment_id', p.provider_payment_id,
                  'verified_at', p.verified_at
                )
                ORDER BY p.created_at DESC
              )
              FROM payments p
              WHERE p.workshop_registration_id = wr.id
            ),
            '[]'::json
          ) AS payments
        FROM workshop_registrations wr
        JOIN workshops w ON w.id = wr.workshop_id
        JOIN users u ON u.id = wr.user_id
        ${whereClause}
        ORDER BY wr.created_at DESC
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
      `,
      values
    );

    return res.status(200).json({
      success: true,
      registrations: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to fetch workshop registrations.");
  }
};

// GET /api/admin/workshops/:id/media
export const getAdminWorkshopMedia = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    const workshop = await pool.query(
      "SELECT id FROM workshops WHERE id = $1",
      [id]
    );

    if (!workshop.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    const result = await pool.query(
      `
        SELECT id, workshop_id, media_type, file_path, caption, created_at
        FROM workshop_media
        WHERE workshop_id = $1
        ORDER BY created_at ASC
      `,
      [id]
    );

    return res.status(200).json({
      success: true,
      media: result.rows,
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to fetch workshop media.");
  }
};

// POST /api/admin/workshops/:id/media
// Stores a media URL/path. It does not upload the actual file.
export const addAdminWorkshopMedia = async (req, res) => {
  try {
    const { id } = req.params;
    const { media_type = "image", file_path, caption = null } = req.body;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop ID.",
      });
    }

    if (!MEDIA_TYPES.includes(media_type)) {
      return res.status(400).json({
        success: false,
        message: "Media type must be image, video or document.",
      });
    }

    if (typeof file_path !== "string" || !file_path.trim()) {
      return res.status(400).json({
        success: false,
        message: "Media file path or URL is required.",
      });
    }

    if (caption !== null && (typeof caption !== "string" || caption.length > 255)) {
      return res.status(400).json({
        success: false,
        message: "Caption cannot exceed 255 characters.",
      });
    }

    const workshop = await pool.query(
      "SELECT id FROM workshops WHERE id = $1",
      [id]
    );

    if (!workshop.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Workshop not found.",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO workshop_media (workshop_id, media_type, file_path, caption)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `,
      [id, media_type, file_path.trim(), caption]
    );

    return res.status(201).json({
      success: true,
      message: "Workshop media reference added.",
      media: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to add workshop media.");
  }
};

// DELETE /api/admin/workshops/:id/media/:mediaId
export const deleteAdminWorkshopMedia = async (req, res) => {
  try {
    const { id, mediaId } = req.params;

    if (!isUuid(id) || !isUuid(mediaId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workshop or media ID.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM workshop_media
        WHERE id = $1 AND workshop_id = $2
        RETURNING id
      `,
      [mediaId, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Workshop media not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workshop media reference deleted.",
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to delete workshop media.");
  }
};

// GET /api/admin/workshop-suggestions
export const getAdminWorkshopSuggestions = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const status = req.query.status;

    if (status && !SUGGESTION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid suggestion status filter.",
      });
    }

    const values = [];
    let whereClause = "";

    if (status) {
      values.push(status);
      whereClause = `WHERE s.status = $${values.length}`;
    }

    const countResult = await pool.query(
      `
        SELECT COUNT(*)::INTEGER AS total
        FROM workshop_suggestions s
        ${whereClause}
      `,
      values
    );

    values.push(limit, offset);

    const result = await pool.query(
      `
        SELECT
          s.id,
          s.user_id,
          s.topic,
          s.description,
          s.status,
          s.created_at,
          u.full_name,
          u.email
        FROM workshop_suggestions s
        JOIN users u ON u.id = s.user_id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
      `,
      values
    );

    return res.status(200).json({
      success: true,
      suggestions: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to fetch workshop suggestions.");
  }
};


// ==========================================
// MEMBERSHIP APPLICATION MANAGEMENT
// ==========================================

// GET /api/admin/membership-applications
export const getAdminMembershipApplications = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { status, search } = req.query;

    if (status && !APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid membership application status.",
      });
    }

    const conditions = [];
    const values = [];

    if (status) {
      values.push(status);
      conditions.push(`ma.status = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(u.full_name ILIKE $${values.length}
          OR u.email ILIKE $${values.length})`
      );
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `
        SELECT COUNT(*)::INTEGER AS total
        FROM membership_applications ma
        JOIN users u ON u.id = ma.user_id
        ${whereClause}
      `,
      values
    );

    const queryValues = [...values, limit, offset];

    const result = await pool.query(
      `
        SELECT
          ma.id,
          ma.user_id,
          ma.plan_id,
          ma.application_data,
          ma.status,
          ma.created_at,

          u.full_name,
          u.email,
          u.phone,

          mp.name AS plan_name,
          mp.duration_months,
          mp.price AS plan_price,
          mp.unlimited_forum_credits,

          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', p.id,
                  'amount', p.amount,
                  'currency', p.currency,
                  'provider', p.provider,
                  'provider_order_id', p.provider_order_id,
                  'provider_payment_id', p.provider_payment_id,
                  'status', p.status,
                  'verified_at', p.verified_at,
                  'created_at', p.created_at
                )
                ORDER BY p.created_at DESC
              )
              FROM payments p
              WHERE p.membership_application_id = ma.id
            ),
            '[]'::json
          ) AS payments

        FROM membership_applications ma
        JOIN users u ON u.id = ma.user_id
        JOIN membership_plans mp ON mp.id = ma.plan_id

        ${whereClause}

        ORDER BY ma.created_at DESC
        LIMIT $${queryValues.length - 1}
        OFFSET $${queryValues.length}
      `,
      queryValues
    );

    return res.status(200).json({
      success: true,
      applications: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    return sendServerError(
      res,
      error,
      "Unable to fetch membership applications."
    );
  }
};


// PATCH /api/admin/membership-applications/:id/status
export const updateAdminMembershipApplicationStatus = async (
  req,
  res
) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid membership application ID.",
      });
    }

    if (!APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid membership application status.",
      });
    }

    const result = await pool.query(
      `
        UPDATE membership_applications
        SET status = $1
        WHERE id = $2
        RETURNING *
      `,
      [status, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Membership application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Membership application status updated.",
      application: result.rows[0],
    });
  } catch (error) {
    return sendServerError(
      res,
      error,
      "Unable to update membership application status."
    );
  }
};


// ==========================================
// MEMBERSHIP PLAN MANAGEMENT
// ==========================================

// GET /api/admin/membership-plans
export const getAdminMembershipPlans = async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT *
        FROM membership_plans
        ORDER BY created_at DESC
      `
    );

    return res.status(200).json({
      success: true,
      plans: result.rows,
    });
  } catch (error) {
    return sendServerError(
      res,
      error,
      "Unable to fetch membership plans."
    );
  }
};


// POST /api/admin/membership-plans
export const createAdminMembershipPlan = async (req, res) => {
  try {
    const {
      name,
      duration_months = 6,
      price,
      unlimited_forum_credits = true,
      is_active = true,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Plan name is required and cannot exceed 150 characters.",
      });
    }

    const duration = Number(duration_months);
    const planPrice = Number(price);

    if (!Number.isInteger(duration) || duration <= 0) {
      return res.status(400).json({
        success: false,
        message: "Duration must be a positive whole number of months.",
      });
    }

    if (
      !Number.isFinite(planPrice) ||
      planPrice < 0 ||
      planPrice > 99999999.99
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid non-negative plan price.",
      });
    }

    if (typeof unlimited_forum_credits !== "boolean" ||
        typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Forum credit and active settings must be true or false.",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO membership_plans (
          name,
          duration_months,
          price,
          unlimited_forum_credits,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `,
      [
        name.trim(),
        duration,
        planPrice,
        unlimited_forum_credits,
        is_active,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Membership plan created successfully.",
      plan: result.rows[0],
    });
  } catch (error) {
    return sendServerError(
      res,
      error,
      "Unable to create membership plan."
    );
  }
};


// PUT /api/admin/membership-plans/:id
export const updateAdminMembershipPlan = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid membership plan ID.",
      });
    }

    const allowedFields = [
      "name",
      "duration_months",
      "price",
      "unlimited_forum_credits",
      "is_active",
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) {
        continue;
      }

      let value = req.body[field];

      if (field === "name") {
        if (
          typeof value !== "string" ||
          !value.trim() ||
          value.trim().length > 150
        ) {
          return res.status(400).json({
            success: false,
            message: "Plan name must contain 1–150 characters.",
          });
        }

        value = value.trim();
      }

      if (field === "duration_months") {
        value = Number(value);

        if (!Number.isInteger(value) || value <= 0) {
          return res.status(400).json({
            success: false,
            message: "Duration must be a positive whole number of months.",
          });
        }
      }

      if (field === "price") {
        value = Number(value);

        if (
          !Number.isFinite(value) ||
          value < 0 ||
          value > 99999999.99
        ) {
          return res.status(400).json({
            success: false,
            message: "Enter a valid non-negative plan price.",
          });
        }
      }

      if (
        field === "unlimited_forum_credits" ||
        field === "is_active"
      ) {
        if (typeof value !== "boolean") {
          return res.status(400).json({
            success: false,
            message: `${field} must be true or false.`,
          });
        }
      }

      values.push(value);
      updates.push(`${field} = $${values.length}`);
    }

    if (!updates.length) {
      return res.status(400).json({
        success: false,
        message: "No valid membership plan fields supplied.",
      });
    }

    values.push(id);

    const result = await pool.query(
      `
        UPDATE membership_plans
        SET ${updates.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
      `,
      values
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Membership plan not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Membership plan updated successfully.",
      plan: result.rows[0],
    });
  } catch (error) {
    return sendServerError(
      res,
      error,
      "Unable to update membership plan."
    );
  }
};


// PATCH /api/admin/workshop-suggestions/:id/status
export const updateAdminWorkshopSuggestionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isUuid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid suggestion ID.",
      });
    }

    if (!SUGGESTION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid suggestion status.",
      });
    }

    const result = await pool.query(
      `
        UPDATE workshop_suggestions
        SET status = $1
        WHERE id = $2
        RETURNING *
      `,
      [status, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Workshop suggestion not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workshop suggestion status updated.",
      suggestion: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, error, "Unable to update workshop suggestion.");
  }
};
