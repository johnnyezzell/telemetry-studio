# UI Library Decision

Status: Accepted for initial implementation  
Date: 2026-05-27  
Decision: Use PrimeNG Community as the primary Angular UI library.

## Recommendation

Use PrimeNG for the Angular application, with PrimeIcons and PrimeNG's theme system. Use PrimeNG Chart / Chart.js for the MVP chart layer, and add a more specialized visualization library later only if the session timeline or graphing needs outgrow standard charts.

This is the right fit because Telemetry Studio is an analytics tool: tables, filters, date ranges, tags, tabs, side panels, drawers, dialogs, charts, skeletons, tooltips, and dense forms matter more than a bespoke visual system.

## Why PrimeNG

- It has a broad enterprise component surface, especially for data-heavy applications.
- Its DataTable gives us a strong starting point for session/event grids, pagination, sorting, filtering, frozen columns, row expansion, and virtual scrolling.
- It includes chart integration, which keeps the MVP cohesive before we reach for lower-level chart libraries.
- It has theming and design-token support, so we can create a distinct product interface without hand-writing a full component system.
- The community package is open source under the MIT license, which fits an example GitHub project.

## Alternatives Considered

| Library                    | Strengths                                                                                                              | Concern for Telemetry Studio                                                                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular Material           | Official Angular-team library, excellent CDK foundation, strong accessibility posture, stable APIs.                    | Great baseline, but dashboard tables/charts/filter-heavy screens would need more custom assembly and separate charting. It can also read visually generic unless heavily themed. |
| PrimeNG                    | Rich data components, broad dashboard surface, charts, icons, themes, good fit for enterprise CRUD and analytics apps. | Larger dependency surface. We should keep usage disciplined and avoid deep CSS overrides.                                                                                        |
| NG-ZORRO                   | Mature Ant Design implementation with strong enterprise patterns.                                                      | Ant Design visual language may feel less ownable for a branded analytics project.                                                                                                |
| Taiga UI                   | Modern Angular-native library with tasteful components.                                                                | Good candidate, but PrimeNG's data table and dashboard component coverage are a better MVP fit.                                                                                  |
| Custom CSS / headless only | Maximum control and lowest visual lock-in.                                                                             | Too much time spent rebuilding solved UI mechanics; less useful as a full-stack portfolio example.                                                                               |

## Guardrails

- Do not mix Angular Material components into the app shell. If Angular CDK utilities are needed, use the CDK directly.
- Keep product styling in a small theme layer: colors, density, spacing, typography, and status semantics.
- Avoid targeting internal PrimeNG CSS class names unless there is no public theming or template API.
- Prefer PrimeNG components for controls and data surfaces; use plain CSS Grid/Flexbox for page layout where simpler.
- Keep reusable app components semantic: `SessionTable`, `MetricCard`, `EventTimeline`, `PlayerSummary`, not `PrimeTableWrapper`.
- Keep accessibility checks in the workflow; a UI library helps, but it does not make the product accessible by itself.

## Initial Packages

Choose the current compatible PrimeNG major when the Angular app is scaffolded. For PrimeNG 20/21 style setup, expect:

```bash
npm install primeng @primeuix/themes primeicons chart.js
```

Initial component families:

- `Button`, `IconField`, `InputText`, `Select`, `MultiSelect`, `DatePicker`, `ToggleButton`
- `Table`, `Paginator`, `Tag`, `ProgressBar`, `Skeleton`
- `Tabs`, `Drawer`, `Dialog`, `Popover`, `Tooltip`, `Toast`
- `Card` only for repeated metric or item surfaces, not for entire page sections
- `Chart` for overview and comparison charts

## Visual Direction

Telemetry Studio should feel calm, technical, and information-dense. Use restrained accents and status colors rather than a game-like interface.

Recommended tone:

- dark-capable but not darkness-only
- compact dashboard density
- clear build/platform/status tags
- timeline colors that distinguish lifecycle, area, combat, performance, death, and error events
- readable tables first, atmosphere second

The product should look like a tool a solo developer can live in for hours.

## Reference Links

- PrimeNG: https://primeng.org/
- PrimeNG installation: https://primeng.org/installation
- PrimeNG icons: https://primeng.org/icons
- PrimeNG GitHub and license: https://github.com/primefaces/primeng
- Angular Material: https://material.angular.dev/
