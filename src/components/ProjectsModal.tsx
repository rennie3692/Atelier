import React, { useState, useRef } from 'react';
import {
  X,
  FolderOpen,
  Plus,
  Trash2,
  Download,
  Upload,
  Calendar,
  Image as ImageIcon,
  Bookmark,
  Check,
  Edit2,
  AlertTriangle,
} from 'lucide-react';
import { AtelierProject } from '../types';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: AtelierProject[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (title?: string) => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDeleteProject: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (jsonStr: string) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
}) => {
  const [newTitleInput, setNewTitleInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitleInput, setEditTitleInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitleInput.trim()) {
      onCreateProject(newTitleInput.trim());
      setNewTitleInput('');
      setIsCreating(false);
    }
  };

  const handleSaveRename = (id: string) => {
    if (editTitleInput.trim()) {
      onRenameProject(id, editTitleInput.trim());
    }
    setEditingId(null);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        onImportJson(content);
        alert('Studio projects imported successfully!');
      } catch (err: any) {
        alert('Failed to import JSON file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-stone-200 z-10 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-md bg-stone-900 text-stone-100">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-couture text-2xl font-bold text-stone-900">
                Studio Projects & Folders
              </h3>
              <p className="text-xs text-stone-500 font-tech">
                Zero-database local storage persistence ({projects.length} designs saved)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-stone-200 text-stone-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar (New project, Export, Import) */}
        <div className="p-3.5 border-b border-stone-200 bg-white flex flex-wrap items-center justify-between gap-2">
          {isCreating ? (
            <form onSubmit={handleCreate} className="flex items-center gap-2 flex-1 max-w-sm">
              <input
                type="text"
                value={newTitleInput}
                onChange={(e) => setNewTitleInput(e.target.value)}
                placeholder="Design project name..."
                autoFocus
                className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-1 focus:ring-stone-800 flex-1"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs bg-stone-900 text-white rounded-md hover:bg-stone-800"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-2 py-1.5 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium bg-stone-900 text-white rounded-md hover:bg-stone-800 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Project</span>
            </button>
          )}

          {/* Export / Import Buttons */}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileImport}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition"
              title="Import JSON backup"
            >
              <Upload className="w-3.5 h-3.5 text-stone-500" />
              <span className="hidden sm:inline">Import JSON</span>
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition"
              title="Export all projects as JSON backup"
            >
              <Download className="w-3.5 h-3.5 text-stone-500" />
              <span className="hidden sm:inline">Export Backup</span>
            </button>
          </div>
        </div>

        {/* Projects List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {projects.length === 0 ? (
            <div className="text-center py-12 text-stone-400">
              <FolderOpen className="w-10 h-10 mx-auto mb-2 text-stone-300" />
              <p className="text-sm font-medium text-stone-700">No projects stored yet</p>
              <p className="text-xs text-stone-500 mt-1">
                Upload a garment image or click "Create New Project" to begin.
              </p>
            </div>
          ) : (
            projects.map((proj) => {
              const isActive = proj.id === activeProjectId;
              const isEditingThis = editingId === proj.id;
              const firstImage = proj.images?.[0]?.dataUrl;

              return (
                <div
                  key={proj.id}
                  className={`p-3.5 rounded-lg border transition flex items-center justify-between gap-3 ${
                    isActive
                      ? 'border-stone-900 bg-stone-50/80 shadow-xs ring-1 ring-stone-900'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  {/* Left: Thumbnail & Info */}
                  <div
                    onClick={() => {
                      if (!isEditingThis) {
                        onSelectProject(proj.id);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    {/* Thumbnail preview */}
                    <div className="w-12 h-14 rounded overflow-hidden bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center">
                      {firstImage ? (
                        <img
                          src={firstImage}
                          alt={proj.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-stone-300" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      {isEditingThis ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editTitleInput}
                            onChange={(e) => setEditTitleInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveRename(proj.id)}
                            autoFocus
                            className="px-2 py-0.5 text-xs bg-white border border-stone-300 rounded focus:ring-1 focus:ring-stone-800"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRename(proj.id)}
                            className="p-1 bg-stone-900 text-white rounded text-xs"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-stone-900 truncate">
                            {proj.title}
                          </h4>
                          {isActive && (
                            <span className="text-[10px] font-tech font-bold uppercase px-1.5 py-0.2 bg-stone-900 text-white rounded">
                              Active
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-3 text-xs text-stone-500 mt-1 font-tech">
                        <span className="flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 text-stone-400" />
                          <span>{proj.images?.length || 0} views</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Bookmark className="w-3 h-3 text-stone-400" />
                          <span>{proj.bookmarkedVideos?.length || 0} tutorials</span>
                        </span>
                        <span className="hidden sm:inline text-stone-400 text-[10px]">
                          {new Date(proj.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(proj.id);
                        setEditTitleInput(proj.title);
                      }}
                      className="p-1.5 rounded text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
                      title="Rename project"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete "${proj.title}"?`)) {
                            onDeleteProject(proj.id);
                          }
                        }}
                        className="p-1.5 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs text-stone-500">
          <span className="font-tech text-[11px]">Key: atelier_projects (Zero-DB)</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-stone-900 text-white rounded-md text-xs hover:bg-stone-800 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
