import { describe, expect, it } from "vitest";
import { hostOf, linkKind, normalizeUrl } from "./links";

describe("normalizeUrl", () => {
  it("keeps web links and adds https:// when it is missing", () => {
    expect(normalizeUrl("https://github.com/acme/web")).toBe("https://github.com/acme/web");
    expect(normalizeUrl("  figma.com/file/abc  ")).toBe("https://figma.com/file/abc");
    expect(normalizeUrl("http://staging.acme.dev")).toBe("http://staging.acme.dev");
    expect(normalizeUrl("localhost:3000/app")).toBe("https://localhost:3000/app");
  });

  it.each(["javascript:alert(1)", "mailto:a@b.co", "ftp://x.com/a", "data:text/html,hi", "file:///etc/passwd", "", "   ", "hello world", "nodots", "https://"])(
    "refuses %j",
    (v) => expect(normalizeUrl(v)).toBeNull()
  );
});

describe("hostOf", () => {
  it("drops www", () => {
    expect(hostOf("https://www.figma.com/file/x")).toBe("figma.com");
    expect(hostOf("nonsense")).toBe("nonsense");
  });
});

describe("linkKind", () => {
  it("recognises design, repo, staging and docs links", () => {
    expect(linkKind("https://www.figma.com/file/x")).toBe("design");
    expect(linkKind("https://github.com/acme/web")).toBe("repo");
    expect(linkKind("https://gitlab.com/acme/web")).toBe("repo");
    expect(linkKind("https://staging.acme.com")).toBe("staging");
    expect(linkKind("https://acme-git-feature.vercel.app")).toBe("staging");
    expect(linkKind("https://acme.notion.so/spec")).toBe("docs");
    expect(linkKind("https://example.com/x")).toBe("generic");
  });

  it("also reads the label", () => {
    expect(linkKind("https://example.com", "Staging link")).toBe("staging");
    expect(linkKind("https://example.com", "Design")).toBe("generic");
  });
});