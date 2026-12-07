import React, { useState, useEffect } from 'react';
import { Sliders, Plus, Edit2, Trash2, ArrowRight, ShieldCheck } from 'lucide-react';
import { api, formatCurrency } from '../../services/api';
import { ApprovalWorkflow, ApprovalStep } from '../../types';
import toast from 'react-hot-toast';

export const WorkflowsPage: React.FC = () => {
  const [workflows, setWorkflows] = useState<ApprovalWorkflow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWf, setEditingWf] = useState<ApprovalWorkflow | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [minAmount, setMinAmount] = useState<number>(0);
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [steps, setSteps] = useState<ApprovalStep[]>([
    { stepNumber: 1, role: 'manager', label: 'Department Manager Review' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchWorkflows = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/admin/workflows');
      if (res.data.success) {
        setWorkflows(res.data.workflows || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load workflow configurations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const handleOpenCreate = () => {
    setEditingWf(null);
    setName('');
    setDescription('');
    setMinAmount(0);
    setMaxAmount('');
    setSteps([{ stepNumber: 1, role: 'manager', label: 'Department Manager Review' }]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (wf: ApprovalWorkflow) => {
    setEditingWf(wf);
    setName(wf.name);
    setDescription(wf.description || '');
    setMinAmount(wf.minAmount);
    setMaxAmount(wf.maxAmount !== null ? String(wf.maxAmount) : '');
    setSteps(wf.steps);
    setIsModalOpen(true);
  };

  const handleAddStep = () => {
    const nextNumber = steps.length + 1;
    setSteps([
      ...steps,
      { stepNumber: nextNumber, role: 'admin', label: `Executive Step ${nextNumber}` },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 1) {
      toast.error('A workflow must have at least one approval step.');
      return;
    }
    const updated = steps
      .filter((_, i) => i !== index)
      .map((step, i) => ({ ...step, stepNumber: i + 1 }));
    setSteps(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Workflow name is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        name,
        description,
        minAmount: Number(minAmount),
        maxAmount: maxAmount !== '' ? Number(maxAmount) : null,
        steps,
        isActive: true,
      };

      if (editingWf) {
        await api.put(`/admin/workflows/${editingWf._id}`, payload);
        toast.success('Approval rule updated successfully');
      } else {
        await api.post('/admin/workflows', payload);
        toast.success('Approval rule created successfully');
      }

      setIsModalOpen(false);
      fetchWorkflows();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save workflow rule');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this approval workflow rule?')) return;
    try {
      await api.delete(`/admin/workflows/${id}`);
      toast.success('Workflow rule removed');
      fetchWorkflows();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to delete workflow rule');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Sliders className="w-6 h-6 text-brand-600" />
            <span>Configurable Approval Workflows & Limits</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Configure financial thresholds, multi-tier approvals, and authorization roles dynamically
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Workflow Tier</span>
        </button>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-400">
            <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span>Loading threshold workflows...</span>
          </div>
        ) : workflows.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No custom approval rules configured yet. Click "Add Workflow Tier" to create one.
          </div>
        ) : (
          workflows.map((wf) => (
            <div
              key={wf._id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-brand-200 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-bold text-slate-900 text-base">{wf.name}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(wf)}
                      className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(wf._id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mb-4">{wf.description || 'Configured approval rule'}</p>

                {/* Amount Threshold Badge */}
                <div className="p-3 bg-brand-50/70 border border-brand-100 rounded-xl mb-4">
                  <span className="text-[10px] font-bold text-brand-800 uppercase tracking-wider block">
                    Spending Threshold
                  </span>
                  <span className="text-sm font-extrabold text-brand-950">
                    {formatCurrency(wf.minAmount)}{' '}
                    {wf.maxAmount !== null ? `– ${formatCurrency(wf.maxAmount)}` : 'and above (Uncapped)'}
                  </span>
                </div>

                {/* Steps sequence */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Approval Sequence ({wf.steps.length} Steps)
                  </span>
                  <div className="space-y-1.5">
                    {wf.steps.map((st, i) => (
                      <div
                        key={st.stepNumber}
                        className="flex items-center gap-2 text-xs bg-slate-50 p-2 rounded-lg border border-slate-200/60"
                      >
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                          {st.stepNumber}
                        </span>
                        <div className="flex-1 truncate">
                          <p className="font-semibold text-slate-800 truncate">{st.label}</p>
                          <p className="text-[10px] text-slate-400 capitalize">{st.role} Authorization</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Active Rule
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Workflow Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-slate-900 text-base">
              {editingWf ? 'Edit Approval Workflow Rule' : 'Create Configurable Approval Rule'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Rule Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Medium Value Purchases (₹5,000 - ₹25,000)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain when this threshold applies..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Minimum Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minAmount}
                    onChange={(e) => setMinAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Maximum Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    placeholder="Leave empty for uncapped"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400">Empty = Unlimited</span>
                </div>
              </div>

              {/* Dynamic Steps Configuration */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Sequential Approval Stages
                  </label>
                  <button
                    type="button"
                    onClick={handleAddStep}
                    className="text-xs text-brand-600 hover:text-brand-800 font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {steps.map((st, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200"
                    >
                      <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const updated = [...steps];
                          updated[idx].label = e.target.value;
                          setSteps(updated);
                        }}
                        placeholder="Stage Label (e.g. Finance Authorization)"
                        className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                      />
                      <select
                        value={st.role}
                        onChange={(e) => {
                          const updated = [...steps];
                          updated[idx].role = e.target.value;
                          setSteps(updated);
                        }}
                        className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                      >
                        <option value="manager">Manager</option>
                        <option value="admin">Administrator / Finance</option>
                      </select>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

