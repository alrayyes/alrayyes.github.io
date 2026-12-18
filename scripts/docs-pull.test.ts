import { expect, test } from "bun:test";
import { pullDocs as pull, type Source, staleDirs } from "./docs-pull";

// The pull result, which is null only when every lookup failed.
const pullDocs = async (args: Parameters<typeof pull>[0]) => {
  const out = await pull(args);
  if (!out) throw new Error("every lookup failed");
  return out;
};

const entry = (name: string) => ({
  name,
  repo: `https://github.com/alrayyes/${name}`,
  description: `${name} does things.`,
});

function source(files: Record<string, Record<string, string>>, isPrivate: string[] = []): Source {
  return {
    isPrivate: async (repo) => isPrivate.includes(repo.split("/").pop() ?? ""),
    list: async (repo) => Object.keys(files[repo.split("/").pop() ?? ""] ?? {}),
    read: async (repo, path) => {
      const text = files[repo.split("/").pop() ?? ""]?.[path];
      if (text === undefined) throw new Error("404");
      return text;
    },
  };
}

test("a README becomes the Overview and each docs file a page", async () => {
  const out = await pullDocs({
    entries: [entry("alpha")],
    source: source({
      alpha: {
        "README.md": "# alpha\n\nHello.\n",
        "docs/b.md": "# B page\n\nSee [a](a.md).\n",
        "docs/a.md": "# A page\n",
      },
    }),
  });
  expect(out.files["src/content/docs/docs/alpha/index.md"]).toContain('title: "Overview"');
  expect(out.files["src/content/docs/docs/alpha/index.md"]).toContain("Hello.");
  expect(out.files["src/content/docs/docs/alpha/b.md"]).toContain("[a](/docs/alpha/a/)");
  expect(out.index.alpha).toEqual({
    description: "alpha does things.",
    pages: [
      { slug: "", title: "Overview" },
      { slug: "a", title: "A page" },
      { slug: "b", title: "B page" },
    ],
  });
});

test("a private repo is skipped", async () => {
  const out = await pullDocs({
    entries: [entry("secret")],
    source: source({ secret: { "README.md": "# s\n" } }, ["secret"]),
  });
  expect(out.index.secret).toBeUndefined();
});

test("a repo with no README has no docs", async () => {
  const out = await pullDocs({ entries: [entry("bare")], source: source({ bare: {} }) });
  expect(out.index.bare).toBeUndefined();
});

test("a lookup that throws keeps the repo's previous pages", async () => {
  const previous = { flaky: { description: "old", pages: [{ slug: "", title: "Overview" }] } };
  const out = await pullDocs({
    entries: [entry("flaky"), entry("fine")],
    previous,
    source: {
      ...source({ fine: { "README.md": "# f\n\nText.\n" } }),
      list: async (repo) => {
        if (repo.endsWith("flaky")) throw new Error("boom");
        return ["README.md"];
      },
    },
  });
  expect(out.index.flaky).toEqual(previous.flaky);
  expect(out.files["src/content/docs/docs/flaky/index.md"]).toBeUndefined();
  expect(out.index.fine?.pages).toHaveLength(1);
});

test("when every lookup fails nothing is returned", async () => {
  const out = await pull({
    entries: [entry("a"), entry("b")],
    source: {
      isPrivate: async () => false,
      list: async () => {
        throw new Error("down");
      },
      read: async () => "",
    },
  });
  expect(out).toBeNull();
});

test("only .md files directly under docs/ are pages", async () => {
  const out = await pullDocs({
    entries: [entry("x")],
    source: source({
      x: {
        "README.md": "# x\n\nT.\n",
        "docs/one.md": "# One\n",
        "docs/img/a.png": "",
        "docs/sub/two.md": "# Two\n",
      },
    }),
  });
  expect(out.index.x?.pages.map((p) => p.slug)).toEqual(["", "one"]);
});

test("an API reference is linked from the Overview", async () => {
  const out = await pullDocs({
    entries: [{ ...entry("api"), docs: "https://apis.ryankes.eu/api/docs/api/" }],
    source: source({ api: { "README.md": "# api\n\nText.\n" } }),
  });
  expect(out?.files["src/content/docs/docs/api/index.md"]).toContain(
    "[API reference](https://apis.ryankes.eu/api/docs/api/)",
  );
});

test("a docs/index.md keeps the README as the Overview and is its own page", async () => {
  const out = await pullDocs({
    entries: [entry("a")],
    source: source({ a: { "README.md": "# a\n\nOverview text.\n", "docs/index.md": "# Guide\n" } }),
  });
  expect(out.files["src/content/docs/docs/a/index.md"]).toContain("Overview text.");
  expect(out.files["src/content/docs/docs/a/docs-index.md"]).toContain('title: "Guide"');
  expect(out.index.a?.pages).toEqual([
    { slug: "", title: "Overview" },
    { slug: "docs-index", title: "Guide" },
  ]);
});

test("a failed lookup is logged with its repo", async () => {
  const messages: string[] = [];
  await pull({
    entries: [entry("a"), entry("b")],
    source: {
      isPrivate: async () => false,
      list: async (repo) => {
        if (repo.endsWith("/a")) throw new Error("403");
        return ["README.md"];
      },
      read: async () => "# b\n",
    },
    log: (message) => messages.push(message),
  });
  expect(messages).toEqual(["a: 403"]);
});

test("stale docs folders are the ones neither refreshed nor kept", () => {
  const pulled = { index: { a: [], b: [] }, files: { "content/a/index.md": "" } };
  // a was refreshed and is rewritten, b's lookup failed and stays, c is gone.
  expect(staleDirs(["a", "b", "c"], pulled, "content")).toEqual(["a", "c"]);
});
