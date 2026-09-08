"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import {
  addChannel,
  emptyWorkspace,
  readWorkspace,
  WORKSPACE_KEY,
  LIBRARY_KEY,
  readLibrary,
  type SavedWorkspace,
} from "./workspace";

export function useWorkspace() {
  const [workspace, setWorkspace] = useState(emptyWorkspace);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState<SavedWorkspace[]>([]);
  const [activeId, setActiveId] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LIBRARY_KEY);
      let library = readLibrary(raw);
      if (raw === null) {
        const legacy = readWorkspace(localStorage.getItem(WORKSPACE_KEY));
        if (legacy) {
          library = [{ id: crypto.randomUUID(), workspace: legacy }];
          localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
        }
      }
      setSaved(library);
      if (library[0]) {
        setWorkspace(library[0].workspace);
        setActiveId(library[0].id);
        setNotice(
          "Susunan tersimpan dipulihkan. Tekan Mulai monitor untuk memutar.",
        );
      }
    } catch {
      setNotice(
        "Penyimpanan lokal tidak tersedia; susunan tetap dapat digunakan selama sesi ini.",
      );
    }
  }, []);
  const baseline =
    saved.find((item) => item.id === activeId)?.workspace ?? emptyWorkspace;
  const dirty = JSON.stringify(workspace) !== JSON.stringify(baseline);
  const save = (copy = false) => {
    try {
      const id = copy || !activeId ? crypto.randomUUID() : activeId;
      const value = {
        ...workspace,
        name: workspace.name.trim() || "Monitor lalu lintas",
      };
      const next = saved
        .filter((item) => item.id !== id)
        .concat({ id, workspace: value });
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
      setSaved(next);
      setActiveId(id);
      setWorkspace(value);
      setNotice("Susunan disimpan di perangkat ini.");
    } catch {
      setNotice("Susunan gagal disimpan. Penyimpanan browser tidak tersedia.");
    }
  };
  const switchTo = (id: string) => {
    if (
      dirty &&
      !window.confirm(
        "Perubahan belum disimpan. Buang perubahan dan lanjutkan?",
      )
    )
      return false;
    setActiveId(id);
    setWorkspace(
      saved.find((item) => item.id === id)?.workspace ?? { ...emptyWorkspace },
    );
    setNotice("");
    return true;
  };
  const remove = () => {
    if (!activeId || !window.confirm("Hapus susunan tersimpan ini?")) return;
    try {
      const next = saved.filter((item) => item.id !== activeId);
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
      setSaved(next);
      setActiveId("");
      setNotice("Susunan dihapus; kamera saat ini tetap terbuka.");
    } catch {
      setNotice("Susunan gagal dihapus dari penyimpanan.");
    }
  };
  return {
    saved,
    activeId,
    dirty,
    switchTo,
    remove,
    workspace,
    setWorkspace,
    notice,
    save,
    add: (id: string) => setWorkspace((value) => addChannel(value, id)),
  };
}
