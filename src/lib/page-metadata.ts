export function createPageHead(title: string, description: string) {
  const pageTitle = `${title} | SmartFacility`;
  const shareImage = "/smrtfclty.png";

  return {
    meta: [
      { title: pageTitle },
      { name: "description", content: description },
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: shareImage },
      { property: "og:image:alt", content: "SmartFacility" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: pageTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: shareImage },
    ],
  };
}