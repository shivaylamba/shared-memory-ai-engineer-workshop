# Where ShopFlow's documentation lives

ShopFlow follows the team's **drift rule**: a document lives next to whatever it must change with.

| Kind of document | Changes when… | Lives in |
|---|---|---|
| Package READMEs (`src/*/README.md`) | the code in that package changes | this repository |
| Runbooks (`docs/runbooks/`) | operations change | this repository |
| Architecture overview, API contracts, architecture decision records, engineering standards | the architecture group decides; they apply to every ShopFlow service | the team knowledge base (OpenLore), under `/standards` |
| What engineers and agents learn while working (reviewed notes) | someone learns something worth keeping | the team knowledge base (OpenLore), under `/knowledge` |

Architecture and standards are shared by several repositories and read by people who never open
Git (product, design, support), so they are kept in one place instead of being copied into each
repository, where copies drift apart.
