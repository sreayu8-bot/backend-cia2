import { ApprovalWorkflow, IApprovalWorkflow, IApprovalStep } from '../models/ApprovalWorkflow';

export const getWorkflowForAmount = async (amount: number): Promise<{ workflow: IApprovalWorkflow | null; steps: IApprovalStep[] }> => {
  // Query active workflows where minAmount <= amount and (maxAmount is null or maxAmount >= amount)
  const workflows = await ApprovalWorkflow.find({ isActive: true }).sort({ minAmount: 1 });

  for (const wf of workflows) {
    if (amount >= wf.minAmount && (wf.maxAmount === null || amount <= wf.maxAmount)) {
      return {
        workflow: wf,
        steps: wf.steps.sort((a, b) => a.stepNumber - b.stepNumber),
      };
    }
  }

  // Fallback defaults if no rule matches
  if (amount < 5000) {
    return {
      workflow: null,
      steps: [
        {
          stepNumber: 1,
          role: 'manager',
          label: 'Department Manager Review',
        },
      ],
    };
  } else if (amount <= 25000) {
    return {
      workflow: null,
      steps: [
        {
          stepNumber: 1,
          role: 'manager',
          label: 'Department Manager Review',
        },
        {
          stepNumber: 2,
          role: 'admin',
          label: 'Finance / Admin Review',
        },
      ],
    };
  } else {
    return {
      workflow: null,
      steps: [
        {
          stepNumber: 1,
          role: 'manager',
          label: 'Department Manager Review',
        },
        {
          stepNumber: 2,
          role: 'admin',
          label: 'Senior Executive / Admin Authorization',
        },
      ],
    };
  }
};

