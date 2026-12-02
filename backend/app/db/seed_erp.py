from datetime import date, datetime, time
from sqlalchemy.orm import Session
from backend.app.models.erp import (
    AcademicYear,
    SchoolClass,
    ClassSection,
    AcademicSubject,
    Student,
    StaffMember,
    Assignment,
    AssignmentSubmission,
    StudentAttendance,
    FeeStructure,
    Invoice,
    Payment,
    Timetable,
    TimetableSlot,
    Examination
)
from backend.app.models.organization import Campus
from backend.app.models.user import User

def seed_erp_database(db: Session):
    """Seed baseline ERP records into MySQL if tables are empty, ensuring persistence."""
    # Find active campus
    campus = db.query(Campus).filter(Campus.is_active == True).first()
    if not campus:
        return
    campus_id = campus.id

    # 1. Academic Year
    ay = db.query(AcademicYear).first()
    if not ay:
        ay = AcademicYear(
            id="ay-2026",
            campus_id=campus_id,
            name="Academic Year 2026-2027",
            code="AY26-27",
            start_date=date(2026, 8, 1),
            end_date=date(2027, 5, 30),
            is_current=True,
            status="ACTIVE"
        )
        db.add(ay)
        db.commit()
        db.refresh(ay)

    # 2. Classes & Sections
    if not db.query(SchoolClass).first():
        gr10 = SchoolClass(
            id="class-gr10",
            campus_id=campus_id,
            name="Grade 10",
            code="GR10",
            display_order=10,
            status="ACTIVE"
        )
        gr09 = SchoolClass(
            id="class-gr09",
            campus_id=campus_id,
            name="Grade 9",
            code="GR09",
            display_order=9,
            status="ACTIVE"
        )
        gr08 = SchoolClass(
            id="class-gr08",
            campus_id=campus_id,
            name="Grade 8",
            code="GR08",
            display_order=8,
            status="ACTIVE"
        )
        db.add_all([gr10, gr09, gr08])
        db.commit()

        # Sections
        sec10a = ClassSection(
            id="sec-10a",
            class_id="class-gr10",
            name="Section A",
            code="A",
            capacity=40,
            room_number="Room 201",
            status="ACTIVE"
        )
        sec10b = ClassSection(
            id="sec-10b",
            class_id="class-gr10",
            name="Section B",
            code="B",
            capacity=40,
            room_number="Room 202",
            status="ACTIVE"
        )
        sec09a = ClassSection(
            id="sec-09a",
            class_id="class-gr09",
            name="Section A",
            code="A",
            capacity=35,
            room_number="Room 101",
            status="ACTIVE"
        )
        sec08b = ClassSection(
            id="sec-08b",
            class_id="class-gr08",
            name="Section B",
            code="B",
            capacity=35,
            room_number="Room 103",
            status="ACTIVE"
        )
        db.add_all([sec10a, sec10b, sec09a, sec08b])
        db.commit()

    # 3. Subjects
    if not db.query(AcademicSubject).first():
        subjects = [
            AcademicSubject(id="subj-math", campus_id=campus_id, name="Advanced Mathematics", code="MATH-10", subject_type="THEORY", credit_hours=4.0, pass_marks=40.0, max_marks=100.0),
            AcademicSubject(id="subj-phys", campus_id=campus_id, name="Physics & Laboratory", code="PHYS-10", subject_type="PRACTICAL", credit_hours=4.0, pass_marks=40.0, max_marks=100.0),
            AcademicSubject(id="subj-chem", campus_id=campus_id, name="Chemistry Studies", code="CHEM-10", subject_type="THEORY", credit_hours=3.5, pass_marks=40.0, max_marks=100.0),
            AcademicSubject(id="subj-eng", campus_id=campus_id, name="English Literature & Composition", code="ENG-10", subject_type="THEORY", credit_hours=3.0, pass_marks=40.0, max_marks=100.0),
            AcademicSubject(id="subj-cs", campus_id=campus_id, name="Computer Science & Algorithms", code="CS-10", subject_type="THEORY", credit_hours=4.0, pass_marks=40.0, max_marks=100.0),
        ]
        db.add_all(subjects)
        db.commit()

    # 4. Students
    if not db.query(Student).first():
        students = [
            Student(
                id="stu-aryan-01",
                campus_id=campus_id,
                admission_number="ADM-2026-0001",
                roll_number="101",
                first_name="Aryan",
                last_name="Sharma",
                date_of_birth=date(2010, 5, 15),
                gender="MALE",
                blood_group="O+",
                email="aryan.sharma@campusconnect.edu",
                phone="+1 555-0199",
                class_id="class-gr10",
                section_id="sec-10a",
                admission_date=date(2026, 8, 15),
                status="ACTIVE"
            ),
            Student(
                id="stu-ananya-02",
                campus_id=campus_id,
                admission_number="ADM-2026-0002",
                roll_number="802",
                first_name="Ananya",
                last_name="Sharma",
                date_of_birth=date(2012, 8, 10),
                gender="FEMALE",
                blood_group="B+",
                email="ananya.sharma@campusconnect.edu",
                phone="+1 555-0199",
                class_id="class-gr08",
                section_id="sec-08b",
                admission_date=date(2026, 8, 15),
                status="ACTIVE"
            ),
            Student(
                id="stu-rohan-03",
                campus_id=campus_id,
                admission_number="ADM-2026-0003",
                roll_number="102",
                first_name="Rohan",
                last_name="Gupta",
                date_of_birth=date(2010, 4, 12),
                gender="MALE",
                blood_group="A+",
                email="rohan.gupta@campusconnect.edu",
                phone="+1 555-0244",
                class_id="class-gr10",
                section_id="sec-10a",
                admission_date=date(2026, 8, 15),
                status="ACTIVE"
            )
        ]
        # Link migrated student account if exists
        migrated_student_user = db.query(User).filter(User.email.like("%student%")).first()
        if migrated_student_user and migrated_student_user.id not in ["stu-aryan-01", "stu-ananya-02", "stu-rohan-03"]:
            students.append(
                Student(
                    id=migrated_student_user.id,
                    campus_id=campus_id,
                    admission_number="ADM-2026-0042",
                    roll_number="12",
                    first_name=migrated_student_user.full_name.split()[0] if migrated_student_user.full_name else "Student",
                    last_name=migrated_student_user.full_name.split()[-1] if migrated_student_user.full_name and len(migrated_student_user.full_name.split()) > 1 else "Demo",
                    date_of_birth=date(2010, 1, 1),
                    gender="MALE",
                    blood_group="O+",
                    email=migrated_student_user.email,
                    phone="+1 555-0104",
                    class_id="class-gr10",
                    section_id="sec-10a",
                    admission_date=date(2026, 8, 15),
                    status="ACTIVE"
                )
            )
        db.add_all(students)
        db.commit()

    # 5. Staff Members
    if not db.query(StaffMember).first():
        teacher_user = db.query(User).filter(User.email == "teacher@campusconnect.edu").first()
        if teacher_user:
            staff1 = StaffMember(
                id="staff-01",
                campus_id=campus_id,
                user_id=teacher_user.id,
                employee_id="EMP-2026-0001",
                designation="Head of Science & Physics Faculty",
                staff_type="TEACHING",
                joining_date=date(2022, 6, 1),
                qualification="Ph.D. in Physics",
                experience_years=11.5,
                basic_salary=72000.00,
                status="ACTIVE"
            )
            db.add(staff1)
            db.commit()

    # 6. Assignments
    teacher_user = db.query(User).filter(User.email == "teacher@campusconnect.edu").first()
    teacher_id = teacher_user.id if teacher_user else "usr-teacher-01"

    if not db.query(Assignment).first():
        asgn1 = Assignment(
            id="asgn-01",
            section_id="sec-10a",
            subject_id="subj-phys",
            teacher_user_id=teacher_id,
            title="Electromagnetic Induction & Faraday Laws",
            description="Analyze the induced electromotive force in a rotating solenoid. Complete derivations and submit laboratory notebook scan.",
            max_marks=100.0,
            due_date=datetime(2026, 12, 15, 23, 59),
            status="PUBLISHED"
        )
        asgn2 = Assignment(
            id="asgn-02",
            section_id="sec-10a",
            subject_id="subj-math",
            teacher_user_id=teacher_id,
            title="Quadratic Calculus & Optimization Matrix",
            description="Solve boundary value problems 12 through 24 in Chapter 6. Show step-by-step differentiation.",
            max_marks=50.0,
            due_date=datetime(2026, 12, 20, 23, 59),
            status="PUBLISHED"
        )
        db.add_all([asgn1, asgn2])
        db.commit()

        # Submissions
        sub1 = AssignmentSubmission(
            id="sub-01",
            assignment_id="asgn-02",
            student_id="stu-aryan-01",
            submission_date=datetime(2026, 11, 26, 14, 30),
            submission_text="Completed boundary value problems 12 through 24 in Chapter 6. All differentiation steps and derivative checks are documented.",
            file_attachment_url="https://campusconnect.edu/docs/submissions/aryan_quadratic_calculus.pdf",
            status="SUBMITTED",
            obtained_marks=None
        )
        sub2 = AssignmentSubmission(
            id="sub-02",
            assignment_id="asgn-01",
            student_id="stu-rohan-03",
            submission_date=datetime(2026, 11, 26, 10, 15),
            submission_text="Experimental measurements of electromotive force produced by varying magnetic flux through a 500-turn copper coil.",
            file_attachment_url="https://campusconnect.edu/docs/submissions/rohan_faraday_lab.pdf",
            status="SUBMITTED",
            obtained_marks=None
        )
        sub3 = AssignmentSubmission(
            id="sub-03",
            assignment_id="asgn-01",
            student_id="stu-ananya-02",
            submission_date=datetime(2026, 11, 25, 16, 20),
            submission_text="Magnetic field and induction simulation results comparing theoretical vs measured voltage across rotational speeds.",
            file_attachment_url="https://campusconnect.edu/docs/submissions/ananya_induction.pdf",
            status="GRADED",
            obtained_marks=94.0,
            teacher_feedback="Outstanding laboratory notebook. Clear tabular data and graphical representations.",
            graded_by_user_id=teacher_id
        )
        db.add_all([sub1, sub2, sub3])
        db.commit()

    # 7. Fee Structure & Invoices
    if not db.query(FeeStructure).first():
        fs = FeeStructure(
            id="fs-gr10-annual",
            campus_id=campus_id,
            academic_year_id="ay-2026",
            class_id="class-gr10",
            name="Grade 10 Annual Tuition & Academic Facilities",
            total_amount=28000.00,
            due_date=date(2026, 12, 31),
            status="ACTIVE"
        )
        db.add(fs)
        db.commit()

    if not db.query(Invoice).first():
        inv1 = Invoice(
            id="inv-001",
            invoice_number="INV-2026-0001",
            student_id="stu-aryan-01",
            fee_structure_id="fs-gr10-annual",
            subtotal=2800.00,
            discount_amount=0.00,
            late_fee=0.00,
            total_amount=2800.00,
            paid_amount=2800.00,
            balance_amount=0.00,
            due_date=date(2026, 12, 1),
            status="PAID"
        )
        inv2 = Invoice(
            id="inv-002",
            invoice_number="INV-2026-0002",
            student_id="stu-rohan-03",
            fee_structure_id="fs-gr10-annual",
            subtotal=2800.00,
            discount_amount=0.00,
            late_fee=0.00,
            total_amount=2800.00,
            paid_amount=1600.00,
            balance_amount=1200.00,
            due_date=date(2026, 12, 10),
            status="PARTIAL"
        )
        db.add_all([inv1, inv2])
        db.commit()

        # Payment for inv-001
        pay1 = Payment(
            id="pay-001",
            receipt_number="RCP-2026-9041",
            invoice_id="inv-001",
            student_id="stu-aryan-01",
            amount=2800.00,
            payment_method="ONLINE",
            transaction_reference="TXN-2026-9041-CC",
            status="SUCCESS",
            reconciled=True
        )
        db.add(pay1)
        db.commit()

    # 8. Timetable & Slots
    if not db.query(Timetable).first():
        tt = Timetable(
            id="tt-sec-10a",
            campus_id=campus_id,
            academic_year_id="ay-2026",
            title="Grade 10 Section A Master Schedule",
            is_published=True,
            version=1
        )
        db.add(tt)
        db.commit()

        slots = [
            TimetableSlot(id="slot-01", timetable_id="tt-sec-10a", section_id="sec-10a", subject_id="subj-math", teacher_user_id=teacher_id, day_of_week="MONDAY", period_number=1, start_time=time(8, 30), end_time=time(9, 20)),
            TimetableSlot(id="slot-02", timetable_id="tt-sec-10a", section_id="sec-10a", subject_id="subj-phys", teacher_user_id=teacher_id, day_of_week="MONDAY", period_number=2, start_time=time(9, 25), end_time=time(10, 15)),
            TimetableSlot(id="slot-03", timetable_id="tt-sec-10a", section_id="sec-10a", subject_id="subj-eng", teacher_user_id=teacher_id, day_of_week="MONDAY", period_number=3, start_time=time(10, 30), end_time=time(11, 20)),
            TimetableSlot(id="slot-04", timetable_id="tt-sec-10a", section_id="sec-10a", subject_id="subj-cs", teacher_user_id=teacher_id, day_of_week="MONDAY", period_number=4, start_time=time(11, 25), end_time=time(12, 15)),
        ]
        db.add_all(slots)
        db.commit()

    # 9. Examinations
    if not db.query(Examination).first():
        exams = [
            Examination(id="exam-mid26", campus_id=campus_id, academic_year_id="ay-2026", name="Term 1 Midterm Examinations", code="MID26", exam_type="MID_TERM", start_date=date(2026, 10, 1), end_date=date(2026, 10, 10), is_published=True),
            Examination(id="exam-fin26", campus_id=campus_id, academic_year_id="ay-2026", name="Annual Final Examinations 2026-2027", code="FIN26", exam_type="ANNUAL_FINAL", start_date=date(2027, 4, 15), end_date=date(2027, 4, 30), is_published=False),
        ]
        db.add_all(exams)
        db.commit()
