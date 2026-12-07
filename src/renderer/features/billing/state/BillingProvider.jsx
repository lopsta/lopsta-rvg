import { useEffect, useMemo, useRef, useState } from "react";
import { BillingContext } from "./BillingContext.js";
import samples from "../model/samples.json";
import { assertEntries, bill, buildView, localMinute, defaultTax } from "../model/rvg.js";
import { desktop, desktopAvailable } from "../model/desktop.js";
import { resolveCatalog, defaultSettings } from "../../../../shared/settings.js";
import { mandateMeta, updateMandate, workspaceDocument } from "../../../../shared/workspace.js";
import { baseFeeDraft, baseFeeProcedures, validateForm } from "../model/formRules.js";

/** Owns the current document, persisted selection and package-derived calculation. */
export function BillingProvider({ children }) {
  const [workspace, setWorkspace] = useState({
    id: "demo-straf",
    tax: structuredClone(defaultTax),
    postTelekommunikation: "einzelnachweis",
    title: "Strafsache · Max Mustermann",
    caseType: "101",
    meta: mandateMeta(samples[0].meta),
    entries: samples,
    excludedIds: [],
  });
  const [saved, setSaved] = useState([]);
  const [settings, setSettings] = useState(structuredClone(defaultSettings));
  const [systemInfo, setSystemInfo] = useState({ fonts: [], settingsPath: "" });
  const [dirty, setDirty] = useState(false);
  const [settingsReady, setSettingsReady] = useState(!desktopAvailable());
  const [settingsError, setSettingsError] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeId, setActiveId] = useState(
    samples.find(
      (e) => e.META["type-of-data"] === "002" && e.PAYLOAD.CORE["type-of-stage"] === "002",
    ).META.id,
  );
  const [filter, setFilter] = useState({ stage: "all", type: "all", query: "" });
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(null);
  const [showGrandTotal, setShowGrandTotal] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const revision = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => {
    if (!desktopAvailable()) return;
    let active = true;
    desktop("loadSettings")
      .then((data) => {
        if (active) {
          setSettings(data.settings);
          setSaved(data.recents);
          setSystemInfo(data);
          setSettingsReady(true);
        }
      })
      .catch((error) => {
        if (active) {
          setNotice(error.message);
          setSettingsError(error.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  const graphView = useMemo(
    () => buildView(workspace.entries, filter),
    [workspace.entries, filter],
  );
  const calculation = useMemo(() => {
    try {
      if (settingsError) throw new Error(settingsError);
      if (!settingsReady) throw new Error("Einstellungen werden geladen …");
      if (!workspace.meta["auftrag-am"])
        throw new Error("Bitte das Auftragsdatum in den Abrechnungsmetadaten ergänzen.");
      const catalog = resolveCatalog(settings, workspace.meta["auftrag-am"]);
      return {
        result: bill(
          workspace.entries,
          workspace.entries
            .filter((e) => !workspace.excludedIds.includes(e.META.id))
            .map((e) => e.META.id),
          catalog,
          workspace.tax,
          workspace.postTelekommunikation,
        ),
        error: "",
      };
    } catch (error) {
      return { result: { eintraege: [], diagnosen: [] }, error: error.message };
    }
  }, [workspace, settings, settingsError, settingsReady]);
  const activeEntry = workspace.entries.find((e) => e.META.id === activeId);
  function changeWorkspace(next) {
    revision.current++;
    setWorkspace(next);
    setDirty(true);
  }
  function open(next, reviews = []) {
    if (reviews.length) {
      setDialog({ type: "review-4141", next, reviews });
      return;
    }
    revision.current++;
    setWorkspace({
      ...structuredClone(next),
      meta: mandateMeta(next.meta),
      postTelekommunikation: next.postTelekommunikation ?? "einzelnachweis",
    });
    setActiveId(next.entries[0]?.META.id);
    setDirty(!next.path);
    setFormDirty(false);
    setFilter({ stage: "all", type: "all", query: "" });
    setShowGrandTotal(false);
    setDialog(
      next.entries.some((entry) => entry.META["type-of-data"] === "001") ||
        !baseFeeProcedures(next.entries, next.caseType).length
        ? null
        : "missing-base-fee",
    );
  }
  async function save() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const snapshot = revision.current;
    try {
      const response = await desktop("saveWorkspace", { workspace: workspaceDocument(workspace) });
      if (response.canceled) return;
      if (response.recents) setSaved(response.recents);
      if (snapshot === revision.current) {
        setWorkspace((current) => ({ ...current, path: response.path }));
        setDirty(false);
      }
      setNotice(response.warning || "Abrechnung als Datei gespeichert.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function loadDocument(path) {
    try {
      const response = await desktop("openWorkspace", path ? { recentPath: path } : {});
      if (!response.canceled)
        open({ ...response.workspace, path: response.path }, response.reviews);
    } catch (error) {
      setNotice(error.message);
    }
  }
  function requestOpen(path) {
    if (dirty || formDirty) setDialog({ type: "confirm-open", path });
    else return loadDocument(path);
  }
  function commit(entry) {
    entry = baseFeeDraft(entry);
    if (entry.META["type-of-data"] === "001") validateForm(entry, workspace.entries);
    const edited = {
      ...entry,
      META: { ...entry.META, changed: [...(entry.META.changed || []), localMinute()] },
    };
    const entries = workspace.entries.some((e) => e.META.id === edited.META.id)
      ? workspace.entries.map((e) => (e.META.id === edited.META.id ? edited : e))
      : [...workspace.entries, edited];
    assertEntries(entries);
    changeWorkspace({ ...workspace, entries });
    setActiveId(edited.META.id);
    setFormDirty(false);
    setNotice("Änderungen an der Position übernommen.");
  }
  function remove(id) {
    const remaining = workspace.entries.filter((e) => e.META.id !== id);
    try {
      assertEntries(remaining);
    } catch (error) {
      setNotice(error.message);
      return;
    }
    changeWorkspace({
      ...workspace,
      entries: remaining,
      excludedIds: workspace.excludedIds.filter((value) => value !== id),
    });
    setActiveId(workspace.entries.find((e) => e.META.id !== id)?.META.id);
    setFormDirty(false);
    setDialog(null);
    setNotice("Position gelöscht.");
    if (workspace.entries.find((entry) => entry.META.id === id)?.META["type-of-data"] === "001")
      setDialog("missing-base-fee");
  }
  function setIncluded(ids, included) {
    const excluded = new Set(workspace.excludedIds);
    ids.forEach((id) => (included ? excluded.delete(id) : excluded.add(id)));
    changeWorkspace({ ...workspace, excludedIds: [...excluded] });
  }
  function editMetadata(meta, tax = workspace.tax) {
    const next = updateMandate(workspace, meta);
    next.tax = structuredClone(tax);
    workspaceDocument(next);
    next.entries = next.entries.map((entry) => ({
      ...entry,
      META: { ...entry.META, changed: [...(entry.META.changed || []), localMinute()] },
    }));
    changeWorkspace(next);
    setDialog(null);
  }
  return (
    <BillingContext.Provider
      value={{
        workspace,
        saved,
        setSaved,
        settings,
        settingsReady,
        settingsError,
        setSettings,
        systemInfo,
        dirty,
        busy,
        activeEntry,
        activeId,
        setActiveId,
        filter,
        setFilter,
        notice,
        setNotice,
        dialog,
        setDialog,
        showGrandTotal,
        setShowGrandTotal,
        graphView,
        result: calculation.result,
        calculationError: calculation.error,
        open,
        save,
        requestOpen,
        loadDocument,
        commit,
        remove,
        formDirty,
        setFormDirty,
        setIncluded,
        editMetadata,
        setPostTelekommunikation: (postTelekommunikation) =>
          changeWorkspace({ ...workspace, postTelekommunikation }),
        setTax: (tax) => changeWorkspace({ ...workspace, tax }),
      }}
    >
      {children}
    </BillingContext.Provider>
  );
}
