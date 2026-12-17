// The five fixed columns on a repo row (CI, coverage, Lighthouse, Docs, Reports).
// RepoRow and the card's column header both use this, so they can't drift apart.
// It is a whole class name so Tailwind finds it when it scans the source.
export const COLUMNS = "@3xl:grid-cols-[6.5rem_8rem_6rem_5.5rem_6.5rem]";
