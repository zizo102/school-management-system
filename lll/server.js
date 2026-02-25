const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// هذه الإضافة مهمة لكي يقوم السيرفر نفسه بعرض صفحات الموقع (HTML) عند رفعه على استضافة مجانية
app.use(express.static(__dirname));

// Logger middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// تهيئة قاعدة البيانات SQLite (في ملف لضمان الحفظ)
const fileDb = new sqlite3.Database('./school_db.sqlite');

fileDb.serialize(() => {
    // جدول المستخدمين
    fileDb.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT,
        name TEXT,
        status TEXT DEFAULT 'active'
    )`);

    // إضافة عمود الحالة في حال كان الجدول موجوداً مسبقاً (سنتجاهل الخطأ إن كان موجوداً)
    fileDb.run("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'", (err) => { });

    // جدول المراسلات
    fileDb.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_id INTEGER,
        receiver_id INTEGER,
        subject TEXT,
        body TEXT,
        status TEXT DEFAULT 'approved',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES users(id),
        FOREIGN KEY (receiver_id) REFERENCES users(id)
    )`);
    // إضافة عمود الحالة في جدول المراسلات إن لم يكن موجوداً
    fileDb.run("ALTER TABLE messages ADD COLUMN status TEXT DEFAULT 'approved'", () => { });

    // جدول أرشفة المراسلات
    fileDb.run(`CREATE TABLE IF NOT EXISTS message_archive (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        original_message_id INTEGER,
        sender_id INTEGER,
        receiver_id INTEGER,
        sender_role TEXT,
        receiver_role TEXT,
        sender_name TEXT,
        receiver_name TEXT,
        subject TEXT,
        body TEXT,
        original_status TEXT,
        admin_decision TEXT,
        admin_notes TEXT,
        archived_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES users(id),
        FOREIGN KEY (receiver_id) REFERENCES users(id)
    )`);

    // جدول الطلاب
    fileDb.run(`CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_number TEXT UNIQUE,
        excel_number TEXT,
        last_name TEXT,
        first_name TEXT,
        class_name TEXT,
        status TEXT,
        gender TEXT,
        dob TEXT,
        father_name TEXT,
        address TEXT
    )`);
    // إضافة عمود excel_number لو (لم يكن موجوداً)
    fileDb.run("ALTER TABLE students ADD COLUMN excel_number TEXT", () => { });

    // جدول ربط الأولياء بالطلاب (نظام الربط العبقري)
    fileDb.run(`CREATE TABLE IF NOT EXISTS parent_student_links (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        parent_id INTEGER,
        student_id INTEGER,
        FOREIGN KEY (parent_id) REFERENCES users(id),
        FOREIGN KEY (student_id) REFERENCES students(id)
    )`);

    // جدول الغيابات
    fileDb.run(`CREATE TABLE IF NOT EXISTS attendances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER,
        date TEXT,
        type TEXT DEFAULT 'غياب',
        justified INTEGER DEFAULT 0,
        note TEXT,
        justification_type TEXT,
        parent_absence_reason TEXT,
        justification_date DATETIME,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id)
    )`);

    // ضمان وجود الأعمدة الإضافية في جدول المستخدمين
    fileDb.run("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'", () => { });
    fileDb.run("ALTER TABLE users ADD COLUMN assigned_class TEXT", () => { });

    // ضمان وجود الأعمدة الإضافية في جدول الغيابات
    fileDb.run("ALTER TABLE attendances ADD COLUMN justification_type TEXT", () => { });
    fileDb.run("ALTER TABLE attendances ADD COLUMN parent_absence_reason TEXT", () => { });
    fileDb.run("ALTER TABLE attendances ADD COLUMN justification_date DATETIME", () => { });

    // إضافة بيانات تجريبية (المدير، أستاذ، ولي الأمر)
    const insertUser = fileDb.prepare("INSERT OR IGNORE INTO users (email, password, role, name) VALUES (?, ?, ?, ?)");
    insertUser.run('admin@example.com', '123456', 'admin', 'السيد المدير');
    insertUser.run('teacher@example.com', '123456', 'teacher', 'الأستاذ خالد');
    insertUser.run('parent@example.com', '123456', 'parent', 'ولي الأمر كمال');
    insertUser.finalize();
});

// تسجيل الدخول
app.post('/api/login', (req, res) => {
    const { email, password, role } = req.body;
    fileDb.get("SELECT * FROM users WHERE email = ? AND password = ? AND role = ?", [email, password, role], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (row) {
            if (row.status === 'pending') {
                return res.status(403).json({ success: false, message: 'حسابك بانتظار تفعيل المدير' });
            }
            if (row.status === 'disabled') {
                return res.status(403).json({ success: false, message: 'تم تعطيل هذا الحساب من قبل الإدارة. تواصل مع المدير.' });
            }
            res.json({ success: true, user: row });
        } else {
            res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة' });
        }
    });
});

// ==========================================
// التقارير (نماذج الأساتذة)
// ==========================================

// إضافة تقرير جديد من الأستاذ
app.post('/api/teacher/reports', (req, res) => {
    const {
        teacher_id, teacher_name, report_type, student_id, student_name,
        class_name, subject, session_time, session_day, session_hour,
        reasons, suggestion, school_name, wilaya, academic_year, actions_taken, dob
    } = req.body;

    if (!teacher_id || !report_type || !student_id) {
        return res.status(400).json({ success: false, message: 'بيانات ناقصة' });
    }

    fileDb.run(`INSERT INTO teacher_reports 
        (teacher_id, teacher_name, report_type, student_id, student_name, class_name, subject,
         session_time, session_day, session_hour, reasons, suggestion, school_name, wilaya, academic_year, actions_taken, dob)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [teacher_id, teacher_name, report_type, student_id, student_name, class_name, subject,
            session_time, session_day, session_hour, reasons, suggestion, school_name, wilaya, academic_year, actions_taken, dob],
        function (err) {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, id: this.lastID });
        }
    );
});

// جلب تقارير الأستاذ
app.get('/api/teacher/:id/reports', (req, res) => {
    const teacherId = req.params.id;
    fileDb.all(`SELECT * FROM teacher_reports WHERE teacher_id = ? ORDER BY timestamp DESC`,
        [teacherId], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// جلب كل التقارير (للمدير)
app.get('/api/admin/reports', (req, res) => {
    fileDb.all(`SELECT tr.*, u.name as teacher_account_name 
        FROM teacher_reports tr
        LEFT JOIN users u ON tr.teacher_id = u.id
        ORDER BY tr.timestamp DESC`,
        [], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// جلب تقرير واحد
app.get('/api/reports/:id', (req, res) => {
    fileDb.get("SELECT * FROM teacher_reports WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row);
    });
});

// حذف تقرير
app.delete('/api/teacher/reports/:id', (req, res) => {
    fileDb.run("DELETE FROM teacher_reports WHERE id = ?", [req.params.id], function (err) {
        if (err) return res.status(500).json({ success: false, message: err.message });
        res.json({ success: true });
    });
});


// تسجيل حساب جديد مع نظام الربط التلقائي للأبناء
app.post('/api/register', (req, res) => {
    const { name, email, password, role, isFromAdmin, children } = req.body;
    const status = isFromAdmin ? 'active' : 'pending';

    const performRegistration = (validStudentIds = []) => {
        fileDb.run("INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)",
            [name, email, password, role, status], function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.status(400).json({ success: false, message: 'البريد الإلكتروني مسجل مسبقاً' });
                    }
                    return res.status(500).json({ success: false, message: err.message });
                }
                const parentId = this.lastID;

                // إذا كان ولي أمر ولديه أبناء صالحين، نقوم بربطهم في قاعدة البيانات فورا
                if (validStudentIds.length > 0) {
                    const stmt = fileDb.prepare("INSERT INTO parent_student_links (parent_id, student_id) VALUES (?, ?)");
                    validStudentIds.forEach(studentId => {
                        stmt.run(parentId, studentId);
                    });
                    stmt.finalize();
                }

                res.json({ success: true, userId: parentId });
            });
    };

    if (role === 'parent' && Array.isArray(children) && children.length > 0) {
        // التحقق من صحة بيانات الأبناء باستخدام الرقم المدرسي والاسم الأول كرمز سري للتحقق
        const studentNumbers = children.map(c => c.student_number);
        const placeholders = studentNumbers.map(() => '?').join(',');

        fileDb.all(`SELECT id, student_number, first_name FROM students WHERE student_number IN (${placeholders})`, studentNumbers, (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: 'خطأ في التحقق من قاعدة بيانات الطلاب' });

            let validStudentIds = [];
            for (let child of children) {
                const matchedStudent = rows.find(r => r.student_number.toString() === child.student_number.toString());
                if (!matchedStudent) {
                    return res.status(400).json({ success: false, message: `الرقم المدرسي غير موجود: ${child.student_number}` });
                }
                // التحقق من مطابقة الاسم الأول (تجاوز حالة الأحرف والمسافات) لتأكيد الأبوة
                const inputName = child.first_name.trim();
                const dbName = matchedStudent.first_name.trim();
                if (!dbName.includes(inputName) && !inputName.includes(dbName) && inputName !== dbName) {
                    return res.status(400).json({ success: false, message: `الاسم المدخل (${child.first_name}) لا يتطابق مع الرقم المدرسي ${child.student_number} من فضلك تأكد من الاسم الأول للإبن` });
                }
                validStudentIds.push(matchedStudent.id);
            }

            // تنفيذ التسجيل بعد نجاح التحقق
            performRegistration(validStudentIds);
        });
    } else {
        performRegistration();
    }
});

// جلب جميع الحسابات للمدير
app.get('/api/admin/users', (req, res) => {
    fileDb.all("SELECT id, name, email, role, status, assigned_class FROM users WHERE role != 'admin'", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// إدارة الطلاب: استيراد بيانات جماعي من ملف إكسل
app.post('/api/admin/students/import', (req, res) => {
    const students = req.body;
    if (!Array.isArray(students)) return res.status(400).json({ success: false, message: 'مجموعة بيانات غير صالحة' });

    const year = new Date().getFullYear();

    // نحتاج بداية من أعلى id موجود في قاعدة البيانات لإنتاج أرقام متسلسلة حقيقية
    fileDb.get("SELECT MAX(id) as maxId FROM students", (err, row) => {
        const startId = (row && row.maxId ? row.maxId : 0) + 1;

        fileDb.serialize(() => {
            fileDb.run("BEGIN TRANSACTION");
            const stmt = fileDb.prepare(`INSERT INTO students 
                (student_number, excel_number, last_name, first_name, class_name, status, gender, dob, father_name, address) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

            /**
             * دالة توليد رقم غير متسلسل فريد مضمون التفرد (Bijective LCG Scramble)
             * الخوارزمية: (id * عدد_أولي_26539) mod 90000 + 10000
             * تعطي تبادلاً تاماً لأي ID في نطاق 0-89999 ⇒ دائما 10000-99999
             */
            const scrambleId = (id) => (id * 26539 + 7919) % 90000 + 10000;

            students.forEach((student, index) => {
                const systemId = startId + index;
                // الرقم النظامي: يبدو عشوائياً ولكنه فريد ومحسوب رياضياً
                const systemNumber = `STU${year}-${scrambleId(systemId)}`;
                // الرقم المرجعي من ملف الإكسل (للعرض فقط)
                const origNum = student.student_number ? String(student.student_number).trim() : '';

                stmt.run(
                    systemNumber,
                    origNum,
                    student.last_name || '',
                    student.first_name || '',
                    student.class_name || '',
                    student.status || '',
                    student.gender || '',
                    student.dob || '',
                    student.father_name || '',
                    student.address || ''
                );
            });

            stmt.finalize();
            fileDb.run("COMMIT", err => {
                if (err) return res.status(500).json({ success: false, message: err.message });
                res.json({ success: true, count: students.length });
            });
        });
    });
});

// جلب قائمة الطلاب
app.get('/api/admin/students', (req, res) => {
    fileDb.all("SELECT * FROM students ORDER BY id ASC", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// جلب طلاب قسم معين
app.get('/api/students/by-class', (req, res) => {
    const { class_name } = req.query;
    if (!class_name) return res.status(400).json({ error: 'يرجى تحديد القسم' });

    fileDb.all("SELECT * FROM students WHERE class_name = ? ORDER BY last_name, first_name", [class_name], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// حذف جميع الطلاب
app.delete('/api/admin/students', (req, res) => {
    fileDb.run("DELETE FROM students", function (err) {
        if (err) return res.status(500).json({ success: false, message: err.message });
        res.json({ success: true, message: 'تم حذف جميع الطلاب بنجاح.' });
    });
});

// إحصائيات لوحة التحكم للمدير (نظرة عامة)
app.get('/api/admin/metrics', (req, res) => {
    const today = new Date().toISOString().split('T')[0];

    const metrics = {
        total_students: 0,
        total_teachers: 0,
        today_absences: 0,
        parent_messages: 0,
        total_parents: 0
    };

    fileDb.serialize(() => {
        fileDb.get("SELECT COUNT(*) as count FROM students", (err, row) => {
            if (!err) metrics.total_students = row.count;
        });

        fileDb.get("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'", (err, row) => {
            if (!err) metrics.total_teachers = row.count;
        });

        fileDb.get("SELECT COUNT(*) as count FROM users WHERE role = 'parent'", (err, row) => {
            if (!err) metrics.total_parents = row.count;
        });

        fileDb.get("SELECT COUNT(*) as count FROM attendances WHERE date = ?", [today], (err, row) => {
            if (!err) metrics.today_absences = row.count;
        });

        // رسائل من الأولياء مرسلة للمدير (في صندوق الوارد الخاص به)
        fileDb.get("SELECT COUNT(*) as count FROM messages m JOIN users u ON m.sender_id = u.id WHERE u.role = 'parent' AND m.receiver_id = (SELECT id FROM users WHERE role = 'admin' LIMIT 1)", (err, row) => {
            if (!err) metrics.parent_messages = row.count;

            // Send response after last query
            res.json(metrics);
        });
    });
});

// إضافة وتحديث الغيابات (للمدير أو الأستاذ)
app.post('/api/attendances', (req, res) => {
    const { student_id, date, type, justified, note } = req.body;

    fileDb.run(`INSERT INTO attendances (student_id, date, type, justified, note) VALUES (?, ?, ?, ?, ?)`,
        [student_id, date, type, justified ? 1 : 0, note || ''], function (err) {
            if (err) return res.status(500).json({ success: false, error: err.message });

            // إرسال إشعار للولي
            fileDb.get("SELECT first_name, last_name FROM students WHERE id = ?", [student_id], (errS, student) => {
                if (student) {
                    const msgSubject = `إشعار غياب: ${student.first_name}`;
                    const justifiedText = justified ? 'بعذر (مبرر)' : 'تأكد من إحضار التبرير';
                    const msgBody = `تم تسجيل ${type} لابنكم ${student.first_name} ${student.last_name} بتاريخ ${date}.\nالحالة: ${justifiedText}\nملاحظة: ${note || 'لا يوجد'}`;

                    // استخدام ID المدير كمرسل افتراضي (1 غالباً أو يجلب الأول)
                    fileDb.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1", (errA, admin) => {
                        if (admin) {
                            notifyParent(student_id, msgSubject, msgBody, admin.id);
                        }
                    });
                }
            });

            res.json({ success: true, id: this.lastID });
        });
});

// جلب كل الغيابات (للمدير)
app.get('/api/admin/attendances', (req, res) => {
    fileDb.all(`
        SELECT a.*, s.first_name, s.last_name, s.class_name, s.student_number 
        FROM attendances a
        JOIN students s ON a.student_id = s.id
        ORDER BY a.date DESC, a.timestamp DESC
    `, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// تفعيل حساب (للمدير)
app.put('/api/admin/users/:id/activate', (req, res) => {
    const userId = req.params.id;
    fileDb.run("UPDATE users SET status = 'active' WHERE id = ?", [userId], function (err) {
        if (err) return res.status(500).json({ success: false, message: err.message });
        res.json({ success: true });
    });
});

// تعطيل حساب (للمدير)
app.put('/api/admin/users/:id/disable', (req, res) => {
    const userId = req.params.id;
    fileDb.run("UPDATE users SET status = 'disabled' WHERE id = ?", [userId], function (err) {
        if (err) return res.status(500).json({ success: false, message: err.message });
        res.json({ success: true });
    });
});

// حذف حساب نهائياً
app.delete('/api/admin/users/:id', (req, res) => {
    const userId = req.params.id;
    // حذف روابط الطلاب أيضاً
    fileDb.run("DELETE FROM parent_student_links WHERE parent_id = ?", [userId], () => {
        fileDb.run("DELETE FROM users WHERE id = ? AND role != 'admin'", [userId], function (err) {
            if (err) return res.status(500).json({ success: false, message: err.message });
            if (this.changes === 0) return res.status(403).json({ success: false, message: 'لا يمكن حذف حساب المدير' });
            res.json({ success: true });
        });
    });
});

// جلب الأقسام المتاحة (من بيانات الطلاب) لإسناد الأستاذ
app.get('/api/admin/classes', (req, res) => {
    fileDb.all("SELECT DISTINCT class_name FROM students WHERE class_name != '' ORDER BY class_name", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows.map(r => r.class_name));
    });
});

// إسناد أستاذ لقسم
app.put('/api/admin/users/:id/assign', (req, res) => {
    const userId = req.params.id;
    const { class_name } = req.body;
    fileDb.run("UPDATE users SET assigned_class = ? WHERE id = ?", [class_name, userId], function (err) {
        if (err) {
            // لو لم يكن العمود موجوداً، نضيفه ونعيد
            fileDb.run("ALTER TABLE users ADD COLUMN assigned_class TEXT", () => {
                fileDb.run("UPDATE users SET assigned_class = ? WHERE id = ?", [class_name, userId], function (e) {
                    if (e) return res.status(500).json({ success: false, message: e.message });
                    res.json({ success: true });
                });
            });
            return;
        }
        res.json({ success: true });
    });
});

// جلب أبناء ولي الأمر المرتبطين بحسابه
app.get('/api/parent/:id/children', (req, res) => {
    const parentId = req.params.id;
    fileDb.all(`
        SELECT students.* 
        FROM students 
        JOIN parent_student_links ON students.id = parent_student_links.student_id 
        WHERE parent_student_links.parent_id = ?
        ORDER BY students.class_name, students.last_name
    `, [parentId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// جلب المستخدمين المسموح مراسلتهم (حسب الصلاحية)
app.get('/api/users', (req, res) => {
    const { email, role } = req.query;
    let query = "SELECT id, email, role, name, assigned_class FROM users WHERE email != ? AND status = 'active'";

    // تطبيق منطق الصلاحيات على جهات الاتصال:
    // المدير يرى الجميع. الولي يرى المدير والأساتذة. الأستاذ يرى المدير والأولياء
    if (role === 'parent') {
        query += " AND role IN ('admin', 'teacher')";
    } else if (role === 'teacher') {
        query += " AND role IN ('admin', 'parent')";
    }

    fileDb.all(query, [email], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// البحث عن ولي الأمر عبر رقم الطالب أو اسمه
app.get('/api/students/search-parent', (req, res) => {
    console.log('[Search Parent] Query received:', req.query);
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
        return res.status(400).json({ error: 'يرجى إدخال رقم أو اسم (حرفين على الأقل)' });
    }
    const term = `%${q.trim()}%`;

    // البحث في الرقم النظامي أو الرقم المرجعي أو الاسم الأول أو اللقب
    fileDb.all(`
        SELECT 
            s.id as student_id,
            s.student_number,
            s.excel_number,
            s.first_name,
            s.last_name,
            s.class_name,
            s.father_name,
            u.id as parent_user_id,
            u.name as parent_name,
            u.email as parent_email,
            u.status as parent_status
        FROM students s
        LEFT JOIN parent_student_links psl ON s.id = psl.student_id
        LEFT JOIN users u ON psl.parent_id = u.id AND u.role = 'parent'
        WHERE s.student_number LIKE ? 
           OR s.excel_number LIKE ?
           OR s.first_name LIKE ?
           OR s.last_name LIKE ?
           OR (s.first_name || ' ' || s.last_name) LIKE ?
        ORDER BY s.class_name, s.last_name
        LIMIT 8
    `, [term, term, term, term, term], (err, rows) => {
        if (err) {
            console.error('[Search Parent] Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        console.log('[Search Parent] Results found:', rows.length);
        res.json(rows);
    });
});


// إرسال رسالة
app.post('/api/messages', (req, res) => {
    const { sender_email, receiver_id, subject, body } = req.body;

    fileDb.get("SELECT id, role FROM users WHERE email = ?", [sender_email], (err, senderRow) => {
        if (err || !senderRow) return res.status(400).json({ error: 'المرسل غير موجود' });

        fileDb.get("SELECT role FROM users WHERE id = ?", [receiver_id], (err2, receiverRow) => {
            if (err2 || !receiverRow) return res.status(400).json({ error: 'المستلم غير موجود' });

            const sender_id = senderRow.id;
            let status = 'approved';

            // التحقق من صلاحيات إرسال الرسائل
            // 1. ولي الأمر يمكنه إرسال رسائل للأساتذة والإدارة فقط
            // 2. الأستاذ يمكنه إرسال رسائل لأولياء تلاميذ الأقسام المسندة له وللإدارة
            // 3. الإدارة يمكنها إرسال رسائل للجميع

            // التحقق من صلاحيات ولي الأمر
            if (senderRow.role === 'parent') {
                // ولي الأمر لا يمكنه إرسال رسائل لولي أمر آخر
                if (receiverRow.role === 'parent') {
                    return res.status(403).json({ error: 'ليس لديك صلاحية لإرسال رسائل لولي أمر آخر. يمكنك فقط إرسال رسائل للأساتذة والإدارة' });
                }
                // رسائل ولي الأمر للأستاذ تحتاج موافقة الإدارة
                if (receiverRow.role === 'teacher') {
                    status = 'pending';
                }
            }

            // التحقق من صلاحيات الأستاذ
            if (senderRow.role === 'teacher') {
                // الأستاذ لا يمكنه إرسال رسائل لأستاذ آخر
                if (receiverRow.role === 'teacher') {
                    return res.status(403).json({ error: 'ليس لديك صلاحية لإرسال رسائل لأستاذ آخر' });
                }
            }

            fileDb.run("INSERT INTO messages (sender_id, receiver_id, subject, body, status) VALUES (?, ?, ?, ?, ?)",
                [sender_id, receiver_id, subject, body, status], function (err) {
                    if (err) {
                        res.status(500).json({ error: err.message });
                    } else {
                        res.json({ success: true, messageId: this.lastID, status: status });
                    }
                });
        });
    });
});

// صندوق الوارد
app.get('/api/messages/inbox', (req, res) => {
    const { email } = req.query;

    fileDb.get("SELECT id FROM users WHERE email = ?", [email], (err, row) => {
        if (err || !row) return res.status(400).json({ error: 'المستخدم غير موجود' });

        const user_id = row.id;
        fileDb.all(`
            SELECT messages.*, users.name as sender_name, users.role as sender_role 
            FROM messages 
            JOIN users ON messages.sender_id = users.id 
            WHERE messages.receiver_id = ? AND messages.status = 'approved'
            ORDER BY messages.timestamp DESC
        `, [user_id], (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json(rows);
            }
        });
    });
});

// جلب الرسائل المعلقة للمدير
app.get('/api/admin/messages/pending', (req, res) => {
    fileDb.all(`
        SELECT messages.*, 
               sender.name as sender_name, sender.role as sender_role,
               receiver.name as receiver_name, receiver.role as receiver_role
        FROM messages 
        JOIN users as sender ON messages.sender_id = sender.id 
        JOIN users as receiver ON messages.receiver_id = receiver.id 
        WHERE messages.status = 'pending'
        ORDER BY messages.timestamp DESC
    `, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// جلب أرشفة المراسلات للمدير
app.get('/api/admin/messages/archive', (req, res) => {
    const { limit = 50, offset = 0, sender_role, receiver_role, date_from, date_to } = req.query;

    let query = `
        SELECT ma.*
        FROM message_archive ma
        WHERE 1=1
    `;
    const params = [];

    if (sender_role) {
        query += ` AND ma.sender_role = ?`;
        params.push(sender_role);
    }

    if (receiver_role) {
        query += ` AND ma.receiver_role = ?`;
        params.push(receiver_role);
    }

    if (date_from) {
        query += ` AND ma.archived_at >= ?`;
        params.push(date_from);
    }

    if (date_to) {
        query += ` AND ma.archived_at <= ?`;
        params.push(date_to);
    }

    query += ` ORDER BY ma.archived_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    fileDb.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });

        // جلب العدد الإجمالي
        fileDb.get(`SELECT COUNT(*) as total FROM message_archive ma WHERE 1=1` +
            (sender_role ? ` AND ma.sender_role = ?` : ``) +
            (receiver_role ? ` AND ma.receiver_role = ?` : ``) +
            (date_from ? ` AND ma.archived_at >= ?` : ``) +
            (date_to ? ` AND ma.archived_at <= ?` : ``),
            sender_role || receiver_role || date_from || date_to ? params.slice(0, -2) : [],
            (err2, count) => {
                if (err2) return res.status(500).json({ error: err2.message });
                res.json({
                    messages: rows,
                    total: count ? count.total : 0,
                    limit: parseInt(limit),
                    offset: parseInt(offset)
                });
            }
        );
    });
});

// تحديث حالة الرسالة (موافقة/رفض) من قبل المدير
app.put('/api/admin/messages/:id/status', (req, res) => {
    const { status, admin_notes } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'حالة غير صالحة' });

    fileDb.run("UPDATE messages SET status = ? WHERE id = ?", [status, req.params.id], function (err) {
        if (err) return res.status(500).json({ success: false, message: err.message });

        // أرشفة الرسالة بعد اتخاذ القرار
        fileDb.get(`SELECT m.*, 
                   s.name as sender_name, s.role as sender_role,
                   r.name as receiver_name, r.role as receiver_role 
                   FROM messages m 
                   JOIN users s ON m.sender_id = s.id 
                   JOIN users r ON m.receiver_id = r.id 
                   WHERE m.id = ?`, [req.params.id], (err, msg) => {
            if (msg) {
                const adminDecision = status === 'approved' ? 'موافقة' : 'رفض';
                fileDb.run(`INSERT INTO message_archive (
                    original_message_id, sender_id, receiver_id, sender_role, receiver_role,
                    sender_name, receiver_name, subject, body, original_status,
                    admin_decision, admin_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [msg.id, msg.sender_id, msg.receiver_id, msg.sender_role, msg.receiver_role,
                    msg.sender_name, msg.receiver_name, msg.subject, msg.body, msg.status,
                        adminDecision, admin_notes || '']);
            }
        });

        res.json({ success: true });
    });
});

// المرسل
app.get('/api/messages/sent', (req, res) => {
    const { email } = req.query;

    fileDb.get("SELECT id FROM users WHERE email = ?", [email], (err, row) => {
        if (err || !row) return res.status(400).json({ error: 'المستخدم غير موجود' });

        const user_id = row.id;
        fileDb.all(`
            SELECT messages.*, users.name as receiver_name, users.role as receiver_role 
            FROM messages 
            JOIN users ON messages.receiver_id = users.id 
            WHERE messages.sender_id = ?
                ORDER BY messages.timestamp DESC
        `, [user_id], (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json(rows);
            }
        });
    });
});

// جدول رصد النقاط
fileDb.run(`CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    teacher_id INTEGER,
    subject TEXT,
    evaluation_type TEXT,
    score REAL,
    note TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
)`);

// جدول الملاحظات السلوكية
fileDb.run(`CREATE TABLE IF NOT EXISTS behavioral_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    teacher_id INTEGER,
    note TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
)`);

// دالة مساعدة لإخطار ولي الأمر عبر نظام الرسائل
function notifyParent(studentId, subject, body, senderId) {
    fileDb.all("SELECT parent_id FROM parent_student_links WHERE student_id = ?", [studentId], (err, rows) => {
        if (!err && rows.length > 0) {
            rows.forEach(row => {
                fileDb.run("INSERT INTO messages (sender_id, receiver_id, subject, body) VALUES (?, ?, ?, ?)",
                    [senderId, row.parent_id, subject, body]);
            });
        }
    });
}

// رصد نقطة جديدة
app.post('/api/teacher/grades', (req, res) => {
    const { student_id, teacher_id, subject, evaluation_type, score, note } = req.body;
    fileDb.run(`INSERT INTO grades (student_id, teacher_id, subject, evaluation_type, score, note) VALUES (?, ?, ?, ?, ?, ?)`,
        [student_id, teacher_id, subject, evaluation_type, score, note], function (err) {
            if (err) return res.status(500).json({ success: false, error: err.message });

            // إرسال إشعار تلقائي للولي
            fileDb.get("SELECT first_name, last_name FROM students WHERE id = ?", [student_id], (errS, student) => {
                if (student) {
                    const msgSubject = `تنبيه: رصد علامة جديدة لـ ${student.first_name}`;
                    const msgBody = `تم رصد علامة ${score}/20 في مادة ${subject} (${evaluation_type}) لابنكم ${student.first_name} ${student.last_name}.\nملاحظة الأستاذ: ${note || 'لا يوجد'}`;
                    notifyParent(student_id, msgSubject, msgBody, teacher_id);
                }
            });

            res.json({ success: true, id: this.lastID });
        });
});

// إضافة ملاحظة سلوكية
app.post('/api/teacher/behavioral-notes', (req, res) => {
    const { student_id, teacher_id, note } = req.body;
    fileDb.run(`INSERT INTO behavioral_notes (student_id, teacher_id, note) VALUES (?, ?, ?)`,
        [student_id, teacher_id, note], function (err) {
            if (err) return res.status(500).json({ success: false, error: err.message });

            // إرسال إشعار تلقائي للولي
            fileDb.get("SELECT first_name FROM students WHERE id = ?", [student_id], (errS, student) => {
                if (student) {
                    const msgSubject = `تنبيه سلوكي: ${student.first_name}`;
                    const msgBody = `تم تسجيل ملاحظة سلوكية مـن طرف الأستاذ لابنكم ${student.first_name}:\n"${note}"`;
                    notifyParent(student_id, msgSubject, msgBody, teacher_id);
                }
            });

            res.json({ success: true, id: this.lastID });
        });
});

// جلب نتائج الأبناء لولي الأمر
app.get('/api/parent/:id/results', (req, res) => {
    const parentId = req.params.id;
    fileDb.all(`
        SELECT g.*, s.first_name, s.last_name, u.name as teacher_name 
        FROM grades g
        JOIN students s ON g.student_id = s.id
        JOIN parent_student_links psl ON s.id = psl.student_id
        JOIN users u ON g.teacher_id = u.id
        WHERE psl.parent_id = ?
        ORDER BY g.timestamp DESC
    `, [parentId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// جلب غيابات الأبناء لولي الأمر
app.get('/api/parent/:id/attendances', (req, res) => {
    const parentId = req.params.id;
    fileDb.all(`
        SELECT a.*, s.first_name, s.last_name 
        FROM attendances a
        JOIN students s ON a.student_id = s.id
        JOIN parent_student_links psl ON s.id = psl.student_id
        WHERE psl.parent_id = ?
        ORDER BY a.date DESC, a.timestamp DESC
    `, [parentId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// تبرير غياب (لولي الأمر)
app.post('/api/attendances/:id/justify', (req, res) => {
    const attendanceId = req.params.id;
    const { reason, parent_absence_reason, justification_type } = req.body;

    if (!reason) {
        return res.status(400).json({ success: false, error: 'يجب توفير سبب التبرير' });
    }

    // التحقق من سبب عدم الحضور إذا كان التبرير شخصياً
    if (justification_type === 'personal' && !parent_absence_reason) {
        return res.status(400).json({ success: false, error: 'يجب توفير سبب عدم الحضور للمؤسسة' });
    }

    // تحديث سجل الغياب
    fileDb.run(`
        UPDATE attendances 
        SET justified = 1, 
            note = ?,
            justification_type = ?,
            parent_absence_reason = ?,
            justification_date = datetime('now')
        WHERE id = ?
    `, [reason, justification_type || 'personal', parent_absence_reason || '', attendanceId], function (err) {
        if (err) return res.status(500).json({ success: false, error: err.message });

        if (this.changes === 0) {
            return res.status(404).json({ success: false, error: 'لم يتم العثور على سجل الغياب' });
        }

        // جلب معلومات الغياب لإرسال إشعار للمدير
        fileDb.get(`
            SELECT a.*, s.first_name, s.last_name, s.class_name
            FROM attendances a
            JOIN students s ON a.student_id = s.id
            WHERE a.id = ?
        `, [attendanceId], (err, attendance) => {
            if (attendance) {
                const justificationTypeText = justification_type === 'personal'
                    ? 'تبرير شخصي (حضور للمؤسسة)'
                    : 'تبرير كتابي (مراسلة/فاسك/إيميل)';

                let msgBody = `تم تبرير غياب الطالب ${attendance.first_name} ${attendance.last_name} من القسم ${attendance.class_name}

` +
                    `تاريخ الغياب: ${attendance.date}
` +
                    `نوع الغياب: ${attendance.type}
` +
                    `نوع التبرير: ${justificationTypeText}
` +
                    `سبب التبرير: ${reason}
`;

                // إضافة سبب عدم الحضور إذا كان التبرير شخصياً
                if (justification_type === 'personal' && parent_absence_reason) {
                    msgBody += `سبب عدم الحضور: ${parent_absence_reason}
`;
                }

                msgBody += `
ملاحظة: وفق القانون التوجيهي للتربية الوطنية (رقم 08-04) والقرار رقم 65 (المؤرخ في 12 جويلية 2018)`;

                const msgSubject = `تبرير غياب: ${attendance.first_name} ${attendance.last_name}`;

                // إرسال إشعار للمدير
                fileDb.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1", (errA, admin) => {
                    if (admin) {
                        notifyParent(attendance.student_id, msgSubject, msgBody, admin.id);
                    }
                });
            }
        });

        res.json({ success: true, message: 'تم تبرير الغياب بنجاح' });
    });
});


// جدول الأساتذة
fileDb.run(`CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT,
    last_name TEXT,
    subject TEXT,
    schedule TEXT
)`);

// جلب جميع الأساتذة
app.get('/api/teachers', (req, res) => {
    fileDb.all("SELECT * FROM teachers ORDER BY last_name, first_name", (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        // تحويل جدول الحصص من JSON إلى مصفوفة
        const teachers = rows.map(row => ({
            ...row,
            schedule: row.schedule ? JSON.parse(row.schedule) : []
        }));
        res.json(teachers);
    });
});

// جلب أستاذ محدد
app.get('/api/teachers/:id', (req, res) => {
    const { id } = req.params;
    fileDb.get("SELECT * FROM teachers WHERE id = ?", [id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'الأستاذ غير موجود' });
        }
        // تحويل جدول الحصص من JSON إلى مصفوفة
        const teacher = {
            ...row,
            schedule: row.schedule ? JSON.parse(row.schedule) : []
        };
        res.json(teacher);
    });
});

// إضافة أستاذ جديد
app.post('/api/teachers', (req, res) => {
    const { firstName, lastName, subject, schedule } = req.body;
    const scheduleJson = JSON.stringify(schedule || []);

    fileDb.run(
        "INSERT INTO teachers (first_name, last_name, subject, schedule) VALUES (?, ?, ?, ?)",
        [firstName, lastName, subject, scheduleJson],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ success: true, id: this.lastID });
        }
    );
});

// تحديث بيانات أستاذ
app.put('/api/teachers/:id', (req, res) => {
    const { id } = req.params;
    const { firstName, lastName, subject, schedule } = req.body;
    const scheduleJson = JSON.stringify(schedule || []);

    fileDb.run(
        "UPDATE teachers SET first_name = ?, last_name = ?, subject = ?, schedule = ? WHERE id = ?",
        [firstName, lastName, subject, scheduleJson, id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            if (this.changes === 0) {
                return res.status(404).json({ error: 'الأستاذ غير موجود' });
            }
            res.json({ success: true });
        }
    );
});

// حذف أستاذ
app.delete('/api/teachers/:id', (req, res) => {
    const { id } = req.params;

    fileDb.run("DELETE FROM teachers WHERE id = ?", [id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'الأستاذ غير موجود' });
        }
        res.json({ success: true });
    });
});

// جلب جميع الأقسام
app.get('/api/students/classes', (req, res) => {
    fileDb.all("SELECT DISTINCT class_name FROM students WHERE class_name IS NOT NULL ORDER BY class_name", (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        const classes = rows.map(row => row.class_name);
        res.json(classes);
    });
});

// جلب أولياء الأمور لقسم محدد
app.get('/api/students/:classId/parents', (req, res) => {
    const { classId } = req.params;
    const query = `
        SELECT DISTINCT u.id, u.name, u.email, s.class_name
        FROM users u
        INNER JOIN parent_student_links psl ON u.id = psl.parent_id
        INNER JOIN students s ON psl.student_id = s.id
        WHERE s.class_name = ? AND u.role = 'parent'
    `;

    fileDb.all(query, [classId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// إرسال التوزيع الأسبوعي لأولياء الأمور
app.post('/api/weekly-distribution/send', (req, res) => {
    const { classId, subject, body } = req.body;

    if (!classId || !subject || !body) {
        return res.status(400).json({ success: false, message: 'جميع الحقول مطلوبة' });
    }

    // جلب أولياء الأمور للقسم المحدد
    const query = `
        SELECT DISTINCT u.id, u.name, u.email, s.class_name
        FROM users u
        INNER JOIN parent_student_links psl ON u.id = psl.parent_id
        INNER JOIN students s ON psl.student_id = s.id
        WHERE s.class_name = ? AND u.role = 'parent'
    `;

    fileDb.all(query, [classId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'لا يوجد أولياء أمور لهذا القسم' });
        }

        // إرسال رسالة لكل ولي أمر
        const adminQuery = "SELECT id FROM users WHERE role = 'admin' LIMIT 1";
        fileDb.get(adminQuery, (adminErr, admin) => {
            if (adminErr || !admin) {
                return res.status(500).json({ error: 'لم يتم العثور على حساب المدير' });
            }

            let sentCount = 0;
            rows.forEach(parent => {
                notifyParent(null, subject, body, admin.id, parent.id);
                sentCount++;
            });

            res.json({
                success: true,
                message: `تم إرسال الرسالة إلى ${sentCount} ولي أمر`,
                sentCount
            });
        });
    });
});

// ==========================================
// إدارة حالة النظام العامة (مثل التوزيع الأسبوعي)
// ==========================================
fileDb.run(`CREATE TABLE IF NOT EXISTS system_state (
    key TEXT PRIMARY KEY,
    value TEXT
)`);

app.get('/api/state/:key', (req, res) => {
    const { key } = req.params;
    fileDb.get("SELECT value FROM system_state WHERE key = ?", [key], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) {
            try {
                res.json({ success: true, value: JSON.parse(row.value) });
            } catch (e) {
                res.json({ success: true, value: row.value });
            }
        } else {
            res.json({ success: true, value: null });
        }
    });
});

app.put('/api/state/:key', (req, res) => {
    const { key } = req.params;
    const { value } = req.body;
    const valueStr = typeof value === 'object' ? JSON.stringify(value) : value;

    fileDb.run(
        "INSERT INTO system_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [key, valueStr],
        function (err) {
            if (err) return res.status(500).json({ success: false, error: err.message });
            res.json({ success: true });
        }
    );
});

// ==========================================
// جدول التقارير (نماذج الأساتذة)
// ==========================================
fileDb.run(`CREATE TABLE IF NOT EXISTS teacher_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER,
    teacher_name TEXT,
    report_type TEXT,
    student_id INTEGER,
    student_name TEXT,
    class_name TEXT,
    subject TEXT,
    session_time TEXT,
    session_day TEXT,
    session_hour TEXT,
    reasons TEXT,
    suggestion TEXT,
    school_name TEXT,
    wilaya TEXT,
    academic_year TEXT,
    status TEXT DEFAULT 'pending',
    actions_taken TEXT,
    dob TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id),
    FOREIGN KEY (student_id) REFERENCES students(id)
)`);

// ضمان وجود الأعمدة الجديدة في حالة كان الجدول منشأ سابقاً
fileDb.run("ALTER TABLE teacher_reports ADD COLUMN actions_taken TEXT", () => { });
fileDb.run("ALTER TABLE teacher_reports ADD COLUMN dob TEXT", () => { });



app.listen(port, () => {
    console.log(`Node server is running on port ${port}`);
});
