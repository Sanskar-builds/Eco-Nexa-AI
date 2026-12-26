CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category ENUM('leaking_tap', 'unnecessary_lights', 'unnecessary_fans', 'water_wastage', 'waste_overflow', 'other') NOT NULL,
  description TEXT,
  department_id INT DEFAULT NULL,
  location VARCHAR(150) NOT NULL,
  reported_by VARCHAR(120) NOT NULL,
  reporter_role ENUM('student', 'staff', 'admin') DEFAULT 'student',
  priority ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
  status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT 'Pending',
  assigned_to VARCHAR(120) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS action_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  previous_status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT NULL,
  new_status ENUM('Pending', 'In Progress', 'Resolved') NOT NULL,
  assigned_to VARCHAR(120) DEFAULT NULL,
  remarks VARCHAR(255) DEFAULT NULL,
  updated_by VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);
