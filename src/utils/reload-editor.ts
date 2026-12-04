/** Refresh the route's built assets before reloading a failed editor import. */
export async function reloadEditor(button?: HTMLButtonElement, path = window.location.href): Promise<void> {
  if (button?.disabled) return;
  if (button) {
    button.disabled = true;
    button.textContent = "Reloading editor…";
  }
  const page = new URL(path, window.location.href);
  try {
    const signal = AbortSignal.timeout(5000);
    const documentResponse = await fetch(page, { cache: "reload", signal });
    if (documentResponse.ok) {
      const html = new DOMParser().parseFromString(await documentResponse.text(), "text/html");
      const assets = new Set<string>();
      for (const link of html.querySelectorAll('link[rel="modulepreload"], link[rel="stylesheet"], script[type="module"][src]')) {
        const path = link.getAttribute("href") ?? link.getAttribute("src");
        if (!path) continue;
        const url = new URL(path, page);
        if (url.origin === window.location.origin && url.pathname.startsWith("/assets/")) assets.add(url.href);
      }
      // Some WebKit versions carry a failed module response across a normal reload.
      await Promise.allSettled([...assets].map(async (asset) => {
        const response = await fetch(asset, { cache: "reload", signal });
        if (response.ok) await response.arrayBuffer();
      }));
    }
  } catch {
    // The navigation remains available when the cache refresh cannot finish.
  } finally {
    if (page.href === window.location.href) window.location.reload();
    else window.location.assign(page.href);
  }
}
