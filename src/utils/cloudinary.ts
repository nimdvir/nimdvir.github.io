export const cloudinaryBase = "https://res.cloudinary.com/dkndq6lyz/image/upload/";

// A manual crop selects part of the original photo before the display resize.
// Keep that crop, the version and the public ID unchanged for every rendition.
function parts(src: string) {
  if (!src.startsWith(cloudinaryBase)) return;
  const path = src.slice(cloudinaryBase.length);
  const match = path.match(/^((?:c_crop,[^/]+\/)*)(?:((?:f_|q_|w_|c_)[^/]+)\/)?(.+)$/);
  if (!match) return;
  return { base: cloudinaryBase + match[1], transform: match[2] ?? "", id: match[3] };
}

export function getOgImageUrl(publicIdOrUrl: string): string {
  const url = /^(?:[a-z]+:|\.?\.?\/)/i.test(publicIdOrUrl)
    ? publicIdOrUrl
    : cloudinaryBase + publicIdOrUrl;
  const image = parts(url);
  if (!image) return url;
  return image.base + "c_fill,w_1200,h_630,g_auto,f_auto,q_auto/" + image.id;
}

export function imageSrcset(src: string, widths = [400, 800, 1200]) {
  const image = parts(src);
  if (!image || /\.svg($|[?#])/i.test(src)) return;
  const { base, transform, id } = image;
  const w = Number(transform.match(/\bw_(\d+)/)?.[1]);
  const h = Number(transform.match(/\bh_(\d+)/)?.[1]);

  return widths.map((width) => {
    // Keep custom face gravity, zoom, padding and fill aspect ratios on cards.
    const resize = w && h && /\bc_(?:fill|pad)\b/.test(transform)
      ? transform.replace(/\bw_\d+/, `w_${width}`).replace(/\bh_\d+/, `h_${Math.round(width * h / w)}`)
      : `f_auto,q_auto,w_${width},c_limit`;
    return `${base}${resize}/${id} ${width}w`;
  }).join(", ");
}
