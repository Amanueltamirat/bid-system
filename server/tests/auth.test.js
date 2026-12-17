import request from 'supertest';
import app from '../server.js';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

describe('User Management Endpoints', () => {
  let adminToken;

  beforeEach(async () => {
    const adminUser = await User.create({
      fullName: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      employeeId: 'EMP-ADMIN',
      department: 'PROCUREMENT',
      role: 'ADMIN'
    });

    adminToken = jwt.sign(
      { id: adminUser._id, role: adminUser.role }, 
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1h' }
    );
  });

  it('should allow an Admin to create a new user successfully', async () => {
    const res = await request(app)
      .post('/api/users') 
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Test User',
        email: 'testuser@test.com',
        password: 'Password123!',
        employeeId: 'EMP-001',
        department: 'PROCUREMENT',
        role: 'PROCUREMENT_OFFICER' 
      });

    // 🔥 ADD THIS TO SEE THE ERROR:
    if (res.statusCode !== 201) {
      console.log("❌ CREATE USER FAILED. Backend says:", res.body);
    }

    expect(res.statusCode).toEqual(201);
  });

  // ... the rest of the test remains the same
});