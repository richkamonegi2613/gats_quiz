-- Only provision a fresh installation. Include disabled and soft-deleted users.
INSERT INTO "users" ("username", "full_name", "role", "password_hash", "updated_at")
SELECT 'admingats', 'Quản trị viên', 'ADMIN',
       '$2b$12$lx8Pp5BAJY/eh9vue11M0.betXOEBeKM/l/ac3CAxphGvWJ6rQL6K', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "users")
ON CONFLICT ("username") DO NOTHING;
