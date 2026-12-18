import type { PageLinks } from "../shared/links";
import type { Media } from "../shared/media";
import { SERVICE_BADGES, supportsMedia } from "../shared/services";
import styles from "./style.css?inline";

export const PANEL_ID = "linkarr-panel";

export function renderPanel(
  doc: Document,
  settings: PageLinks,
  media: Media | null,
  resolve: (instanceId: string, media: Media) => Promise<string | null>,
  title: HTMLElement | null,
): HTMLElement | null {
  doc.getElementById(PANEL_ID)?.remove();
  if (!settings.enabled || !media || !title) return null;
  const instances = settings.instances.filter(
    (instance) => instance.enabled && supportsMedia(instance.service, media.kind),
  );
  if (!instances.length && !settings.tvcharts) return null;
  const mediaTitle = media.title;
  const host = doc.createElement("span");
  host.id = PANEL_ID;
  const shadow = host.attachShadow({ mode: "open" });
  const style = doc.createElement("style");
  style.textContent = styles;
  shadow.append(style);
  const actions = doc.createElement("span");
  actions.className = "actions";
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", "Title links");

  function appendLink(
    name: string,
    href: string,
    service: string,
    badge: string,
    iconData?: string,
  ) {
    const button = doc.createElement("a");
    button.href = href;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.title = `Open ${mediaTitle} in ${name}`;
    button.setAttribute("aria-label", name);
    const icon = doc.createElement("span");
    icon.className = `icon ${service}`;
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = badge;
    if (iconData) {
      const image = doc.createElement("img");
      image.src = iconData;
      image.alt = "";
      image.addEventListener("error", () => image.remove());
      icon.append(image);
    }
    button.append(icon);
    actions.append(button);
    return button;
  }

  const checks: (() => void)[] = [];
  for (const instance of instances) {
    const button = appendLink(
      instance.name,
      instance.href,
      instance.service,
      SERVICE_BADGES[instance.service],
      instance.iconData,
    );
    if (instance.checkLibrary) {
      checks.push(() => {
        void resolve(instance.id, media)
          .then((href) => {
            if (href && host.isConnected && button.isConnected) button.href = href;
          })
          .catch(() => null);
      });
    }
  }
  if (settings.tvcharts) appendLink("TVCharts", settings.tvcharts, "tvcharts", "TC");
  shadow.append(actions);
  title.prepend(host);
  for (const check of checks) check();
  return host;
}
