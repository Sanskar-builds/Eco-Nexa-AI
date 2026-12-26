CREATE TABLE IF NOT EXISTS impact_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  department_id INT DEFAULT NULL,
  scenario_name VARCHAR(150) NOT NULL,
  baseline_kwh DECIMAL(10, 2) NOT NULL,
  proposed_electricity_reduction_pct DECIMAL(5, 2) NOT NULL,
  estimated_kwh_saved DECIMAL(10, 2) NOT NULL,
  verified_kwh_saved DECIMAL(10, 2) NOT NULL DEFAULT 0,
  baseline_water_liters DECIMAL(12, 2) NOT NULL,
  proposed_water_reduction_pct DECIMAL(5, 2) NOT NULL,
  estimated_water_saved_liters DECIMAL(12, 2) NOT NULL,
  verified_water_saved_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
  estimated_cost_savings_inr DECIMAL(12, 2) NOT NULL,
  co2_reduced_kg DECIMAL(10, 2) NOT NULL,
  status ENUM('estimated', 'verified') DEFAULT 'estimated',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
