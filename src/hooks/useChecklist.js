import { useCallback, useEffect, useState } from 'react';

const CHECKLIST_STORAGE_KEY = 'nagarik_sathi_checklist_v1';

export function useChecklist() {
  const [checkedMap, setCheckedMap] = useState(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // ignore quota errors
    }
  }, [checkedMap]);

  const toggleDoc = useCallback((docId) => {
    setCheckedMap((prev) => ({
      ...prev,
      [docId]: !prev[docId],
    }));
  }, []);

  const setMultipleDocs = useCallback((docIds, value) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const id of docIds) {
        next[id] = value;
      }
      return next;
    });
  }, []);

  const resetServiceDocs = useCallback((service) => {
    if (!service?.nodes) return;
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const node of service.nodes) {
        for (const doc of node.documents || []) {
          delete next[doc.id];
        }
      }
      return next;
    });
  }, []);

  const getNodeProgress = useCallback(
    (node) => {
      const docs = node?.documents || [];
      const done = docs.filter((d) => Boolean(checkedMap[d.id])).length;
      return { done, total: docs.length };
    },
    [checkedMap]
  );

  const getServiceProgress = useCallback(
    (service) => {
      const allDocs = (service?.nodes || []).flatMap((n) => n.documents || []);
      const done = allDocs.filter((d) => Boolean(checkedMap[d.id])).length;
      const pct = allDocs.length ? Math.round((done / allDocs.length) * 100) : 0;
      return { done, total: allDocs.length, pct };
    },
    [checkedMap]
  );

  return {
    checkedMap,
    toggleDoc,
    setMultipleDocs,
    resetServiceDocs,
    getNodeProgress,
    getServiceProgress,
  };
}
