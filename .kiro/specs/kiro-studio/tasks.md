# Implementation Plan

Status note: this spec documents Kiro Studio as built. Checked items exist in the code and pass the build and lint. Kiro Studio has not yet been opened and exercised in a browser, so its layout and wizard flow are unverified and are listed as open tasks.

- [x] 1. Application shell
  - [x] 1.1 Splash screen, menu bar, toolbar, status bar
  - [x] 1.2 Project Explorer tree with `[+]` boxes and a sample workspace
  - [x] 1.3 Tabbed editor and Output window
  - _Requirements: 1.1 to 1.5_

- [x] 2. New Spec Wizard
  - [x] 2.1 Three steps with Back, Next, Cancel and Finish
  - [x] 2.2 Name suggestion and save location
  - _Requirements: 2.1 to 2.4_

- [x] 3. Generation
  - [x] 3.1 `generateText` helper in `src/lib/gemini.ts`
  - [x] 3.2 Prompts for requirements, design and tasks, each fed the earlier documents
  - [x] 3.3 Placeholder files, progress bar and Output log
  - [x] 3.4 Failure handling for empty and partial results, and cancel
  - _Requirements: 3.1 to 3.6_

- [x] 4. Saving
  - [x] 4.1 Write to `My Documents\Kiro Projects\<name>` and update existing files
  - [x] 4.2 Save, Save All and Ctrl+S
  - _Requirements: 4.1 to 4.3_

- [x] 5. Task checklist view
  - [x] 5.1 Parse and toggle `- [ ]` lines
  - _Requirements: 5.1, 5.2_

- [x] 6. 2001 styling: XP dialogs, push buttons, green progress blocks, About box
  - _Requirements: 6.1 to 6.4_

- [ ] 7. Verify in a browser
  - [ ] 7.1 Open the program and check layout, splash and tab behaviour
  - [ ] 7.2 Run the wizard with a live key and confirm all three documents and the saved files
  - [ ] 7.3 Fix anything found, including spacing that depends on Tailwind padding classes (see the desktop shell spec, task 7)

- [ ] 8. Automated checks
  - [ ] 8.1 Wizard flow with a fake `generateText`
  - [ ] 8.2 `TaskChecklist` toggling and `saveToDisk` name handling

- [ ] 9. Let the user create new steering and hook files (the tree shows only the sample ones; existing ones can be edited and saved)

- [ ] 10. Report a failed save at the end of the wizard instead of only logging an empty path
