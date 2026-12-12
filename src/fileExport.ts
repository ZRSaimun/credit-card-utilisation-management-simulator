import { Capacitor } from "@capacitor/core";

/** Use Files/share sheet on iOS; retain normal downloads on the website. */
export async function exportFile(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"), import("@capacitor/share"),
    ]);
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const file = await Filesystem.writeFile({ path: `exports/${safeName}`, data: base64, directory: Directory.Cache, recursive: true });
    await Share.share({ title: filename, files: [file.uri] });
    return;
  }
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function offerExport(content: BlobPart, filename: string, type: string) {
  void exportFile(content, filename, type).catch(error => {
    if (!/cancel/i.test(String(error))) window.alert("Export could not be shared. Please try again.");
  });
}
