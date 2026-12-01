import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { uploadStaffPreview, validatePreview } from '../../api/staffJobs.js';
import { useViewToken } from '../customer/useViewToken.js';
import { useStaffAction } from './useStaffData.js';

export function usePreviewQueue(jobId, reload) {
  const { user } = useAuth();
  const { key } = useLocation();
  const view = useViewToken(key + jobId);
  const action = useStaffAction(jobId);
  const [draft, setDraft] = useState(null);
  const urls = useRef(new Map());
  const selecting = useRef(false);
  const current =
    draft?.jobId === jobId && draft?.user === user && draft?.key === key ? draft : null;
  const items = current?.items ?? [];
  const busy = action.busy || current?.checking || false;
  useEffect(() => {
    const owned = urls.current;
    return () => {
      for (const url of owned.values()) URL.revokeObjectURL(url);
      owned.clear();
      selecting.current = false;
    };
  }, [jobId, key, user]);
  function change(update) {
    setDraft((previous) => {
      const value =
        previous?.jobId === jobId && previous?.user === user && previous?.key === key
          ? previous
          : { jobId, user, key, items: [] };
      return { ...value, ...update(value) };
    });
  }
  async function choose(files) {
    if (action.busy || selecting.current || !files.length) return;
    selecting.current = true;
    action.clearError();
    const claim = view.capture();
    change(() => ({ checking: true, problem: null, saved: null, confirm: false }));
    const added = [];
    for (const file of files) {
      let problem;
      try {
        problem = await validatePreview(file);
      } catch {
        problem = 'Không đọc được ảnh. Vui lòng chọn lại tệp.';
      }
      if (!view.isCurrent(claim)) return;
      const id = crypto.randomUUID();
      const src = problem ? null : URL.createObjectURL(file);
      if (src) urls.current.set(id, src);
      added.push({ id, file, src, problem, selected: false });
    }
    selecting.current = false;
    if (view.isCurrent(claim))
      change((value) => ({ items: [...value.items, ...added], checking: false }));
  }
  function release(id) {
    const src = urls.current.get(id);
    if (src) URL.revokeObjectURL(src);
    urls.current.delete(id);
  }
  function removeSelected() {
    if (busy) return;
    for (const item of items) if (item.selected) release(item.id);
    change((value) => ({ items: value.items.filter((item) => !item.selected), problem: null }));
  }
  function toggle(id) {
    if (!busy)
      change((value) => ({
        items: value.items.map((item) =>
          item.id === id ? { ...item, selected: !item.selected } : item,
        ),
      }));
  }
  function confirm() {
    if (busy) return;
    if (!items.length || items.some((item) => item.problem)) {
      change(() => ({
        problem: items.length
          ? 'Bỏ các tệp không hợp lệ trước khi gửi.'
          : 'Chọn ảnh JPEG hoặc PNG trước khi gửi.',
      }));
      return false;
    }
    change(() => ({ confirm: true, problem: null }));
    return true;
  }
  function send() {
    if (busy || !items.length || items.some((item) => item.problem)) return;
    const claim = view.capture();
    action.run(
      async (signal) => {
        let count = 0;
        try {
          for (const item of items) {
            try {
              await uploadStaffPreview(jobId, item.file, signal);
            } catch (error) {
              if (view.isCurrent(claim))
                change((value) => ({
                  confirm: false,
                  items: value.items.map((row) =>
                    row.id === item.id
                      ? {
                          ...row,
                          problem:
                            error.status === 0 || error.status >= 500
                              ? 'Chưa xác định kết quả gửi. Kiểm tra ảnh đã gửi trước khi chọn lại tệp này.'
                              : error.message,
                        }
                      : row,
                  ),
                }));
              throw error;
            }
            count += 1;
            if (!view.isCurrent(claim)) return count;
            release(item.id);
            change((value) => ({
              items: value.items.filter((row) => row.id !== item.id),
              sent: count,
            }));
          }
          return count;
        } finally {
          if (view.isCurrent(claim)) reload();
        }
      },
      (count) =>
        change(() => ({ confirm: false, saved: `Đã gửi ${count} ảnh cho khách chọn.`, sent: 0 })),
      reload,
    );
  }
  return {
    items,
    busy,
    checking: current?.checking,
    problem: current?.problem,
    saved: current?.saved,
    sent: current?.sent ?? 0,
    confirming: current?.confirm,
    error: action.error,
    choose,
    toggle,
    removeSelected,
    confirm,
    send,
    close: () => {
      if (!busy) change(() => ({ confirm: false }));
    },
  };
}
