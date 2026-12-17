import React, { useState } from 'react';
import { X, Globe, HardDrive } from 'lucide-react';
import type { GitHubConfig } from '../types';

interface SettingsModalProps {
  config: GitHubConfig;
  onSave: (next: GitHubConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  config,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<GitHubConfig>(config);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#fbf8f3] border border-[#1f1a17]/15 rounded-xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif-editorial text-xl font-bold text-[#1f1a17]">
            PDF Source Settings
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/5 text-[#5e534b]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'local' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition ${
                form.mode === 'local'
                  ? 'bg-[#1f1a17] text-white border-[#1f1a17]'
                  : 'bg-white text-[#5e534b] border-[#1f1a17]/15 hover:bg-[#f4ede2]'
              }`}
            >
              <HardDrive className="w-4 h-4" />
              Local Files
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'github' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition ${
                form.mode === 'github'
                  ? 'bg-[#1f1a17] text-white border-[#1f1a17]'
                  : 'bg-white text-[#5e534b] border-[#1f1a17]/15 hover:bg-[#f4ede2]'
              }`}
            >
              <Globe className="w-4 h-4" />
              GitHub Repo
            </button>
          </div>

          {form.mode === 'github' && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-[#5e534b] mb-1">
                  GitHub Username / Org
                </label>
                <input
                  type="text"
                  required
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value.trim() })}
                  placeholder="e.g. srkjs"
                  className="w-full px-3 py-2 rounded-lg border border-[#1f1a17]/15 bg-white text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5e534b] mb-1">
                    Repository Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.repo}
                    onChange={(e) => setForm({ ...form, repo: e.target.value.trim() })}
                    placeholder="tamil-books"
                    className="w-full px-3 py-2 rounded-lg border border-[#1f1a17]/15 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5e534b] mb-1">
                    Branch
                  </label>
                  <input
                    type="text"
                    required
                    value={form.branch}
                    onChange={(e) => setForm({ ...form, branch: e.target.value.trim() })}
                    placeholder="main"
                    className="w-full px-3 py-2 rounded-lg border border-[#1f1a17]/15 bg-white text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5e534b] mb-1">
                  Subfolder (optional)
                </label>
                <input
                  type="text"
                  value={form.basePath}
                  onChange={(e) => setForm({ ...form, basePath: e.target.value.trim() })}
                  placeholder="Leave empty if authors are at repo root"
                  className="w-full px-3 py-2 rounded-lg border border-[#1f1a17]/15 bg-white text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#5e534b] hover:bg-black/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#a3483b] hover:bg-[#8a3a2f] text-white"
            >
              Save Source
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
