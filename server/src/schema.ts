import { pool } from './db.js'
import { migrateLegacyPasswords } from './auth/migration.js'

export async function initDatabase() {
  const client = await pool.connect()
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        slug VARCHAR(100) UNIQUE NOT NULL,
        name_bn VARCHAR(255) NOT NULL,
        name_en VARCHAR(255) NOT NULL,
        category VARCHAR(50) NOT NULL,
        department_bn VARCHAR(255) NOT NULL,
        department_en VARCHAR(255) NOT NULL,
        submission_type VARCHAR(50) NOT NULL,
        fee VARCHAR(100) NOT NULL,
        fee_note_bn TEXT,
        processing_time_bn VARCHAR(100) NOT NULL,
        official_url TEXT,
        apply_location_bn TEXT NOT NULL,
        required_docs JSONB NOT NULL DEFAULT '[]'::jsonb,
        steps JSONB NOT NULL DEFAULT '[]'::jsonb,
        important_notes_bn JSONB DEFAULT '[]'::jsonb,
        common_mistakes_bn JSONB DEFAULT '[]'::jsonb,
        source_reference TEXT,
        verified_at TIMESTAMP WITH TIME ZONE,
        effective_date DATE,
        last_reviewer VARCHAR(100),
        automation VARCHAR(20) NOT NULL DEFAULT 'guide',
        embed_policy VARCHAR(20) NOT NULL DEFAULT 'embed_ok',
        last_verified VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE services ADD COLUMN IF NOT EXISTS automation VARCHAR(20) NOT NULL DEFAULT 'guide';
      ALTER TABLE services ADD COLUMN IF NOT EXISTS embed_policy VARCHAR(20) NOT NULL DEFAULT 'embed_ok';
      ALTER TABLE services ADD COLUMN IF NOT EXISTS last_verified VARCHAR(50);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS pin_order INT NOT NULL DEFAULT 100;

      CREATE INDEX IF NOT EXISTS idx_services_slug ON services(slug);
      CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);

      ALTER TABLE services ADD COLUMN IF NOT EXISTS source_reference TEXT;
      ALTER TABLE services ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE services ADD COLUMN IF NOT EXISTS effective_date DATE;
      ALTER TABLE services ADD COLUMN IF NOT EXISTS last_reviewer VARCHAR(100);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255),
        role VARCHAR(20) NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
        password_hash VARCHAR(255),
        password_reset_required BOOLEAN NOT NULL DEFAULT FALSE,
        password_migrated_at TIMESTAMP WITH TIME ZONE,
        citizen_id VARCHAR(50) UNIQUE NOT NULL,
        profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
        ON users (LOWER(email)) WHERE email IS NOT NULL;

      ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_data JSONB NOT NULL DEFAULT '{}'::jsonb;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'citizen';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_required BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_migrated_at TIMESTAMP WITH TIME ZONE;

      SELECT setval(
        pg_get_serial_sequence('users', 'id'),
        COALESCE(MAX(id), 1),
        MAX(id) IS NOT NULL
      ) FROM users;

      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
        token_hash VARCHAR(64) UNIQUE NOT NULL,
        csrf_token VARCHAR(64) NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        revoked_at TIMESTAMP WITH TIME ZONE,
        ip_address VARCHAR(64),
        user_agent VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS extension_tokens (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(64) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        revoked_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_extension_tokens_user_id ON extension_tokens(user_id);
      CREATE INDEX IF NOT EXISTS idx_extension_tokens_expires_at ON extension_tokens(expires_at);

      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(64) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        used_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);

      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        doc_type VARCHAR(60) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        storage_name VARCHAR(255),
        file_size INT NOT NULL CHECK (file_size >= 0),
        mime_type VARCHAR(100) NOT NULL,
        file_data TEXT NOT NULL,
        sha256_hash VARCHAR(64),
        status VARCHAR(30) NOT NULL DEFAULT 'uploaded'
          CHECK (status IN ('uploaded', 'processing', 'ocr_extracted', 'user_confirmed', 'externally_verified', 'rejected', 'expired', 'deleted')),
        verified BOOLEAN NOT NULL DEFAULT FALSE,
        extracted_meta JSONB DEFAULT '{}'::jsonb,
        uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP WITH TIME ZONE
      );

      ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_name VARCHAR(255);
      ALTER TABLE documents ADD COLUMN IF NOT EXISTS sha256_hash VARCHAR(64);
      ALTER TABLE documents ADD COLUMN IF NOT EXISTS status VARCHAR(30) NOT NULL DEFAULT 'uploaded';
      ALTER TABLE documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE documents ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE documents ALTER COLUMN verified SET DEFAULT FALSE;

      CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
      CREATE INDEX IF NOT EXISTS idx_documents_user_type ON documents(user_id, doc_type);

      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        docket_id VARCHAR(50) UNIQUE NOT NULL,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        service_slug VARCHAR(100) NOT NULL,
        service_name_bn VARCHAR(255) NOT NULL,
        service_name_en VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'ready'
          CHECK (status IN ('ready', 'in_progress', 'needs_review', 'submitted', 'completed', 'cancelled', 'failed')),
        applicant_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        documents_attached JSONB NOT NULL DEFAULT '[]'::jsonb,
        fee_status VARCHAR(50) NOT NULL DEFAULT 'unpaid'
          CHECK (fee_status IN ('unpaid', 'pending', 'paid', 'waived')),
        official_portal_url TEXT,
        fill_task_id VARCHAR(64),
        tracking_number VARCHAR(100),
        checkpoint VARCHAR(50),
        current_step INT DEFAULT 0,
        submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);

      ALTER TABLE applications ADD COLUMN IF NOT EXISTS fill_task_id VARCHAR(64);
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100);
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS checkpoint VARCHAR(50);
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS current_step INT DEFAULT 0;

      CREATE TABLE IF NOT EXISTS fill_sessions (
        id SERIAL PRIMARY KEY,
        task_id VARCHAR(64) UNIQUE NOT NULL,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        application_id INT REFERENCES applications(id) ON DELETE SET NULL,
        service_slug VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'created'
          CHECK (status IN ('created', 'starting', 'filling', 'waiting_user', 'needs_review', 'completed', 'cancelled', 'error', 'expired')),
        current_step INT DEFAULT 0,
        checkpoint VARCHAR(50),
        tracking_number VARCHAR(100),
        filled_count INT DEFAULT 0,
        total_count INT DEFAULT 0,
        plan_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_fill_sessions_user_id ON fill_sessions(user_id);

      CREATE TABLE IF NOT EXISTS fill_session_events (
        id SERIAL PRIMARY KEY,
        task_id VARCHAR(64) NOT NULL REFERENCES fill_sessions(task_id) ON DELETE CASCADE,
        step INT,
        status VARCHAR(50) NOT NULL,
        checkpoint VARCHAR(50),
        tracking_number VARCHAR(100),
        message_bn TEXT,
        message_en TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_fill_session_events_task_id ON fill_session_events(task_id);

      CREATE TABLE IF NOT EXISTS docs_config (
        id INT PRIMARY KEY CHECK (id = 1),
        is_public BOOLEAN NOT NULL DEFAULT TRUE,
        start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT '2026-06-10T00:00:00Z',
        end_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT '2030-12-31T23:59:59Z',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      INSERT INTO docs_config (id, is_public, start_date, end_date)
      VALUES (1, TRUE, '2026-06-10T00:00:00Z', '2030-12-31T23:59:59Z')
      ON CONFLICT (id) DO NOTHING;

      CREATE TABLE IF NOT EXISTS result_sessions (
        session_id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        exam_type VARCHAR(30) NOT NULL,
        exam_year VARCHAR(10) NOT NULL,
        board VARCHAR(40) NOT NULL,
        roll VARCHAR(32) NOT NULL,
        reg_no VARCHAR(32) NOT NULL,
        cookies JSONB NOT NULL DEFAULT '{}'::jsonb,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_result_sessions_user_id ON result_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_result_sessions_expires_at ON result_sessions(expires_at);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        actor_user_id INT,
        actor_role VARCHAR(30),
        action VARCHAR(80) NOT NULL,
        resource_type VARCHAR(60) NOT NULL,
        resource_id VARCHAR(100),
        outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('success', 'denied', 'error')),
        ip_address VARCHAR(64),
        request_id VARCHAR(64),
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id);
    `)

    // Enforce forced password reset for any legacy non-hashed password rows
    const migration = await migrateLegacyPasswords(client, { mode: 'force-reset' })
    if (migration.forcedReset > 0) {
      console.log(
        `🔒 Legacy password migration scrubbed ${migration.forcedReset} row(s) and flagged password_reset_required=TRUE.`
      )
    }

    // Clean up expired sessions and reset tokens on startup
    await client.query(`DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP`)
    await client.query(`DELETE FROM extension_tokens WHERE expires_at < CURRENT_TIMESTAMP OR revoked_at IS NOT NULL`)
    await client.query(`DELETE FROM result_sessions WHERE expires_at < CURRENT_TIMESTAMP`)
    await client.query(
      `DELETE FROM password_reset_tokens WHERE expires_at < CURRENT_TIMESTAMP OR used_at IS NOT NULL`
    )

    console.log('✅ PostgreSQL schema verified: all tables, constraints, and indexes ready.')
  } finally {
    client.release()
  }
}
