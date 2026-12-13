import rawDemo from "./publicDemoData.json";
import { importPersonalData, parsePersonalData, readPersonalData, readWorkspace, WORKSPACE_KEY, type CardVersion } from "./personalData";

/** Explicitly approved public assignment figures, not bank-connected records. */
export const publicDemo = parsePersonalData(rawDemo);

export function bootstrapPublicDemo(): CardVersion {
  const workspace = readWorkspace();
  if (workspace) return workspace;
  const existing = readPersonalData();
  const current = existing?.versions.find(version => version.month === existing.currentMonth);
  if (current) {
    try { localStorage.setItem(WORKSPACE_KEY, JSON.stringify(current)); } catch { /* Still display saved data if storage is full. */ }
    return current;
  }
  try { return importPersonalData(publicDemo).current; }
  catch { return structuredClone(publicDemo.versions.find(version => version.month === publicDemo.currentMonth)!); }
}
