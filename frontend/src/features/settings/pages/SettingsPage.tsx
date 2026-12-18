import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, Bell, Key, LogOut, Trash2, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/features/auth/store'
import { deleteAccount } from '@/features/auth/api'
import { getApiErrorMessage, isDemoSessionToken } from '@/lib/axios'

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate()
  const { logout, user, token } = useAuthStore()
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const isDemoSession = isDemoSessionToken(token)

  const handleSignOut = () => {
    logout()
    toast.info('Signed out successfully')
    navigate('/login')
  }

  const openDeleteModal = () => {
    if (isDemoSession) {
      toast.error('Offline Demo Mode is read-only. Sign in with a real account to delete it.')
      return
    }
    setConfirmText('')
    setIsDeleteModalOpen(true)
  }

  const closeDeleteModal = () => {
    if (isDeleting) return
    setIsDeleteModalOpen(false)
    setConfirmText('')
  }

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (confirmText.trim() !== 'DELETE') return

    setIsDeleting(true)
    try {
      await deleteAccount()
      setIsDeleteModalOpen(false)
      logout()
      toast.success('Your account has been permanently deleted.')
      navigate('/login')
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to delete account. Please try again.', token))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-700">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">System Settings</h3>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Manage your account security and preferences
          </p>
        </div>

        <div className="p-6 space-y-4">
          {/* Account Security */}
          <div className="p-4 bg-indigo-50/60 dark:bg-slate-700/30 rounded-xl flex items-center justify-between gap-4 border border-indigo-100/50 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white dark:bg-slate-700 rounded-lg text-primary shadow-sm">
                <Shield size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white text-sm">Account Security</h4>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Password last updated 30 days ago
                </p>
              </div>
            </div>
            <button
              onClick={() => toast.info('Password update flow will be available in Phase 2')}
              className="text-xs font-semibold text-primary hover:text-indigo-600 px-3 py-1.5 rounded-lg border border-primary/20 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              Update Password
            </button>
          </div>

          {/* Two-Factor Authentication */}
          <div className="p-4 bg-gray-50 dark:bg-slate-700/20 rounded-xl flex items-center justify-between gap-4 border border-gray-100 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white dark:bg-slate-700 rounded-lg text-gray-600 dark:text-slate-300 shadow-sm">
                <Key size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white text-sm">Two-Factor Authentication</h4>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Add an extra layer of security to your account
                </p>
              </div>
            </div>
            <button
              onClick={() => toast.info('2FA setup will be available in Phase 2')}
              className="text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-900 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              Enable 2FA
            </button>
          </div>

          {/* Notifications */}
          <div className="p-4 bg-gray-50 dark:bg-slate-700/20 rounded-xl flex items-center justify-between gap-4 border border-gray-100 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white dark:bg-slate-700 rounded-lg text-gray-600 dark:text-slate-300 shadow-sm">
                <Bell size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white text-sm">Email Notifications</h4>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Receive email digests of resource milestones
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer"
            />
          </div>

          {/* Sign Out */}
          <div
            onClick={handleSignOut}
            className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl flex items-center gap-4 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors border border-red-100 dark:border-red-900/20"
          >
            <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg text-red-500 shadow-sm">
              <LogOut size={20} />
            </div>
            <div>
              <h4 className="font-bold text-red-600 dark:text-red-400 text-sm">Sign Out</h4>
              <p className="text-xs text-red-500/80 dark:text-red-400/70">
                Log out of your current session securely
              </p>
            </div>
          </div>

          {/* Delete Account (Danger Zone) */}
          <div className="p-4 bg-red-50/70 dark:bg-red-950/20 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-red-200/80 dark:border-red-900/40">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg text-red-600 dark:text-red-400 shadow-sm shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h4 className="font-bold text-red-700 dark:text-red-400 text-sm">Delete Account</h4>
                <p className="text-xs text-red-600/80 dark:text-red-400/75">
                  Permanently delete your account ({user?.email || 'current user'}) and end this session
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive-outline"
              size="sm"
              onClick={openDeleteModal}
              className="shrink-0"
            >
              Delete Account
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Your Account?"
        size="md"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-3">
            <AlertTriangle className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-red-700 dark:text-red-300 space-y-1">
              <p className="font-semibold">This action cannot be undone.</p>
              <p>
                Your login account (<span className="font-semibold">{user?.email}</span>) will be permanently removed and you will be signed out immediately.
              </p>
            </div>
          </div>

          <Input
            label="Type DELETE to confirm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
            disabled={isDeleting}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={closeDeleteModal}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={isDeleting}
              disabled={confirmText.trim() !== 'DELETE'}
            >
              Delete Permanently
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
