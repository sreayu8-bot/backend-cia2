import { User } from '../models/User';
import { Department } from '../models/Department';
import { Category } from '../models/Category';
import { ApprovalWorkflow } from '../models/ApprovalWorkflow';
import { PurchaseRequest } from '../models/PurchaseRequest';
import { ApprovalAction } from '../models/ApprovalAction';
import { AuditLog } from '../models/AuditLog';
import { Notification } from '../models/Notification';
import { AUDIT_ACTIONS, REQUEST_STATUS, REQUEST_PRIORITY, USER_ROLES } from '../config/constants';

export const seedDatabase = async (force: boolean = false): Promise<void> => {
  const existingUsersCount = await User.countDocuments();
  if (existingUsersCount > 0 && !force) {
    console.log('[Seed] Database already seeded. Skipping initial seeding.');
    return;
  }

  if (force) {
    console.log('[Seed] Force flag active. Clearing collections...');
    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Category.deleteMany({}),
      ApprovalWorkflow.deleteMany({}),
      PurchaseRequest.deleteMany({}),
      ApprovalAction.deleteMany({}),
      AuditLog.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  console.log('[Seed] Seeding initial departments...');
  const engineeringDept = await Department.create({
    name: 'Engineering',
    code: 'ENG',
    description: 'Software development, infrastructure, architecture, and technology',
    budget: 2500000,
    spent: 60500,
    isActive: true,
  });

  const financeDept = await Department.create({
    name: 'Finance & Operations',
    code: 'FIN',
    description: 'Corporate accounting, financial planning, legal, and operational facilities',
    budget: 1800000,
    spent: 22000,
    isActive: true,
  });

  const marketingDept = await Department.create({
    name: 'Marketing & Growth',
    code: 'MKT',
    description: 'Brand strategy, performance marketing, content, and events',
    budget: 1500000,
    spent: 0,
    isActive: true,
  });

  const hrDept = await Department.create({
    name: 'People & Culture',
    code: 'HR',
    description: 'Human resources, talent acquisition, workplace learning, and culture',
    budget: 1000000,
    spent: 0,
    isActive: true,
  });

  const designDept = await Department.create({
    name: 'Product & Design',
    code: 'DES',
    description: 'UI/UX design, user research, brand assets, and creative prototyping',
    budget: 1200000,
    spent: 22000,
    isActive: true,
  });

  console.log('[Seed] Seeding users (Admin, Managers, Employees)...');
  // 1. Admin
  const admin = await User.create({
    name: 'Alexander Vance',
    email: 'admin@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.ADMIN,
    department: financeDept._id,
    jobTitle: 'Chief Information Officer & Head Administrator',
    phone: '+91 98765 43210',
    isActive: true,
  });

  // 2. Managers
  const sarahManager = await User.create({
    name: 'Sarah Jenkins',
    email: 'sarah.manager@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.MANAGER,
    department: engineeringDept._id,
    jobTitle: 'VP of Engineering',
    phone: '+91 98765 43211',
    isActive: true,
  });

  const marcusManager = await User.create({
    name: 'Marcus Chen',
    email: 'marcus.manager@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.MANAGER,
    department: financeDept._id,
    jobTitle: 'Director of Finance & Operations',
    phone: '+91 98765 43212',
    isActive: true,
  });

  // Update department managers
  engineeringDept.manager = sarahManager._id;
  await engineeringDept.save();
  financeDept.manager = marcusManager._id;
  await financeDept.save();
  designDept.manager = sarahManager._id;
  await designDept.save();
  marketingDept.manager = marcusManager._id;
  await marketingDept.save();
  hrDept.manager = admin._id;
  await hrDept.save();

  // 3. Five Employees
  const elenaEmployee = await User.create({
    name: 'Elena Rostova',
    email: 'elena.dev@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.EMPLOYEE,
    department: engineeringDept._id,
    manager: sarahManager._id,
    jobTitle: 'Lead Full Stack Architect',
    phone: '+91 98765 43213',
    isActive: true,
  });

  const davidEmployee = await User.create({
    name: 'David Miller',
    email: 'david.miller@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.EMPLOYEE,
    department: engineeringDept._id,
    manager: sarahManager._id,
    jobTitle: 'Senior Site Reliability Engineer',
    phone: '+91 98765 43214',
    isActive: true,
  });

  const priyaEmployee = await User.create({
    name: 'Priya Sharma',
    email: 'priya.sharma@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.EMPLOYEE,
    department: designDept._id,
    manager: sarahManager._id,
    jobTitle: 'Lead Product Designer',
    phone: '+91 98765 43215',
    isActive: true,
  });

  const jamesEmployee = await User.create({
    name: 'James Wilson',
    email: 'james.wilson@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.EMPLOYEE,
    department: marketingDept._id,
    manager: marcusManager._id,
    jobTitle: 'Growth & Brand Marketing Lead',
    phone: '+91 98765 43216',
    isActive: true,
  });

  const aishaEmployee = await User.create({
    name: 'Aisha Patel',
    email: 'aisha.patel@prflow.io',
    password: 'Password123!',
    role: USER_ROLES.EMPLOYEE,
    department: hrDept._id,
    manager: admin._id,
    jobTitle: 'Senior People Operations Specialist',
    phone: '+91 98765 43217',
    isActive: true,
  });

  console.log('[Seed] Seeding purchase categories...');
  const catHardware = await Category.create({
    name: 'IT Hardware & Workstations',
    code: 'HDW',
    description: 'Laptops, monitors, computing accessories, dockings, and networking gear',
  });

  const catSoftware = await Category.create({
    name: 'Software, SaaS & Subscriptions',
    code: 'SFT',
    description: 'Cloud software, development tool licenses, IDEs, and business productivity apps',
  });

  const catOffice = await Category.create({
    name: 'Office Supplies & Ergonomics',
    code: 'OFF',
    description: 'Desks, ergonomic chairs, stationery, and physical office fixtures',
  });

  const catTraining = await Category.create({
    name: 'Professional Training & Certs',
    code: 'TRN',
    description: 'Technical certifications, conference passes, and online specialized courses',
  });

  const catEvents = await Category.create({
    name: 'Team Events & Offsites',
    code: 'EVT',
    description: 'Offsite meetings, team-building dinners, and cross-functional workshops',
  });

  console.log('[Seed] Seeding configurable approval workflows...');
  const wfTier1 = await ApprovalWorkflow.create({
    name: 'Low Value Purchases (Under ₹5,000)',
    description: 'Standard single-tier department manager approval for routine office & dev expenses',
    minAmount: 0,
    maxAmount: 5000,
    steps: [
      {
        stepNumber: 1,
        role: 'manager',
        label: 'Department Manager Approval',
      },
    ],
    isActive: true,
  });

  const wfTier2 = await ApprovalWorkflow.create({
    name: 'Medium Value Purchases (₹5,000 – ₹25,000)',
    description: 'Two-tier verification requiring department head followed by finance or admin authorization',
    minAmount: 5000,
    maxAmount: 25000,
    steps: [
      {
        stepNumber: 1,
        role: 'manager',
        label: 'Department Manager Review',
      },
      {
        stepNumber: 2,
        role: 'admin',
        label: 'Finance & Admin Authorization',
      },
    ],
    isActive: true,
  });

  const wfTier3 = await ApprovalWorkflow.create({
    name: 'High Value Capital Expenditure (Above ₹25,000)',
    description: 'Executive review workflow for major computing hardware, bulk licensing, and capital assets',
    minAmount: 25000,
    maxAmount: null,
    steps: [
      {
        stepNumber: 1,
        role: 'manager',
        label: 'Department Head Endorsement',
      },
      {
        stepNumber: 2,
        role: 'admin',
        label: 'Executive Director / Admin Final Sign-Off',
      },
    ],
    isActive: true,
  });

  console.log('[Seed] Seeding sample purchase requests across different statuses...');

  // 1. PR-2026-0001: Approved High Value
  const pr1 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0001',
    title: 'Dell UltraSharp 32" 4K USB-C Hub Monitors (Qty: 2)',
    itemName: 'Dell U3223QE 4K USB-C Hub Monitor',
    itemDescription: 'Dual 4K HDR displays with IPS Black technology, 90W Power Delivery, and built-in KVM for dual-system debugging.',
    category: catHardware._id,
    categoryName: catHardware.name,
    quantity: 2,
    unitPrice: 21000,
    totalCost: 42000,
    department: engineeringDept._id,
    departmentName: engineeringDept.name,
    priority: REQUEST_PRIORITY.HIGH,
    businessJustification: 'Required for complex multi-service log inspection, telemetry visualization, and frontend component review.',
    preferredVendor: 'Dell Technologies Enterprise India',
    requiredDeliveryDate: new Date(Date.now() + 14 * 86400000),
    requester: elenaEmployee._id,
    status: REQUEST_STATUS.APPROVED,
    currentStep: 2,
    totalSteps: 2,
    currentApproverRole: 'admin',
    workflowId: wfTier3._id,
    createdAt: new Date(Date.now() - 15 * 86400000),
  });

  // Actions for PR 1
  await ApprovalAction.create({
    purchaseRequest: pr1._id,
    approver: elenaEmployee._id,
    approverName: elenaEmployee.name,
    approverEmail: elenaEmployee.email,
    roleAtApproval: elenaEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Request submitted for architecture engineering workstation upgrade.',
    createdAt: new Date(Date.now() - 15 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr1._id,
    approver: sarahManager._id,
    approverName: sarahManager.name,
    approverEmail: sarahManager.email,
    roleAtApproval: sarahManager.role,
    action: 'approved',
    stepNumber: 1,
    comments: 'Approved. Essential setup for high-resolution graphics and service monitoring.',
    createdAt: new Date(Date.now() - 13 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr1._id,
    approver: admin._id,
    approverName: admin.name,
    approverEmail: admin.email,
    roleAtApproval: admin.role,
    action: 'approved',
    stepNumber: 2,
    comments: 'Final budget approval confirmed against Q1 engineering Capex allowance.',
    createdAt: new Date(Date.now() - 12 * 86400000),
  });

  // Audit Log for PR 1
  await AuditLog.create({
    actionType: AUDIT_ACTIONS.REQUEST_CREATED,
    user: elenaEmployee._id,
    actorSnapshot: { id: String(elenaEmployee._id), name: elenaEmployee.name, email: elenaEmployee.email, role: elenaEmployee.role },
    request: pr1._id,
    prNumber: pr1.prNumber,
    newValue: { prNumber: pr1.prNumber, totalCost: 42000, status: REQUEST_STATUS.PENDING },
    comments: 'Initial purchase request created',
    createdAt: new Date(Date.now() - 15 * 86400000),
  });
  await AuditLog.create({
    actionType: AUDIT_ACTIONS.REQUEST_APPROVED,
    user: admin._id,
    actorSnapshot: { id: String(admin._id), name: admin.name, email: admin.email, role: admin.role },
    request: pr1._id,
    prNumber: pr1.prNumber,
    previousValue: { status: REQUEST_STATUS.IN_REVIEW },
    newValue: { status: REQUEST_STATUS.APPROVED },
    comments: 'Final sign-off by Alexander Vance',
    createdAt: new Date(Date.now() - 12 * 86400000),
  });

  // 2. PR-2026-0002: Approved Medium Value
  const pr2 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0002',
    title: 'JetBrains All Products Pack Annual Licenses (Qty: 2)',
    itemName: 'JetBrains All Products Commercial Subscription',
    itemDescription: 'Annual organizational licenses for IntelliJ IDEA Ultimate, WebStorm, and GoLand for backend devs.',
    category: catSoftware._id,
    categoryName: catSoftware.name,
    quantity: 2,
    unitPrice: 9250,
    totalCost: 18500,
    department: engineeringDept._id,
    departmentName: engineeringDept.name,
    priority: REQUEST_PRIORITY.MEDIUM,
    businessJustification: 'Required for microservices development and database schema refactoring.',
    preferredVendor: 'JetBrains s.r.o.',
    requiredDeliveryDate: new Date(Date.now() + 5 * 86400000),
    requester: davidEmployee._id,
    status: REQUEST_STATUS.APPROVED,
    currentStep: 2,
    totalSteps: 2,
    currentApproverRole: 'admin',
    workflowId: wfTier2._id,
    createdAt: new Date(Date.now() - 10 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr2._id,
    approver: davidEmployee._id,
    approverName: davidEmployee.name,
    approverEmail: davidEmployee.email,
    roleAtApproval: davidEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Submitted for annual renewal.',
    createdAt: new Date(Date.now() - 10 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr2._id,
    approver: sarahManager._id,
    approverName: sarahManager.name,
    approverEmail: sarahManager.email,
    roleAtApproval: sarahManager.role,
    action: 'approved',
    stepNumber: 1,
    comments: 'Approved. Critical developer tool.',
    createdAt: new Date(Date.now() - 8 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr2._id,
    approver: admin._id,
    approverName: admin.name,
    approverEmail: admin.email,
    roleAtApproval: admin.role,
    action: 'approved',
    stepNumber: 2,
    comments: 'Approved and invoice processed.',
    createdAt: new Date(Date.now() - 7 * 86400000),
  });

  // 3. PR-2026-0003: In Review (Step 2 Pending Admin)
  const pr3 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0003',
    title: 'Apple MacBook Pro 16" M3 Max (64GB RAM, 1TB SSD)',
    itemName: 'Apple MacBook Pro 16-inch M3 Max Workstation',
    itemDescription: 'High-performance computing device for local large language model inference and Docker compilation.',
    category: catHardware._id,
    categoryName: catHardware.name,
    quantity: 1,
    unitPrice: 245000,
    totalCost: 245000,
    department: engineeringDept._id,
    departmentName: engineeringDept.name,
    priority: REQUEST_PRIORITY.URGENT,
    businessJustification: 'Local container builds on older hardware take 45+ minutes. Needed for rapid release testing.',
    preferredVendor: 'Apple Authorized Enterprise Reseller',
    requiredDeliveryDate: new Date(Date.now() + 7 * 86400000),
    requester: davidEmployee._id,
    status: REQUEST_STATUS.IN_REVIEW,
    currentStep: 2,
    totalSteps: 2,
    currentApproverRole: 'admin',
    workflowId: wfTier3._id,
    createdAt: new Date(Date.now() - 4 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr3._id,
    approver: davidEmployee._id,
    approverName: davidEmployee.name,
    approverEmail: davidEmployee.email,
    roleAtApproval: davidEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Workstation upgrade submission.',
    createdAt: new Date(Date.now() - 4 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr3._id,
    approver: sarahManager._id,
    approverName: sarahManager.name,
    approverEmail: sarahManager.email,
    roleAtApproval: sarahManager.role,
    action: 'approved',
    stepNumber: 1,
    comments: 'Strongly endorse. David has been heavily blocked by CI/CD build bottlenecks.',
    createdAt: new Date(Date.now() - 2 * 86400000),
  });

  // 4. PR-2026-0004: Pending Manager Review
  const pr4 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0004',
    title: 'Motorized Height-Adjustable Standing Desk & Ergonomic Chair',
    itemName: 'ErgoPro Motorized Dual-Motor Desk + Herman Miller Aeron',
    itemDescription: 'Ergonomic dual-motor desk with memory presets and lumbar-support chair for daily workstation health.',
    category: catOffice._id,
    categoryName: catOffice.name,
    quantity: 1,
    unitPrice: 35000,
    totalCost: 35000,
    department: designDept._id,
    departmentName: designDept.name,
    priority: REQUEST_PRIORITY.MEDIUM,
    businessJustification: 'Replacement for broken mechanical desk in design laboratory.',
    preferredVendor: 'ErgoComfort Office Solutions',
    requiredDeliveryDate: new Date(Date.now() + 10 * 86400000),
    requester: priyaEmployee._id,
    status: REQUEST_STATUS.PENDING,
    currentStep: 1,
    totalSteps: 2,
    currentApproverRole: 'manager',
    workflowId: wfTier3._id,
    createdAt: new Date(Date.now() - 1 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr4._id,
    approver: priyaEmployee._id,
    approverName: priyaEmployee.name,
    approverEmail: priyaEmployee.email,
    roleAtApproval: priyaEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Request submitted for design lab upgrade.',
    createdAt: new Date(Date.now() - 1 * 86400000),
  });

  // 5. PR-2026-0005: Info Requested
  const pr5 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0005',
    title: 'Google Workspace Storage Expansion & Slack Enterprise Integration',
    itemName: 'Cloud Storage & Workspace Tier Upgrade',
    itemDescription: 'Additional pooled cloud drive capacity for video asset archival and Slack API connectors.',
    category: catSoftware._id,
    categoryName: catSoftware.name,
    quantity: 1,
    unitPrice: 14000,
    totalCost: 14000,
    department: marketingDept._id,
    departmentName: marketingDept.name,
    priority: REQUEST_PRIORITY.LOW,
    businessJustification: 'Marketing campaign video raw footage has exceeded the department quota.',
    preferredVendor: 'Google Cloud Partner Direct',
    requiredDeliveryDate: new Date(Date.now() + 12 * 86400000),
    requester: jamesEmployee._id,
    status: REQUEST_STATUS.INFO_REQUESTED,
    currentStep: 1,
    totalSteps: 2,
    currentApproverRole: 'manager',
    workflowId: wfTier2._id,
    infoRequestedMessage: 'Please provide the projected storage consumption rate and check if old video raw files can be cold-archived to AWS Glacier before purchasing active hot storage.',
    createdAt: new Date(Date.now() - 6 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr5._id,
    approver: jamesEmployee._id,
    approverName: jamesEmployee.name,
    approverEmail: jamesEmployee.email,
    roleAtApproval: jamesEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Initial submission for marketing storage expansion.',
    createdAt: new Date(Date.now() - 6 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr5._id,
    approver: marcusManager._id,
    approverName: marcusManager.name,
    approverEmail: marcusManager.email,
    roleAtApproval: marcusManager.role,
    action: 'info_requested',
    stepNumber: 1,
    comments: 'Please provide the projected storage consumption rate and check if old video raw files can be cold-archived to AWS Glacier before purchasing active hot storage.',
    createdAt: new Date(Date.now() - 3 * 86400000),
  });

  // 6. PR-2026-0006: Rejected
  const pr6 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0006',
    title: 'Bose Noise Cancelling Headphones 700 (Qty: 1)',
    itemName: 'Bose Headphones 700 Luxe',
    itemDescription: 'Over-ear active noise cancelling headphones for deep focus work.',
    category: catHardware._id,
    categoryName: catHardware.name,
    quantity: 1,
    unitPrice: 29900,
    totalCost: 29900,
    department: hrDept._id,
    departmentName: hrDept.name,
    priority: REQUEST_PRIORITY.LOW,
    businessJustification: 'Personal noise cancellation for conducting sensitive HR employee interviews.',
    preferredVendor: 'Bose Audio Retail Store',
    requiredDeliveryDate: new Date(Date.now() + 10 * 86400000),
    requester: aishaEmployee._id,
    status: REQUEST_STATUS.REJECTED,
    currentStep: 1,
    totalSteps: 2,
    currentApproverRole: 'manager',
    workflowId: wfTier3._id,
    rejectionReason: 'Per company expense policy section 4.2, personal audio peripherals are capped at ₹7,500. Please revise the model selection or submit under standard audio stipend allowance.',
    createdAt: new Date(Date.now() - 8 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr6._id,
    approver: aishaEmployee._id,
    approverName: aishaEmployee.name,
    approverEmail: aishaEmployee.email,
    roleAtApproval: aishaEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Submitted for HR headset allowance.',
    createdAt: new Date(Date.now() - 8 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr6._id,
    approver: admin._id,
    approverName: admin.name,
    approverEmail: admin.email,
    roleAtApproval: admin.role,
    action: 'rejected',
    stepNumber: 1,
    comments: 'Per company expense policy section 4.2, personal audio peripherals are capped at ₹7,500. Please revise the model selection or submit under standard audio stipend allowance.',
    createdAt: new Date(Date.now() - 5 * 86400000),
  });

  // 7. PR-2026-0007: Approved Figma Licenses
  const pr7 = await PurchaseRequest.create({
    prNumber: 'PR-2026-0007',
    title: 'Figma Enterprise Organization Annual Plan (Qty: 2)',
    itemName: 'Figma Enterprise Seats with FigJam',
    itemDescription: 'Enterprise collaborative prototyping seats for UX research, interactive wireframing, and design tokens repository.',
    category: catSoftware._id,
    categoryName: catSoftware.name,
    quantity: 2,
    unitPrice: 11000,
    totalCost: 22000,
    department: designDept._id,
    departmentName: designDept.name,
    priority: REQUEST_PRIORITY.HIGH,
    businessJustification: 'Critical for the upcoming Q2 design system unification project.',
    preferredVendor: 'Figma Inc.',
    requiredDeliveryDate: new Date(Date.now() + 3 * 86400000),
    requester: priyaEmployee._id,
    status: REQUEST_STATUS.APPROVED,
    currentStep: 2,
    totalSteps: 2,
    currentApproverRole: 'admin',
    workflowId: wfTier2._id,
    createdAt: new Date(Date.now() - 12 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr7._id,
    approver: priyaEmployee._id,
    approverName: priyaEmployee.name,
    approverEmail: priyaEmployee.email,
    roleAtApproval: priyaEmployee.role,
    action: 'submitted',
    stepNumber: 0,
    comments: 'Submitted for design team toolstack.',
    createdAt: new Date(Date.now() - 12 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr7._id,
    approver: sarahManager._id,
    approverName: sarahManager.name,
    approverEmail: sarahManager.email,
    roleAtApproval: sarahManager.role,
    action: 'approved',
    stepNumber: 1,
    comments: 'Approved. Design tokens integration will boost engineering speed.',
    createdAt: new Date(Date.now() - 11 * 86400000),
  });
  await ApprovalAction.create({
    purchaseRequest: pr7._id,
    approver: admin._id,
    approverName: admin.name,
    approverEmail: admin.email,
    roleAtApproval: admin.role,
    action: 'approved',
    stepNumber: 2,
    comments: 'Approved and billed directly.',
    createdAt: new Date(Date.now() - 10 * 86400000),
  });

  // Seed sample in-app notifications
  console.log('[Seed] Seeding sample notifications...');
  await Notification.create([
    {
      recipient: admin._id,
      sender: sarahManager._id,
      type: 'APPROVAL_REQUIRED',
      title: 'High-Value Approval Needed: PR-2026-0003',
      message: 'Sarah Jenkins approved Step 1 for MacBook Pro (₹245,000). Awaiting your executive review.',
      purchaseRequest: pr3._id,
      prNumber: pr3.prNumber,
      isRead: false,
    },
    {
      recipient: sarahManager._id,
      sender: priyaEmployee._id,
      type: 'APPROVAL_REQUIRED',
      title: 'New Purchase Request: PR-2026-0004',
      message: 'Priya Sharma submitted Motorized Standing Desk (₹35,000) for your review.',
      purchaseRequest: pr4._id,
      prNumber: pr4.prNumber,
      isRead: false,
    },
    {
      recipient: elenaEmployee._id,
      sender: admin._id,
      type: 'REQUEST_APPROVED',
      title: 'Purchase Request PR-2026-0001 Approved!',
      message: 'Your request for Dell UltraSharp 4K Monitors (₹42,000) has received final authorization.',
      purchaseRequest: pr1._id,
      prNumber: pr1.prNumber,
      isRead: true,
    },
    {
      recipient: aishaEmployee._id,
      sender: admin._id,
      type: 'REQUEST_REJECTED',
      title: 'Purchase Request PR-2026-0006 Rejected',
      message: 'Bose Headphones request was rejected. Per expense policy, peripherals cap is ₹7,500.',
      purchaseRequest: pr6._id,
      prNumber: pr6.prNumber,
      isRead: false,
    },
    {
      recipient: jamesEmployee._id,
      sender: marcusManager._id,
      type: 'INFO_REQUESTED',
      title: 'Clarification Needed: PR-2026-0005',
      message: 'Marcus Chen requested projected storage consumption details.',
      purchaseRequest: pr5._id,
      prNumber: pr5.prNumber,
      isRead: false,
    },
  ]);

  console.log('[Seed] Database successfully seeded with 8 users, 5 departments, 5 categories, 3 approval workflows, and 7 realistic purchase requests!');
};

// If run directly via ts-node
if (require.main === module) {
  (async () => {
    const { connectDatabase } = await import('../config/db.js');
    await connectDatabase();
    await seedDatabase(true);
    process.exit(0);
  })();
}

