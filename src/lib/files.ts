import { backupSource, type BackupRecords } from "./model";
import type { LedgerState } from "../types";
export function downloadFile(
  content: string | Blob,
  name: string,
  type?: string,
) {
  const url = URL.createObjectURL(
    typeof content === "string" ? new Blob([content], { type }) : content,
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function saveBackup(
  state: LedgerState,
  visible: BackupRecords,
) {
  const content = backupSource(state, visible);
  const browser = window as unknown as {
    showSaveFilePicker?: (options: unknown) => Promise<{
      createWritable: () => Promise<{
        write: (text: string) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  };
  if (browser.showSaveFilePicker)
    try {
      const file = await browser.showSaveFilePicker({
        suggestedName: "savedata.js",
        types: [
          {
            description: "Moneywise backup",
            accept: { "text/javascript": [".js"] },
          },
        ],
      });
      const output = await file.createWritable();
      await output.write(content);
      await output.close();
      return true;
    } catch (error) {
      if ((error as Error).name === "AbortError") return false;
    }
  downloadFile(content, "savedata.js", "text/javascript;charset=utf-8");
  return true;
}
