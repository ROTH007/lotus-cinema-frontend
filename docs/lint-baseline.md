# Lint baseline (recorded 2026-12-23)

`npm run lint` is the CI gate. Before Phase 3E.1 it reported **5 errors and 7 warnings** on a clean checkout. They are not hidden and they are not fixed yet; the gate only stops **new** ones.

| Kind | How it is held | Where the record is |
|---|---|---|
| 5 errors | ESLint bulk suppressions: file, rule and count | `eslint-suppressions.json` |
| 7 warnings | `--max-warnings 7` in the `lint` script | this page |

A new error, a second error of the same rule in a file that already has one, or an eighth warning fails CI. Fixing one of the existing problems also fails CI until you run `npx eslint . --prune-suppressions` (errors) and lower the `--max-warnings` number (warnings), so the baseline can only shrink.

## The 5 errors
| File | Rule | What it is |
|---|---|---|
| `src/assets/Page/Homes.jsx:3` | `no-unused-vars` | `motion` imported and never used |
| `src/assets/Page/contact.jsx` | `react-hooks/rules-of-hooks` | a hook called conditionally |
| `src/context/AuthContext.jsx` | `react-refresh/only-export-components` | a context file also exports a hook |
| `src/context/LanguageContext.jsx` | `react-refresh/only-export-components` | same |
| `src/context/ThemeContext.jsx` | `react-refresh/only-export-components` | same |

## The 7 warnings (`react-hooks/exhaustive-deps`)
`Detailpage/Buynow.jsx:13`, `Detailpage/MovieDetail.jsx:52`, `Page/Manager.jsx:66`, `Page/Manager.jsx:661`, `Page/MyBookings.jsx:23`, `Page/NowShowing.jsx:80`, `context/LanguageContext.jsx:43`.

## Suggested clean-up (not done, needs a decision)
The `Homes.jsx` import and the three context files are one-line changes; the `contact.jsx` hook order and the seven dependency arrays change behaviour and need a look at each screen.
