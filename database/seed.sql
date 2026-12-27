USE ecocampus_ai;

-- 1. Departments
INSERT IGNORE INTO departments (id, name, code, building) VALUES
(1, 'Computer Science & Engineering', 'CSE', 'Block A'),
(2, 'Mechanical Engineering', 'MECH', 'Block B'),
(3, 'Electronics & Communication', 'ECE', 'Block C'),
(4, 'Civil Engineering', 'CIVIL', 'Block D');

-- 2. Demo Users (password for all accounts: "password123")
INSERT IGNORE INTO users (id, name, email, password_hash, role, department_id) VALUES
(1, 'Campus Admin', 'admin@ecocampus.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'admin', 1),
(2, 'Aarav Sharma', 'student@ecocampus.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'student', 1),
(3, 'Piyush Raj', 'lovelyboys36p@gmail.com', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'admin', 1),
(4, 'Ananya Deshmukh', 'main.admin@econexa.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'admin', 1),
(5, 'Rohan Kulkarni', 'electricity.admin@econexa.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'staff', 1),
(6, 'Meera Iyer', 'water.admin@econexa.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'staff', 2),
(7, 'Kabir Verma', 'waste.admin@econexa.edu', '$2a$10$zU0HTzHVuFGFDF6Y6QrJ0.GdFvO6oUet0NavXXJAl8gQB2XmUny9u', 'staff', 3);

-- 3. Electricity Tracking Records
INSERT INTO electricity_records (department_id, room_number, month, kwh_used, baseline_kwh, cost_inr, is_unusual, alert_message) VALUES
(1, 'Lab-101', '2026-10', 1850.00, 1800.00, 14800.00, FALSE, NULL),
(1, 'Lab-101', '2026-11', 1920.00, 1800.00, 15360.00, FALSE, NULL),
(1, 'Lab-101', '2026-12', 2450.00, 1800.00, 19600.00, TRUE, '36% spike above baseline in CSE Lab-101'),
(2, 'Workshop-02', '2026-12', 2100.00, 2000.00, 16800.00, FALSE, NULL),
(3, 'VLSI-Lab', '2026-12', 1420.00, 1500.00, 11360.00, FALSE, NULL),
(4, 'CAD-Hall', '2026-12', 1180.00, 1250.00, 9440.00, FALSE, NULL);

-- 4. Water Tracking Records
INSERT INTO water_records (department_id, tank_name, tank_level_percent, liters_consumed, liters_wasted, leakage_detected, record_date) VALUES
(1, 'Tank-A1', 78.00, 4200.00, 180.00, FALSE, '2026-12-24'),
(1, 'Tank-A1', 42.00, 6900.00, 1450.00, TRUE, '2026-12-25'),
(2, 'Tank-B1', 84.00, 3800.00, 120.00, FALSE, '2026-12-25'),
(3, 'Tank-C1', 91.00, 2900.00, 80.00, FALSE, '2026-12-25'),
(4, 'Tank-D1', 65.00, 3100.00, 240.00, FALSE, '2026-12-25');

-- 5. Waste Management Records
INSERT INTO waste_records (department_id, wet_waste_kg, dry_waste_kg, recyclable_kg, record_date, notes) VALUES
(1, 18.50, 24.00, 16.00, '2026-12-24', 'Canteen & Lab paper waste'),
(1, 16.00, 21.50, 15.00, '2026-12-25', 'Sorted bins active'),
(2, 22.00, 31.00, 19.00, '2026-12-25', 'Workshop packaging & scrap'),
(3, 11.00, 14.00, 11.50, '2026-12-25', 'High e-waste/plastic recovery'),
(4, 14.50, 17.00, 12.00, '2026-12-25', 'Regular daily log');

-- 6. Impact Calculator Records
INSERT INTO impact_records (
  department_id, scenario_name, baseline_kwh, proposed_electricity_reduction_pct,
  estimated_kwh_saved, verified_kwh_saved, baseline_water_liters,
  proposed_water_reduction_pct, estimated_water_saved_liters, verified_water_saved_liters,
  estimated_cost_savings_inr, co2_reduced_kg, status
) VALUES
(1, 'LED Retrofit + Auto-Off Motion Sensors (Block A)', 2500.00, 20.00, 500.00, 420.00, 10000.00, 20.00, 2000.00, 1650.00, 4120.00, 410.00, 'verified'),
(2, 'Aerators & Tap Leakage Fix (Block B)', 2100.00, 10.00, 210.00, 0.00, 12000.00, 25.00, 3000.00, 0.00, 1860.00, 172.20, 'estimated');

-- 7. Action Management Complaints & History
INSERT IGNORE INTO complaints (id, title, category, description, department_id, location, reported_by, reporter_role, priority, status, assigned_to) VALUES
(1, 'Leaking tap in Block A 2nd Floor Washroom', 'leaking_tap', 'Continuous water dripping since morning.', 1, 'Block A - 2nd Floor Washroom', 'Aarav Sharma', 'student', 'high', 'In Progress', 'Ramesh (Plumbing Team)'),
(2, 'Lights & fans left ON in empty Seminar Hall', 'unnecessary_lights', '6 tube lights and 4 ceiling fans running with no class.', 3, 'Block C - Seminar Hall 2', 'Prof. Nair', 'staff', 'medium', 'Pending', NULL),
(3, 'Dry waste bin overflowing near Workshop', 'waste_overflow', 'Needs immediate collection and segregation.', 2, 'Block B - Workshop Gate', 'Priya Verma', 'student', 'low', 'Resolved', 'Green Hygiene Squad');

INSERT INTO action_history (complaint_id, previous_status, new_status, assigned_to, remarks, updated_by) VALUES
(1, NULL, 'Pending', NULL, 'Complaint logged by student', 'Aarav Sharma'),
(1, 'Pending', 'In Progress', 'Ramesh (Plumbing Team)', 'Assigned to plumbing team for valve replacement', 'Campus Admin'),
(2, NULL, 'Pending', NULL, 'Complaint logged by staff', 'Prof. Nair'),
(3, 'In Progress', 'Resolved', 'Green Hygiene Squad', 'Bin cleared and recyclables sent to MRF', 'Green Hygiene Squad');

-- 8. Green Leaderboard Rankings
INSERT INTO rankings (department_id, class_or_room, month, electricity_score, water_score, waste_score, action_bonus, total_eco_score, badge, reward_title) VALUES
(3, 'ECE-3A / VLSI-Lab', '2026-12', 92.00, 94.00, 89.00, 10.00, 93.50, 'Eco Champion', 'Monthly Green Trophy + Solar Lab Grant'),
(4, 'CIVIL-2B / CAD-Hall', '2026-12', 88.00, 85.00, 84.00, 8.00, 87.20, 'Sustainability Star', 'Green Certificate & Canteen Credits'),
(2, 'MECH-4A / Workshop-02', '2026-12', 79.00, 82.00, 76.00, 6.00, 80.50, 'Water Saver', 'Department Eco Badge'),
(1, 'CSE-3B / Lab-101', '2026-12', 64.00, 68.00, 81.00, 9.00, 72.40, 'Action Hero', 'Quick Reporter Recognition');
