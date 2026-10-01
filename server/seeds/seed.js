import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import logger from '../utils/logger.js';
import ERPItem from '../models/ERPItem.js';
import ERPSupplier from '../models/ERPSupplier.js';
import ERPBudget from '../models/ERPBudget.js';
import ERPSyncLog from '../models/ERPSyncLog.js';

// Import models
import User from '../models/User.js';
import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';
import Bidder from '../models/Bidder.js';
import Document from '../models/Document.js';
import AuditLog from '../models/AuditLog.js';
import MasterItem from '../models/MasterItem.js';



// dotenv.config({ path: require('path').join(__dirname, '..', '.env') });
dotenv.config()
// Check if destroy flag is passed
const shouldDestroy = process.argv.includes('--destroy');



const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log('📦 Connected to MongoDB:', conn.connection.host);
    console.log('📚 Database:', conn.connection.name);

    // Destroy existing data if flag is passed
   if (shouldDestroy) {
      console.log('🗑️  Destroying existing data...');
      await User.deleteMany({});
      await Tender.deleteMany({});
      await Bid.deleteMany({});
      await Bidder.deleteMany({});
      await Document.deleteMany({});
      await AuditLog.deleteMany({});
      await MasterItem.deleteMany({});       // ⬅ MUST be here
      await ERPItem.deleteMany({});
      await ERPSupplier.deleteMany({});
      await ERPBudget.deleteMany({});
      await ERPSyncLog.deleteMany({});
      console.log('✅ All data destroyed');
}

    // Check if data already exists
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0 && !shouldDestroy) {
      console.log('⚠️  Data already exists. Use --destroy flag to reset.');
      console.log(`   Current counts: Users: ${existingUsers}, Tenders: ${await Tender.countDocuments()}`);
      console.log('   Run: npm run seed:destroy');
      process.exit(0);
    }

    console.log('\n🌱 Starting database seeding...\n');

    // 1. CREATE USERS
    // ============================================
    console.log('👤 Creating users...');

    const adminUser = await User.create({
      employeeId: 'EMP001',
      email: 'admin@hospital.com',
      password: 'Admin123!',
      fullName: 'Dr. Sarah Johnson',
      role: 'ADMIN',
      department: 'PROCUREMENT',
      position: 'Chief Procurement Officer',
      phone: '+1-555-0101',
      permissions: [
        'VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS', 'DELETE_TENDERS',
        'EVALUATE_BIDS', 'APPROVE_AWARDS', 'MANAGE_USERS', 'VIEW_REPORTS',
        'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS'
      ],
      isActive: true,
      preferences: {
        notifications: {
          email: true,
          bidSubmitted: true,
          tenderExpiring: true,
          evaluationComplete: true
        },
        language: 'en',
        timezone: 'America/New_York'
      }
    });

    const bidderUser = await User.create({
      employeeId: 'EMP008',
      email: 'bidder@medtech.com',
      password: 'Bidder123!',
      fullName: 'John Bidder',
      role: 'BIDDER',
      department: 'EXTERNAL',
      position: 'Sales Representative',
      phone: '+1-555-0200',
      permissions: ['VIEW_TENDERS'],
      isActive: true
    });
    console.log(`   ✅ Bidder: ${bidderUser.email} (Password: Bidder123!)`);


 

    const procurementOfficer = await User.create({
      employeeId: 'EMP002',
      email: 'robert.wilson@hospital.com',
      password: 'Officer123!',
      fullName: 'Robert Wilson',
      role: 'PROCUREMENT_OFFICER',
      department: 'PROCUREMENT',
      position: 'Senior Procurement Officer',
      phone: '+1-555-0102',
      permissions: [
        'VIEW_TENDERS', 'CREATE_TENDERS', 'EDIT_TENDERS',
        'EVALUATE_BIDS', 'VIEW_REPORTS'
      ],
      isActive: true
    });
    console.log(`   ✅ Procurement Officer: ${procurementOfficer.email} (Password: Officer123!)`);

    const committeeMember1 = await User.create({
      employeeId: 'EMP003',
      email: 'michael.chen@hospital.com',
      password: 'Member123!',
      fullName: 'Dr. Michael Chen',
      role: 'COMMITTEE_MEMBER',
      department: 'CARDIOLOGY',
      position: 'Head of Cardiology',
      phone: '+1-555-0103',
      permissions: ['VIEW_TENDERS', 'EVALUATE_BIDS'],
      isActive: true
    });
    console.log(`   ✅ Committee Member: ${committeeMember1.email} (Password: Member123!)`);

    const committeeMember2 = await User.create({
      employeeId: 'EMP004',
      email: 'emily.brown@hospital.com',
      password: 'Member123!',
      fullName: 'Dr. Emily Brown',
      role: 'COMMITTEE_MEMBER',
      department: 'SURGERY',
      position: 'Chief of Surgery',
      phone: '+1-555-0104',
      permissions: ['VIEW_TENDERS', 'EVALUATE_BIDS'],
      isActive: true
    });
    console.log(`   ✅ Committee Member: ${committeeMember2.email} (Password: Member123!)`);

    const departmentHead = await User.create({
      employeeId: 'EMP005',
      email: 'lisa.anderson@hospital.com',
      password: 'Head123!',
      fullName: 'Dr. Lisa Anderson',
      role: 'DEPARTMENT_HEAD',
      department: 'RADIOLOGY',
      position: 'Head of Radiology',
      phone: '+1-555-0105',
      permissions: ['VIEW_TENDERS', 'EVALUATE_BIDS', 'VIEW_REPORTS'],
      isActive: true
    });
    console.log(`   ✅ Department Head: ${departmentHead.email} (Password: Head123!)`);

    const cfoUser = await User.create({
      employeeId: 'EMP006',
      email: 'james.thompson@hospital.com',
      password: 'CFO1234!',
      fullName: 'James Thompson',
      role: 'CFO',
      department: 'ADMINISTRATION',
      position: 'Chief Financial Officer',
      phone: '+1-555-0106',
      permissions: ['VIEW_TENDERS', 'APPROVE_AWARDS', 'VIEW_REPORTS'],
      isActive: true
    });
    console.log(`   ✅ CFO: ${cfoUser.email} (Password: CFO1234!)`);

    const viewerUser = await User.create({
      employeeId: 'EMP007',
      email: 'viewer@hospital.com',
      password: 'Viewer123!',
      fullName: 'Mark Davis',
      role: 'VIEWER',
      department: 'ADMINISTRATION',
      position: 'Administrative Assistant',
      phone: '+1-555-0107',
      permissions: ['VIEW_TENDERS'],
      isActive: true
    });
    console.log(`   ✅ Viewer: ${viewerUser.email} (Password: Viewer123!)`);

    console.log('   ✅ Users created successfully!\n');



    // ============================================
// 2A. CREATE ERP MOCK DATA
// ============================================
console.log('🏭 Creating ERP mock data...');

// ---------- ERP Items (Inventory) ----------
const erpItems = await ERPItem.insertMany([
  // PHARMACY — below reorder (eligible for tender)
  { itemCode: 'ERP-PHA-001', itemName: 'Paracetamol 500mg Tablets', category: 'PHARMACEUTICAL', unit: 'Box',
    currentStock: 120, reorderLevel: 200, maxLevel: 1000, minLevel: 100, warehouse: 'Main Store',
    lastPurchasePrice: 0.05, averageCost: 0.05 },
  { itemCode: 'ERP-PHA-002', itemName: 'Amoxicillin 250mg Capsules', category: 'PHARMACEUTICAL', unit: 'Box',
    currentStock: 850, reorderLevel: 300, maxLevel: 1500, minLevel: 150, warehouse: 'Main Store',
    lastPurchasePrice: 0.12, averageCost: 0.12 },
  { itemCode: 'ERP-PHA-003', itemName: 'Insulin Glargine 100IU/ml', category: 'PHARMACEUTICAL', unit: 'Vial',
    currentStock: 30, reorderLevel: 80, maxLevel: 500, minLevel: 50, warehouse: 'Cold Chain',
    lastPurchasePrice: 12.50, averageCost: 12.50, batchNumber: 'BATCH-INS-2025-01', expiryDate: new Date('2026-08-01') },
  { itemCode: 'ERP-PHA-004', itemName: 'Normal Saline 0.9% 500ml', category: 'PHARMACEUTICAL', unit: 'Bottle',
    currentStock: 45, reorderLevel: 300, maxLevel: 2000, minLevel: 200, warehouse: 'Main Store',
    lastPurchasePrice: 1.20, averageCost: 1.20 },
  { itemCode: 'ERP-PHA-005', itemName: 'Morphine Sulfate 10mg/ml Injection', category: 'PHARMACEUTICAL', unit: 'Ampoule',
    currentStock: 200, reorderLevel: 150, maxLevel: 800, minLevel: 100, warehouse: 'Narcotics Safe',
    lastPurchasePrice: 3.50, averageCost: 3.50 },
  { itemCode: 'ERP-PHA-006', itemName: 'Ceftriaxone 1g Injection', category: 'PHARMACEUTICAL', unit: 'Vial',
    currentStock: 90, reorderLevel: 250, maxLevel: 1200, minLevel: 150, warehouse: 'Main Store',
    lastPurchasePrice: 2.10, averageCost: 2.10 },

  // LABORATORY
  { itemCode: 'ERP-LAB-001', itemName: 'EDTA Vacutainer Tubes', category: 'CONSUMABLE', unit: 'Pack',
    currentStock: 60, reorderLevel: 100, maxLevel: 500, warehouse: 'Lab Store',
    lastPurchasePrice: 0.30, averageCost: 0.30 },
  { itemCode: 'ERP-LAB-002', itemName: 'Serum Separator Tubes (SST)', category: 'CONSUMABLE', unit: 'Pack',
    currentStock: 220, reorderLevel: 120, maxLevel: 600, warehouse: 'Lab Store',
    lastPurchasePrice: 0.35, averageCost: 0.35 },
  { itemCode: 'ERP-LAB-003', itemName: 'Microscope Slides', category: 'CONSUMABLE', unit: 'Pack',
    currentStock: 45, reorderLevel: 80, maxLevel: 400, warehouse: 'Lab Store',
    lastPurchasePrice: 0.08, averageCost: 0.08 },
  { itemCode: 'ERP-LAB-004', itemName: 'Pipette Tips 200µl', category: 'CONSUMABLE', unit: 'Pack',
    currentStock: 30, reorderLevel: 150, maxLevel: 800, warehouse: 'Lab Store',
    lastPurchasePrice: 0.02, averageCost: 0.02 },
  { itemCode: 'ERP-LAB-005', itemName: 'Glucose Test Strips', category: 'DIAGNOSTIC', unit: 'Pack',
    currentStock: 75, reorderLevel: 200, maxLevel: 1000, warehouse: 'Lab Store',
    lastPurchasePrice: 0.40, averageCost: 0.40 },

  // ORTHOPEDICS
  { itemCode: 'ERP-ORT-001', itemName: 'Titanium Bone Screw 3.5mm x 20mm', category: 'IMPLANT', unit: 'Piece',
    currentStock: 15, reorderLevel: 50, maxLevel: 200, warehouse: 'OR Store',
    lastPurchasePrice: 45.00, averageCost: 45.00 },
  { itemCode: 'ERP-ORT-002', itemName: 'Titanium Bone Plate 6 Hole', category: 'IMPLANT', unit: 'Piece',
    currentStock: 8, reorderLevel: 30, maxLevel: 150, warehouse: 'OR Store',
    lastPurchasePrice: 120.00, averageCost: 120.00 },
  { itemCode: 'ERP-ORT-003', itemName: 'Kirschner Wire 1.5mm x 150mm', category: 'IMPLANT', unit: 'Piece',
    currentStock: 55, reorderLevel: 40, maxLevel: 200, warehouse: 'OR Store',
    lastPurchasePrice: 18.00, averageCost: 18.00 },
  { itemCode: 'ERP-ORT-004', itemName: 'Interlocking Nail Femur 10mm x 34cm', category: 'IMPLANT', unit: 'Piece',
    currentStock: 3, reorderLevel: 15, maxLevel: 60, warehouse: 'OR Store',
    lastPurchasePrice: 320.00, averageCost: 320.00 },

  // RADIOLOGY
  { itemCode: 'ERP-RAD-001', itemName: 'MRI Contrast Agent - Gadolinium-Based', category: 'PHARMACEUTICAL', unit: 'Vial',
    currentStock: 40, reorderLevel: 150, maxLevel: 800, warehouse: 'Radiology Store',
    lastPurchasePrice: 85.00, averageCost: 85.00 },
  { itemCode: 'ERP-RAD-002', itemName: 'CT Contrast Agent - Iohexol 350mg/ml', category: 'PHARMACEUTICAL', unit: 'Bottle',
    currentStock: 150, reorderLevel: 300, maxLevel: 1500, warehouse: 'Radiology Store',
    lastPurchasePrice: 42.00, averageCost: 42.00 },
  { itemCode: 'ERP-RAD-003', itemName: 'Ultrasound Gel 250ml', category: 'CONSUMABLE', unit: 'Bottle',
    currentStock: 80, reorderLevel: 100, maxLevel: 500, warehouse: 'Radiology Store',
    lastPurchasePrice: 3.50, averageCost: 3.50 },
  { itemCode: 'ERP-RAD-004', itemName: 'X-Ray Film 14x17 inch', category: 'CONSUMABLE', unit: 'Sheet',
    currentStock: 500, reorderLevel: 800, maxLevel: 3000, warehouse: 'Radiology Store',
    lastPurchasePrice: 1.20, averageCost: 1.20 },
  { itemCode: 'ERP-RAD-005', itemName: 'Biopsy Needle 18G x 20cm', category: 'MEDICAL_DEVICE', unit: 'Piece',
    currentStock: 25, reorderLevel: 60, maxLevel: 250, warehouse: 'Radiology Store',
    lastPurchasePrice: 55.00, averageCost: 55.00 },
]);

console.log(`   ✅ ERP Items: ${erpItems.length} (with stock levels and reorder levels)`);

// ---------- ERP Suppliers ----------
const erpSuppliers = await ERPSupplier.insertMany([
  {
    supplierCode: 'SUP-001', companyName: 'Medtronic Inc.',
    email: 'bids@medtronic.com', status: 'APPROVED',
    categories: ['MEDICAL_DEVICE', 'SURGICAL_SUPPLY', 'IMPLANT'],
    paymentTerms: '60_DAYS', rating: 4.8, onTimeDeliveryRate: 96, qualityScore: 95,
    address: { city: 'Minneapolis', state: 'MN', country: 'USA' },
  },
  {
    supplierCode: 'SUP-002', companyName: 'Johnson & Johnson Medical Devices',
    email: 'medical.bids@jnj.com', status: 'APPROVED',
    categories: ['MEDICAL_DEVICE', 'SURGICAL_SUPPLY'],
    paymentTerms: '60_DAYS', rating: 4.9, onTimeDeliveryRate: 97, qualityScore: 96,
    address: { city: 'New Brunswick', state: 'NJ', country: 'USA' },
  },
  {
    supplierCode: 'SUP-003', companyName: 'Stryker Corporation',
    email: 'bids@stryker.com', status: 'APPROVED',
    categories: ['MEDICAL_DEVICE', 'IMPLANT'],
    paymentTerms: '45_DAYS', rating: 4.7, onTimeDeliveryRate: 94, qualityScore: 93,
    address: { city: 'Kalamazoo', state: 'MI', country: 'USA' },
  },
  {
    supplierCode: 'SUP-004', companyName: 'Boston Scientific Corporation',
    email: 'bids@bostonscientific.com', status: 'APPROVED',
    categories: ['MEDICAL_DEVICE', 'DIAGNOSTIC'],
    paymentTerms: '60_DAYS', rating: 4.5, onTimeDeliveryRate: 92, qualityScore: 91,
    address: { city: 'Marlborough', state: 'MA', country: 'USA' },
  },
  {
    supplierCode: 'SUP-005', companyName: 'Cardinal Health',
    email: 'bids@cardinalhealth.com', status: 'APPROVED',
    categories: ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'CONSUMABLE'],
    paymentTerms: '30_DAYS', rating: 4.6, onTimeDeliveryRate: 95, qualityScore: 94,
    address: { city: 'Dublin', state: 'OH', country: 'USA' },
  },
  // ---- Blacklisted example ----
  {
    supplierCode: 'SUP-BLK-001', companyName: 'FraudMed Supplies Ltd.',
    email: 'contact@fraudmed.example', status: 'BLACKLISTED',
    categories: ['SURGICAL_SUPPLY'],
    blacklistReason: 'Provided counterfeit certificates in 2024 tender',
    blacklistedAt: new Date('2024-09-01'),
  },
  // ---- Suspended example ----
  {
    supplierCode: 'SUP-SUS-001', companyName: 'SlowShip Distribution',
    email: 'sales@slowship.example', status: 'SUSPENDED',
    categories: ['CONSUMABLE'],
    blacklistReason: 'Repeated late deliveries — under review',
  },
]);

console.log(`   ✅ ERP Suppliers: ${erpSuppliers.length} (${erpSuppliers.filter(s => s.status === 'APPROVED').length} approved)`);

// ---------- ERP Budgets ----------
const currentYear = new Date().getFullYear();
const erpBudgets = await ERPBudget.insertMany([
  { department: 'PHARMACY',      fiscalYear: currentYear, annualBudget: 500000, committed: 150000, spent: 100000 },
  { department: 'LABORATORY',    fiscalYear: currentYear, annualBudget: 300000, committed: 90000,  spent: 60000  },
  { department: 'ORTHOPEDICS',   fiscalYear: currentYear, annualBudget: 800000, committed: 300000, spent: 200000 },
  { department: 'RADIOLOGY',     fiscalYear: currentYear, annualBudget: 400000, committed: 100000, spent: 80000  },
  { department: 'SURGERY',       fiscalYear: currentYear, annualBudget: 600000, committed: 200000, spent: 150000 },
  { department: 'EMERGENCY',     fiscalYear: currentYear, annualBudget: 250000, committed: 40000,  spent: 30000  },
  { department: 'CARDIOLOGY',    fiscalYear: currentYear, annualBudget: 700000, committed: 250000, spent: 180000 },
  { department: 'PEDIATRICS',    fiscalYear: currentYear, annualBudget: 200000, committed: 30000,  spent: 20000  },
]);

console.log(`   ✅ ERP Budgets: ${erpBudgets.length} departments\n`);
    // ============================================
    // 2. CREATE BIDDERS
    // ============================================
    console.log('🏢 Creating bidders...');

    const bidders = await Bidder.insertMany([
      {
        companyName: 'Medtronic Inc.',
        registrationNumber: 'MED-2024-001',
        taxId: '12-3456789',
        type: 'MANUFACTURER',
        contactInfo: {
          address: {
            street: '710 Medtronic Parkway',
            city: 'Minneapolis',
            state: 'MN',
            country: 'USA',
            postalCode: '55432'
          },
          phone: '+1-763-514-4000',
          email: 'bids@medtronic.com',
          website: 'www.medtronic.com'
        },
        primaryContact: {
          name: 'John Smith',
          position: 'Sales Director - Medical Supplies',
          email: 'john.smith@medtronic.com',
          phone: '+1-763-514-1234'
        },
        certifications: [
          {
            type: 'ISO_13485',
            number: 'ISO-13485-2023-001',
            issuedBy: 'BSI Group',
            issueDate: new Date('2023-01-15'),
            expiryDate: new Date('2026-01-14'),
            verified: true
          },
          {
            type: 'FDA_REGISTRATION',
            number: 'FDA-3001234567',
            issuedBy: 'FDA',
            issueDate: new Date('2023-06-01'),
            expiryDate: new Date('2025-05-31'),
            verified: true
          }
        ],
        financialInfo: {
          annualTurnover: 31000000000,
          creditRating: 'AAA',
          bankName: 'US Bank',
          bankGuaranteeAvailable: true
        },
        performanceHistory: {
          yearsInBusiness: 75,
          previousContracts: [
            {
              hospital: 'Mayo Clinic',
              contractValue: 5000000,
              year: 2023,
              description: 'Surgical instruments supply',
              performanceRating: 5
            },
            {
              hospital: 'Johns Hopkins Hospital',
              contractValue: 3500000,
              year: 2022,
              description: 'Cardiac devices supply',
              performanceRating: 4
            }
          ]
        },
        categories: ['MEDICAL_DEVICE', 'SURGICAL_SUPPLY', 'IMPLANT'],
        status: 'ACTIVE',
        registeredBy: adminUser._id,
        registrationDate: new Date('2024-01-15')
      },
      {
        companyName: 'Johnson & Johnson Medical Devices',
        registrationNumber: 'MED-2024-002',
        taxId: '22-3456790',
        type: 'MANUFACTURER',
        contactInfo: {
          address: {
            street: 'One Johnson & Johnson Plaza',
            city: 'New Brunswick',
            state: 'NJ',
            country: 'USA',
            postalCode: '08933'
          },
          phone: '+1-732-524-0400',
          email: 'medical.bids@jnj.com',
          website: 'www.jnjmedicaldevices.com'
        },
        primaryContact: {
          name: 'Sarah Williams',
          position: 'Regional Manager - Northeast',
          email: 's.williams@jnj.com',
          phone: '+1-732-524-5678'
        },
        certifications: [
          {
            type: 'ISO_13485',
            number: 'ISO-13485-2023-002',
            issuedBy: 'TUV SUD',
            issueDate: new Date('2023-03-20'),
            expiryDate: new Date('2026-03-19'),
            verified: true
          },
          {
            type: 'CE_MARK',
            number: 'CE-2023-45678',
            issuedBy: 'European Commission',
            issueDate: new Date('2023-08-01'),
            expiryDate: new Date('2028-07-31'),
            verified: true
          }
        ],
        financialInfo: {
          annualTurnover: 27000000000,
          creditRating: 'AA+',
          bankName: 'JP Morgan Chase',
          bankGuaranteeAvailable: true
        },
        performanceHistory: {
          yearsInBusiness: 137,
          previousContracts: [
            {
              hospital: 'Massachusetts General Hospital',
              contractValue: 4200000,
              year: 2023,
              description: 'Surgical equipment supply',
              performanceRating: 5
            }
          ]
        },
        categories: ['MEDICAL_DEVICE', 'SURGICAL_SUPPLY', 'EQUIPMENT'],
        status: 'ACTIVE',
        registeredBy: adminUser._id,
        registrationDate: new Date('2024-01-16')
      },
      {
        companyName: 'Stryker Corporation',
        registrationNumber: 'MED-2024-003',
        taxId: '33-4567891',
        type: 'MANUFACTURER',
        contactInfo: {
          address: {
            street: '2825 Airview Boulevard',
            city: 'Kalamazoo',
            state: 'MI',
            country: 'USA',
            postalCode: '49002'
          },
          phone: '+1-269-385-2600',
          email: 'bids@stryker.com',
          website: 'www.stryker.com'
        },
        primaryContact: {
          name: 'Robert Davis',
          position: 'Senior Account Executive',
          email: 'robert.davis@stryker.com',
          phone: '+1-269-385-9012'
        },
        certifications: [
          {
            type: 'ISO_13485',
            number: 'ISO-13485-2023-003',
            issuedBy: 'BSI Group',
            issueDate: new Date('2023-02-10'),
            expiryDate: new Date('2026-02-09'),
            verified: true
          },
          {
            type: 'FDA_REGISTRATION',
            number: 'FDA-3002345678',
            issuedBy: 'FDA',
            issueDate: new Date('2023-05-15'),
            expiryDate: new Date('2025-05-14'),
            verified: true
          },
          {
            type: 'CE_MARK',
            number: 'CE-2023-56789',
            issuedBy: 'European Commission',
            issueDate: new Date('2023-07-01'),
            expiryDate: new Date('2028-06-30'),
            verified: true
          }
        ],
        financialInfo: {
          annualTurnover: 18000000000,
          creditRating: 'AA',
          bankName: 'Bank of America',
          bankGuaranteeAvailable: true
        },
        performanceHistory: {
          yearsInBusiness: 83,
          previousContracts: [
            {
              hospital: 'Cleveland Clinic',
              contractValue: 3800000,
              year: 2023,
              description: 'Orthopedic implants supply',
              performanceRating: 5
            },
            {
              hospital: 'Stanford Hospital',
              contractValue: 2900000,
              year: 2022,
              description: 'Surgical instruments',
              performanceRating: 4
            }
          ]
        },
        categories: ['MEDICAL_DEVICE', 'IMPLANT', 'SURGICAL_SUPPLY'],
        status: 'ACTIVE',
        registeredBy: adminUser._id,
        registrationDate: new Date('2024-01-17')
      },
      {
        companyName: 'Boston Scientific Corporation',
        registrationNumber: 'MED-2024-004',
        taxId: '44-5678912',
        type: 'MANUFACTURER',
        contactInfo: {
          address: {
            street: '300 Boston Scientific Way',
            city: 'Marlborough',
            state: 'MA',
            country: 'USA',
            postalCode: '01752'
          },
          phone: '+1-508-683-4000',
          email: 'bids@bostonscientific.com',
          website: 'www.bostonscientific.com'
        },
        primaryContact: {
          name: 'Jennifer Lee',
          position: 'Regional Sales Manager',
          email: 'jennifer.lee@bostonscientific.com',
          phone: '+1-508-683-4567'
        },
        certifications: [
          {
            type: 'ISO_13485',
            number: 'ISO-13485-2023-004',
            issuedBy: 'BSI Group',
            issueDate: new Date('2023-04-01'),
            expiryDate: new Date('2026-03-31'),
            verified: true
          },
          {
            type: 'FDA_REGISTRATION',
            number: 'FDA-3003456789',
            issuedBy: 'FDA',
            issueDate: new Date('2023-09-01'),
            expiryDate: new Date('2025-08-31'),
            verified: true
          }
        ],
        financialInfo: {
          annualTurnover: 14000000000,
          creditRating: 'A+',
          bankName: 'Citibank',
          bankGuaranteeAvailable: true
        },
        performanceHistory: {
          yearsInBusiness: 45,
          previousContracts: [
            {
              hospital: 'UCLA Medical Center',
              contractValue: 3100000,
              year: 2023,
              description: 'Cardiac devices',
              performanceRating: 4
            }
          ]
        },
        categories: ['MEDICAL_DEVICE', 'DIAGNOSTIC', 'EQUIPMENT'],
        status: 'ACTIVE',
        registeredBy: adminUser._id,
        registrationDate: new Date('2024-01-18')
      },
      {
        companyName: 'Cardinal Health',
        registrationNumber: 'MED-2024-005',
        taxId: '55-6789123',
        type: 'DISTRIBUTOR',
        contactInfo: {
          address: {
            street: '7000 Cardinal Place',
            city: 'Dublin',
            state: 'OH',
            country: 'USA',
            postalCode: '43017'
          },
          phone: '+1-614-757-5000',
          email: 'bids@cardinalhealth.com',
          website: 'www.cardinalhealth.com'
        },
        primaryContact: {
          name: 'David Brown',
          position: 'Healthcare Supply Chain Director',
          email: 'david.brown@cardinalhealth.com',
          phone: '+1-614-757-6789'
        },
        certifications: [
          {
            type: 'ISO_9001',
            number: 'ISO-9001-2023-001',
            issuedBy: 'SGS',
            issueDate: new Date('2023-01-01'),
            expiryDate: new Date('2025-12-31'),
            verified: true
          },
          {
            type: 'GMP',
            number: 'GMP-2023-001',
            issuedBy: 'FDA',
            issueDate: new Date('2023-06-15'),
            expiryDate: new Date('2025-06-14'),
            verified: true
          }
        ],
        financialInfo: {
          annualTurnover: 180000000000,
          creditRating: 'AA',
          bankName: 'Wells Fargo',
          bankGuaranteeAvailable: true
        },
        performanceHistory: {
          yearsInBusiness: 53,
          previousContracts: [
            {
              hospital: 'NewYork-Presbyterian',
              contractValue: 8500000,
              year: 2023,
              description: 'Medical supplies distribution',
              performanceRating: 5
            },
            {
              hospital: 'Mount Sinai Hospital',
              contractValue: 6200000,
              year: 2022,
              description: 'Pharmaceutical distribution',
              performanceRating: 4
            }
          ]
        },
        categories: ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY', 'CONSUMABLE'],
        status: 'ACTIVE',
        registeredBy: adminUser._id,
        registrationDate: new Date('2024-01-19')
      }
    ]);
        await Bidder.updateOne(
      { registrationNumber: 'MED-2024-001' },
      {
        user: bidderUser._id,
        registeredBy: bidderUser._id,
      }
    );

    console.log(`   ✅ Created ${bidders.length} bidders\n`);


    console.log('📦 Creating master items...');

const masterItems = [
  // ================= PHARMACY =================
  { itemName: 'Paracetamol 500mg Tablets', description: 'Analgesic and antipyretic tablets', category: 'PHARMACEUTICAL', unit: 'Box', departments: ['PHARMACY'], isActive: true },
  { itemName: 'Amoxicillin 250mg Capsules', description: 'Antibiotic capsules', category: 'PHARMACEUTICAL', unit: 'Box', departments: ['PHARMACY'], isActive: true },
  { itemName: 'Insulin Glargine 100IU/ml', description: 'Long-acting insulin injection', category: 'PHARMACEUTICAL', unit: 'Vial', departments: ['PHARMACY', 'EMERGENCY'], isActive: true },
  { itemName: 'Normal Saline 0.9% 500ml', description: 'Intravenous fluid for hydration', category: 'PHARMACEUTICAL', unit: 'Bottle', departments: ['PHARMACY', 'EMERGENCY', 'SURGERY'], isActive: true },
  { itemName: 'Morphine Sulfate 10mg/ml Injection', description: 'Opioid analgesic for severe pain', category: 'PHARMACEUTICAL', unit: 'Ampoule', departments: ['PHARMACY', 'EMERGENCY', 'SURGERY'], isActive: true },
  { itemName: 'Omeprazole 20mg Capsules', description: 'Proton pump inhibitor', category: 'PHARMACEUTICAL', unit: 'Box', departments: ['PHARMACY'], isActive: true },
  { itemName: 'Ceftriaxone 1g Injection', description: 'Broad-spectrum antibiotic', category: 'PHARMACEUTICAL', unit: 'Vial', departments: ['PHARMACY', 'SURGERY', 'EMERGENCY'], isActive: true },

  // ================= LABORATORY =================
  { itemName: 'EDTA Vacutainer Tubes', description: 'Blood collection tubes for hematology', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Serum Separator Tubes (SST)', description: 'Blood collection tubes for chemistry', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Microscope Slides', description: 'Glass slides for microscopy', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Cover Slips', description: 'Glass coverslips for microscopy', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Pipette Tips 200µl', description: 'Disposable pipette tips', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Pipette Tips 1000µl', description: 'Disposable pipette tips', category: 'CONSUMABLE', unit: 'Pack', departments: ['LABORATORY'], isActive: true },
  { itemName: 'Glucose Test Strips', description: 'For blood glucose measurement', category: 'DIAGNOSTIC', unit: 'Pack', departments: ['LABORATORY', 'PHARMACY'], isActive: true },

  // ================= ORTHO IMPLANT =================
  { itemName: 'Titanium Bone Screw 3.5mm x 20mm', description: 'Cortical bone screw', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Titanium Bone Screw 3.5mm x 25mm', description: 'Cortical bone screw', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Titanium Bone Plate 6 Hole', description: 'Compression plate for fracture fixation', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Titanium Bone Plate 8 Hole', description: 'Compression plate for fracture fixation', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Kirschner Wire 1.5mm x 150mm', description: 'Smooth K-wire for fixation', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Cancellous Bone Screw 4.0mm x 30mm', description: 'Partially threaded cancellous screw', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },
  { itemName: 'Interlocking Nail Femur 10mm x 34cm', description: 'Intramedullary nail for femur fractures', category: 'IMPLANT', unit: 'Piece', departments: ['ORTHOPEDICS'], isActive: true },

  // ================= RADIOLOGY =================
  { itemName: 'MRI Contrast Agent - Gadolinium-Based', description: 'Gadolinium-based MRI contrast agent, 15ml vial', category: 'PHARMACEUTICAL', unit: 'Vial', departments: ['RADIOLOGY'], isActive: true },
  { itemName: 'CT Contrast Agent - Iohexol 350mg/ml', description: 'Non-ionic iodinated contrast agent, 100ml bottle', category: 'PHARMACEUTICAL', unit: 'Bottle', departments: ['RADIOLOGY'], isActive: true },
  { itemName: 'Ultrasound Gel 250ml', description: 'Water-soluble ultrasound transmission gel', category: 'CONSUMABLE', unit: 'Bottle', departments: ['RADIOLOGY'], isActive: true },
  { itemName: 'X-Ray Film 14x17 inch', description: 'Radiographic film for general X-ray', category: 'CONSUMABLE', unit: 'Sheet', departments: ['RADIOLOGY'], isActive: true },
  { itemName: 'Biopsy Needle 18G x 20cm', description: 'Disposable biopsy needle for tissue sampling', category: 'MEDICAL_DEVICE', unit: 'Piece', departments: ['RADIOLOGY', 'SURGERY'], isActive: true },
  { itemName: 'Catheter Guide Wire 0.035 inch', description: 'Hydrophilic guide wire for angiography', category: 'MEDICAL_DEVICE', unit: 'Piece', departments: ['RADIOLOGY', 'CARDIOLOGY'], isActive: true },

  // ================= GENERAL =================
  { itemName: 'Surgical Gloves Size 7.5 Sterile', description: 'Latex-free sterile surgical gloves', category: 'SURGICAL_SUPPLY', unit: 'Pair', departments: ['SURGERY', 'ORTHOPEDICS', 'EMERGENCY'], isActive: true },
  { itemName: 'Surgical Face Masks', description: '3-ply disposable surgical masks', category: 'CONSUMABLE', unit: 'Box', departments: ['PHARMACY', 'LABORATORY', 'SURGERY', 'EMERGENCY'], isActive: true },
  { itemName: 'Hand Sanitizer 500ml', description: 'Alcohol-based hand sanitizer', category: 'CONSUMABLE', unit: 'Bottle', departments: ['PHARMACY', 'LABORATORY', 'SURGERY', 'EMERGENCY', 'ORTHOPEDICS'], isActive: true },
  { itemName: 'Cotton Gauze Roll 4x4', description: 'Sterile cotton gauze for wound care', category: 'SURGICAL_SUPPLY', unit: 'Pack', departments: ['SURGERY', 'EMERGENCY', 'ORTHOPEDICS'], isActive: true },
  { itemName: 'Adhesive Bandages', description: 'Sterile adhesive bandages', category: 'CONSUMABLE', unit: 'Box', departments: ['PHARMACY', 'EMERGENCY'], isActive: true },
  { itemName: 'Syringe 5ml', description: 'Disposable 5ml syringe', category: 'CONSUMABLE', unit: 'Piece', departments: ['PHARMACY', 'LABORATORY', 'SURGERY', 'EMERGENCY'], isActive: true },
  { itemName: 'Syringe 10ml', description: 'Disposable 10ml syringe', category: 'CONSUMABLE', unit: 'Piece', departments: ['PHARMACY', 'LABORATORY', 'SURGERY', 'EMERGENCY'], isActive: true },
  { itemName: 'IV Cannula 20G', description: 'Peripheral intravenous cannula', category: 'MEDICAL_DEVICE', unit: 'Piece', departments: ['SURGERY', 'EMERGENCY', 'PHARMACY'], isActive: true },
  { itemName: 'IV Cannula 22G', description: 'Peripheral intravenous cannula', category: 'MEDICAL_DEVICE', unit: 'Piece', departments: ['SURGERY', 'EMERGENCY', 'PHARMACY'], isActive: true },
  { itemName: 'Urine Collection Bag 2000ml', description: 'Sterile urine drainage bag', category: 'CONSUMABLE', unit: 'Piece', departments: ['SURGERY', 'EMERGENCY'], isActive: true },
];

// Remove duplicates by itemName
const uniqueMasterItems = masterItems.filter(
  (item, index, self) => self.findIndex((i) => i.itemName === item.itemName) === index
);

const createdMasterItems = await MasterItem.insertMany(uniqueMasterItems, { ordered: false });
console.log(`   ✅ Created ${createdMasterItems.length} master items\n`);
    // ============================================
    // 3. CREATE TENDERS
    // ============================================
    console.log('📋 Creating tenders...');

    const tender1 = await Tender.create({
      tenderNumber: 'HOSP/2024/TND/0001',
      title: 'Supply of Surgical Instruments and Medical Devices 2024',
      description: 'Annual procurement of surgical instruments and medical devices for the Surgery Department',
      department: 'SURGERY',
      category: 'OPEN',
      status: 'PUBLISHED',
      items: [
        {
          itemCode: 'SURG-001',
          itemName: 'Surgical Scalpel - Sterile Disposable Size 10',
          description: 'Size 10 blade with #3 handle, individually wrapped, sterile, single-use',
          category: 'SURGICAL_SUPPLY',
          quantity: 5000,
          unit: 'Piece',
          estimatedBudget: 7500,
          specifications: {
            technical: 'Sterile, single-use, stainless steel blade, plastic handle, size 10 blade with #3 handle, individually wrapped in peel-pack',
            regulatory: ['FDA Class I', 'ISO 13485', 'ISO 14971'],
            sterility: 'STERILE'
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_I',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485', 'ISO_14971']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 24,
            minRemainingPercent: 75
          }
        },
        {
          itemCode: 'SURG-002',
          itemName: 'Surgical Suture - Vicryl 3-0',
          description: 'Absorbable suture, 3-0 gauge, 18 inch length, undyed, braided',
          category: 'SURGICAL_SUPPLY',
          quantity: 10000,
          unit: 'Pack',
          estimatedBudget: 45000,
          specifications: {
            technical: 'Polyglactin 910, undyed, braided, needle SH-1, 18 inch length, 3-0 gauge',
            regulatory: ['FDA Class II', 'CE Mark', 'ISO 13485'],
            sterility: 'STERILE'
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_II',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 36,
            minRemainingPercent: 75
          }
        },
        {
          itemCode: 'SURG-003',
          itemName: 'Surgical Gloves - Sterile Latex-Free Size 7.5',
          description: 'Powder-free, latex-free, sterile surgical gloves, size 7.5',
          category: 'SURGICAL_SUPPLY',
          quantity: 20000,
          unit: 'Pair',
          estimatedBudget: 40000,
          specifications: {
            technical: 'Powder-free, latex-free, sterile, size 7.5, textured surface, extended cuff',
            regulatory: ['FDA Class I', 'CE Mark', 'ISO 13485', 'ASTM D3578'],
            sterility: 'STERILE'
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_I',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 36,
            minRemainingPercent: 75
          }
        }
      ],
      evaluationCriteria: {
        technicalWeight: 40,
        financialWeight: 40,
        deliveryWeight: 10,
        complianceWeight: 10
      },
      timeline: {
        publishedDate: new Date(),
        clarificationStart: new Date(),
        clarificationEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        submissionDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openingDate: new Date(Date.now() + 31 * 24 * 60 * 60 * 1000)
      },
      createdBy: adminUser._id,
      approvedBy: cfoUser._id,
      approvedAt: new Date(),
      committeeMembers: [
        { user: adminUser._id, role: 'CHAIRPERSON' },
        { user: committeeMember1._id, role: 'TECHNICAL_EXPERT' },
        { user: committeeMember2._id, role: 'MEMBER' },
        { user: procurementOfficer._id, role: 'MEMBER' }
      ],
      budget: {
        totalEstimated: 92500,
        currency: 'USD'
      }
    });
    console.log(`   ✅ Tender 1: ${tender1.tenderNumber} - ${tender1.title}`);

    const tender2 = await Tender.create({
      tenderNumber: 'HOSP/2024/TND/0002',
      title: 'Cardiac Catheterization Laboratory Equipment',
      description: 'Procurement of state-of-the-art equipment for the Cardiac Catheterization Laboratory',
      department: 'CARDIOLOGY',
      category: 'OPEN',
      status: 'PUBLISHED',
      items: [
        {
          itemCode: 'CARD-001',
          itemName: 'Coronary Drug-Eluting Stent - 3.0mm x 18mm',
          description: 'Drug-eluting coronary stent system, 3.0mm diameter, 18mm length',
          category: 'IMPLANT',
          quantity: 200,
          unit: 'Piece',
          estimatedBudget: 200000,
          specifications: {
            technical: 'Cobalt-chromium alloy, sirolimus-eluting, rapid exchange delivery system, 3.0mm x 18mm',
            regulatory: ['FDA Class III', 'CE Mark', 'ISO 13485'],
            sterility: 'STERILE',
            dimensions: {
              length: 18,
              diameter: 3.0,
              unit: 'mm'
            }
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_III',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485', 'ISO_14971', 'ISO_10993']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 12,
            minRemainingPercent: 75
          }
        },
        {
          itemCode: 'CARD-002',
          itemName: 'Diagnostic Catheter - 5F Judkins Left 3.5',
          description: 'Diagnostic cardiac catheter, 5 French, Judkins Left 3.5 curve',
          category: 'MEDICAL_DEVICE',
          quantity: 500,
          unit: 'Piece',
          estimatedBudget: 75000,
          specifications: {
            technical: '5 French, 100cm length, Judkins Left 3.5 curve, radiopaque, braided shaft',
            regulatory: ['FDA Class II', 'CE Mark', 'ISO 13485'],
            sterility: 'STERILE'
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_II',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 24,
            minRemainingPercent: 75
          }
        },
        {
          itemCode: 'CARD-003',
          itemName: 'Guide Wire - 0.014" x 190cm',
          description: 'Coronary guide wire, 0.014 inch, 190cm length, floppy tip',
          category: 'MEDICAL_DEVICE',
          quantity: 300,
          unit: 'Piece',
          estimatedBudget: 45000,
          specifications: {
            technical: '0.014 inch diameter, 190cm length, nitinol core, hydrophilic coating, floppy tip',
            regulatory: ['FDA Class II', 'CE Mark'],
            sterility: 'STERILE'
          },
          regulatoryRequirements: {
            fdaClass: 'CLASS_II',
            ceMarkRequired: true,
            isoStandard: ['ISO_13485']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 24,
            minRemainingPercent: 75
          }
        }
      ],
      evaluationCriteria: {
        technicalWeight: 50,
        financialWeight: 30,
        deliveryWeight: 10,
        complianceWeight: 10
      },
      timeline: {
        publishedDate: new Date(),
        clarificationStart: new Date(),
        clarificationEnd: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        submissionDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        openingDate: new Date(Date.now() + 46 * 24 * 60 * 60 * 1000)
      },
      createdBy: procurementOfficer._id,
      approvedBy: adminUser._id,
      approvedAt: new Date(),
      committeeMembers: [
        { user: committeeMember1._id, role: 'CHAIRPERSON' },
        { user: adminUser._id, role: 'MEMBER' },
        { user: cfoUser._id, role: 'FINANCIAL_EXPERT' }
      ],
      budget: {
        totalEstimated: 320000,
        currency: 'USD'
      }
    });
    console.log(`   ✅ Tender 2: ${tender2.tenderNumber} - ${tender2.title}`);

    const tender3 = await Tender.create({
      tenderNumber: 'HOSP/2024/TND/0003',
      title: 'Radiology Contrast Media and Supplies',
      description: 'Annual supply of contrast media and related supplies for the Radiology Department',
      department: 'RADIOLOGY',
      category: 'OPEN',
      status: 'PUBLISHED',
      items: [
        {
          itemCode: 'RAD-001',
          itemName: 'MRI Contrast Agent - Gadolinium-Based',
          description: 'Gadolinium-based MRI contrast agent, 15ml vial',
          category: 'PHARMACEUTICAL',
          quantity: 1000,
          unit: 'Vial',
          estimatedBudget: 150000,
          specifications: {
            technical: 'Gadolinium-based, 0.5mmol/ml, 15ml vial, preservative-free',
            regulatory: ['FDA Approved', 'CE Mark', 'GMP'],
            coldChain: {
              required: false,
              minTemp: 15,
              maxTemp: 30
            }
          },
          regulatoryRequirements: {
            fdaClass: 'NOT_APPLICABLE',
            ceMarkRequired: true,
            isoStandard: ['GMP']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 18,
            minRemainingPercent: 75
          }
        },
        {
          itemCode: 'RAD-002',
          itemName: 'CT Contrast Agent - Iohexol 350mg/ml',
          description: 'Non-ionic iodinated contrast agent, 100ml bottle',
          category: 'PHARMACEUTICAL',
          quantity: 2000,
          unit: 'Bottle',
          estimatedBudget: 200000,
          specifications: {
            technical: 'Iohexol 350mg iodine/ml, non-ionic, 100ml bottle',
            regulatory: ['FDA Approved', 'CE Mark', 'GMP']
          },
          regulatoryRequirements: {
            fdaClass: 'NOT_APPLICABLE',
            ceMarkRequired: true,
            isoStandard: ['GMP']
          },
          shelfLifeRequirement: {
            minRemainingMonths: 24,
            minRemainingPercent: 75
          }
        }
      ],
      evaluationCriteria: {
        technicalWeight: 35,
        financialWeight: 45,
        deliveryWeight: 10,
        complianceWeight: 10
      },
      timeline: {
        publishedDate: new Date(),
        clarificationStart: new Date(),
        clarificationEnd: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        submissionDeadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        openingDate: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000)
      },
      createdBy: departmentHead._id,
      approvedBy: adminUser._id,
      approvedAt: new Date(),
      committeeMembers: [
        { user: departmentHead._id, role: 'CHAIRPERSON' },
        { user: adminUser._id, role: 'MEMBER' },
        { user: cfoUser._id, role: 'FINANCIAL_EXPERT' },
        { user: committeeMember2._id, role: 'TECHNICAL_EXPERT' }
      ],
      budget: {
        totalEstimated: 350000,
        currency: 'USD'
      }
    });
    console.log(`   ✅ Tender 3: ${tender3.tenderNumber} - ${tender3.title}`);

    console.log('   ✅ Tenders created successfully!\n');

    // ============================================
    // 4. CREATE BIDS (for Tender 1)
    // ============================================
    console.log('📝 Creating bids...');

    const bid1 = await Bid.create({
      bidNumber: 'HOSP/2024/TND/0001/BID/001',
      tender: tender1._id,
      bidder: bidders[0]._id, // Medtronic
      submittedBy: procurementOfficer._id,
      status: 'SUBMITTED',
      lineItems: [
        {
          tenderItemId: tender1.items[0]._id,
          itemCode: 'SURG-001',
          itemName: 'Surgical Scalpel - Sterile Disposable Size 10',
          unitPrice: 1.35,
          taxRate: 0,
          quantity: 5000,
          totalPrice: 6750,
          manufacturer: {
            name: 'Medtronic',
            country: 'USA',
            catalogNumber: 'MT-SCALPEL-10'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3001234567',
            ceMarkNumber: 'CE-2023-45678',
            isoCertificates: ['ISO_13485', 'ISO_14971'],
            sterilizationMethod: 'Ethylene Oxide'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-03-01'),
              expiryDate: new Date('2027-03-01'),
              remainingMonths: 35,
              remainingPercent: 97,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.1
          },
          deliverySchedule: {
            leadTimeDays: 14,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination',
            partialDeliveryAllowed: true
          }
        },
        {
          tenderItemId: tender1.items[1]._id,
          itemCode: 'SURG-002',
          itemName: 'Surgical Suture - Vicryl 3-0',
          unitPrice: 4.20,
          taxRate: 0,
          quantity: 10000,
          totalPrice: 42000,
          manufacturer: {
            name: 'Medtronic',
            country: 'USA',
            catalogNumber: 'MT-VICRYL-30'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3001234567',
            ceMarkNumber: 'CE-2023-45678',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-04-01'),
              expiryDate: new Date('2028-04-01'),
              remainingMonths: 47,
              remainingPercent: 98,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.05
          },
          deliverySchedule: {
            leadTimeDays: 14,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination',
            partialDeliveryAllowed: true
          }
        },
        {
          tenderItemId: tender1.items[2]._id,
          itemCode: 'SURG-003',
          itemName: 'Surgical Gloves - Sterile Latex-Free Size 7.5',
          unitPrice: 1.85,
          taxRate: 0,
          quantity: 20000,
          totalPrice: 37000,
          manufacturer: {
            name: 'Medtronic',
            country: 'USA',
            catalogNumber: 'MT-GLOVE-75'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3001234567',
            ceMarkNumber: 'CE-2023-45678',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-02-01'),
              expiryDate: new Date('2027-02-01'),
              remainingMonths: 34,
              remainingPercent: 94,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.2
          },
          deliverySchedule: {
            leadTimeDays: 10,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination',
            partialDeliveryAllowed: true
          }
        }
      ],
      totalBidValue: 85750,
      validityPeriod: {
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        extensionPossible: true
      },
      paymentTerms: '60_DAYS',
      submittedAt: new Date()
    });
    console.log(`   ✅ Bid 1: ${bid1.bidNumber} - ${bidders[0].companyName} - $${bid1.totalBidValue.toLocaleString()}`);

    const bid2 = await Bid.create({
      bidNumber: 'HOSP/2024/TND/0001/BID/002',
      tender: tender1._id,
      bidder: bidders[1]._id, // Johnson & Johnson
      submittedBy: procurementOfficer._id,
      status: 'SUBMITTED',
      lineItems: [
        {
          tenderItemId: tender1.items[0]._id,
          itemCode: 'SURG-001',
          itemName: 'Surgical Scalpel - Sterile Disposable Size 10',
          unitPrice: 1.25,
          taxRate: 0,
          quantity: 5000,
          totalPrice: 6250,
          manufacturer: {
            name: 'Johnson & Johnson',
            country: 'USA',
            catalogNumber: 'JNJ-SCALPEL-10'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3002345678',
            ceMarkNumber: 'CE-2024-56789',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Ethylene Oxide'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-03-15'),
              expiryDate: new Date('2027-03-15'),
              remainingMonths: 35,
              remainingPercent: 97,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.08
          },
          deliverySchedule: {
            leadTimeDays: 10,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination'
          }
        },
        {
          tenderItemId: tender1.items[1]._id,
          itemCode: 'SURG-002',
          itemName: 'Surgical Suture - Vicryl 3-0',
          unitPrice: 4.50,
          taxRate: 0,
          quantity: 10000,
          totalPrice: 45000,
          manufacturer: {
            name: 'Johnson & Johnson',
            country: 'USA',
            catalogNumber: 'JNJ-VICRYL-30'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3002345678',
            ceMarkNumber: 'CE-2024-56789',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-04-15'),
              expiryDate: new Date('2028-04-15'),
              remainingMonths: 47,
              remainingPercent: 98,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.03
          },
          deliverySchedule: {
            leadTimeDays: 10,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination'
          }
        },
        {
          tenderItemId: tender1.items[2]._id,
          itemCode: 'SURG-003',
          itemName: 'Surgical Gloves - Sterile Latex-Free Size 7.5',
          unitPrice: 1.95,
          taxRate: 0,
          quantity: 20000,
          totalPrice: 39000,
          manufacturer: {
            name: 'Johnson & Johnson',
            country: 'USA',
            catalogNumber: 'JNJ-GLOVE-75'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3002345678',
            ceMarkNumber: 'CE-2024-56789',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-02-15'),
              expiryDate: new Date('2027-02-15'),
              remainingMonths: 34,
              remainingPercent: 94,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.15
          },
          deliverySchedule: {
            leadTimeDays: 7,
            deliveryTerms: 'FOB',
            incoterms: 'FOB Destination'
          }
        }
      ],
      totalBidValue: 90250,
      validityPeriod: {
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        extensionPossible: true
      },
      paymentTerms: '60_DAYS',
      submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // Submitted yesterday
    });
    console.log(`   ✅ Bid 2: ${bid2.bidNumber} - ${bidders[1].companyName} - $${bid2.totalBidValue.toLocaleString()}`);

    const bid3 = await Bid.create({
      bidNumber: 'HOSP/2024/TND/0001/BID/003',
      tender: tender1._id,
      bidder: bidders[2]._id, // Stryker
      submittedBy: procurementOfficer._id,
      status: 'SUBMITTED',
      lineItems: [
        {
          tenderItemId: tender1.items[0]._id,
          itemCode: 'SURG-001',
          itemName: 'Surgical Scalpel - Sterile Disposable Size 10',
          unitPrice: 1.50,
          taxRate: 0,
          quantity: 5000,
          totalPrice: 7500,
          manufacturer: {
            name: 'Stryker',
            country: 'USA',
            catalogNumber: 'STR-SCALPEL-10'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3003456789',
            ceMarkNumber: 'CE-2024-67890',
            isoCertificates: ['ISO_13485', 'ISO_14971'],
            sterilizationMethod: 'Ethylene Oxide'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-02-01'),
              expiryDate: new Date('2027-02-01'),
              remainingMonths: 34,
              remainingPercent: 94,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.12
          },
          deliverySchedule: {
            leadTimeDays: 21,
            deliveryTerms: 'CIF',
            incoterms: 'CIF Destination'
          }
        },
        {
          tenderItemId: tender1.items[1]._id,
          itemCode: 'SURG-002',
          itemName: 'Surgical Suture - Vicryl 3-0',
          unitPrice: 3.95,
          taxRate: 0,
          quantity: 10000,
          totalPrice: 39500,
          manufacturer: {
            name: 'Stryker',
            country: 'USA',
            catalogNumber: 'STR-VICRYL-30'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3003456789',
            ceMarkNumber: 'CE-2024-67890',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-03-01'),
              expiryDate: new Date('2028-03-01'),
              remainingMonths: 46,
              remainingPercent: 96,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.04
          },
          deliverySchedule: {
            leadTimeDays: 21,
            deliveryTerms: 'CIF',
            incoterms: 'CIF Destination'
          }
        },
        {
          tenderItemId: tender1.items[2]._id,
          itemCode: 'SURG-003',
          itemName: 'Surgical Gloves - Sterile Latex-Free Size 7.5',
          unitPrice: 1.75,
          taxRate: 0,
          quantity: 20000,
          totalPrice: 35000,
          manufacturer: {
            name: 'Stryker',
            country: 'USA',
            catalogNumber: 'STR-GLOVE-75'
          },
          technicalSpecs: {
            compliesWithTender: true,
            equivalencyScore: 100
          },
          regulatoryInfo: {
            fdaRegistration: 'FDA-3003456789',
            ceMarkNumber: 'CE-2024-67890',
            isoCertificates: ['ISO_13485'],
            sterilizationMethod: 'Gamma Radiation'
          },
          qualityMetrics: {
            shelfLife: {
              manufacturingDate: new Date('2024-01-15'),
              expiryDate: new Date('2027-01-15'),
              remainingMonths: 33,
              remainingPercent: 92,
              compliesWithRequirement: true
            },
            warrantyMonths: 0,
            defectRate: 0.18
          },
          deliverySchedule: {
            leadTimeDays: 21,
            deliveryTerms: 'CIF',
            incoterms: 'CIF Destination'
          }
        }
      ],
      totalBidValue: 82000,
      validityPeriod: {
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        extensionPossible: false
      },
      paymentTerms: '30_DAYS',
      submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // Submitted 2 days ago
    });
    console.log(`   ✅ Bid 3: ${bid3.bidNumber} - ${bidders[2].companyName} - $${bid3.totalBidValue.toLocaleString()}`);

    // Calculate scores for each bid
    await bid1.calculateScores();
    await bid2.calculateScores();
    await bid3.calculateScores();

    console.log('   ✅ Bid scores calculated\n');

    // ============================================
    // 5. CREATE AUDIT LOGS
    // ============================================
    console.log('📝 Creating audit logs...');

    await AuditLog.insertMany([
      {
        action: 'USER_LOGIN',
        userId: adminUser._id,
        userEmail: adminUser.email,
        userName: adminUser.fullName,
        userRole: adminUser.role,
        ipAddress: '192.168.1.100',
        entityType: 'USER',
        entityId: adminUser._id,
        severity: 'INFO',
        timestamp: new Date()
      },
      {
        action: 'TENDER_CREATED',
        userId: adminUser._id,
        userEmail: adminUser.email,
        userName: adminUser.fullName,
        userRole: adminUser.role,
        ipAddress: '192.168.1.100',
        entityType: 'TENDER',
        entityId: tender1._id,
        entityName: tender1.title,
        severity: 'INFO',
        timestamp: new Date()
      },
      {
        action: 'TENDER_PUBLISHED',
        userId: adminUser._id,
        userEmail: adminUser.email,
        userName: adminUser.fullName,
        userRole: adminUser.role,
        ipAddress: '192.168.1.100',
        entityType: 'TENDER',
        entityId: tender1._id,
        entityName: tender1.title,
        severity: 'INFO',
        timestamp: new Date()
      },
      {
        action: 'BID_SUBMITTED',
        userId: procurementOfficer._id,
        userEmail: procurementOfficer.email,
        userName: procurementOfficer.fullName,
        userRole: procurementOfficer.role,
        ipAddress: '192.168.1.101',
        entityType: 'BID',
        entityId: bid1._id,
        entityName: bid1.bidNumber,
        severity: 'INFO',
        timestamp: new Date()
      }
    ]);

    console.log('   ✅ Audit logs created\n');

    // ============================================
    // SUMMARY
    // ============================================
    console.log('='.repeat(60));
    console.log('🌱 DATABASE SEEDED SUCCESSFULLY!');
    console.log('='.repeat(60));
    console.log('\n📊 Summary:');
    console.log(`   Users:     ${await User.countDocuments()}`);
    console.log(`   Bidders:   ${await Bidder.countDocuments()}`);
    console.log(`   Tenders:   ${await Tender.countDocuments()}`);
    console.log(`   Bids:      ${await Bid.countDocuments()}`);
    console.log(`   Documents: ${await Document.countDocuments()}`);
    console.log(`   Audit Logs: ${await AuditLog.countDocuments()}`);
    
    console.log('\n🔐 Login Credentials:');
    console.log('   ┌─────────────────────────────────────────────┐');
    console.log('   │ Role              │ Email                    │');
    console.log('   ├─────────────────────────────────────────────┤');
    console.log('   │ Admin             │ admin@hospital.com       │');
    console.log('   │ Procurement       │ robert.wilson@hospital...│');
    console.log('   │ Committee Member  │ michael.chen@hospital... │');
    console.log('   │ Committee Member  │ emily.brown@hospital...  │');
    console.log('   │ Department Head   │ lisa.anderson@hospital...│');
    console.log('   │ CFO               │ james.thompson@hospital..│');
    console.log('   │ Viewer            │ viewer@hospital.com      │');
    console.log('   └─────────────────────────────────────────────┘');
    console.log('   All passwords: Same as role (e.g., Admin123!, Officer123!, Member123!)');
    
    console.log('\n📋 Tenders Created:');
    const tenders = await Tender.find().select('tenderNumber title status');
    tenders.forEach(t => {
      console.log(`   - ${t.tenderNumber}: ${t.title} [${t.status}]`);
    });

    console.log('\n📝 Bids Created:');
    const bids = await Bid.find()
      .populate('bidder', 'companyName')
      .select('bidNumber bidder totalBidValue totalWeightedScore');
    bids.forEach(b => {
      console.log(`   - ${b.bidNumber}: ${b.bidder.companyName} - $${b.totalBidValue.toLocaleString()} (Score: ${b.totalWeightedScore.toFixed(1)}%)`);
    });

    console.log('\n✅ Ready to start the server:');
    console.log('   cd server && npm run dev');
    console.log('='.repeat(60));
    console.log(`   ERP Items:      ${await ERPItem.countDocuments()}`);
    console.log(`   ERP Suppliers:  ${await ERPSupplier.countDocuments()}`);
    console.log(`   ERP Budgets:    ${await ERPBudget.countDocuments()}`);
    // Close connection
    await mongoose.connection.close();
    console.log('\n📦 MongoDB connection closed');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seeding failed!');
    console.error('Error:', error.message);
    console.error('\nStack:', error.stack);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});

// Run the seed function
console.log('='.repeat(60));
console.log('🏥 Hospital Bid System - Database Seeder');
console.log('='.repeat(60));
console.log(`Mode: ${shouldDestroy ? 'DESTROY & SEED' : 'SEED (skip if exists)'}`);
console.log(`Database: ${process.env.MONGODB_URI}`);
console.log('='.repeat(60) + '\n');

seedDatabase();

