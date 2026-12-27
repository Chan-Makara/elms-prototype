# ELMS Website Prototype

A working front-end prototype of the E-Learning Management System, for students, teachers and the Academic Office.

## Run it

Double-click `index.html`. It opens in any modern browser. Nothing needs to be installed and no internet connection is needed.

## Demo accounts

All demo accounts use the password `Setec@123`. All people and scores are fictional.

| ID | Role | Good for showing |
|---|---|---|
| `S250001` | Student (Sok Dara) | Every student page, including a re-exam |
| `S250006` | Student (Tep Malis) | First login with a forced password change |
| `T002` | Teacher (Meas Sreymom) | Lessons, assignments, marking, attendance, exam scores |
| `A001` | Academic Office (Keo Sophea) | Accounts, offerings, exams, certificates, attendance, leave, announcements |

`S250002` to `S250008`, `T001`, `T003`, `T004` and `A002` also work.

## A short demo

1. Log in as `S250001`. Show the dashboard, a course, the exam schedule and the results.
2. Send a leave request and log out.
3. Log in as `A001`, open Leave Requests and approve it.
4. Log in as `S250001` again and open the bell. The decision is there.
5. Log in as `T002`, open Attendance and take today’s attendance.

**Show how attendance and leave work together:** log in as `S250001` and send a leave request for 28 December 2026, Session 1. As `T002`, mark Sok Dara absent in today’s class. Then approve the request as `A001`. The absence changes to Excused.

**Reset demo data** at the bottom of the menu restores the original data.

## What is real and what is simulated

- The data comes from the `elms` MySQL database, exported to `js/data.js` with the same table and column names.
- The website is **not connected to MySQL**. Changes are saved in the browser (localStorage) only.
- Login is a demo. A finished system must check passwords and permissions on a server.
- The date is fixed to Monday 28 December 2026, so the timetable and exams always look right.
- Files are not uploaded or opened. Only the file name is saved.
- Staff accounts can be created with the SQL script, but the prototype only creates student accounts.

## Files

| File | Purpose |
|---|---|
| `index.html` | Start page |
| `css/styles.css` | Colours, layout, desktop, tablet and mobile styles |
| `js/data.js` | Sample data from the database |
| `js/store.js` | Reads and writes data, login, grade and attendance rules |
| `js/ui.js` | Reusable components: tables, forms, cards, badges, dialogs |
| `js/pages/*.js` | Pages for each role, and shared pages |
| `js/app.js` | Menu, navigation and event handling |
