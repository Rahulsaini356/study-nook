'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  addDaysISO,
  formatShortDate,
  getCalendarDayNumber,
  getWeekEndSundayISO,
  getWeekStartMondayISO,
} from '@/lib/date-utils';
import type { TaskPriority, WeeklyTask } from '@/types/study-nook';
import { AnimatedLectureCheckbox } from '../AnimatedLectureCheckbox';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  Modal,
  PrimaryButton,
  ProgressBar,
  SectionHeader,
  SoftButton,
  SubjectBadge,
} from '../ui';

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: 'bg-[#EFF5EF] text-[#1D4224]',
  medium: 'bg-[#EFE8FA] text-[#3B2366]',
  high: 'bg-[#F7CEDB] text-[#6E1F39]',
};

export function WeeklyTasksSection() {
  const { db, todayISO, subjectsById, dispatch, saving } = useStudyNook();
  const currentWeekMonday = getWeekStartMondayISO(todayISO);
  const [weekStart, setWeekStart] = useState(currentWeekMonday);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');

  const weekEnd = getWeekEndSundayISO(weekStart);
  const nextWeekStart = addDaysISO(weekStart, 7);
  const prevWeekStart = addDaysISO(weekStart, -7);

  const startCalDay = getCalendarDayNumber(weekStart, db.settings.calendar_start_date);
  const endCalDay = getCalendarDayNumber(weekEnd, db.settings.calendar_start_date);

  const tasks = useMemo(
    () =>
      db.weekly_tasks
        .filter((t) => t.week_start_date === weekStart)
        .sort(
          (a, b) =>
            Number(a.is_completed) - Number(b.is_completed) || a.sort_order - b.sort_order
        ),
    [db.weekly_tasks, weekStart]
  );

  const prevWeekIncompleteCount = useMemo(
    () =>
      db.weekly_tasks.filter(
        (t) => t.week_start_date === prevWeekStart && !t.is_completed
      ).length,
    [db.weekly_tasks, prevWeekStart]
  );

  const incompleteThisWeek = tasks.filter((t) => !t.is_completed).length;
  const completedThisWeek = tasks.filter((t) => t.is_completed).length;

  function openNewTask() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setSubjectId('');
    setPriority('medium');
    setModalOpen(true);
  }

  function openEditTask(task: WeeklyTask) {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description);
    setSubjectId(task.subject_id ?? '');
    setPriority(task.priority);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const ok = await dispatch(
      {
        type: 'upsert_weekly_task',
        payload: {
          id: editingId ?? undefined,
          week_start_date: weekStart,
          subject_id: subjectId || null,
          title,
          description,
          priority,
        },
      },
      editingId ? 'Weekly task updated ♡' : 'Weekly task added ♡'
    );
    if (ok) setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Weekly Tasks"
        subtitle="Plan weekly goals (Mon–Sun) and carry forward unfinished tasks cleanly to next week."
        action={
          <PrimaryButton type="button" onClick={openNewTask}>
            <Plus className="h-4 w-4" /> Add Weekly Goal
          </PrimaryButton>
        }
      />

      {/* Week Selector & Progress */}
      <DiaryCard>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <SoftButton
              type="button"
              onClick={() => setWeekStart(prevWeekStart)}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </SoftButton>
            <div>
              <p className="text-base sm:text-lg font-bold text-[#1F1917]">
                {formatShortDate(weekStart)} — {formatShortDate(weekEnd)}
              </p>
              <p className="text-xs text-[#524642]">
                {startCalDay || endCalDay
                  ? `Calendar Days ${startCalDay ?? 'Pre'}–${endCalDay ?? '—'}`
                  : 'Pre-start week'}
                {weekStart === currentWeekMonday ? ' • This Week' : ''}
              </p>
            </div>
            <SoftButton
              type="button"
              onClick={() => setWeekStart(nextWeekStart)}
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </SoftButton>
            {weekStart !== currentWeekMonday ? (
              <SoftButton type="button" onClick={() => setWeekStart(currentWeekMonday)}>
                Current Week
              </SoftButton>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {prevWeekIncompleteCount > 0 ? (
              <SoftButton
                type="button"
                disabled={saving}
                onClick={() =>
                  void dispatch(
                    {
                      type: 'carry_forward_weekly_tasks',
                      from_week_start: prevWeekStart,
                      to_week_start: weekStart,
                    },
                    `Carried ${prevWeekIncompleteCount} task(s) from last week ♡`
                  )
                }
              >
                Pull {prevWeekIncompleteCount} from Last Week
              </SoftButton>
            ) : null}
            {incompleteThisWeek > 0 ? (
              <SoftButton
                type="button"
                disabled={saving}
                onClick={() =>
                  void dispatch(
                    {
                      type: 'carry_forward_weekly_tasks',
                      from_week_start: weekStart,
                      to_week_start: nextWeekStart,
                    },
                    'Incomplete tasks carried forward to next week ♡'
                  )
                }
              >
                Carry Forward to Next Week <ArrowRight className="h-4 w-4" />
              </SoftButton>
            ) : null}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E2D4C8] flex items-center gap-4">
          <div className="flex-1">
            <ProgressBar
              value={completedThisWeek}
              max={tasks.length}
              colorClass="bg-[#4E8956]"
              trackClass="bg-[#E4EFE2]"
            />
          </div>
          <span className="text-xs font-semibold text-[#2D2522] shrink-0">
            {completedThisWeek} / {tasks.length} done
          </span>
        </div>
      </DiaryCard>

      {tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No tasks for this week yet"
          description="Add revision targets, ICAI module practice, or mock paper goals for this week."
          action={
            <PrimaryButton type="button" onClick={openNewTask}>
              <Plus className="h-4 w-4" /> Add Weekly Goal
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => {
            const subj = task.subject_id ? subjectsById.get(task.subject_id) : null;
            return (
              <div
                key={task.id}
                className="diary-card p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AnimatedLectureCheckbox
                    checked={task.is_completed}
                    ariaLabel="Toggle task completion"
                    onToggle={() =>
                      void dispatch({
                        type: 'toggle_weekly_task',
                        id: task.id,
                        is_completed: !task.is_completed,
                        completed_date: !task.is_completed ? todayISO : null,
                      })
                    }
                  />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <SubjectBadge subject={subj} size="xs" />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          PRIORITY_STYLE[task.priority]
                        }`}
                      >
                        {task.priority}
                      </span>
                      {task.carried_from_week ? (
                        <span className="rounded-full bg-[#FAF2EB] border border-[#CDB9A8] px-2 py-0.5 text-[10px] text-[#524642]">
                          Carried from {formatShortDate(task.carried_from_week)}
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={`text-sm font-medium ${
                        task.is_completed ? 'line-through text-[#5A4D48]' : 'text-[#1F1917]'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description ? (
                      <p className="text-xs text-[#524642] mt-0.5">{task.description}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditTask(task)}
                    aria-label="Edit task"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-[#F2E7DC] hover:bg-[#EFE4DA] border border-[#CDB9A8] flex items-center justify-center text-[#362E2B]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this weekly task?')) {
                        void dispatch({ type: 'delete_weekly_task', id: task.id }, 'Task deleted.');
                      }
                    }}
                    aria-label="Delete task"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] flex items-center justify-center text-[#6E1F39]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Weekly Task' : 'New Weekly Task'}
        subtitle={`For week of ${formatShortDate(weekStart)}`}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Task Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solve 25 ICAI module illustrations"
              className="diary-input w-full px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="">Combined / General</option>
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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
              Details (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {editingId ? 'Save Changes' : 'Add Task'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
