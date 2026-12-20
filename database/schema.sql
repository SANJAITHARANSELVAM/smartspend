CREATE DATABASE IF NOT EXISTS smartspend;
USE smartspend;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'Other',
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  billing_cycle ENUM('weekly','monthly','quarterly','half-yearly','yearly') NOT NULL DEFAULT 'monthly',
  next_billing_date DATE NOT NULL,
  website VARCHAR(255) NULL,
  notes VARCHAR(500) NULL,
  status ENUM('active','paused','cancelled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sub_user_date (user_id, status, next_billing_date)
);

CREATE TABLE IF NOT EXISTS settings (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  monthly_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
  reminder_email TINYINT(1) NOT NULL DEFAULT 1,
  reminder_sms TINYINT(1) NOT NULL DEFAULT 0,
  phone VARCHAR(20) NULL,
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
