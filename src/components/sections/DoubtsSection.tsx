'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, HelpCircle, Plus, Search, Trash2 } from 'lucide-react';
import { formatShortDate } from '@/lib/date-utils';
import type { Doubt, DoubtStatus, TaskPriority } from '@/types/study-nook';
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

const DOUBT_STATUSES: Array<{ value: DoubtStatus; label: string; badge: string }> = [
  { value: 'open', label: '1. Open', badge: 'bg-[#F7CEDB] text-[#6E1F39] border-[#F0B8C8]' },
  {
    value: 'in_review',
    label: '2. In Review',
    badge: 'bg-[#DFD0F8] text-[#3B2366] border-[#D2C1EF]',
  },
  {
    value: 'clarified',
    label: '3. Clarified',
    badge: 'bg-[#FAF2EB] text-[#7A6357] border-[#E6D4C4]',
  },
  {
    value: 'resolved',
    label: '4. Resolved',
    badge: 'bg-[#CCE3CA] text-[#17361D] border-[#BBD4B6]',
  },
];

export function DoubtsSection() {
  const { db, todayISO, subjectsById, dispatch, saving } = useStudyNook();

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DoubtStatus>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<DoubtStatus>('open');
  const [description, setDescription] = useState('');
  const [resolution, setResolution] = useState('');

  const statusCounts = useMemo(() => {
    const counts: Record<DoubtStatus, number> = {
      open: 0,
      in_review: 0,
      clarified: 0,
      resolved: 0,
    };
    for (const d of db.doubts) {
      counts[d.status] += 1;
    }
    return counts;
  }, [db.doubts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.doubts
      .filter((d) => {
        if (subjectFilter !== 'all' && (d.subject_id ?? 'general') !== subjectFilter) {
          return false;
        }
        if (statusFilter !== 'all' && d.status !== statusFilter) return false;
        if (q) {
          const hay = [d.title, d.description, d.topic, d.resolution].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }, [db.doubts, subjectFilter, statusFilter, search]);

  function openNew() {
    setEditingId(null);
    setTitle('');
    setSubjectId('');
    setTopic('');
    setPriority('medium');
    setStatus('open');
    setDescription('');
    setResolution('');
    setModalOpen(true);
  }

  function openEdit(d: Doubt) {
    setEditingId(d.id);
    setTitle(d.title);
    setSubjectId(d.subject_id ?? '');
    setTopic(d.topic);
    setPriority(d.priority);
    setStatus(d.status);
    setDescription(d.description);
    setResolution(d.resolution);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const ok = await dispatch(
      {
        type: 'upsert_doubt',
        payload: {
          id: editingId ?? undefined,
          subject_id: subjectId || null,
          title,
          topic,
          priority,
          status,
          description,
          resolution,
          raised_date: editingId ? undefined : todayISO,
        },
      },
      editingId ? 'Doubt updated ♡' : 'Doubt logged ♡'
    );
    if (ok) setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Doubts & Questions"
        subtitle="Track conceptual doubts across four clear statuses: Open → In Review → Clarified → Resolved."
        action={
          <PrimaryButton type="button" onClick={openNew}>
            <Plus className="h-4 w-4" /> Log Doubt
          </PrimaryButton>
        }
      />

      {/* 4 Status Filter Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {DOUBT_STATUSES.map((st) => {
          const active = statusFilter === st.value;
          return (
            <button
              key={st.value}
              type="button"
              onClick={() => setStatusFilter(active ? 'all' : st.value)}
              className={`diary-card p-3.5 text-left transition-all ${
                active ? 'ring-2 ring-[#C95479] border-[#C95479]' : ''
              }`}
            >
              <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.badge}`}>
                {st.label}
              </span>
              <p className="text-2xl font-bold text-[#1F1917] mt-1.5">
                {statusCounts[st.value]}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Filter */}
      <DiaryCard className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search question, topic, answer..."
              className="diary-input w-full pl-9 pr-3 py-2"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All Subjects</option>
            <option value="general">General</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | DoubtStatus)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All 4 Statuses</option>
            {DOUBT_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
        </div>
      </DiaryCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-5 w-5" />}
          title="No doubts matching your filters"
          description="Log tricky ICAI provisions, accounting treatments, or tax case doubts so none slip through before exams."
          action={
            <PrimaryButton type="button" onClick={openNew}>
              <Plus className="h-4 w-4" /> Log First Doubt
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((doubt) => {
            const subj = doubt.subject_id ? subjectsById.get(doubt.subject_id) : null;
            const statusObj =
              DOUBT_STATUSES.find((s) => s.value === doubt.status) ?? DOUBT_STATUSES[0];

            return (
              <DiaryCard key={doubt.id} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <SubjectBadge subject={subj} size="xs" />
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusObj.badge}`}
                      >
                        {statusObj.label}
                      </span>
                      <span className="text-[11px] text-[#5A4D48] capitalize">
                        {doubt.priority} priority • Raised {formatShortDate(doubt.raised_date)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1F1917]">{doubt.title}</h3>
                    {doubt.topic ? (
                      <p className="text-xs text-[#524642] mt-0.5">Topic: {doubt.topic}</p>
                    ) : null}
                    {doubt.description ? (
                      <p className="text-sm text-[#362E2B] mt-1.5 whitespace-pre-wrap">
                        {doubt.description}
                      </p>
                    ) : null}
                    {doubt.resolution ? (
                      <div className="mt-2.5 rounded-xl bg-[#EFF5EF] border border-[#CFE0CC] px-3 py-2 text-xs text-[#17361D]">
                        <strong>Resolution:</strong> {doubt.resolution}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={doubt.status}
                      onChange={(e) =>
                        void dispatch(
                          {
                            type: 'set_doubt_status',
                            id: doubt.id,
                            status: e.target.value as DoubtStatus,
                            resolved_date:
                              e.target.value === 'resolved' ? todayISO : null,
                          },
                          'Doubt status updated ♡'
                        )
                      }
                      aria-label="Doubt status"
                      className={`min-h-[38px] rounded-xl border px-2.5 py-1 text-xs font-semibold ${statusObj.badge}`}
                    >
                      {DOUBT_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openEdit(doubt)}
                      aria-label="Edit doubt"
                      className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F2E7DC] hover:bg-[#EFE4DA] border border-[#CDB9A8] flex items-center justify-center text-[#362E2B]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete this doubt?')) {
                          void dispatch(
                            { type: 'delete_doubt', id: doubt.id },
                            'Doubt deleted.'
                          );
                        }
                      }}
                      aria-label="Delete doubt"
                      className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] flex items-center justify-center text-[#6E1F39]"
                    >
                      <Trash2 className="h-4 w-4" />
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
        title={editingId ? 'Edit Doubt' : 'Log New Doubt'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Question / Doubt Summary
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What is the exact doubt?"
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
              <label className="block text-xs font-medium text-[#423834] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DoubtStatus)}
                className="diary-input w-full px-3 py-2"
              >
                {DOUBT_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Topic / Section / Illustration Ref (optional)
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Doubt Details
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Resolution / Final Answer
            </label>
            <textarea
              rows={3}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              placeholder="Write the faculty clarification or final conceptual answer..."
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {editingId ? 'Save Changes' : 'Log Doubt'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
