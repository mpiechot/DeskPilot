# Roadmap

## v1.0 - Productive MVP

Goal:
Make DeskPilot safe and useful as the user's real local browser-session system while development continues separately.

Status:
The Productive MVP browser-session workflow has passed a real user trial. The former real-use validation blocker is cleared: no blocker was reported for saving, organizing, restoring or using the current productive workflow. Touchscreen cursor/focus isolation remains a separate post-MVP hardware decision and is not implied by this result.

Expected features:
1. Hard separation between Productive and Development data profiles - done.
2. One-time automatic Productive cutover that copies existing prototype data without deleting the source - done.
3. Visible profile and cutover status in the app - done.
4. Tests and prototype runs must not touch productive data - initial guard done.
5. Session Board with saved tabs shown under each category - done.
6. App-only drag-and-drop moving of saved tabs between categories - done.
7. App-only drag-and-drop reordering of saved tabs within a category - done.
8. Mouse-first drag-and-drop for v1.0, with deeper touch polish after productive use is safe - done.
9. Category restore opens tabs in the user-defined order - done.
10. Evaluate whether per-tab open icons replace or complement `Open Selected` - done, compact per-tab open icons complement `Open Selected`.

Tracking issues:
- #11 Productive MVP: add isolated data profiles and visible profile status - done
- #12 Productive MVP: copy existing prototype data during productive cutover - done
- #13 Productive MVP: make tests and prototype tooling unable to touch productive data - done
- #14 Productive MVP: persist saved tab order and restore categories in that order - done
- #15 Productive MVP: show saved tabs under each category in the Session Board - done
- #16 Productive MVP: move saved tabs between categories with app drag and drop - done
- #17 Productive MVP: reorder saved tabs within a category with app drag and drop - done
- #18 Productive MVP: evaluate and implement per-tab open controls on the Session Board - done

## Post-MVP Architecture Research

Goal:
Prepare DeskPilot's transition from a browser-session control panel into a broader local PC helper without committing to an untested touchscreen or plugin architecture.

Status:
Shell and theme decisions are complete for implementation. Touch hardware remains a separate decision stream and is intentionally not part of the shell implementation tickets.

Grill results:
- [Pilot Shell And Themes](GRILL_SESSION_2026-07-22_PILOT_SHELL_AND_THEMES.md) - complete; the confirmed shell/theme decisions are the source for implementation
- [Touch Input Isolation](GRILL_SESSION_2026-07-23_TOUCH_INPUT_ISOLATION.md) - hardware-independent implementation scope ready; hardware validation split into a separate specification
- [Touch Hardware Validation](GRILL_SESSION_2026-07-23_TOUCH_HARDWARE_VALIDATION.md) - deferred until representative Windows touch hardware is available
- Research tickets [#28](https://github.com/mpiechot/DeskPilot/issues/28) and [#29](https://github.com/mpiechot/DeskPilot/issues/29) remain decision context, not implementation scope

Shell implementation tickets:
- #31 introduce the DeskPilot Shell and preserve the BrowserPilot workflow - done; navigation hierarchy and BrowserPilot visual identity refined
- #32 add DesktopPilot and EnvironmentPilot empty states - done; both destinations are reachable with responsive development placeholders
- #33 move Display and Safety controls into shell-level Settings - done; BrowserPilot keeps only browser-session controls and Settings owns Display, Safety and Theme selection
- #34 introduce the declarative Default Theme foundation - done; the current appearance is a complete semantic fallback with sparse overlay and optional-effect disabling rules

Theme decision tickets:
- #41 define the Gladiator/Roman visual Theme - decision complete; two implementation slices remain for the declarative Theme contract and the sparse Roman overlay

BrowserPilot UI decision tickets:
- #46 critically review BrowserPilot information density, compact Category representations and a possible Details view - decision complete

BrowserPilot UI implementation tickets derived from #46:
- #48 implement the compact responsive BrowserPilot overview grid - done
- #49 add BrowserPilot Category Creation and Details Views - done
- #50 move Saved Tab management into Category Details - done
- #51 add the BrowserPilot Settings View - done
- #52 apply Touch Mode presentation across BrowserPilot views - ready for agent; blocked by #48 through #51

Cross-Pilot visual decision tickets:
- #47 define the DeskPilot icon system, expanded built-in vocabulary and custom user icons - ready for Grill

Product naming decision:
- The full product-name research is documented in [NAMING_RESEARCH.md](NAMING_RESEARCH.md).
- Key result: the current name DeskPilot is blocked by multiple existing products, including a direct functional competitor (Techlosoft "DeskPilot"), the Austrian Deskpilot GmbH, an npm package "deskpilot" and several GitHub products; the "-Pilot" sub-brand family is equally saturated.
- Recommended candidate: the coined name "Tabtory" (zero product usage, free domains on all checked TLDs including .de, free npm and GitHub names as of 2026-10-06).
- Status: user decision pending. Until the decision is made, no new public artifacts (release assets, store entries, landing pages) should be published under the name DeskPilot.
- After a decision: formal trademark search (DPMA/EUIPO/USPTO, classes 9/42), store checks, domain securing, then a separate rename work package including the Pilot sub-brand family.

Recommended next implementation step:
- Continue with #52 Touch Mode presentation after the #48–#51 BrowserPilot UI branch passes its Working PR quality gate.

## v0.1 - Control Panel Skeleton

Goal:
Create a Windows desktop control-panel application.

Status:
In progress. The initial Electron + React + TypeScript shell and wide touch-panel category UI exist.

Expected features:
- Electron + React + TypeScript application - done
- small control-panel window
- wide low control-panel window - initial pass done
- large touch-friendly buttons - initial pass done
- tray icon - initial embedded icon done
- close-to-tray behavior - initial pass done
- usage/start documentation - done
- persistent window position - done
- basic categories displayed - done

## v0.2 - Local Session Storage

Goal:
Store browser-session data locally.

Status:
In progress. Default categories now load from local SQLite storage.

Expected features:
- SQLite storage - initial pass done
- categories - create/read/update/soft-delete done, with a visible selected-category management surface
- category navigation - horizontal drag-to-scroll done for compact windows
- category icons - persisted monochrome built-in icon picker done, with folder fallback for existing data
- category recovery - initial pass done
- saved URLs - extension capture/open/list/soft-delete done; desktop manual Save URL removed
- URL recovery - initial pass done
- create/edit/delete categories - initial pass done with soft-delete
- open category URLs in browser - initial pass done
- open saved category as a new browser window instead of reusing an existing browser window - initial pass done with Chrome/Edge launcher
- name restored Chrome/Edge windows after their DeskPilot Category - done with Chromium's `--window-name` launch argument

Recent tracking issues:
- #21 horizontal category drag navigation - done
- #22 visible category rename and safe removal - done
- #23 persisted monochrome category icon picker - done

## v0.3 - Browser Extension

Goal:
Read the current browser window and save it into DeskPilot.

Status:
Started. A local bridge and unpacked extension prototype exist, including current-tab saving, append/replace window capture behavior and duplicate-safe save flows.

Expected features:
- Chrome/Edge-compatible extension - prototype done
- read tabs from current browser window - prototype done
- send tab list to DeskPilot - prototype done
- save current window into selected category - prototype done
- one-click save current tab into the currently selected DeskPilot category - done
- optionally close saved browser window - prototype done with popup checkbox
- choose append or replace when capturing - initial pass done with replace using soft-delete
- visible bridge status in the app - initial pass done
- extension error handling - initial pass done
- guided extension install/status view - initial pass done

## v0.4 - Safe Restore And Backup

Goal:
Make session restore reliable.

Status:
Started. The app can create, restore, export and import SQLite backup snapshots from Safety mode, including safe restore of the latest automatic rolling backup.

Expected features:
- backups - initial manual snapshot and pre-restore/pre-import safety backup pass done
- automatic rolling backup restore - done with validation and a pre-restore safety snapshot
- export/import - initial local file-dialog pass done
- restore history - manual snapshot list started
- no silent data loss
- recovery after app crash - automatic rolling recovery plus read-only double-failure export workflow done

## v0.5 - Cleanup Workflow

Goal:
Prevent categories from becoming huge tab graveyards.

Status:
Started. Manual per-category archiving and return are available in Category Details, with confirmed BrowserPilot-wide cleanup for all Archived Tabs.

Expected features:
- sleep lists per category
- manual archive - initial per-category archive and restore flow done
- stale-tab detection
- review reminders
- deletion only after warning

## v0.6 - Touch Display Polish

Goal:
Make DeskPilot pleasant on a small touch display.

Status:
Started. Standard/Touch layout, persisted monitor selection, launch-on-selected-display, optional kiosk-like fullscreen and horizontal category drag navigation are implemented.

Expected features:
- touch-sized buttons
- configurable layout - Standard and Touch modes done
- monitor selection - done
- launch on selected display - done with safe work-area placement
- kiosk-like mode if useful - optional persisted mode done

## v0.7 - Prototype Packaging

Goal:
Make DeskPilot easy to launch for local trial use.

Status:
Started. Separate generated folders provide a guarded Development prototype launcher and an explicitly named Productive double-click launcher. The current unsigned Productive installer is version 1.1.0.

Expected features:
- local prototype folder - initial pass done
- double-click launcher - initial pass done
- explicit Productive no-console launcher - done
- signed installer - signing workflow ready; certificate still required for a real signature
- standalone runtime bundle - Productive package now includes Electron runtime
- unsigned NSIS test installer - done
- installed-app startup update check - done with one stable GitHub Release request and an explicit installer-page button
- recurring/background update polling - intentionally not implemented
- automatic update download/restart - intentionally not implemented while installers remain unsigned

Recent tracking issue:
- #24 one-time installed-app startup update check and explicit update action - done

Current installer artifact:
- `dist-installer/DeskPilot-Setup-1.1.0.exe`
- unsigned by design until a code-signing certificate is supplied
- publishing a matching GitHub Release remains a separate explicit operation


## DesktopPilot — initial dashboard

Three simultaneously visible regions: shortcuts/keypad (future), Services (initial booking synchronization and rule-based scheduling), and a reserved empty region. Next: validate the touch geometry and OAuth flow, then add hardware-independent shortcut mapping. Group bookings, cancellations and an interactive OAuth setup flow remain follow-up work.
