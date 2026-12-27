-- Migration for persistent weekly department sustainability submissions
CREATE TABLE IF NOT EXISTS weekly_department_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  department_id INT NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  electricity_kwh DECIMAL(10, 2) NULL,
  room_readings JSON NULL,
  water_consumed_liters DECIMAL(12, 2) NULL,
  water_wasted_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
  tank_details JSON NULL,
  waste_wet_kg DECIMAL(10, 2) NULL,
  waste_dry_kg DECIMAL(10, 2) NULL,
  waste_recyclable_kg DECIMAL(10, 2) NULL,
  extra_details JSON NULL,
  notes TEXT NULL,
  submitted_by INT NULL,
  submitted_by_name VARCHAR(120) NULL,
  submitted_by_email VARCHAR(190) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_dept_week (department_id, week_start, week_end)
);
