import AdminToast from "./AdminToast";

const savedMessages: Record<string, string> = {
  added: "Product added successfully.",
  updated: "Product updated successfully.",
  removed: "Image removed successfully.",
  "slide-added": "Image added successfully.",
  "slide-updated": "Image updated successfully.",
  "trend-on": "Added to Trending.",
  "trend-off": "Removed from Trending.",
};

// The popups shown after saving or deleting, read from ?saved= ?deleted= ?error= in the address.
export default function ActionToasts({ saved, deleted, error }: { saved?: string; deleted?: string; error?: string }) {
  // New on every request, so each action shows a fresh popup even if the message is the same as last time.
  const renderId = crypto.randomUUID();
  return (
    <>
      {error && <AdminToast key={`e${renderId}`} tone="error" message={error} />}
      {saved && <AdminToast key={`s${renderId}`} message={savedMessages[saved] ?? "Saved successfully."} />}
      {deleted && <AdminToast key={`d${renderId}`} message="Deleted successfully." />}
    </>
  );
}
