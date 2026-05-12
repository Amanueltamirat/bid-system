import User from '../models/User.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// ============================================
// GET /api/users - Get all users (Admin only)
// ============================================
export const getUsers = async (req, res) => {
  try {
    const { search, role, department, status, page = 1, limit = 20 } = req.query;
    
    const filter = {};
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } }
      ];
    }
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select('-password -refreshToken -mfaSecret')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: users,
      pagination: { total, page: parseInt(page), totalPages: Math.ceil(total / limit) }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// POST /api/users - Create new user (Admin only)
// ============================================
export const createUser = async (req, res) => {
  try {
    const { employeeId, email, password, fullName, role, department, position, phone, permissions } = req.body;

    // Check existing user
    const existingUser = await User.findOne({ $or: [{ email }, { employeeId }] });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: existingUser.email === email ? 'Email already exists' : 'Employee ID already exists' 
      });
    }

    const user = await User.create({
      employeeId,
      email,
      password,
      fullName,
      role: role || 'VIEWER',
      department: department || 'ADMINISTRATION',
      position,
      phone,
      permissions: permissions || getDefaultPermissions(role),
      isActive: true
    });

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        employeeId: user.employeeId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.department
      },
      message: 'User created successfully'
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// PUT /api/users/:id - Update user (Admin only)
// ============================================
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    console.log('📝 Updating user:', id, updates);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Don't allow changing own role
    if (id === req.user._id.toString() && updates.role && updates.role !== user.role) {
      return res.status(400).json({ success: false, message: 'Cannot change your own role' });
    }

    // ✅ Update only provided fields
    if (updates.fullName !== undefined) user.fullName = updates.fullName;
    if (updates.email !== undefined) user.email = updates.email;
    if (updates.position !== undefined) user.position = updates.position;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.employeeId !== undefined) user.employeeId = updates.employeeId;
    if (updates.isActive !== undefined) user.isActive = updates.isActive;

    // ✅ Handle role change
    if (updates.role !== undefined && updates.role !== user.role) {
      const validRoles = ['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO', 'VIEWER', 'BIDDER'];
      if (!validRoles.includes(updates.role)) {
        return res.status(400).json({ success: false, message: `Invalid role: ${updates.role}` });
      }
      user.role = updates.role;
      user.permissions = getDefaultPermissions(updates.role);
    }

    // ✅ Handle department change
    if (updates.department !== undefined) {
      const validDepartments = [
        'PROCUREMENT', 'CARDIOLOGY', 'RADIOLOGY', 'SURGERY', 
        'EMERGENCY', 'PHARMACY', 'LABORATORY', 'PEDIATRICS', 
        'ONCOLOGY', 'NEUROLOGY', 'ORTHOPEDICS', 'ADMINISTRATION', 'EXTERNAL'
      ];
      
      // ✅ Normalize department
      const dept = updates.department.toUpperCase().trim();
      if (validDepartments.includes(dept)) {
        user.department = dept;
      } else {
        // If not exact match, try to find closest
        const matched = validDepartments.find(d => d.includes(dept) || dept.includes(d));
        if (matched) {
          user.department = matched;
        } else {
          user.department = 'ADMINISTRATION'; // Default fallback
        }
      }
    }

    // ✅ Handle password separately - only update if provided
    if (updates.password && updates.password.trim() !== '') {
      const salt = await bcrypt.genSalt(12);
      user.password = await bcrypt.hash(updates.password, salt);
    }

    await user.save({ validateBeforeSave: true });

    console.log('✅ User updated:', user.fullName, user.role);

    res.json({
      success: true,
      data: {
        _id: user._id,
        employeeId: user.employeeId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
        position: user.position,
        phone: user.phone,
        isActive: user.isActive,
        permissions: user.permissions
      },
      message: 'User updated successfully'
    });

  } catch (error) {
    console.error('❌ Update user error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ success: false, message: `${field} already exists` });
    }
    
    res.status(500).json({ success: false, message: error.message || 'Failed to update user' });
  }
};

// ============================================
// PUT /api/users/:id/role - Change user role
// ============================================
export const changeUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const validRoles = ['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO', 'VIEWER', 'BIDDER'];
    
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.role = role;
    user.permissions = getDefaultPermissions(role);
    await user.save();

    res.json({
      success: true,
      data: { _id: user._id, fullName: user.fullName, role: user.role, permissions: user.permissions },
      message: `Role changed to ${role}`
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// PUT /api/users/:id/toggle-status - Activate/Deactivate
// ============================================
export const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      data: { _id: user._id, fullName: user.fullName, isActive: user.isActive },
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// DELETE /api/users/:id - Delete user
// ============================================
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete yourself' });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User deleted successfully' });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// GET /api/users/stats - User statistics
// ============================================
export const getUserStats = async (req, res) => {
  try {
    const total = await User.countDocuments();
    const active = await User.countDocuments({ isActive: true });
    const byRole = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);

    res.json({
      success: true,
      data: { total, active, inactive: total - active, byRole }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// Helper: Get default permissions for role
// ============================================
function getDefaultPermissions(role) {
  const permissions = {
    ADMIN: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 'DELETE_TENDERS', 'EVALUATE_BIDS', 'APPROVE_AWARDS', 'MANAGE_USERS', 'VIEW_REPORTS', 'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS', 'MANAGE_BIDDERS'],
    PROCUREMENT_OFFICER: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 'EVALUATE_BIDS', 'VIEW_REPORTS', 'MANAGE_BIDDERS'],
    COMMITTEE_MEMBER: ['VIEW_TENDERS', 'EVALUATE_BIDS'],
    DEPARTMENT_HEAD: ['VIEW_TENDERS', 'CREATE_TENDERS', 'EVALUATE_BIDS', 'VIEW_REPORTS', 'APPROVE_AWARDS'],
    CFO: ['VIEW_TENDERS', 'APPROVE_AWARDS', 'VIEW_REPORTS'],
    VIEWER: ['VIEW_TENDERS'],
    BIDDER: ['VIEW_TENDERS']
  };
  return permissions[role] || ['VIEW_TENDERS'];
}