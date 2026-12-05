import { useState } from 'react';
import Swal from 'sweetalert2';
import { CheckCircle2, Clock, KeyRound, Shield, UserPlus, XCircle } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { AccountStatus, AdminWorkspaceData, PermissionKey, UserRole } from './PortalTypes';
import { hasPerm } from './PortalTypes';

const ALL_PERMISSIONS: { key: PermissionKey; label: string }[] = [
  { key: 'cms:identity', label: 'Website Identity & Metadata' },
  { key: 'cms:theme', label: 'Theme Studio & Colors' },
  { key: 'cms:navigation', label: 'Header & Footer Navigation' },
  { key: 'cms:pages', label: 'Pages & Section Builder' },
  { key: 'cms:publish', label: 'Publish / Unpublish Content' },
  { key: 'cms:media', label: 'Media Library & Uploads' },
  { key: 'cms:institutional', label: 'Institutional Profiles, Boards & Teachers' },
  { key: 'cms:verification', label: 'Verification & Discrepancy Queue' },
  { key: 'academics:manage', label: 'Students, Classes, Attendance & Exams' },
  { key: 'admissions:manage', label: 'Admissions & Inquiries' },
  { key: 'users:manage', label: 'Manage Users & Passwords' },
  { key: 'roles:manage', label: 'Manage Role Permissions' },
  { key: 'audit:read', label: 'View Security Audit Logs' },
];

export function AdminUsersRolesPanel({
  data,
  onRefresh,
}: {
  data: AdminWorkspaceData;
  onRefresh: () => void;
}) {
  const { user } = useAppContext();
  const canUsers = hasPerm(user, 'users:manage');
  const canRoles = hasPerm(user, 'roles:manage');
  const isSuper = user?.role === 'super_admin';

  const [subTab, setSubTab] = useState<'users' | 'roles'>(canUsers ? 'users' : 'roles');

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'editor' as UserRole,
    password: '',
    linkedEntityId: '',
  });

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserRole, setEditUserRole] = useState<UserRole>('editor');
  const [editUserStatus, setEditUserStatus] = useState<AccountStatus>('active');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserLinkedEntityId, setEditUserLinkedEntityId] = useState('');
  const [approvalEnrollClass, setApprovalEnrollClass] = useState<Record<string, string>>({});

  const [roleEdits, setRoleEdits] = useState<Record<string, PermissionKey[]>>({});

  const pendingUsers = data.users.filter((u) => u.status === 'pending');

  const handleApproveUser = async (targetUser: AdminWorkspaceData['users'][number]) => {
    try {
      const payload: Record<string, unknown> = {};
      if (targetUser.role === 'student' && !targetUser.linkedEntityId) {
        payload.createStudentRecord = true;
        payload.enrollClassId =
          approvalEnrollClass[targetUser.id] ||
          targetUser.registrationMeta?.classId ||
          data.classes[0]?.id ||
          'cls-ebt5';
      }
      await apiRequest(`/api/admin/users/${targetUser.id}/approve`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await Swal.fire({
        icon: 'success',
        title: 'Account Approved',
        text: `${targetUser.name} (${targetUser.role}) is now active.`,
        confirmButtonColor: '#174C3C',
      });
      onRefresh();
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Approval Failed',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const handleRejectUser = async (targetUser: AdminWorkspaceData['users'][number]) => {
    const prompt = await Swal.fire({
      title: `Reject ${targetUser.name}?`,
      input: 'text',
      inputLabel: 'Optional reason for rejection',
      inputPlaceholder: 'e.g. Unable to verify student details',
      showCancelButton: true,
      confirmButtonText: 'Reject Account',
      confirmButtonColor: '#b91c1c',
    });
    if (!prompt.isConfirmed) return;
    try {
      await apiRequest(`/api/admin/users/${targetUser.id}/reject`, {
        method: 'PUT',
        body: JSON.stringify({
          reason: typeof prompt.value === 'string' && prompt.value.trim() ? prompt.value.trim() : undefined,
        }),
      });
      await Swal.fire({
        icon: 'success',
        title: 'Application Rejected',
        confirmButtonColor: '#174C3C',
      });
      onRefresh();
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Rejection Failed',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 bg-[var(--theme-canvas)] p-1.5 border border-[var(--theme-border)] w-fit card-radius">
        {canUsers && (
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius inline-flex items-center gap-1.5 ${
              subTab === 'users' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Better Auth Accounts ({data.users.length})
          </button>
        )}
        {canRoles && (
          <button
            type="button"
            onClick={() => setSubTab('roles')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius inline-flex items-center gap-1.5 ${
              subTab === 'roles' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            RBAC Role Permissions
          </button>
        )}
      </div>

      {subTab === 'users' && canUsers && (
        <div className="space-y-6">
          {/* Pending Account Approvals Queue */}
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
            <div className="p-4 bg-[var(--theme-surface)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-700" />
                <h3 className="font-semibold text-sm">
                  Pending Account Approvals ({pendingUsers.length})
                </h3>
              </div>
              <span className="text-[11px] text-[var(--theme-muted)]">
                New Students, Teachers, and Principals require approval before dashboard access.
              </span>
            </div>
            {pendingUsers.length === 0 ? (
              <div className="p-4 text-xs text-[var(--theme-muted)]">
                No pending account applications at the moment.
              </div>
            ) : (
              pendingUsers.map((pu) => {
                const canReviewThisRole =
                  (pu.role !== 'super_admin' && pu.role !== 'principal') || isSuper;
                return (
                  <div key={pu.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">{pu.name}</span>
                        <span className="uppercase text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-900 btn-radius">
                          Pending · {pu.role.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--theme-muted)]">
                        {pu.email}
                        {pu.registrationMeta?.phone ? ` · Phone: ${pu.registrationMeta.phone}` : ''}
                        {pu.registrationMeta?.guardianName
                          ? ` · Guardian: ${pu.registrationMeta.guardianName} (${pu.registrationMeta.guardianPhone || '—'})`
                          : ''}
                      </div>
                      {pu.registrationMeta?.address && (
                        <div className="text-[11px] text-[var(--theme-muted)]">
                          Address: {pu.registrationMeta.address}
                        </div>
                      )}
                    </div>
                    {canReviewThisRole ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {pu.role === 'student' && !pu.linkedEntityId && data.classes.length > 0 && (
                          <select
                            value={approvalEnrollClass[pu.id] || pu.registrationMeta?.classId || data.classes[0]?.id}
                            onChange={(e) =>
                              setApprovalEnrollClass((prev) => ({ ...prev, [pu.id]: e.target.value }))
                            }
                            className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                          >
                            {data.classes.map((c) => (
                              <option key={c.id} value={c.id}>
                                Enroll: {c.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleApproveUser(pu)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRejectUser(pu)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-red-300 text-red-700 text-xs font-semibold cursor-pointer btn-radius"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[var(--theme-muted)]">Super Admin approval required</span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[var(--theme-primary)]" />
              <h3 className="font-semibold text-base">Provision Better Auth Account</h3>
            </div>
            <p className="text-xs text-[var(--theme-muted)]">
              Create credential accounts for Admins, Editors, Principals, Teachers, Students, or Guardians. New Principal, Teacher, and Student accounts start in <strong>pending</strong> status until approved. Role authorization is enforced strictly server-side.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                placeholder="Full Name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
              <input
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole, linkedEntityId: '' })}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                {isSuper && <option value="principal">Principal (Starts Pending)</option>}
                {isSuper && <option value="super_admin">Super Admin</option>}
                <option value="teacher">Teacher (Starts Pending)</option>
                <option value="student">Student (Starts Pending)</option>
                <option value="guardian">Guardian</option>
              </select>
              <select
                value={newUser.linkedEntityId}
                onChange={(e) => setNewUser({ ...newUser, linkedEntityId: e.target.value })}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="">Link Academic Record (Optional)...</option>
                {newUser.role === 'teacher' &&
                  data.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name.en} ({t.employeeId})
                    </option>
                  ))}
                {newUser.role === 'student' &&
                  data.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.studentCode})
                    </option>
                  ))}
                {newUser.role === 'guardian' &&
                  data.guardians.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
              <input
                type="password"
                placeholder="Password (min 8)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await apiRequest('/api/admin/users', {
                    method: 'POST',
                    body: JSON.stringify(newUser),
                  });
                  setNewUser({ name: '', email: '', role: 'editor', password: '', linkedEntityId: '' });
                  await Swal.fire({ icon: 'success', title: 'Better Auth Account Created', confirmButtonColor: '#174C3C' });
                  onRefresh();
                } catch (err) {
                  await Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: err instanceof Error ? err.message : 'Failed',
                    confirmButtonColor: '#174C3C',
                  });
                }
              }}
              className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
            >
              Create Account
            </button>
          </div>

          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
            {data.users.map((u) => (
              <div key={u.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm flex items-center gap-2">
                      <span>{u.name}</span>
                      <span className="uppercase text-[10px] font-bold px-2 py-0.5 bg-[var(--theme-primary)]/12 text-[var(--theme-primary)] btn-radius">
                        {u.role.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 uppercase btn-radius ${
                          u.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800'
                            : u.status === 'pending'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--theme-muted)]">
                      {u.email} {u.linkedEntityId ? `· Linked: ${u.linkedEntityId}` : ''}
                    </div>
                  </div>
                  {((u.role !== 'super_admin' && u.role !== 'principal') || isSuper) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (editingUserId === u.id) {
                          setEditingUserId(null);
                        } else {
                          setEditingUserId(u.id);
                          setEditUserRole(u.role);
                          setEditUserStatus(u.status);
                          setEditUserPassword('');
                          setEditUserLinkedEntityId(u.linkedEntityId || '');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
                    >
                      {editingUserId === u.id ? 'Close' : 'Manage / Reset Password'}
                    </button>
                  )}
                </div>

                {editingUserId === u.id && (
                  <div className="p-3 bg-[var(--theme-surface)] border border-[var(--theme-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end card-radius">
                    <div>
                      <label className="block text-[11px] font-medium mb-1">Assigned Role</label>
                      <select
                        value={editUserRole}
                        onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                        className="w-full px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      >
                        {isSuper && <option value="super_admin">Super Admin</option>}
                        {isSuper && <option value="principal">Principal</option>}
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                        <option value="teacher">Teacher</option>
                        <option value="student">Student</option>
                        <option value="guardian">Guardian</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium mb-1">Account Status</label>
                      <select
                        value={editUserStatus}
                        onChange={(e) => setEditUserStatus(e.target.value as AccountStatus)}
                        className="w-full px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      >
                        <option value="active">Active (Approved)</option>
                        <option value="pending">Pending Approval</option>
                        <option value="rejected">Rejected</option>
                        <option value="inactive">Inactive (Suspended)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium mb-1">Linked Institutional Record</label>
                      <select
                        value={editUserLinkedEntityId}
                        onChange={(e) => setEditUserLinkedEntityId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      >
                        <option value="">Unlinked</option>
                        {editUserRole === 'teacher' && data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name.en}</option>)}
                        {editUserRole === 'student' && data.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        {editUserRole === 'guardian' && data.guardians.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium mb-1">New Password (Optional)</label>
                      <input
                        type="password"
                        placeholder="Min 8 characters"
                        value={editUserPassword}
                        onChange={(e) => setEditUserPassword(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiRequest(`/api/admin/users/${u.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({
                              role: editUserRole,
                              status: editUserStatus,
                              linkedEntityId: editUserLinkedEntityId,
                              newPassword: editUserPassword.trim() || undefined,
                            }),
                          });
                          setEditingUserId(null);
                          setEditUserPassword('');
                          onRefresh();
                          await Swal.fire({ icon: 'success', title: 'User Updated', confirmButtonColor: '#174C3C' });
                        } catch (err) {
                          await Swal.fire({
                            icon: 'error',
                            title: 'Update Blocked',
                            text: err instanceof Error ? err.message : 'Failed',
                            confirmButtonColor: '#174C3C',
                          });
                        }
                      }}
                      className="px-4 py-1.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                    >
                      Save User Changes
                    </button>
                    {u.role !== 'super_admin' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const confirm = await Swal.fire({
                            title: u.linkedEntityId ? 'Deactivate linked account?' : 'Delete unlinked account?',
                            text: u.linkedEntityId ? 'The institutional record will remain preserved.' : 'This permanently removes the authentication account.',
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonText: u.linkedEntityId ? 'Deactivate' : 'Delete',
                            confirmButtonColor: '#174C3C',
                          });
                          if (!confirm.isConfirmed) return;
                          try {
                            await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                            setEditingUserId(null);
                            onRefresh();
                            await Swal.fire({ icon: 'success', title: u.linkedEntityId ? 'Account Deactivated' : 'Account Deleted', confirmButtonColor: '#174C3C' });
                          } catch (err) {
                            await Swal.fire({ icon: 'error', title: 'Action Blocked', text: err instanceof Error ? err.message : 'Unable to process account.', confirmButtonColor: '#174C3C' });
                          }
                        }}
                        className="px-4 py-1.5 border border-red-400 text-red-700 text-xs font-semibold cursor-pointer btn-radius"
                      >
                        {u.linkedEntityId ? 'Deactivate Linked Account' : 'Delete Account'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'roles' && canRoles && (
        <div className="space-y-4">
          {data.roles.map((r) => {
            const activePerms = roleEdits[r.role] ?? r.permissions;
            const locked = r.role === 'super_admin';
            return (
              <div key={r.role} className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-4 card-radius">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-3">
                  <div>
                    <h3 className="font-semibold text-base">
                      {r.label.en} / {r.label.bn}
                    </h3>
                    <p className="text-xs text-[var(--theme-muted)]">{r.description}</p>
                  </div>
                  {!locked ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/roles/${r.role}`, {
                          method: 'PUT',
                          body: JSON.stringify({ permissions: activePerms }),
                        });
                        onRefresh();
                        await Swal.fire({ icon: 'success', title: `Permissions Updated for ${r.label.en}`, confirmButtonColor: '#174C3C' });
                      }}
                      className="px-4 py-1.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                    >
                      Save Role Permissions
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[var(--theme-primary)]">
                      Full Wildcard (*) — Protected
                    </span>
                  )}
                </div>

                {!locked && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {ALL_PERMISSIONS.map((perm) => {
                      const checked = activePerms.includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-center gap-2 p-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-xs cursor-pointer btn-radius"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...activePerms, perm.key]
                                : activePerms.filter((k) => k !== perm.key);
                              setRoleEdits({ ...roleEdits, [r.role]: next });
                            }}
                          />
                          <span>{perm.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
