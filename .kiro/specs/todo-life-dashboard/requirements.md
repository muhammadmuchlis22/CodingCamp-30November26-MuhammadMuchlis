# Requirements Document

## Introduction

The To-Do List Life Dashboard is a personal dashboard web application built with HTML, CSS, and Vanilla JavaScript. It runs entirely client-side in a modern browser and stores all data in the browser's Local Storage API. The dashboard shows a time-based greeting, a 25-minute focus timer, a to-do list with full CRUD support, and quick links to favorite websites. This is a Mini Course RevoU Software Engineering project to be published via GitHub Pages.

Selected challenges (3 of 5, chosen as defaults pending user confirmation): Light/Dark mode, Custom name in greeting, Prevent duplicate tasks.

## Glossary

- **Dashboard**: The single-page web application composed of the Greeting, Focus Timer, To-Do List, and Quick Links sections.
- **Greeting**: The dashboard header area displaying the current time, date, and a time-of-day greeting message.
- **Focus Timer**: A countdown timer that starts at 25 minutes and supports start, stop, and reset actions.
- **Task**: A to-do item consisting of a text label and a done/undone status.
- **Quick Link**: A user-saved website address rendered as a button that opens the target site.
- **Local Storage**: The browser Web Storage API used to persist Tasks, Quick Links, the user name, and the theme setting on the client only.
- **Theme**: The visual appearance mode of the Dashboard, either Light mode or Dark mode.

## Requirements

### Requirement 1: Time and Greeting Display

**User Story:** As a user, I want to see the current time, date, and a greeting, so that the dashboard feels personal and current.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting SHALL display the current local time including seconds (HH:MM:SS), updating at least once every second.
2. WHEN the Dashboard loads, THE Greeting SHALL display the current date in the user's locale format.
3. WHEN the local time is between 05:00 and 11:59, THE Greeting SHALL display "Good morning".
4. WHEN the local time is between 12:00 and 17:59, THE Greeting SHALL display "Good afternoon".
5. WHEN the local time is between 18:00 and 04:59, THE Greeting SHALL display "Good evening".

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute focus timer with start, stop, and reset controls, so that I can run focused work sessions.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Focus Timer SHALL initialize its display to 25:00 (25 minutes).
2. WHEN the user activates the start control, THE Focus Timer SHALL begin counting down from the displayed remaining time in one-second decrements.
3. WHEN the user activates the stop control, THE Focus Timer SHALL pause and retain the remaining time.
4. WHEN the user activates the reset control, THE Focus Timer SHALL stop counting and restore the display to 25:00.
5. WHEN the countdown reaches 00:00, THE Focus Timer SHALL stop automatically and remain at 00:00.

### Requirement 3: To-Do List Management

**User Story:** As a user, I want to add, edit, complete, and delete tasks, so that I can track what I need to do.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task label, THE To-Do List SHALL add a new Task with done status set to false and display it in the list.
2. WHEN the user activates a Task's edit control and saves a new non-empty label, THE To-Do List SHALL update that Task's label in place.
3. WHEN the user toggles a Task's done control, THE To-Do List SHALL switch that Task's done status between false and true and reflect the change visually.
4. WHEN the user activates a Task's delete control, THE To-Do List SHALL remove that Task from the list and from Local Storage.
5. WHEN the user submits an empty or whitespace-only task label, THE To-Do List SHALL reject the submission and keep the list unchanged.
6. WHEN the Dashboard loads, THE To-Do List SHALL load all saved Tasks from Local Storage and display them in the same order in which they were saved.
7. WHEN any Task is added, edited, completed, or deleted, THE To-Do List SHALL write the full current Task list to Local Storage within 100 milliseconds.

### Requirement 4: Quick Links

**User Story:** As a user, I want buttons that open my favorite websites and are saved between sessions, so that I can reach them in one click.

#### Acceptance Criteria

1. WHEN the user adds a Quick Link with a label and a URL, THE Dashboard SHALL display it as a button in the Quick Links area.
2. WHEN the user activates a Quick Link button, THE Dashboard SHALL open the target URL in a new browser tab.
3. WHEN the Dashboard loads, THE Quick Links area SHALL load and display all saved Quick Links from Local Storage.
4. WHEN the user removes a Quick Link, THE Dashboard SHALL delete it from the display and from Local Storage.

### Requirement 5: Light and Dark Mode

**User Story:** As a user, I want to switch between light and dark themes, so that the Dashboard is comfortable in any lighting.

#### Acceptance Criteria

1. WHEN the user activates the theme toggle, THE Dashboard SHALL switch the entire interface between Light mode and Dark mode.
2. WHEN the Dashboard loads, THE Dashboard SHALL apply the theme saved in Local Storage, and default to Light mode when no saved theme exists.
3. WHEN the theme is toggled, THE Dashboard SHALL persist the new theme setting to Local Storage.

### Requirement 6: Custom Name in Greeting

**User Story:** As a user, I want my name shown in the greeting, so that the dashboard greets me personally.

#### Acceptance Criteria

1. WHEN the user enters a name, THE Greeting SHALL display the name appended to the greeting message (for example, "Good morning, Budi").
2. WHEN the Dashboard loads, THE Greeting SHALL load the saved name from Local Storage and display it, and display the greeting without a name when none is saved.
3. WHEN the user clears the saved name, THE Greeting SHALL display the greeting without a name.

### Requirement 7: Prevent Duplicate Tasks

**User Story:** As a user, I want duplicate task labels rejected, so that my list stays clean.

#### Acceptance Criteria

1. WHEN the user submits a task label that matches the label of an existing Task, ignoring leading/trailing whitespace and letter case, THE To-Do List SHALL reject the submission and keep the list unchanged.
2. WHEN a duplicate submission is rejected, THE To-Do List SHALL show a message informing the user that the task already exists.

### Requirement 8: Client-Side Data Persistence

**User Story:** As a user, I want my data kept on my own device, so that I do not depend on a server.

#### Acceptance Criteria

1. WHEN the user closes and reopens the Dashboard in the same browser, THE Dashboard SHALL restore Tasks, Quick Links, user name, and theme from Local Storage.
2. WHEN Local Storage contains data saved by an older version of the Dashboard in an unexpected format, THE Dashboard SHALL discard only the malformed entry and continue loading with valid data.

### Requirement 9: Performance and Compatibility

**User Story:** As a user, I want a fast dashboard that works in my browser, so that I can rely on it daily.

#### Acceptance Criteria

1. WHEN the Dashboard is opened on a modern browser (Chrome, Firefox, Edge, or Safari), THE Dashboard SHALL render all sections without script errors.
2. WHEN the user updates data (add, edit, complete, delete, theme change), THE Dashboard SHALL reflect the change on screen within 100 milliseconds.

### Requirement 10: Code and Project Structure

**User Story:** As a developer, I want a clean project structure, so that the code is easy to read and deploy.

#### Acceptance Criteria

1. THE project SHALL contain exactly one CSS file located in the css/ directory and one JavaScript file located in the js/ directory.
2. THE project SHALL consist of static files (HTML, one CSS file, one JavaScript file) requiring no backend server.
3. THE project SHALL be publishable as a static site via GitHub Pages.
