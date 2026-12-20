// The repos that publish reports but aren't in the API catalogue, loaded from
// repos.json and described by repos.schema.json (checked by
// src/data/repos.schema.test.ts). A report link is only included once its URL has
// been checked to resolve (curl -o /dev/null -w '%{http_code}').

import type { RepoGroup } from "../lib/repoGroups";
import type { Reports } from "../lib/reportLinks";
import type { Badge } from "./apis";
import data from "./repos.json";

export interface OtherRepo {
  name: string;
  kind: string;
  repo: string;
  // What it is written in, no page shows it now.
  language?: string;
  // Its API reference, or its README where it has no code API.
  docs?: string;
  // The repo's component catalogue under /storybook/, if it publishes one.
  storybook?: string;
  // The project's own public site or demo, linked from its row.
  site?: string;
  reports: Reports;
  license: string;
  badges: Badge[];
  // The id of a group declared in repos.json, or nothing for a repo in none.
  group?: string;
}

export const otherRepos = data.repos as OtherRepo[];
export const repoGroups = data.groups as RepoGroup[];
