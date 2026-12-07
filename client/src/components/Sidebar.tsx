import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  CheckSquare,
  BarChart3,
  Users,
  Sliders,
  Building2,
  Tags,
  ShieldAlert,
  LogOut,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout, quickSwitchRole } = useAuth();
  const role = user?.role || 'employee';

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-700 font-semibold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
    }`;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 w-64 bg-white border-r border-slate-200 z-50 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-100 gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 to-brand-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base tracking-tight leading-tight">PR Flow</h1>
            <p className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">Purchase Approval</p>
          </div>
        </div>

        {/* Quick Action: New Request */}
        <div className="p-4 pb-2">
          <NavLink
            to="/requests/new"
            onClick={onClose}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm rounded-xl shadow-sm hover:shadow transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Request</span>
          </NavLink>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-6">
          {/* Main Menus */}
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              General
            </p>

            <NavLink to="/dashboard" onClick={onClose} className={navItemClass}>
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/requests" onClick={onClose} className={navItemClass}>
              <FileText className="w-4 h-4" />
              <span>Purchase Requests</span>
            </NavLink>

            {(role === 'manager' || role === 'admin') && (
              <NavLink to="/approvals" onClick={onClose} className={navItemClass}>
                <CheckSquare className="w-4 h-4" />
                <span>Approval Queue</span>
              </NavLink>
            )}

            <NavLink to="/analytics" onClick={onClose} className={navItemClass}>
              <BarChart3 className="w-4 h-4" />
              <span>Spending Analytics</span>
            </NavLink>
          </div>

          {/* Admin Management Section */}
          {role === 'admin' && (
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <p className="px-3 text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Administration
              </p>

              <NavLink to="/admin/users" onClick={onClose} className={navItemClass}>
                <Users className="w-4 h-4" />
                <span>User Management</span>
              </NavLink>

              <NavLink to="/admin/workflows" onClick={onClose} className={navItemClass}>
                <Sliders className="w-4 h-4" />
                <span>Approval Rules</span>
              </NavLink>

              <NavLink to="/admin/departments" onClick={onClose} className={navItemClass}>
                <Building2 className="w-4 h-4" />
                <span>Departments</span>
              </NavLink>

              <NavLink to="/admin/categories" onClick={onClose} className={navItemClass}>
                <Tags className="w-4 h-4" />
                <span>Categories</span>
              </NavLink>

              <NavLink to="/admin/audit-logs" onClick={onClose} className={navItemClass}>
                <ShieldAlert className="w-4 h-4" />
                <span>Audit Trail</span>
              </NavLink>
            </div>
          )}

          {/* Role Switcher Demo Box */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Quick Demo Switcher</span>
              <span className="text-[10px] text-brand-600 font-normal">Instant Login</span>
            </p>
            <div className="grid grid-cols-3 gap-1">
              {(['employee', 'manager', 'admin'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => quickSwitchRole(r)}
                  className={`px-2 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all ${
                    role === r
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* User Footer Profile */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <NavLink
            to="/profile"
            onClick={onClose}
            className="flex items-center gap-3 min-w-0 group hover:opacity-80"
          >
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0 border border-brand-200 text-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate group-hover:text-brand-600">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-slate-500 capitalize truncate flex items-center gap-1">
                <span>{role}</span>
                <ChevronRight className="w-3 h-3 text-slate-400 inline" />
              </p>
            </div>
          </NavLink>

          <button
            onClick={logout}
            title="Log out"
            aria-label="Log out"
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  );
};

