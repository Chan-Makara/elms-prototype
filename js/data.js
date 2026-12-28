// Sample data. Same 8 tables, columns and rows as 03-Database/ELMS-Database.sql.
window.ELMS_DATA = {
  users: [
    {"user_id":1,"full_name":"Admin One","email":"admin@example.com","password_hash":"sample_hash_1","role":"admin","created_at":"2026-12-29 09:00:00"},
    {"user_id":2,"full_name":"Teacher One","email":"teacher1@example.com","password_hash":"sample_hash_2","role":"teacher","created_at":"2026-12-29 09:00:00"},
    {"user_id":3,"full_name":"Teacher Two","email":"teacher2@example.com","password_hash":"sample_hash_3","role":"teacher","created_at":"2026-12-29 09:00:00"},
    {"user_id":4,"full_name":"Student One","email":"student1@example.com","password_hash":"sample_hash_4","role":"student","created_at":"2026-12-29 09:00:00"},
    {"user_id":5,"full_name":"Student Two","email":"student2@example.com","password_hash":"sample_hash_5","role":"student","created_at":"2026-12-29 09:00:00"},
    {"user_id":6,"full_name":"Student Three","email":"student3@example.com","password_hash":"sample_hash_6","role":"student","created_at":"2026-12-29 09:00:00"}
  ],
  courses: [
    {"course_id":1,"teacher_id":2,"title":"Database Basics","description":"Tables, keys and SQL","created_at":"2026-12-29 09:00:00"},
    {"course_id":2,"teacher_id":3,"title":"Web Design","description":"HTML and CSS for beginners","created_at":"2026-12-29 09:00:00"}
  ],
  lessons: [
    {"lesson_id":1,"course_id":1,"title":"What is a Database?","content":"Introduction to databases","lesson_order":1},
    {"lesson_id":2,"course_id":1,"title":"Primary Keys","content":"How to identify each row","lesson_order":2},
    {"lesson_id":3,"course_id":2,"title":"HTML Structure","content":"Head, body and tags","lesson_order":1}
  ],
  materials: [
    {"material_id":1,"lesson_id":1,"file_name":"intro.pdf","file_url":"/files/intro.pdf","uploaded_at":"2026-12-29 09:00:00"},
    {"material_id":2,"lesson_id":1,"file_name":"intro-video.mp4","file_url":"/files/intro-video.mp4","uploaded_at":"2026-12-29 09:00:00"},
    {"material_id":3,"lesson_id":3,"file_name":"html-tags.pdf","file_url":"/files/html-tags.pdf","uploaded_at":"2026-12-29 09:00:00"}
  ],
  enrollments: [
    {"enrollment_id":1,"student_id":4,"course_id":1,"approved_by":1,"status":"approved","requested_at":"2026-12-29 09:00:00"},
    {"enrollment_id":2,"student_id":5,"course_id":1,"approved_by":1,"status":"approved","requested_at":"2026-12-29 09:00:00"},
    {"enrollment_id":3,"student_id":6,"course_id":1,"approved_by":null,"status":"pending","requested_at":"2026-12-29 09:00:00"},
    {"enrollment_id":4,"student_id":4,"course_id":2,"approved_by":1,"status":"approved","requested_at":"2026-12-29 09:00:00"},
    {"enrollment_id":5,"student_id":5,"course_id":2,"approved_by":1,"status":"rejected","requested_at":"2026-12-29 09:00:00"}
  ],
  assessments: [
    {"assessment_id":1,"course_id":1,"title":"Quiz 1: Keys","type":"quiz","questions":"1. What is a primary key? 2. What is a foreign key?","max_score":20,"due_date":"2027-01-20 23:59:00"},
    {"assessment_id":2,"course_id":2,"title":"Build a Web Page","type":"assignment","questions":"Create one HTML page about yourself.","max_score":100,"due_date":"2027-01-25 23:59:00"}
  ],
  submissions: [
    {"submission_id":1,"assessment_id":1,"student_id":4,"answer":"1. A unique ID for each row. 2. A link to another table.","score":18,"feedback":"Good work","status":"published","submitted_at":"2026-12-29 09:00:00"},
    {"submission_id":2,"assessment_id":1,"student_id":5,"answer":"1. A unique ID. 2. Not sure.","score":10,"feedback":"Review lesson 2","status":"graded","submitted_at":"2026-12-29 09:00:00"},
    {"submission_id":3,"assessment_id":2,"student_id":4,"answer":"my-page.html","score":null,"feedback":null,"status":"submitted","submitted_at":"2026-12-29 09:00:00"}
  ],
  progress: [
    {"progress_id":1,"student_id":4,"lesson_id":1,"completed_at":"2026-12-29 09:00:00"},
    {"progress_id":2,"student_id":4,"lesson_id":2,"completed_at":"2026-12-29 09:00:00"},
    {"progress_id":3,"student_id":5,"lesson_id":1,"completed_at":"2026-12-29 09:00:00"}
  ]
};
