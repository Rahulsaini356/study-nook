'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, NotebookPen, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { formatShortDate } from '@/lib/date-utils';
import type { StudyNote } from '@/types/study-nook';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  Modal,
  PrimaryButton,
  SectionHeader,
  SoftButton,
  SubjectBadge,
} from '../ui';

export function NotesSection() {
  const { db, todayISO, subjectsById, dispatch, saving } = useStudyNook();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [noteDate, setNoteDate] = useState(todayISO);
  const [tagsRaw, setTagsRaw] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.notes
      .filter((n) => {
        if (subjectFilter !== 'all' && (n.subject_id ?? 'general') !== subjectFilter) {
          return false;
        }
        if (pinnedOnly && !n.is_pinned) return false;
        if (q) {
          const hay = [n.title, n.content, ...n.tags].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          Number(b.is_pinned) - Number(a.is_pinned) ||
          b.updated_at.localeCompare(a.updated_at)
      );
  }, [db.notes, subjectFilter, pinnedOnly, search]);

  function openNew() {
    setEditingId(null);
    setTitle('');
    setSubjectId('');
    setNoteDate(todayISO);
    setTagsRaw('');
    setContent('');
    setIsPinned(false);
    setModalOpen(true);
  }

  function openEdit(note: StudyNote) {
    setEditingId(note.id);
    setTitle(note.title);
    setSubjectId(note.subject_id ?? '');
    setNoteDate(note.note_date);
    setTagsRaw(note.tags.join(', '));
    setContent(note.content);
    setIsPinned(note.is_pinned);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const ok = await dispatch(
      {
        type: 'upsert_note',
        payload: {
          id: editingId ?? undefined,
          subject_id: subjectId || null,
          title,
          content,
          tags,
          is_pinned: isPinned,
          note_date: noteDate,
        },
      },
      editingId ? 'Note updated ♡' : 'Note saved ♡'
    );
    if (ok) setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="My Notes"
        subtitle="Your personal CA Intermediate digital study notebook—formula sheets, AS summaries, section numbers & revision cues."
        action={
          <PrimaryButton type="button" onClick={openNew}>
            <Plus className="h-4 w-4" /> New Note
          </PrimaryButton>
        }
      />

      <DiaryCard className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
          <div className="sm:col-span-2 relative">
            <Search className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, section numbers, tags..."
              className="diary-input w-full pl-9 pr-3 py-2"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All Subjects</option>
            <option value="general">General Notes</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 px-2 text-xs font-medium text-[#2D2522] cursor-pointer">
            <input
              type="checkbox"
              checked={pinnedOnly}
              onChange={(e) => setPinnedOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-[#B84A6E]"
            />
            Pinned notes only
          </label>
        </div>
      </DiaryCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="h-5 w-5" />}
          title="No notes yet"
          description="Keep important accounting journal patterns, Companies Act penalties, or Direct Tax deductions right here."
          action={
            <PrimaryButton type="button" onClick={openNew}>
              <Plus className="h-4 w-4" /> Create First Note
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((note) => {
            const subj = note.subject_id ? subjectsById.get(note.subject_id) : null;
            return (
              <DiaryCard key={note.id} className="flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SubjectBadge subject={subj} size="xs" />
                      <span className="text-[11px] text-[#5A4D48]">
                        {formatShortDate(note.note_date)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void dispatch({
                          type: 'upsert_note',
                          payload: {
                            ...note,
                            is_pinned: !note.is_pinned,
                          },
                        })
                      }
                      aria-label={note.is_pinned ? 'Unpin note' : 'Pin note'}
                      className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
                        note.is_pinned
                          ? 'bg-[#FCE8EE] text-[#B84A6E]'
                          : 'text-[#685A54] hover:bg-[#F2E7DC]'
                      }`}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="font-diary text-lg font-semibold text-[#1F1917]">
                    {note.title}
                  </h3>
                  {note.content ? (
                    <p className="text-sm text-[#362E2B] mt-1.5 whitespace-pre-wrap line-clamp-6 leading-relaxed">
                      {note.content}
                    </p>
                  ) : null}
                </div>

                <div className="pt-3 border-t border-[#E2D4C8] flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#F2E7DC] border border-[#CDB9A8] px-2 py-0.5 text-[10px] font-medium text-[#423834]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      aria-label="Edit note"
                      className="h-8 w-8 rounded-lg bg-[#F2E7DC] hover:bg-[#EFE4DA] flex items-center justify-center text-[#362E2B]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete this note?')) {
                          void dispatch({ type: 'delete_note', id: note.id }, 'Note deleted.');
                        }
                      }}
                      aria-label="Delete note"
                      className="h-8 w-8 rounded-lg bg-[#FCE8EE] hover:bg-[#F7CEDB] flex items-center justify-center text-[#6E1F39]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </DiaryCard>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Study Note' : 'New Study Note'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Note Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Important Adjustments & Revision Summary"
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="">General</option>
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Date</label>
              <input
                type="date"
                value={noteDate}
                onChange={(e) => setNoteDate(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="e.g. revision, formula"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Content</label>
            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your study note..."
              className="diary-input w-full px-3 py-2.5"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2D2522] cursor-pointer">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded accent-[#B84A6E]"
            />
            Pin this note to the top
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {editingId ? 'Save Changes' : 'Save Note'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
