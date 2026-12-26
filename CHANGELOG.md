# Changelog

## [0.3.4]

### Changed

- A single dim ellipsis (`…`) now separates non-adjacent diff hunks.

## [0.3.3]

### Changed

- Updated `diff` to 10.0.1.
- Updated development dependencies.

## [0.3.2]

### Fixed

- With `@k03mad/pi-ui-clean-copy` 0.4.2 or later, copying a wrapped diff line now preserves spaces between words without adding line breaks.

## [0.3.1]

### Fixed

- Edit cards now display paths like `read`, shortening the home directory to `~` without dropping the working directory from absolute paths.

## [0.3.0]

### Changed

- **Breaking:** This extension now only changes how edit diffs look. To keep copying code without line numbers, change markers or shared indentation, install or update `@k03mad/pi-ui-clean-copy` to 0.4.0 or later.

## [0.2.0]

### Added

- In fullscreen mode, select and copy code from edit diffs without line numbers, change markers or separators. Copying removes shared indentation while preserving nested indentation and blank lines.

## [0.1.13]

### Fixed

- Edit cards now show which side of a diff lacks a final newline.
- Very long lines keep their line diff without slowing down word highlighting on subsequent lines.

## [0.1.12]

### Fixed

- Edit card links now open the correct file for paths starting with `@`, such as `@types/global.d.ts`, in Pi 1.11.0.

## [0.1.11]

### Fixed

- Word highlights stay within paired lines instead of matching fragments across line breaks. Nearby changes are easier to read, and edits to property names and numeric lists highlight smaller ranges.

### Changed

- The README and Pi package gallery show the same edit before and after enabling the extension, side by side.

## [0.1.10]

### Changed

- Updated the README menu and package link. Both Before and After screenshots are now visible without expanding a section.

## [0.1.9]

### Changed

- Word highlighting now shares a 50 ms budget across the entire patch. Large edits still show every changed line when the budget runs out.
- Edit cards now read the file name from Pi’s `path` argument only.

## [0.1.8]

### Changed

- Updated development dependencies.

## [0.1.7]

### Fixed

- File paths in edit headers are clickable again in terminals that support hyperlinks.

## [0.1.6]

### Changed

- The README menu now links to npm packages on npm and repositories on GitHub.

## [0.1.5]

### Changed

- The README and Pi package gallery now share the same SVG screenshot.

## [0.1.4]

### Fixed

- Clipped paths and error messages no longer leave a gap in the background at the right edge of the card.

## [0.1.3]

### Changed

- Removed redundant clipping and padding when rendering diff lines.
- Simplified line numbering and control character filtering.

## [0.1.2]

### Changed

- Updated `diff` to 9.0.0 and refreshed development dependencies.

## [0.1.1]

### Added

- Pi can now show release notes under **Extension Updates** after future updates.

## [0.1.0]

- Initial release.
