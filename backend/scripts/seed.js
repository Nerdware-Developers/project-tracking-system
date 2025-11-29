import pool from './../config/database.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const seed = async () => {
  try {
    // Create sample users
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const [adminResult] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Admin User', 'admin@example.com', hashedPassword, 'admin']
    );
    const adminId = adminResult.lastInsertRowid || adminResult.insertId;

    const [managerResult] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Manager User', 'manager@example.com', hashedPassword, 'manager']
    );
    const managerId = managerResult.lastInsertRowid || managerResult.insertId;

    const [memberResult] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Team Member', 'member@example.com', hashedPassword, 'team_member']
    );
    const memberId = memberResult.lastInsertRowid || memberResult.insertId;

    console.log('✅ Sample users created successfully!');
    console.log('\n📧 Login credentials:');
    console.log('Admin: admin@example.com / password123');
    console.log('Manager: manager@example.com / password123');
    console.log('Member: member@example.com / password123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seed();

