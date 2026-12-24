-- CampusConnect V4 Flyway Migration
-- Align live students table with SQLAlchemy/JPA models and add explicit user_id ownership linkage.
-- Existing student rows remain unchanged (user_id = NULL) until explicitly associated.

ALTER TABLE students
    ADD COLUMN IF NOT EXISTS email VARCHAR(120) NULL,
    ADD COLUMN IF NOT EXISTS user_id VARCHAR(36) NULL;

ALTER TABLE students
    ADD CONSTRAINT uq_students_user_id UNIQUE (user_id),
    ADD CONSTRAINT fk_stu_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
