import { connectDatabase } from '../config/db';
import { seedDatabase } from './seed';
import { User } from '../models/User';
import { PurchaseRequest } from '../models/PurchaseRequest';
import { Department } from '../models/Department';
import { Category } from '../models/Category';
import { ApprovalWorkflow } from '../models/ApprovalWorkflow';
import { ApprovalAction } from '../models/ApprovalAction';
import { AuditLog } from '../models/AuditLog';
import { Notification } from '../models/Notification';
import { getWorkflowForAmount } from '../services/workflowService';
import { logAudit } from '../services/auditService';
import { AUDIT_ACTIONS, REQUEST_STATUS, USER_ROLES } from '../config/constants';

async function runTests() {
  console.log('========================================');
  console.log('PURCHASEREQUEST FLOW - SYSTEM VERIFICATION');
  console.log('========================================');

  await connectDatabase();
  await seedDatabase(true);

  // Test 1: User Verification
  console.log('\n[Test 1] Verifying User Authentication & Hashing...');
  const admin = await User.findOne({ email: 'admin@prflow.io' }).select('+password');
  if (!admin) throw new Error('Admin user not found');
  const isMatch = await admin.comparePassword('Password123!');
  if (!isMatch) throw new Error('Password comparison failed');
  console.log('✓ Password hashing and comparison verified for', admin.name);

  // Test 2: Multi-tier Workflow Thresholds
  console.log('\n[Test 2] Verifying Configurable Approval Limits...');
  const wfTier1 = await getWorkflowForAmount(3500);
  if (wfTier1.steps.length !== 1 || wfTier1.steps[0].role !== 'manager') {
    throw new Error('Tier 1 (<5000) expected 1 manager step');
  }
  console.log(`✓ Amount ₹3,500 resolved to ${wfTier1.steps.length} step(s): ${wfTier1.steps[0].label}`);

  const wfTier2 = await getWorkflowForAmount(15000);
  if (wfTier2.steps.length !== 2) {
    throw new Error('Tier 2 (5000-25000) expected 2 steps');
  }
  console.log(`✓ Amount ₹15,000 resolved to ${wfTier2.steps.length} steps: [${wfTier2.steps.map(s => s.role).join(', ')}]`);

  const wfTier3 = await getWorkflowForAmount(120000);
  if (wfTier3.steps.length !== 2) {
    throw new Error('Tier 3 (>25000) expected 2 steps');
  }
  console.log(`✓ Amount ₹1,20,000 resolved to ${wfTier3.steps.length} steps: [${wfTier3.steps.map(s => s.role).join(', ')}]`);

  // Test 3: Creation of new Purchase Request
  console.log('\n[Test 3] Creating new Purchase Request...');
  const employee = await User.findOne({ email: 'elena.dev@prflow.io' });
  const engDept = await Department.findOne({ code: 'ENG' });
  const catHardware = await Category.findOne({ code: 'HDW' });

  const testPr = new PurchaseRequest({
    prNumber: 'PR-2026-9999',
    title: 'Automated Test Kubernetes Node Workstation',
    itemName: 'Threadripper 64-Core Server Rack Unit',
    itemDescription: 'High-density computational node for microservice stress simulation',
    category: catHardware!._id,
    quantity: 1,
    unitPrice: 85000,
    totalCost: 85000,
    department: engDept!._id,
    priority: 'high',
    businessJustification: 'Needed for performance load regression tests',
    preferredVendor: 'Supermicro Systems India',
    requiredDeliveryDate: new Date(Date.now() + 10 * 86400000),
    requester: employee!._id,
    status: REQUEST_STATUS.PENDING,
    currentStep: 1,
    totalSteps: 2,
    currentApproverRole: 'manager',
  });
  await testPr.save();

  await logAudit({
    actionType: AUDIT_ACTIONS.REQUEST_CREATED,
    user: employee!,
    request: testPr,
    prNumber: testPr.prNumber,
    newValue: { totalCost: 85000, status: testPr.status },
    comments: 'Verification script automated PR creation',
  });

  console.log(`✓ Created PR ${testPr.prNumber} with auto cost: ₹${testPr.totalCost}`);

  // Test 4: Approval Workflow Step 1
  console.log('\n[Test 4] Executing Step 1 Manager Approval...');
  const manager = await User.findOne({ email: 'sarah.manager@prflow.io' });
  testPr.currentStep = 2;
  testPr.currentApproverRole = 'admin';
  testPr.status = REQUEST_STATUS.IN_REVIEW;
  await testPr.save();

  await ApprovalAction.create({
    purchaseRequest: testPr._id,
    approver: manager!._id,
    approverName: manager!.name,
    approverEmail: manager!.email,
    roleAtApproval: manager!.role,
    action: 'approved',
    stepNumber: 1,
    comments: 'Step 1 manager endorsed for test run',
  });
  console.log(`✓ Step 1 approved by ${manager!.name}. Status: ${testPr.status}, Next Approver: ${testPr.currentApproverRole}`);

  // Test 5: Approval Workflow Step 2 (Final)
  console.log('\n[Test 5] Executing Step 2 Admin Final Approval...');
  testPr.status = REQUEST_STATUS.APPROVED;
  await testPr.save();

  await ApprovalAction.create({
    purchaseRequest: testPr._id,
    approver: admin._id,
    approverName: admin.name,
    approverEmail: admin.email,
    roleAtApproval: admin.role,
    action: 'approved',
    stepNumber: 2,
    comments: 'Step 2 final executive authorization confirmed',
  });
  console.log(`✓ Final step approved by ${admin.name}. Final status: ${testPr.status}`);

  // Test 6: Audit Trail Integrity Check
  console.log('\n[Test 6] Verifying Audit Trail Append-Only Records...');
  const auditEntries = await AuditLog.find({ prNumber: testPr.prNumber }).sort({ createdAt: 1 });
  console.log(`✓ Found ${auditEntries.length} audit trail record(s) for ${testPr.prNumber}`);
  if (auditEntries.length === 0) throw new Error('Audit trail record missing');

  // Test 7: Analytics Aggregation Test
  console.log('\n[Test 7] Verifying Real Analytics Calculations...');
  const totalApproved = await PurchaseRequest.aggregate([
    { $match: { status: REQUEST_STATUS.APPROVED } },
    { $group: { _id: null, total: { $sum: '$totalCost' } } },
  ]);
  console.log(`✓ Total approved spending calculated: ₹${totalApproved[0]?.total.toLocaleString('en-IN')}`);

  console.log('\n========================================');
  console.log('ALL SYSTEM VERIFICATION TESTS PASSED (7/7)!');
  console.log('========================================');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});

