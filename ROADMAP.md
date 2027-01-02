# Roadmap

The first priority is a buyer who can reproduce a calculation and follow a fee back to the original notice. The maintainer reviews changes against that goal. Paid placement and dealer lead collection are out of scope.

## First contributions

| Task | Difficulty | Acceptance check |
| --- | --- | --- |
| Check a fee notice for IL, WV, MI, LA, MO or PA | Data verification | Supply a current agency link, date, scope and exceptions. Leave unresolved values flagged. |
| Add a fictional offsetting fee example | Beginner | The total stays equal but the changed line still shows up. Test both columns. |
| Check worksheet keyboard access | Beginner | Document browser, viewport and focus sequence using synthetic amounts. |
| Add glossary examples | Documentation | Give a plain-language meaning, fictional line and buyer question. |
| Improve a tax estimate | Intermediate | Show the jurisdiction, taxable base, exemptions and rounding tests. |
| Test a local model adapter | Advanced | Supply reproducible instructions and a fixture with no credentials. |

Use the [contribution guide](CONTRIBUTING.md). Start with one item. Check existing work before opening a pull request.

## Next release

Prioritize dated fee notices, reproducible installations and accessibility fixes. Keep the calculator and worksheet independent of model providers. Review adoption after 90 days using the [maintenance guide](MAINTENANCE.md).
