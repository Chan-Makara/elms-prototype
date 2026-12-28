# ELMS Website Prototype

A working website for the five functions of the E-Learning Management System, for students, teachers and admins.

## Run it

Double-click `index.html`. Nothing needs to be installed and no internet connection is needed.

## Sample accounts

On the log in page, press **Student**, **Teacher** or **Admin**. All sample accounts use the password `Demo1234`. All people and scores are made up.

| Email | Role | Good for showing |
|---|---|---|
| `student1@example.com` | Student | Lessons, a published grade, results |
| `student2@example.com` | Student | A grade that is not published yet, a rejected request |
| `student3@example.com` | Student | A request that is waiting |
| `teacher1@example.com` | Teacher | Lessons, grading, class report |
| `teacher2@example.com` | Teacher | Work that is not graded yet |
| `admin@example.com` | Admin | Requests, users and roles, school report |

## The five functions

| Function | Pages | Tables |
|---|---|---|
| 1. User Management | Log in, Create an account, Profile, Users | `users` |
| 2. Course Management | Your courses, Course, Lesson | `courses`, `lessons`, `materials` |
| 3. Enrollment Management | Courses, Requests, Class list | `enrollments` |
| 4. Assessment Management | Quizzes and assignments, Hand in, Grading | `assessments`, `submissions` |
| 5. Progress & Report Management | Results, Class report, School report | `progress` |

## A short demo

1. Press **Admin**. Approve the request from Student Three.
2. Log out and press **Teacher**. Open **Grading**, then Quiz 1. Publish the grade of Student Two. Open **Class report**.
3. Log out and log in as `student2@example.com`. Open **Results**. The grade is there now.
4. Log out and log in as `student3@example.com`. The course is open. Complete a lesson and hand in Quiz 1.

**Reset sample data** at the bottom of every page brings back the original data.

## Rules the website checks

- A new account is a student. An admin can change the role.
- A student can study, hand in work and complete lessons only after an admin approves the request.
- A student can hand in each quiz or assignment once.
- A score cannot be higher than the maximum score.
- A student sees a grade only after the teacher publishes it.
- Teachers can change only their own courses.

## What is real and what is simulated

- The data uses the same 8 tables, columns and rows as `ELMS-Database.sql`.
- The website is **not connected to MySQL**. Changes are saved in the browser only.
- Log in is a demo. A finished system must check passwords and permissions on a server.
- Files are not uploaded. Only the file name and link are saved, and the sample files do not exist.

## Files

| File | Purpose |
|---|---|
| `css/styles.css` | Colors, layout, phone and print styles |
| `js/data.js` | Sample data from the database |
| `js/store.js` | Reads and writes data, checks the rules |
| `js/ui.js` | Shared parts: forms, tables, lesson path, red pen mark |
| `js/pages/*.js` | Pages for accounts, students, teachers and admins |
| `js/app.js` | Menu, page addresses and events |
