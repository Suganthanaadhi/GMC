
-- ==========================================
-- GLOBAL MINDS CLUB DATABASE
-- Initial schema
-- ==========================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ==========================================
-- 1. USERS
-- ==========================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20) UNIQUE,
    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('member', 'admin', 'moderator')),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    account_status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (account_status IN ('active', 'blocked', 'pending')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    institution VARCHAR(200),
    department VARCHAR(150),
    designation VARCHAR(150),
    academic_year VARCHAR(50),
    bio TEXT,
    profile_image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 2. CREDIT WALLET
-- ==========================================

CREATE TABLE credit_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES credit_wallets(id),
    amount INTEGER NOT NULL CHECK (amount <> 0),
    transaction_type VARCHAR(30) NOT NULL
        CHECK (transaction_type IN (
            'initial_bonus',
            'question_post',
            'answer_post',
            'admin_adjustment',
            'refund'
        )),
    description TEXT,
    reference_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. FORUM
-- ==========================================

CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(250) NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'published'
        CHECK (status IN ('published', 'hidden', 'closed')),
    views INTEGER NOT NULL DEFAULT 0,
    accepted_answer_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'published'
        CHECK (status IN ('published', 'hidden')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE questions
ADD CONSTRAINT fk_accepted_answer
FOREIGN KEY (accepted_answer_id)
REFERENCES answers(id)
ON DELETE SET NULL;

CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(60) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE question_tags (
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (question_id, tag_id)
);

CREATE TABLE votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    answer_id UUID REFERENCES answers(id) ON DELETE CASCADE,
    vote_value SMALLINT NOT NULL CHECK (vote_value IN (-1, 1)),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (question_id IS NOT NULL AND answer_id IS NULL)
        OR
        (question_id IS NULL AND answer_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX unique_question_vote
ON votes(user_id, question_id)
WHERE question_id IS NOT NULL;

CREATE UNIQUE INDEX unique_answer_vote
ON votes(user_id, answer_id)
WHERE answer_id IS NOT NULL;

-- ==========================================
-- 4. WORKSHOPS
-- ==========================================

CREATE TABLE workshops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(250) NOT NULL,
    description TEXT,
    resource_person VARCHAR(200),
    venue VARCHAR(250),
    start_at TIMESTAMPTZ,
    end_at TIMESTAMPTZ,
    registration_fee NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (registration_fee >= 0),
    capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
    banner_image TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE workshop_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workshop_id UUID NOT NULL REFERENCES workshops(id),
    user_id UUID NOT NULL REFERENCES users(id),
    registration_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (registration_status IN (
            'pending', 'confirmed', 'cancelled', 'attended'
        )),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (payment_status IN (
            'not_required', 'pending', 'paid', 'failed', 'refunded'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(workshop_id, user_id)
);

CREATE TABLE workshop_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    topic VARCHAR(250) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'reviewed', 'accepted', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 5. MEMBERSHIP
-- ==========================================

CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    duration_months INTEGER NOT NULL DEFAULT 6
        CHECK (duration_months > 0),
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    unlimited_forum_credits BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE membership_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    plan_id UUID NOT NULL REFERENCES membership_plans(id),
    application_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'submitted'
        CHECK (status IN (
            'submitted', 'under_review', 'approved', 'rejected'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    application_id UUID REFERENCES membership_applications(id),
    plan_id UUID NOT NULL REFERENCES membership_plans(id),
    membership_code VARCHAR(40) NOT NULL UNIQUE,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'active', 'expired', 'suspended', 'cancelled'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        end_date IS NULL OR start_date IS NULL OR end_date > start_date
    )
);

-- ==========================================
-- 6. PAYMENTS
-- ==========================================

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    membership_application_id UUID
        REFERENCES membership_applications(id),
    workshop_registration_id UUID
        REFERENCES workshop_registrations(id),
    amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    provider VARCHAR(50),
    provider_order_id VARCHAR(200),
    provider_payment_id VARCHAR(200),
    status VARCHAR(20) NOT NULL DEFAULT 'created'
        CHECK (status IN (
            'created', 'pending', 'paid', 'failed', 'refunded'
        )),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        membership_application_id IS NOT NULL
        OR workshop_registration_id IS NOT NULL
    )
);

CREATE UNIQUE INDEX unique_provider_payment
ON payments(provider, provider_payment_id)
WHERE provider_payment_id IS NOT NULL;

-- ==========================================
-- 7. AUDIT LOGS
-- ==========================================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(150) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 8. PERFORMANCE INDEXES
-- ==========================================

CREATE INDEX idx_questions_user
ON questions(user_id);

CREATE INDEX idx_questions_created
ON questions(created_at DESC);

CREATE INDEX idx_answers_question
ON answers(question_id);

CREATE INDEX idx_answers_user
ON answers(user_id);

CREATE INDEX idx_credit_transactions_wallet
ON credit_transactions(wallet_id, created_at DESC);

CREATE INDEX idx_workshops_status
ON workshops(status);

CREATE INDEX idx_workshops_start
ON workshops(start_at);

CREATE INDEX idx_memberships_user
ON memberships(user_id, status);

CREATE INDEX idx_payments_user
ON payments(user_id, created_at DESC);

CREATE INDEX idx_applications_user
ON membership_applications(user_id, created_at DESC);
