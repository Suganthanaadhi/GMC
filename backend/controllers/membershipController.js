import pool from "../config/db.js";

export const getMyMembership = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get the user's latest membership record, if one exists.
    const membershipResult = await pool.query(
      `SELECT
          m.id,
          m.membership_code,
          m.start_date,
          m.end_date,
          m.status,
          m.created_at,
          mp.name AS plan_name,
          mp.duration_months,
          mp.price,
          mp.unlimited_forum_credits
       FROM memberships m
       LEFT JOIN membership_plans mp
         ON mp.id = m.plan_id
       WHERE m.user_id = $1
       ORDER BY m.created_at DESC
       LIMIT 1`,
      [userId]
    );

    // Get the user's latest membership application.
    const applicationResult = await pool.query(
      `SELECT
          ma.id,
          ma.status,
          ma.created_at,
          mp.name AS plan_name
       FROM membership_applications ma
       LEFT JOIN membership_plans mp
         ON mp.id = ma.plan_id
       WHERE ma.user_id = $1
       ORDER BY ma.created_at DESC
       LIMIT 1`,
      [userId]
    );

    const membership = membershipResult.rows[0] || null;
    const application = applicationResult.rows[0] || null;

    let membershipState = "not_applied";

    if (membership) {
      const now = new Date();
      const startDate = membership.start_date
        ? new Date(membership.start_date)
        : null;
      const endDate = membership.end_date
        ? new Date(membership.end_date)
        : null;

      if (
        membership.status === "active" &&
        startDate &&
        endDate &&
        startDate <= now &&
        endDate >= now
      ) {
        membershipState = "active";
      } else if (
        membership.status === "expired" ||
        (membership.status === "active" && endDate && endDate < now)
      ) {
        membershipState = "expired";
      } else {
        membershipState = membership.status;
      }
    } else if (application) {
      membershipState = application.status;
    }

    return res.status(200).json({
      success: true,
      membershipState,
      isActiveMember: membershipState === "active",
      membership,
      application,
    });
  } catch (error) {
    next(error);
  }
};