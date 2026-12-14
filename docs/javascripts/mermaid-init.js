document.addEventListener("DOMContentLoaded", async () => {
  if (typeof mermaid === "undefined") {
    return;
  }

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "neutral"
  });

  const blocks = [...document.querySelectorAll("pre.mermaid")].map((element, index) => {
    const code = element.querySelector("code");
    const source = code ? code.textContent : element.textContent;
    const container = document.createElement("div");
    container.className = "mermaid-output";
    element.replaceWith(container);
    return { index, source, container };
  });

  for (const { index, source, container } of blocks) {
    try {
      const { svg } = await mermaid.render(`product-specs-diagram-${index}`, source);
      container.innerHTML = svg;
    } catch (error) {
      console.error(`Unable to render Mermaid diagram ${index}:`, error);
      container.textContent = source;
    }
  }
});
