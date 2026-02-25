// التحقق من صحة النموذج وإدارة التنقل عبر قاعدة بيانات Node.js
// --- شرح لحل مشكلة Failed to fetch نهائيا على الاستضافات ---
// المشكلة أن الرابط كان ثابتاً وملكوماً للجهاز المحلي (127.0.0.1) فقط.
// 1. إذا قمت برفع المشروع كاملاً (الواجهة والسيرفر Node.js معاً) على استضافة مثل Render، سيعمل هذا الرمز التلقائي ممتازاً.
// 2. إذا رفعت فقط "الواجهة HTML" على استضافة (مثل Netlify\Vercel) والباك إند (Node.js) على استضافة أخرى.. يجب وضع رابط الباك إند الحقيقي هنا، وضعته ديناميكياً لتفادي الخطأ.

// ضع رابط الباك إند هنا إذا كنت تستخدم استضافتين منفصلتين للمشروع (مثل: 'https://myserver-api.render.com/api')
// اتركه فارغاً إذا كنت رفعت المشروع من مجلد واحد على استضافة تستخدم سيرفر Node.js المرفق
const HOSTED_BACKEND_URL = 'https://dannielle-unrapturous-organizedly.ngrok-free.dev/api';

let API_URL = '';
if (HOSTED_BACKEND_URL) {
    API_URL = HOSTED_BACKEND_URL;
} else {
    // تحديد الرابط ديناميكياً ليناسبك إن كنت تشغله من جهازك محليا للمعاينة أو على السيرفر المجاني الموحد
    // عند العمل محلياً كملفات HTML (بدون سيرفر محلي) يكون origin = 'null' و hostname = '' لذلك نستخدم 127.0.0.1 كافتراضي للمحلي
    let origin = window.location.origin;
    if (origin === 'null' || origin.includes('file://')) {
        API_URL = 'http://127.0.0.1:3000/api';
    } else if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
        API_URL = 'http://127.0.0.1:3000/api';
    } else {
        API_URL = origin + '/api';
    }
}

// دالة مساعدة لجلب البيانات مع معالجة أفضل للأخطاء
async function fetchWithErrorHandling(url, options = {}) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            // محاولة قراءة رسالة الخطأ من الاستجابة
            let errorMessage = `HTTP error! status: ${response.status}`;
            try {
                const errorData = await response.json();
                if (errorData.error) {
                    errorMessage = errorData.error;
                }
            } catch (e) {
                // إذا فشلت قراءة JSON، نستخدم رسالة الخطأ الافتراضية
            }
            throw new Error(errorMessage);
        }
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error);
        throw error;
    }
}

document.addEventListener('DOMContentLoaded', function () {

    // ---------------------------------------------------------------------------------
    // تسجيل الدخول (عن طريق الباك إند)
    // ---------------------------------------------------------------------------------
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const role = document.getElementById('role').value;

            if (!email || !password || !role) {
                alert('يرجى ملء جميع الحقول');
                return;
            }

            try {
                const data = await fetchWithErrorHandling(`${API_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password, role })
                });

                if (data.success) {
                    // حفظ معلومات المستخدم في localStorage
                    localStorage.setItem('currentUser', JSON.stringify({
                        email: data.user.email,
                        role: data.user.role,
                        name: data.user.name,
                        id: data.user.id,
                        assigned_class: data.user.assigned_class // حفظ القسم المسند
                    }));
                    window.location.href = 'dashboard.html';
                } else {
                    alert(data.message || 'بيانات الدخول غير صحيحة');
                }
            } catch (error) {
                console.error('Login error:', error);
                if (error.message.includes('Failed to fetch')) {
                    alert('لا يمكن الاتصال بالخادم. يرجى التأكد من تشغيل الخادم على المنفذ 3000.');
                } else {
                    alert('حدث خطأ في الاتصال بالخادم: ' + error.message);
                }
            }
        });
    }

    // إعداد فورم إرسال الرسالة
    const sendMessageForm = document.getElementById('sendMessageForm');
    if (sendMessageForm) {
        sendMessageForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            let receiver_id = null;
            if (_currentReceiverType === 'teacher') {
                receiver_id = document.getElementById('msg-teacher-receiver').value;
            } else if (_currentReceiverType === 'admin') {
                receiver_id = document.getElementById('msg-admin-receiver').value;
            } else if (_currentReceiverType === 'parent') {
                receiver_id = document.getElementById('msg-parent-receiver').value;
            }

            const subject = document.getElementById('msg-subject').value;
            const body = document.getElementById('msg-body').value;
            const user = JSON.parse(localStorage.getItem('currentUser'));

            if (!receiver_id) {
                if (_currentReceiverType === 'parent') {
                    alert('الرجاء البحث عن تلميذ واختيار ولي أمره');
                } else if (_currentReceiverType === 'teacher') {
                    alert('الرجاء اختيار الأستاذ المستلم');
                } else if (_currentReceiverType === 'admin') {
                    alert('الرجاء اختيار الإدارة المستلمة');
                } else {
                    alert('الرجاء اختيار المرسل إليه');
                }
                return;
            }

            const btn = document.getElementById('btn-send-msg');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري الإرسال...';

            try {
                const data = await fetchWithErrorHandling(`${API_URL}/messages`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sender_email: user.email,
                        receiver_id: receiver_id,
                        subject: subject,
                        body: body
                    })
                });

                if (data.success) {
                    if (data.status === 'pending') {
                        alert('تم إرسال الرسالة بنجاح، وهي قيد المراجعة الإدارية من طرف المدير قبل إيصالها للأستاذ.');
                    } else {
                        alert('تم إرسال الرسالة بنجاح!');
                    }
                    const modal = bootstrap.Modal.getInstance(document.getElementById('newMessageModal'));
                    modal.hide();
                    sendMessageForm.reset();
                    initNewMessageModal(); // إعادة تهيئة الحالة
                    // تحديث قائمة المرسل إذا كنا فاتحينها
                    loadMessages('sent');
                } else {
                    alert('فشل في إرسال الرسالة');
                }
            } catch (error) {
                alert('حدث خطأ في الاتصال بالخادم المرجعي');
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-paper-plane ms-1"></i> إرسال';
            }
        });
    }

    // إعداد فورم إضافة حساب جديد
    const registerAccountForm = document.getElementById('registerAccountForm');
    if (registerAccountForm) {
        registerAccountForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const btn = document.getElementById('btn-reg-account');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري الإنشاء...';

            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const role = document.getElementById('reg-role').value;

            try {
                const data = await fetchWithErrorHandling(`${API_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password, role, isFromAdmin: true })
                });

                if (data.success) {
                    alert('تم إضافة الحساب وتفعيله بنجاح!');
                    registerAccountForm.reset();
                    bootstrap.Modal.getInstance(document.getElementById('newAccountModal')).hide();
                    loadAdminAccounts(); // تحديث القوائم فوراً
                } else {
                    alert('فشل: ' + data.message);
                }
            } catch (err) {
                console.error('Register error:', err);
                if (err.message.includes('Failed to fetch')) {
                    alert('لا يمكن الاتصال بالخادم. يرجى التأكد من تشغيل الخادم على المنفذ 3000.');
                } else {
                    alert('خطأ في الاتصال بالخادم!');
                }
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-save ms-1"></i> إنشاء الحساب';
            }
        });
    }

    // إعداد فورم التسجيل (من صفحة التسجيل)
    const registerForm = document.getElementById('registerForm');
    const regRoleSelect = document.getElementById('regRole');
    const childrenSection = document.getElementById('childrenSection');
    const addAnotherChildBtn = document.getElementById('addAnotherChildBtn');

    // إظهار/إخفاء قسم الأبناء بناءً على الدور
    if (regRoleSelect && childrenSection) {
        regRoleSelect.addEventListener('change', function () {
            if (this.value === 'parent') {
                childrenSection.style.display = 'block';
            } else {
                childrenSection.style.display = 'none';
            }
        });
    }

    // إضافة حقول إبن إضافي
    if (addAnotherChildBtn) {
        addAnotherChildBtn.addEventListener('click', function () {
            const container = document.getElementById('childrenContainer');
            const newEntry = document.createElement('div');
            newEntry.className = 'child-entry row g-2 mb-2';
            newEntry.innerHTML = `
                <div class="col-5">
                    <input type="text" class="form-control child-number" placeholder="الرقم المدرسي">
                </div>
                <div class="col-5">
                    <input type="text" class="form-control child-name" placeholder="الاسم الأول">
                </div>
                <div class="col-2">
                    <button type="button" class="btn btn-outline-danger w-100 h-100" onclick="this.parentElement.parentElement.remove()"><i class="fas fa-trash"></i></button>
                </div>
            `;
            container.appendChild(newEntry);
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const btn = registerForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري الإنشاء والتحقق...';

            const name = document.getElementById('fullName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const role = document.getElementById('regRole').value;

            if (password !== confirmPassword) {
                alert('كلمتي المرور غير متطابقتين');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check-circle ms-2"></i>إنشاء حساب';
                return;
            }

            // جمع بيانات الأبناء إذا كان ولي أمر
            let children = [];
            if (role === 'parent') {
                const entries = document.querySelectorAll('.child-entry');
                entries.forEach(entry => {
                    const studentNumber = entry.querySelector('.child-number').value.trim();
                    const firstName = entry.querySelector('.child-name').value.trim();
                    if (studentNumber && firstName) {
                        children.push({ student_number: studentNumber, first_name: firstName });
                    }
                });

                if (children.length === 0) {
                    alert('يرجى إدخال بيانات إبن واحد على الأقل لربط الحساب. (الرقم المدرسي والاسم الأول)');
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-check-circle ms-2"></i>إنشاء حساب';
                    return;
                }
            }

            try {
                const data = await fetchWithErrorHandling(`${API_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password, role, isFromAdmin: false, children })
                });

                if (data.success) {
                    alert('تم إنشاء الحساب بنجاح وربط الأبناء! بانتظار موافقة الإدارة الآن.');
                    window.location.href = 'login.html';
                } else {
                    alert('تحذير: ' + data.message);
                }
            } catch (err) {
                console.error('Register error:', err);
                if (err.message.includes('Failed to fetch')) {
                    alert('لا يمكن الاتصال بالخادم. يرجى التأكد من تشغيل الخادم على المنفذ 3000.');
                } else {
                    alert('خطأ في الاتصال بالخادم!');
                }
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check-circle ms-2"></i>إنشاء حساب';
            }
        });
    }

    // إعداد واجهة لوحة التحكم إذا كنا في صفحة dashboard.html
    if (window.location.pathname.includes('dashboard.html')) {
        checkSession();
        applyRolePermissions();
        initDashboardNavigation();
        displayCurrentDate();
        loadAdminMetrics(); // جلب احصائيات الواجهة الرئيسية

        const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
        if (user.role === 'parent') {
            loadParentChildren();
            // جلب الغيابات لتحديث شارة النظرة العامة
            fetchWithErrorHandling(`${API_URL}/parent/${user.id}/attendances`)
                .then(atts => {
                    const b = document.getElementById('parent-absences-count');
                    if (b) b.innerText = atts.length || 0;
                })
                .catch((error) => {
                    console.error('Error fetching parent attendances:', error);
                });
        } else if (user.role === 'teacher') {
            // تحديث بيانات الأستاذ عند الدخول للتأكد من ظهور القسم المسند فوراً
            fetchWithErrorHandling(`${API_URL}/admin/users`)
                .then(users => {
                    const freshUser = users.find(u => u.id === user.id);
                    if (freshUser) {
                        user.assigned_class = freshUser.assigned_class;
                        localStorage.setItem('currentUser', JSON.stringify(user));
                    }
                    loadTeacherDashboard();
                    populateTeacherClasses();
                }).catch((error) => {
                    console.error('Error fetching teacher data:', error);
                    loadTeacherDashboard();
                    populateTeacherClasses();
                });
        }

        // إعداد استيراد ملف الإكسل
        const excelFileInput = document.getElementById('excelFileInput');
        if (excelFileInput) {
            excelFileInput.addEventListener('change', handleExcelImport);
        }

        // تحديث شارة التنبيهات دورياً
        refreshMessageBadge();
        setInterval(refreshMessageBadge, 15000);

        // إعداد فورم الموزاظبة العامة
        const recordAttendanceForm = document.getElementById('recordAttendanceForm');
        if (recordAttendanceForm) {
            recordAttendanceForm.addEventListener('submit', async function (e) {
                e.preventDefault();
                const student_number = document.getElementById('att-student-number').value.trim();
                const date = document.getElementById('att-date').value;
                const type = document.getElementById('att-type').value;
                const justified = document.getElementById('att-justified').checked;
                const note = document.getElementById('att-note').value;
                const btn = document.getElementById('btn-record-attendance');

                if (!student_number || !date) { alert("أدخل بيانات الطالب والتاريخ"); return; }

                btn.disabled = true;
                try {
                    // أولا نحتاج معرف الطالب انطلاقا من الرقم
                    const students = await fetchWithErrorHandling(`${API_URL}/admin/students`);
                    const student = students.find(s => s.student_number === student_number);
                    if (!student) {
                        alert("لا يوجد طالب بهذا الرقم المدرسي.");
                        btn.disabled = false;
                        return;
                    }

                    const d = await fetchWithErrorHandling(`${API_URL}/attendances`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            student_id: student.id, date, type, justified, note
                        })
                    });
                    if (d.success) {
                        alert("تم تسجيل الغياب وإرسال إشعار فوري لولي الأمر بنجاح!");
                        recordAttendanceForm.reset();
                        bootstrap.Modal.getInstance(document.getElementById('newAttendanceModal')).hide();
                        loadAdminAttendances();
                        loadAdminMetrics();
                    } else { alert("فشل الإضافة: " + d.error); }
                } catch (err) { alert("خطأ بالاتصال بالخادم"); }
                finally { btn.disabled = false; }
            });
        }
    }
});

// ---------------------------------------------------------------------------------
// دوال المساعدة للتوثيق وتعديل الصلاحيات
// ---------------------------------------------------------------------------------

function checkSession() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    const user = JSON.parse(currentUser);
    const nameElement = document.getElementById('user-display-name');
    if (nameElement) {
        nameElement.innerText = user.name || 'مستخدم';
    }

    const roleBadge = document.getElementById('user-role-badge');
    if (roleBadge) {
        roleBadge.innerText = user.name.includes('المدير') ? 'المدير' : (user.role === 'teacher' ? 'أستاذ' : 'ولي أمر');
        const color = user.role === 'admin' ? 'danger' : (user.role === 'teacher' ? 'success' : 'info');
        roleBadge.className = `badge bg-${color}-subtle text-${color} border border-${color} border-opacity-25 me-2`;
    }
}

function applyRolePermissions() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const role = user.role || 'guest';

    document.querySelectorAll('.auth-item').forEach(item => {
        const itemRoles = item.getAttribute('data-roles') || '';
        const roles = itemRoles.split(',').map(r => r.trim());
        item.style.display = roles.includes(role) ? 'block' : 'none';
    });

    document.querySelectorAll('.auth-content').forEach(content => {
        const itemRoles = content.getAttribute('data-roles') || '';
        const roles = itemRoles.split(',').map(r => r.trim());
        content.style.display = roles.includes(role) ? 'block' : 'none';
    });
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

function displayCurrentDate() {
    const dateEl = document.getElementById('current-date-display');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = new Date().toLocaleDateString('ar-DZ', options);
    }
}

async function loadParentChildren() {
    const container = document.getElementById('parentChildrenContainer');
    const badge = document.getElementById('childrenCountBadge');
    if (!container) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'parent') return;

    try {
        const children = await fetchWithErrorHandling(`${API_URL}/parent/${user.id}/children`);

        if (badge) badge.textContent = `${children.length} طفل`;

        if (children.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4 text-warning">
                    <i class="fas fa-user-slash fa-3x mb-3 opacity-50"></i><br>
                    لم يتم العثور على أبناء مرتبطين بهذا الحساب.<br>
                    <small>يرجى التواصل مع الإدارة للتأكد من الرقم المدرسي.</small>
                </div>`;
            return;
        }

        container.innerHTML = '';
        children.forEach(child => {
            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(child.first_name + ' ' + child.last_name)}&background=0D8ABC&color=fff&rounded=true`;

            const card = document.createElement('div');
            card.className = "d-flex align-items-center p-3 border rounded mb-3 bg-white hover-shadow transition-all";
            card.innerHTML = `
                <img src="${avatarUrl}" alt="Avatar" class="custom-avatar me-3 border border-2 border-primary border-opacity-25" style="width: 70px; height: 70px;">
                <div>
                    <h4 class="fw-bold mb-1 text-dark">${child.first_name} ${child.last_name}</h4>
                    <p class="text-muted mb-0 small"><i class="fas fa-tag me-1"></i>الرقم المدرسي: <span class="text-primary fw-bold">${child.student_number}</span></p>
                    <p class="text-muted mb-0 small"><i class="fas fa-chalkboard me-1"></i>القسم: <span class="badge bg-secondary-subtle text-secondary border border-secondary border-opacity-25">${child.class_name || 'غير محدد'}</span></p>
                </div>
                <div class="ms-auto">
                    <button class="btn btn-sm btn-outline-primary rounded-pill px-3" onclick="openStudentProfile('${child.id || child.student_number}', true)">
                        <i class="fas fa-file-invoice ms-1"></i> عرض ملف التلميذ وملء الاستمارة
                    </button>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (err) {
        console.error("LoadParentChildren Error:", err);
        container.innerHTML = `<div class="text-danger text-center"><i class="fas fa-exclamation-circle me-1"></i>فشل في جلب بيانات الأبناء</div>`;
    }
}

async function loadTeacherDashboard() {
    const section = document.getElementById('teacherAssignedSection');
    const list = document.getElementById('teacherClassesList');
    const countBadge = document.getElementById('teacher-classes-count');
    if (!section || !list) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.assigned_class) {
        section.style.display = 'none';
        if (countBadge) countBadge.textContent = '0';
        return;
    }

    // إظهار القسم
    section.style.display = 'block';

    // تقسيم الأقسام إذا كانت متعددة (مستقبلاً) ولكن حالياً نعتبرها قيمة واحدة
    const classes = user.assigned_class.split(',').map(c => c.trim());
    if (countBadge) countBadge.textContent = classes.length;

    list.innerHTML = '';
    classes.forEach(cls => {
        const col = document.createElement('div');
        col.className = 'col-md-4';
        col.innerHTML = `
            <div class="card border-0 bg-light shadow-sm h-100">
                <div class="card-body text-center py-4">
                    <div class="icon-shape bg-primary text-white rounded-circle mb-3 mx-auto" style="width: 50px; height: 50px; line-height: 50px;">
                        <i class="fas fa-chalkboard fa-lg"></i>
                    </div>
                    <h5 class="fw-bold mb-1">${cls}</h5>
                    <p class="text-muted small mb-3">الصف الدراسي المسند إليك</p>
                    <button class="btn btn-sm btn-primary rounded-pill px-4" onclick="alert('سيتم فتح سجل غيابات قسم ${cls} قريباً')">دخول السجل</button>
                </div>
            </div>
        `;
        list.appendChild(col);
    });
}

function populateTeacherClasses() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (!user || user.role !== 'teacher' || !user.assigned_class) return;

    const classes = user.assigned_class.split(',').map(c => c.trim());
    const selects = document.querySelectorAll('.teacher-class-select');

    selects.forEach(select => {
        // الاحتفاظ بالخيار الأول (اختر القسم)
        const firstOption = select.options[0];
        select.innerHTML = '';
        if (firstOption) select.appendChild(firstOption);

        classes.forEach(cls => {
            if (cls) {
                const opt = document.createElement('option');
                opt.value = cls;
                opt.textContent = cls;
                select.appendChild(opt);
            }
        });
    });
}

async function loadTeacherClassStudents(type) {
    const select = document.getElementById(`teacher-${type}-class-select`);
    const list = document.getElementById(`teacher-${type}-students-list`);
    const btn = document.getElementById(`btn-load-${type}-students`);

    if (!select || !list) return;

    const className = select.value;
    if (!className) {
        alert('يرجى اختيار القسم أولاً');
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري التحميل...';
    }

    try {
        const students = await fetchWithErrorHandling(`${API_URL}/students/by-class?class_name=${encodeURIComponent(className)}`);

        if (type === 'notes') {
            const container = document.getElementById('teacher-notes-students-container');
            const placeholder = document.getElementById('teacher-notes-placeholder');
            if (container) container.style.display = 'block';
            if (placeholder) placeholder.style.display = 'none';
        }

        list.innerHTML = '';
        if (students.length === 0) {
            list.innerHTML = `<tr><td colspan="4" class="text-center text-warning p-4">لا يوجد طلاب في هذا القسم</td></tr>`;
            return;
        }

        students.forEach(student => {
            const tr = document.createElement('tr');
            if (type === 'grades') {
                tr.innerHTML = `
                    <td class="fw-bold text-dark">${student.first_name} ${student.last_name}</td>
                    <td><input type="number" class="form-control form-control-sm w-75 student-grade-input" id="grade-${student.id}" placeholder=".. / 20" min="0" max="20" step="0.25"></td>
                    <td><input type="text" class="form-control form-control-sm student-grade-note" id="note-${student.id}" placeholder="ملاحظة..."></td>
                    <td><button class="btn btn-sm btn-success rounded-pill px-3" onclick="saveGrade(${student.id}, '${student.first_name}')"><i class="fas fa-save ms-1"></i>حفظ</button></td>
                `;
            } else {
                tr.innerHTML = `
                    <td class="fw-bold text-dark">${student.first_name} ${student.last_name}</td>
                    <td><input type="text" class="form-control form-control-sm student-behavior-note" id="behavioral-${student.id}" placeholder="مثال: تلميذ منضبط ومثابر"></td>
                    <td><small class="text-muted">${new Date().toLocaleDateString('ar-DZ')}</small></td>
                    <td><button class="btn btn-sm btn-info text-white rounded-pill px-3" onclick="saveBehavioralNote(${student.id}, '${student.first_name}')"><i class="fas fa-plus ms-1"></i>إضافة</button></td>
                `;
            }
            list.appendChild(tr);
        });
    } catch (err) {
        console.error("LoadStudents Error:", err);
        list.innerHTML = `<tr><td colspan="4" class="text-center text-danger p-4">حدث خطأ في جلب البيانات</td></tr>`;
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = type === 'notes' ? 'عرض طلاب القسم' : 'تحميل القائمة';
        }
    }
}

async function saveGrade(studentId, studentName) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const score = document.getElementById(`grade-${studentId}`).value;
    const note = document.getElementById(`note-${studentId}`).value;
    const subject = document.getElementById('teacher-subject').value || 'مادة عامة';
    const evalType = document.getElementById('teacher-evaluation-type').value;

    if (!score) { alert('يرجى إدخال النقطة'); return; }

    try {
        const res = await fetch(`${API_URL}/teacher/grades`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_id: studentId,
                teacher_id: user.id,
                subject: subject,
                evaluation_type: evalType,
                score: score,
                note: note
            })
        });
        const d = await res.json();
        if (d.success) {
            alert(`تم حفظ نقطة الطالب ${studentName} وإرسال إشعار فوري لولي أمره.`);
        } else {
            alert('فشل حفظ البيانات: ' + (d.error || 'خطأ غير معروف'));
        }
    } catch (err) {
        console.error(err);
        alert('خطأ في حفظ البيانات');
    }
}

async function saveBehavioralNote(studentId, studentName) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const note = document.getElementById(`behavioral-${studentId}`).value;

    if (!note) { alert('يرجى كتابة الملاحظة'); return; }

    try {
        const res = await fetch(`${API_URL}/teacher/behavioral-notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_id: studentId,
                teacher_id: user.id,
                note: note
            })
        });
        const d = await res.json();
        if (d.success) {
            alert(`تم تسجيل الملاحظة لـ ${studentName} وستظهر ببريد ولي أمره.`);
            document.getElementById(`behavioral-${studentId}`).value = '';
        }
    } catch (err) { alert('خطأ في الاتصال'); }
}

async function loadParentResults() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const container = document.getElementById('parent-results-container');
    if (!container) return;

    try {
        const res = await fetch(`${API_URL}/parent/${user.id}/results`);
        const results = await res.json();

        if (results.length === 0) {
            container.innerHTML = '<div class="alert alert-light text-center py-4 border">لا توجد نقاط مسجلة حالياً لأبنائكم.</div>';
            return;
        }

        let html = '';
        // تجميع النتائج حسب الابن
        const studentIds = [...new Set(results.map(r => r.student_id))];

        studentIds.forEach(sid => {
            const sResults = results.filter(r => r.student_id === sid);
            const sName = sResults[0].first_name + ' ' + sResults[0].last_name;

            html += `
                <div class="card border-0 shadow-sm mb-4">
                    <div class="card-header bg-white py-3">
                        <h5 class="fw-bold mb-0 text-primary"><i class="fas fa-user-graduate ms-2"></i>كشف نقاط: ${sName}</h5>
                    </div>
                    <div class="card-body p-0">
                        <table class="table table-hover mb-0 align-middle">
                            <thead class="table-light">
                                <tr>
                                    <th>المادة</th>
                                    <th>الأستاذ</th>
                                    <th>النوع</th>
                                    <th>النقطة</th>
                                    <th>الملاحظة</th>
                                    <th>التاريخ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${sResults.map(r => `
                                    <tr>
                                        <td class="fw-bold">${r.subject}</td>
                                        <td>${r.teacher_name}</td>
                                        <td><span class="badge bg-secondary-subtle text-secondary">${r.evaluation_type}</span></td>
                                        <td class="fw-bold text-success" style="font-size: 1.1rem;">${r.score} / 20</td>
                                        <td><small>${r.note || '-'}</small></td>
                                        <td><small class="text-muted">${new Date(r.timestamp).toLocaleDateString('ar-DZ')}</small></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    } catch (err) { container.innerHTML = '<div class="text-danger">فشل تحميل النتائج.</div>'; }
}

async function loadParentAttendance() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const container = document.getElementById('parent-attendance-container');
    if (!container) return;

    try {
        const res = await fetch(`${API_URL}/parent/${user.id}/attendances`);
        const attendances = await res.json();

        if (attendances.length === 0) {
            container.innerHTML = '<div class="alert alert-success text-center py-4 border"><i class="fas fa-check-circle ms-2 text-success"></i>لا توجد أي غيابات مسجلة لأبنائكم. مواظبتهم ممتازة!</div>';
            return;
        }

        let html = '';
        const studentIds = [...new Set(attendances.map(a => a.student_id))];

        studentIds.forEach(sid => {
            const sAttendances = attendances.filter(a => a.student_id === sid);
            const sName = sAttendances[0].first_name + ' ' + sAttendances[0].last_name;

            html += `
                <div class="card border-0 shadow-sm mb-4">
                    <div class="card-header bg-white py-3">
                        <h5 class="fw-bold mb-0 text-danger"><i class="fas fa-user-clock ms-2"></i>سجل غيابات: ${sName}</h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0 align-middle">
                                <thead class="table-light">
                                    <tr>
                                        <th>التاريخ</th>
                                        <th>النوع</th>
                                        <th>التبرير</th>
                                        <th>الملاحظة</th>
                                        <th>الإجراء</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${sAttendances.map(a => `
                                        <tr>
                                            <td class="fw-bold" dir="ltr">${a.date}</td>
                                            <td><span class="badge bg-${a.type.includes('غياب') ? 'danger' : 'warning'}"><i class="fas fa-${a.type.includes('غياب') ? 'user-slash' : 'clock'} ms-1"></i>${a.type}</span></td>
                                            <td>${a.justified ? '<span class="text-success fw-bold"><i class="fas fa-check-circle ms-1"></i>نعم (بعذر)</span>' : '<span class="text-danger fw-bold"><i class="fas fa-exclamation-triangle ms-1"></i>لا (غير مبرر)</span>'}</td>
                                            <td><small class="text-muted">${a.note || '-'}</small></td>
                                            <td>
                                                ${!a.justified ? `
                                                    <button class="btn btn-sm btn-primary" onclick="openJustificationModal(${a.id}, '${a.date}', '${a.type}')">
                                                        <i class="fas fa-file-medical-alt ms-1"></i>تبرير
                                                    </button>
                                                ` : '-'}
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;

        const totalAbsBadge = document.getElementById('parent-absences-count');
        if (totalAbsBadge) totalAbsBadge.innerText = attendances.length;

    } catch (err) {
        container.innerHTML = '<div class="text-danger text-center"><i class="fas fa-exclamation-triangle ms-2"></i>فشل تحميل سجل الغيابات.</div>';
    }
}

// تحميل الغيابات غير المبررة في نافذة التبرير
async function loadUnjustifiedAbsences() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const select = document.getElementById('absenceSelect');
    select.innerHTML = '<option value="">جاري التحميل...</option>';

    try {
        const res = await fetch(`${API_URL}/parent/${user.id}/attendances`);
        const attendances = await res.json();
        const unjustified = attendances.filter(a => !a.justified);

        select.innerHTML = '<option value="">اختر الغياب المراد تبريره...</option>';

        if (unjustified.length === 0) {
            select.innerHTML = '<option value="" disabled>لا توجد غيابات غير مبررة</option>';
            return;
        }

        unjustified.forEach(a => {
            const option = document.createElement('option');
            option.value = a.id;
            option.textContent = `${a.date} - ${a.type} (${a.first_name} ${a.last_name})`;
            select.appendChild(option);
        });
    } catch (err) {
        select.innerHTML = '<option value="" disabled>فشل تحميل الغيابات</option>';
    }
}

// فتح نافذة التبرير مع تحديد الغياب المحدد
function openJustificationModal(absenceId, date, type) {
    const modal = new bootstrap.Modal(document.getElementById('justificationModal'));
    const select = document.getElementById('absenceSelect');

    // تحميل الغيابات غير المبررة
    loadUnjustifiedAbsences().then(() => {
        // تحديد الغياب المطلوب
        select.value = absenceId;
        // فتح النافذة
        modal.show();
    });
}

// معالجة نموذج تبرير الغياب
document.getElementById('justificationForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const absenceId = document.getElementById('absenceSelect').value;
    const reason = document.getElementById('absenceReason').value;
    const parentAbsenceReason = document.getElementById('parentAbsenceReason').value;
    const justificationType = document.querySelector('input[name="justificationType"]:checked').value;

    if (!absenceId || !reason) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    // إذا كان التبرير شخصياً، يجب إدخال سبب عدم الحضور
    if (justificationType === 'personal' && !parentAbsenceReason) {
        alert('يرجى إدخال سبب عدم الحضور للمؤسسة');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/attendances/${absenceId}/justify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                reason: reason,
                parent_absence_reason: parentAbsenceReason,
                justification_type: justificationType
            })
        });

        const data = await res.json();

        if (data.success) {
            alert('تم إرسال التبرير بنجاح!');
            // إغلاق النافذة
            bootstrap.Modal.getInstance(document.getElementById('justificationModal')).hide();
            // إعادة تحميل سجل الغيابات
            loadParentAttendance();
            // إفراغ النموذج
            document.getElementById('justificationForm').reset();
        } else {
            alert('فشل إرسال التبرير: ' + (data.error || 'حدث خطأ ما'));
        }
    } catch (err) {
        alert('حدث خطأ أثناء إرسال التبرير');
        console.error('Error:', err);
    }
});

// ---------------------------------------------------------------------------------
// دوال المراسلات (رسائل الوارد و المرسل وتعبئة جهات الاتصال)
// ---------------------------------------------------------------------------------

// ═══════════════════════════════════════════════
// نظام إنشاء رسالة جديدة (الذكي)
// ═══════════════════════════════════════════════

let _currentReceiverType = null;  // 'teacher' | 'parent'
let _searchTimer = null;           // debounce timer

// تهيئة modal الرسالة الجديدة عند فتحه
function initNewMessageModal() {
    _currentReceiverType = null;
    // إعادة الحالة
    ['teacher-receiver-section', 'admin-receiver-section', 'parent-receiver-section', 'message-body-section'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    document.getElementById('student-search-input').value = '';
    document.getElementById('student-search-results').innerHTML = '';
    document.getElementById('selected-parent-card').style.display = 'none';
    document.getElementById('msg-parent-receiver').value = '';
    document.getElementById('msg-subject').value = '';
    document.getElementById('msg-body').value = '';
    document.getElementById('pending-notice').style.display = 'none';

    // إعادة تنسيق أزرار الاختيار
    ['recv-type-teacher', 'recv-type-admin', 'recv-type-parent'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.style.border = '2px solid #e2e8f0';
            btn.style.background = '#f8fafc';
            btn.style.color = '#475569';
        }
    });

    // تطبيق الصلاحيات على الأزرار
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');

    // إخفاء زر الأساتذة في حسابات الأساتذة
    const teacherOption = document.getElementById('recv-type-teacher');
    if (teacherOption) {
        if (user.role === 'teacher') {
            teacherOption.style.display = 'none';
        } else {
            teacherOption.style.display = 'flex';
        }
    }

    // إخفاء زر ولي أمر في حسابات أولياء الأمور
    const parentOption = document.getElementById('recv-type-parent');
    if (parentOption) {
        if (user.role === 'parent') {
            parentOption.style.display = 'none';
        } else {
            parentOption.style.display = 'flex';
        }
    }
}

// تغيير نوع المستلم (أساتذة / إدارة / ولي أمر)
async function setReceiverType(type) {
    _currentReceiverType = type;

    // تنسيق الأزرار
    const activeStyle = { border: '2px solid #0e7f7f', background: '#f0fdfa', color: '#0e7f7f' };
    const inactiveStyle = { border: '2px solid #e2e8f0', background: '#f8fafc', color: '#475569' };

    ['teacher', 'admin', 'parent'].forEach(t => {
        const btn = document.getElementById(`recv-type-${t}`);
        if (!btn) return;
        const s = t === type ? activeStyle : inactiveStyle;
        btn.style.border = s.border;
        btn.style.background = s.background;
        btn.style.color = s.color;
    });

    // إخفاء/إظهار الأقسام
    document.getElementById('teacher-receiver-section').style.display = type === 'teacher' ? 'block' : 'none';
    document.getElementById('admin-receiver-section').style.display = type === 'admin' ? 'block' : 'none';
    document.getElementById('parent-receiver-section').style.display = type === 'parent' ? 'block' : 'none';
    document.getElementById('message-body-section').style.display = 'block';

    // تنبيه ولي←أستاذ
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const notice = document.getElementById('pending-notice');
    if (notice) notice.style.display = (user.role === 'parent' && type === 'teacher') ? 'block' : 'none';

    // إذا اختار أساتذة → تحميل قائمة الأساتذة
    if (type === 'teacher') {
        await loadTeachersList();
    }
    // إذا اختار إدارة → تحميل قائمة الإدارة
    else if (type === 'admin') {
        await loadAdminsList();
    }
}

// تحميل قائمة الإدارة
async function loadAdminsList() {
    const select = document.getElementById('msg-admin-receiver');
    if (!select) return;
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    select.innerHTML = '<option value="">جاري تحميل الإدارة...</option>';

    try {
        const res = await fetch(`${API_URL}/users?email=${user.email}&role=${user.role}`);
        const users = await res.json();
        const admins = Array.isArray(users)
            ? users.filter(u => u.role === 'admin')
            : [];

        if (admins.length === 0) {
            select.innerHTML = '<option value="" disabled>لا يوجد إدارة متاحة</option>';
            return;
        }

        select.innerHTML = '<option value="">اختر الإدارة المستلمة...</option>';
        admins.forEach(a => {
            const op = document.createElement('option');
            op.value = a.id;
            op.textContent = a.name;
            select.appendChild(op);
        });
    } catch {
        select.innerHTML = '<option value="" disabled>خطأ في التحميل</option>';
    }
}

// تحميل قائمة الأساتذة
async function loadTeachersList() {
    const select = document.getElementById('msg-teacher-receiver');
    if (!select) return;
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    select.innerHTML = '<option value="">جاري تحميل الأساتذة...</option>';

    try {
        const res = await fetch(`${API_URL}/users?email=${user.email}&role=${user.role}`);
        const users = await res.json();
        let teachers = Array.isArray(users)
            ? users.filter(u => u.role === 'teacher' || u.role === 'admin')
            : [];

        // إذا كان المستخدم أستاذ، نظهر فقط المدير
        if (user.role === 'teacher') {
            teachers = teachers.filter(t => t.role === 'admin');
        }
        // إذا كان المستخدم ولي أمر، نحصل على أبنائه ثم نحصل على أقسامهم
        else if (user.role === 'parent') {
            try {
                const children = await fetchWithErrorHandling(`${API_URL}/parent/${user.id}/children`);
                // استخراج الأقسام الفريدة من أبناء ولي الأمر
                const childClasses = [...new Set(children.map(child => child.class_name).filter(c => c))];

                // تصفية الأساتذة بناءً على الأقسام
                if (childClasses.length > 0) {
                    teachers = teachers.filter(t => {
                        // المدير يمكنه دائماً أن يكون في القائمة
                        if (t.role === 'admin') return true;
                        // التحقق من أن الأستاذ يدرس في أحد أقسام أبناء ولي الأمر
                        if (t.assigned_class) {
                            const teacherClasses = t.assigned_class.split(',').map(c => c.trim());
                            return teacherClasses.some(tc => childClasses.includes(tc));
                        }
                        return false;
                    });
                } else {
                    // إذا لم يكن لأبناء ولي الأمر أقسام، نظهر فقط المدير
                    teachers = teachers.filter(t => t.role === 'admin');
                }
            } catch (error) {
                console.error('Error fetching children:', error);
                // في حالة الخطأ، نظهر فقط المدير
                teachers = teachers.filter(t => t.role === 'admin');
            }
        }

        if (teachers.length === 0) {
            select.innerHTML = '<option value="" disabled>لا يوجد أساتذة متاحون</option>';
            return;
        }

        // فصل الأساتذة والإدارة
        const admins = teachers.filter(t => t.role === 'admin');
        const teachersOnly = teachers.filter(t => t.role === 'teacher');

        select.innerHTML = '<option value="">اختر المستلم...</option>';

        // إضافة قسم الإدارة أولاً
        if (admins.length > 0) {
            const adminGroup = document.createElement('optgroup');
            adminGroup.label = 'الإدارة';
            admins.forEach(t => {
                const op = document.createElement('option');
                op.value = t.id;
                op.textContent = t.name;
                adminGroup.appendChild(op);
            });
            select.appendChild(adminGroup);
        }

        // إضافة قسم الأساتذة
        if (teachersOnly.length > 0) {
            const teacherGroup = document.createElement('optgroup');
            teacherGroup.label = 'الأساتذة';
            teachersOnly.forEach(t => {
                const op = document.createElement('option');
                op.value = t.id;
                op.textContent = t.name;
                teacherGroup.appendChild(op);
            });
            select.appendChild(teacherGroup);
        }
    } catch {
        select.innerHTML = '<option value="" disabled>خطأ في التحميل</option>';
    }
}

// البحث الذكي عن ولي الأمر عبر الطالب
function searchStudentParent(query) {
    clearTimeout(_searchTimer);
    const results = document.getElementById('student-search-results');
    const spinner = document.getElementById('search-spinner');

    if (!query || query.trim().length < 2) {
        results.innerHTML = '';
        return;
    }

    spinner.style.display = 'inline';
    const searchUrl = `${API_URL}/students/search-parent?q=${encodeURIComponent(query.trim())}`;
    console.log('[Search Parent] Requesting:', searchUrl);

    _searchTimer = setTimeout(async () => {
        try {
            const data = await fetchWithErrorHandling(searchUrl);
            console.log('[Search Parent] Response received:', data);
            spinner.style.display = 'none';

            if (!Array.isArray(data) || data.length === 0) {
                results.innerHTML = `
                    <div style="text-align:center;padding:20px;color:#94a3b8;font-size:0.85rem;">
                        <i class="fas fa-search" style="font-size:1.5rem;display:block;margin-bottom:8px;opacity:0.4;"></i>
                        لا توجد نتائج لـ "${query}"
                    </div>`;
                return;
            }

            // إذا كان المستخدم أستاذ، نقوم بتصفية النتائج لعرض فقط تلاميذ أقسامه
            const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
            let filteredData = data;

            if (user.role === 'teacher' && user.assigned_class) {
                const teacherClasses = user.assigned_class.split(',').map(c => c.trim());
                filteredData = data.filter(stu => stu.class_name && teacherClasses.includes(stu.class_name));
            }

            if (!Array.isArray(filteredData) || filteredData.length === 0) {
                // إذا كان المستخدم أستاذ وكانت هناك نتائج في البحث الأصلي ولكن تمت تصفيتها
                if (user.role === 'teacher' && data.length > 0) {
                    results.innerHTML = `
                        <div style="text-align:center;padding:20px;color:#dc2626;font-size:0.85rem;">
                            <i class="fas fa-exclamation-circle" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                            هذا التلميذ غير مسند إليك. يمكنك فقط مراسلة أولياء أمور التلاميذ المسندة إليك.
                        </div>`;
                } else {
                    results.innerHTML = `
                        <div style="text-align:center;padding:20px;color:#94a3b8;font-size:0.85rem;">
                            <i class="fas fa-search" style="font-size:1.5rem;display:block;margin-bottom:8px;opacity:0.4;"></i>
                            لا توجد نتائج لـ "${query}"
                        </div>`;
                }
                return;
            }

            results.innerHTML = '';
            filteredData.forEach(stu => {
                const hasAccount = !!stu.parent_user_id;
                const isActive = stu.parent_status === 'active';
                const isPending = stu.parent_status === 'pending';

                // لون وشارة الحالة
                let statusBadge;
                if (!hasAccount) {
                    statusBadge = `<span style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:50px;padding:2px 8px;font-size:0.68rem;font-weight:700;flex-shrink:0;">
                        <i class="fas fa-times-circle" style="margin-left:3px;"></i>لا يوجد حساب
                    </span>`;
                } else if (isPending) {
                    statusBadge = `<span style="background:#fef3c7;color:#92400e;border:1px solid rgba(245,158,11,0.3);border-radius:50px;padding:2px 8px;font-size:0.68rem;font-weight:700;flex-shrink:0;">
                        <i class="fas fa-hourglass-half" style="margin-left:3px;"></i>بانتظار التفعيل
                    </span>`;
                } else {
                    statusBadge = `<span style="background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;border-radius:50px;padding:2px 8px;font-size:0.68rem;font-weight:700;flex-shrink:0;">
                        <i class="fas fa-check-circle" style="margin-left:3px;"></i>لديه حساب
                    </span>`;
                }

                const card = document.createElement('div');
                card.style.cssText = `
                    display:flex;align-items:center;gap:11px;
                    padding:11px 13px;margin-top:8px;
                    border:1.5px solid ${hasAccount && isActive ? 'rgba(14,127,127,0.2)' : '#e2e8f0'};
                    border-radius:11px;
                    background:${hasAccount && isActive ? '#f0fdfa' : '#f8fafc'};
                    cursor:${hasAccount && isActive ? 'pointer' : 'default'};
                    transition:all 0.18s;
                `;
                if (hasAccount && isActive) {
                    card.onmouseenter = () => { card.style.borderColor = '#0e7f7f'; card.style.boxShadow = '0 3px 12px rgba(14,127,127,0.12)'; };
                    card.onmouseleave = () => { card.style.borderColor = 'rgba(14,127,127,0.2)'; card.style.boxShadow = 'none'; };
                    card.onclick = () => selectParent(stu.parent_user_id, stu.parent_name, stu.parent_email,
                        `${stu.first_name} ${stu.last_name}`, stu.class_name);
                }

                card.innerHTML = `
                    <!-- أيقونة الطالب -->
                    <div style="width:38px;height:38px;border-radius:10px;flex-shrink:0;
                        background:${hasAccount && isActive ? 'linear-gradient(135deg,#0e7f7f,#14b8a6)' : '#e2e8f0'};
                        display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.9rem;">
                        <i class="fas fa-user-graduate"></i>
                    </div>
                    <!-- معلومات الطالب -->
                    <div style="flex:1;min-width:0;">
                        <div style="display:flex;align-items:center;gap:7px;margin-bottom:3px;flex-wrap:wrap;">
                            <span style="font-weight:800;color:#0f172a;font-size:0.88rem;">${stu.last_name} ${stu.first_name}</span>
                            ${statusBadge}
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <span style="font-size:0.72rem;color:#64748b;" dir="ltr">${stu.student_number}</span>
                            ${stu.class_name ? `<span style="font-size:0.72rem;color:#0e7f7f;font-weight:600;"><i class="fas fa-door-open" style="margin-left:3px;font-size:0.65rem;"></i>${stu.class_name}</span>` : ''}
                            ${stu.father_name ? `<span style="font-size:0.72rem;color:#94a3b8;">والد: ${stu.father_name}</span>` : ''}
                        </div>
                        ${hasAccount ? `<div style="font-size:0.72rem;color:${isActive ? '#0e7f7f' : '#92400e'};margin-top:2px;">${stu.parent_name} · ${stu.parent_email || ''}</div>` : ''}
                        ${!hasAccount ? `<div style="font-size:0.7rem;color:#dc2626;margin-top:2px;">ولي الأمر لم يسجّل حساباً في المنصة بعد</div>` : ''}
                    </div>
                    ${hasAccount && isActive ? `<i class="fas fa-chevron-left" style="color:#0e7f7f;font-size:0.75rem;flex-shrink:0;"></i>` : ''}
                `;
                results.appendChild(card);
            });
        } catch (error) {
            spinner.style.display = 'none';
            console.error('Search error:', error);

            // عرض رسالة الخطأ من السيرفر إذا كانت متوفرة
            const errorMessage = error.message || 'حدث خطأ في البحث. يرجى المحاولة مرة أخرى.';

            results.innerHTML = `
                <div style="text-align:center;padding:20px;color:#dc2626;font-size:0.85rem;">
                    <i class="fas fa-exclamation-circle" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                    ${errorMessage}
                </div>`;

            // عرض رسالة خطأ أكثر تفصيلاً في وضع التطوير
            if (error.message) {
                console.error('Error details:', error.message);
            }
        }
    }, 380); // debounce 380ms
}

// اختيار ولي الأمر
function selectParent(parentId, parentName, parentEmail, studentName, className) {
    document.getElementById('msg-parent-receiver').value = parentId;
    document.getElementById('selected-parent-name').textContent = parentName;
    document.getElementById('selected-parent-email').textContent = `${parentEmail || ''} · ولي أمر ${studentName}${className ? ` (${className})` : ''}`;
    document.getElementById('selected-parent-card').style.display = 'block';
    document.getElementById('student-search-results').innerHTML = '';
    document.getElementById('student-search-input').value = '';
}

// إلغاء اختيار الولي
function clearParentSelection() {
    document.getElementById('msg-parent-receiver').value = '';
    document.getElementById('selected-parent-card').style.display = 'none';
    document.getElementById('student-search-input').value = '';
    document.getElementById('student-search-results').innerHTML = '';
}

// الدالة القديمة للتوافق مع الكود الآخر
async function loadContacts() {
    initNewMessageModal();
}



async function loadMessages(type) {
    const container = document.getElementById(`${type}-list`);
    const user = JSON.parse(localStorage.getItem('currentUser'));
    container.innerHTML = '<div class="text-center py-5 text-muted"><i class="fas fa-spinner fa-spin fa-2x mb-3" style="display:block;"></i>جاري التحميل...</div>';

    try {
        const res = await fetch(`${API_URL}/messages/${type}?email=${user.email}`);
        const messages = await res.json();

        if (res.status !== 200 || !Array.isArray(messages)) {
            container.innerHTML = `<div class="text-danger text-center py-5" style="background:#fff8f8;border-radius:12px;padding:32px;">
                <i class="fas fa-exclamation-triangle fa-2x mb-3" style="display:block;color:#dc2626;"></i>
                الرجاء إعادة تسجيل الدخول مرة أخرى<br>
                <small class="text-muted">البريد المرجعي غير متزامن مع الخادم.</small>
            </div>`;
            return;
        }

        if (messages.length === 0) {
            container.innerHTML = `<div class="text-center py-5 text-muted">
                <i class="fas fa-${type === 'inbox' ? 'inbox' : 'paper-plane'} fa-3x mb-3 opacity-25" style="display:block;"></i>
                ${type === 'inbox' ? 'صندوق الوارد فارغ' : 'لم ترسل أي رسائل بعد'}
            </div>`;
            return;
        }

        container.innerHTML = '';
        messages.forEach(msg => {
            const dateStr = new Date(msg.timestamp).toLocaleString('ar-DZ');
            const dateShort = new Date(msg.timestamp).toLocaleDateString('ar-DZ');
            const otherParty = type === 'inbox' ? msg.sender_name : msg.receiver_name;
            const isInbox = type === 'inbox';

            // شارة الحالة (للمرسل)
            const statusMap = {
                pending: ['#d97706', '#fef3c7', 'fa-hourglass-half', 'قيد المراجعة'],
                rejected: ['#dc2626', '#fef2f2', 'fa-times-circle', 'مرفوضة'],
                approved: ['#059669', '#ecfdf5', 'fa-check-circle', 'تم الإرسال'],
            };
            let statusHtml = '';
            if (!isInbox && msg.status) {
                const sm = statusMap[msg.status] || statusMap.pending;
                statusHtml = `<span style="display:inline-flex;align-items:center;gap:5px;background:${sm[1]};color:${sm[0]};border:1px solid ${sm[0]}33;border-radius:50px;padding:2px 10px;font-size:0.72rem;font-weight:700;flex-shrink:0;">
                    <i class="fas ${sm[2]}" style="font-size:0.65rem;"></i>${sm[3]}
                </span>`;
            }

            // معاينة مقتضبة للجسم
            const preview = msg.body.length > 60 ? msg.body.substring(0, 60) + '…' : msg.body;

            // ترميز للـ modal
            const safeSubject = (msg.subject || '').replace(/`/g, "'").replace(/"/g, '&quot;');
            const safeBody = (msg.body || '').replace(/`/g, "'").replace(/"/g, '&quot;');
            const safeParty = otherParty.replace(/`/g, "'").replace(/"/g, '&quot;');

            const item = document.createElement('div');
            item.style.cssText = `
                display:flex;align-items:center;gap:14px;
                background:#fff;border:1px solid #e2e8f0;border-radius:12px;
                padding:14px 18px;margin-bottom:10px;cursor:pointer;
                transition:all 0.2s ease;box-shadow:0 1px 4px rgba(0,0,0,0.05);
            `;
            item.onmouseenter = () => { item.style.transform = 'translateY(-2px)'; item.style.boxShadow = '0 4px 16px rgba(0,0,0,0.09)'; item.style.borderColor = 'rgba(14,127,127,0.25)'; };
            item.onmouseleave = () => { item.style.transform = ''; item.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; item.style.borderColor = '#e2e8f0'; };

            item.innerHTML = `
                <!-- أيقونة -->
                <div style="width:42px;height:42px;border-radius:11px;flex-shrink:0;
                    background:${isInbox ? 'linear-gradient(135deg,#0284c7,#38bdf8)' : 'linear-gradient(135deg,#059669,#34d399)'};
                    display:flex;align-items:center;justify-content:center;color:#fff;font-size:1rem;">
                    <i class="fas ${isInbox ? 'fa-envelope' : 'fa-paper-plane'}"></i>
                </div>

                <!-- المحتوى -->
                <div style="flex:1;min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                        <span style="font-weight:800;color:#0f172a;font-size:0.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;">${msg.subject}</span>
                        ${statusHtml}
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <span style="display:inline-flex;align-items:center;gap:5px;font-size:0.78rem;color:#64748b;font-weight:600;">
                            <i class="fas fa-${isInbox ? 'user' : 'user-check'}" style="font-size:0.7rem;color:${isInbox ? '#0284c7' : '#059669'};"></i>
                            ${isInbox ? 'من:' : 'إلى:'} <strong style="color:#334155;">${otherParty}</strong>
                        </span>
                        <span style="color:#cbd5e1;font-size:0.7rem;">•</span>
                        <span style="font-size:0.75rem;color:#94a3b8;" dir="ltr">${dateShort}</span>
                    </div>
                    <div style="color:#94a3b8;font-size:0.8rem;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${preview}</div>
                </div>

                <!-- زر عرض -->
                <button style="flex-shrink:0;padding:7px 14px;border-radius:50px;font-size:0.78rem;font-family:'Cairo',sans-serif;font-weight:700;background:#f0fdfa;border:1px solid rgba(14,127,127,0.25);color:#0e7f7f;cursor:pointer;transition:all 0.2s;white-space:nowrap;"
                    onmouseenter="this.style.background='rgba(14,127,127,0.1)'"
                    onmouseleave="this.style.background='#f0fdfa'"
                    onclick="event.stopPropagation();showMessageReader('${safeSubject}','${safeParty}','${isInbox ? 'inbox' : 'sent'}','${safeBody}','${dateStr}')">
                    <i class="fas fa-eye" style="margin-left:5px;font-size:0.75rem;"></i>عرض
                </button>
            `;
            item.onclick = () => showMessageReader(safeSubject, safeParty, isInbox ? 'inbox' : 'sent', safeBody, dateStr);
            container.appendChild(item);
        });
    } catch (err) {
        console.error("LoadMessages Error:", err);
        container.innerHTML = `<div class="text-danger text-center py-4"><i class="fas fa-exclamation-triangle ms-2"></i>حدث خطأ: ${err.message}</div>`;
    }
}

// modal قراءة الرسالة
function showMessageReader(subject, party, type, body, date) {
    let modalEl = document.getElementById('msgReaderModal');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'msgReaderModal';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered" style="max-width:500px;">
                <div class="modal-content" style="border-radius:16px;border:none;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.15);">
                    <div class="modal-header" style="padding:18px 22px;border:none;" id="msgReaderHeader">
                        <h6 class="modal-title fw-bold text-white mb-0" id="msgReaderTitle"></h6>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body p-0" id="msgReaderBody"></div>
                    <div class="modal-footer" style="border-top:1px solid #f1f5f9;padding:12px 20px;">
                        <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" data-bs-dismiss="modal">إغلاق</button>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(modalEl);
    }

    const isInbox = type === 'inbox';
    const headerGrad = isInbox
        ? 'linear-gradient(135deg,#0284c7,#38bdf8)'
        : 'linear-gradient(135deg,#059669,#34d399)';
    const partyLabel = isInbox ? 'مُرسل من' : 'مُرسل إلى';
    const partyColor = isInbox ? '#0284c7' : '#059669';
    const partyBg = isInbox ? '#e0f2fe' : '#dcfce7';
    const partyBorder = isInbox ? 'rgba(3,105,161,0.15)' : 'rgba(22,101,52,0.15)';
    const partyTxt = isInbox ? '#0c4a6e' : '#14532d';

    document.getElementById('msgReaderHeader').style.background = headerGrad;
    document.getElementById('msgReaderTitle').textContent = isInbox ? 'رسالة واردة' : 'رسالة مُرسلة';

    document.getElementById('msgReaderBody').innerHTML = `
        <div style="padding:20px 22px;">

            <!-- الموضوع -->
            <div style="margin-bottom:16px;">
                <div style="font-size:0.7rem;color:#94a3b8;font-weight:700;margin-bottom:4px;letter-spacing:0.5px;">الموضوع</div>
                <div style="font-weight:800;color:#0f172a;font-size:1rem;line-height:1.3;">${subject}</div>
            </div>

            <!-- الطرف الآخر -->
            <div style="background:${partyBg};border:1px solid ${partyBorder};border-radius:10px;padding:12px 14px;margin-bottom:16px;display:flex;align-items:center;gap:11px;">
                <div style="width:34px;height:34px;border-radius:9px;flex-shrink:0;
                    background:${headerGrad};
                    display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.9rem;">
                    <i class="fas fa-${isInbox ? 'user' : 'user-check'}"></i>
                </div>
                <div>
                    <div style="font-size:0.68rem;color:${partyColor};font-weight:700;">${partyLabel}</div>
                    <div style="font-weight:700;color:${partyTxt};font-size:0.88rem;">${party}</div>
                </div>
                <div style="margin-right:auto;font-size:0.75rem;color:#94a3b8;" dir="ltr">${date}</div>
            </div>

            <!-- نص الرسالة -->
            <div style="font-size:0.72rem;color:#64748b;font-weight:700;margin-bottom:7px;">
                <i class="fas fa-align-right ms-1" style="color:${partyColor};"></i> نص الرسالة
            </div>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;font-size:0.9rem;color:#334155;line-height:1.8;white-space:pre-wrap;min-height:80px;">${body}</div>
        </div>`;

    new bootstrap.Modal(modalEl).show();
}


async function refreshMessageBadge() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.email) return;

    const badge = document.getElementById('msg-badge-count');
    if (!badge) return;

    try {
        const res = await fetch(`${API_URL}/messages/inbox?email=${user.email}`);
        const messages = await res.json();
        if (Array.isArray(messages) && messages.length > 0) {
            badge.textContent = messages.length;
            badge.classList.remove('d-none');
        } else {
            badge.classList.add('d-none');
        }
    } catch (e) { console.warn("Badge check failed"); }
}

// ---------------------------------------------------------------------------------
// نظام التوجيه والتنقل الداخلي (SPA Navigation)
// ---------------------------------------------------------------------------------

function initDashboardNavigation() {
    const navLinks = document.querySelectorAll('.sidebar .nav-link');
    const sections = document.querySelectorAll('.page-section');

    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();

            const targetId = this.getAttribute('data-target');
            if (!targetId) return;

            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            sections.forEach(sec => sec.classList.remove('active'));

            const targetSection = document.getElementById(targetId + '-section');
            if (targetSection) {
                targetSection.classList.add('active');
                // إذا فتحنا قسم المراسلات، نحمل صندوق الوارد تلقائياً
                if (targetId === 'messages') {
                    loadMessages('inbox');
                    // نعيد تفعيل تبويبة صندوق الوارد برمجياً إن لم تكن فعالة
                    const inboxTab = new bootstrap.Tab(document.getElementById('inbox-tab'));
                    inboxTab.show();
                } else if (targetId === 'admin-messages') {
                    loadAdminPendingMessages();
                } else if (targetId === 'admin-attendance') {
                    loadAdminAttendances();
                } else if (targetId === 'admin-accounts') {
                    loadAdminAccounts();
                } else if (targetId === 'admin-students') {
                    loadAdminStudents();
                } else if (targetId === 'teacher-grades' || targetId === 'teacher-notes') {
                    populateTeacherClasses();
                } else if (targetId === 'parent-results') {
                    loadParentResults();
                } else if (targetId === 'parent-attendance') {
                    loadParentAttendance();
                } else if (targetId === 'parent-schedule') {
                    loadParentSchedule();
                } else if (targetId === 'admin-reception') {
                    loadAdminReception();
                } else if (targetId === 'admin-settings') {
                    loadAdminSettings();
                } else if (targetId === 'parent-reception') {
                    loadParentReception();
                } else if (targetId === 'teacher-schedule') {
                    loadTeacherSchedule();
                } else if (targetId === 'teacher-reports') {
                    loadTeacherReports();
                } else if (targetId === 'admin-reports') {
                    loadAdminReports();
                }
            } else {
                showPlaceholderSection(targetId);
            }
        });
    });
}

async function loadParentSchedule() {
    const container = document.getElementById('parent-schedule-container');
    if (!container) return;

    container.innerHTML = '<div class="text-center py-5"><i class="fas fa-spinner fa-spin fa-3x text-primary"></i> <p class="mt-2 text-muted">جاري جلب التوزيع الأسبوعي...</p></div>';

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'parent') return;

    try {
        // 1. جلب بيانات الأبناء لمعرفة أقسامهم
        const children = await fetchWithErrorHandling(`${API_URL}/parent/${user.id}/children`);
        if (children.length === 0) {
            container.innerHTML = '<div class="alert alert-warning text-center"><i class="fas fa-exclamation-circle me-2"></i>لم يتم العثور على أبناء مرتبطين بحسابك.</div>';
            return;
        }

        // 2. جلب بيانات التوزيع من السيرفر
        let scheduleData = [];
        try {
            const res = await fetch(`${API_URL}/state/scheduleData`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.value) && data.value.length > 0) {
                    scheduleData = data.value;
                }
            }
        } catch (e) {
            console.warn('Failed to fetch from server, trying localStorage', e);
        }

        // احتياطي: جرب localStorage إذا لم يكن هناك بيانات من السيرفر
        if (scheduleData.length === 0) {
            const cached = localStorage.getItem('scheduleData');
            if (cached) {
                try { scheduleData = JSON.parse(cached); } catch (e) { }
            }
        }

        if (scheduleData.length === 0) {
            container.innerHTML = `
                <div class="alert alert-info text-center">
                    <i class="fas fa-calendar-times fa-2x mb-3 d-block text-primary"></i>
                    <strong>لا يوجد توزيع أسبوعي متاح حالياً.</strong><br>
                    <small class="text-muted">يجب على المدير فتح صفحة جدول الحصص والنقر على "حفظ التغييرات" لنشر الجدول.</small>
                </div>`;
            return;
        }

        container.innerHTML = '';

        let appSettings = { schoolName: 'متوسطة / ثانوية ....................................................', academicYear: '2025 / 2026' };
        try {
            const settingsRes = await fetch(`${API_URL}/state/appSettings`);
            if (settingsRes.ok) {
                const settingsData = await settingsRes.json();
                if (settingsData && settingsData.value) {
                    appSettings = { ...appSettings, ...settingsData.value };
                }
            }
        } catch (e) { }

        // 3. لكل ابن، اعرض جدول القسم الخاص به
        children.forEach(child => {
            const childClass = (child.class_name || '').trim();
            if (!childClass) return;

            const classWrapper = document.createElement('div');
            classWrapper.className = 'official-schedule-container mb-5';

            // الهيدر الرسمي
            classWrapper.innerHTML = `
                <div class="official-header">
                    <h2>الجمهورية الجزائرية الديمقراطية الشعبية</h2>
                    <h3>وزارة التربية الوطنية</h3>
                    <h2>جدول الحصص الأسبوعي</h2>
                </div>
                <div class="official-info-row">
                    <div class="fw-bold">التلميذ(ة): <span class="text-primary">${child.first_name} ${child.last_name}</span></div>
                    <div class="fw-bold">القسم: <span class="text-danger">${childClass}</span></div>
                    <div class="fw-bold">السنة الدراسية: ${appSettings.academicYear}</div>
                </div>
            `;

            // إنشاء الجدول
            const table = document.createElement('table');
            table.className = 'official-table';

            // رأس الجدول (الحصص)
            let thead = '<thead><tr><th>اليوم / الحصة</th>';
            for (let h = 1; h <= 8; h++) thead += `<th>${h}</th>`;
            thead += '</tr></thead>';
            table.innerHTML = thead;

            // جسم الجدول (الأيام)
            const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
            const tbody = document.createElement('tbody');
            let hasAnyContent = false;

            days.forEach((dayName, dayIdx) => {
                const tr = document.createElement('tr');
                const tdDay = document.createElement('td');
                tdDay.className = 'day-name';
                tdDay.innerText = dayName;
                tr.appendChild(tdDay);

                for (let hour = 1; hour <= 8; hour++) {
                    const tdHour = document.createElement('td');

                    // العمود = 2 + (اليوم * 8) + (الحصة - 1)
                    const colIdx = 2 + (dayIdx * 8) + (hour - 1);

                    let cellHtml = '';
                    scheduleData.forEach(row => {
                        const cellVal = (row[colIdx] || '').trim();
                        if (!cellVal) return;

                        // مطابقة ذكية: نقارن باسم القسم مباشرةً أو نبحث عنه ضمن الخلية
                        const classMatch = cellVal.includes(childClass) ||
                            childClass.includes(cellVal.trim()) ||
                            cellVal.replace(/\s/g, '') === childClass.replace(/\s/g, '');

                        if (classMatch) {
                            hasAnyContent = true;
                            cellHtml = `
                                <div class="cell-content">
                                    <div class="cell-subject">${row[0] || ''}</div>
                                    <div class="cell-teacher">${row[1] || ''}</div>
                                </div>
                            `;
                        }
                    });

                    tdHour.innerHTML = cellHtml;
                    tr.appendChild(tdHour);
                }
                tbody.appendChild(tr);
            });

            table.appendChild(tbody);
            classWrapper.appendChild(table);

            // تحذير إذا كانت الخلايا كلها فارغة (عدم تطابق اسم القسم)
            if (!hasAnyContent) {
                const warn = document.createElement('div');
                warn.className = 'alert alert-warning mt-2 small';
                warn.innerHTML = `<i class="fas fa-exclamation-triangle me-1"></i> لم يتم العثور على حصص للقسم "<strong>${childClass}</strong>" في الجدول. تأكد أن اسم القسم في ملف الطلاب يطابق ما هو مسجل في جدول الحصص.`;
                classWrapper.appendChild(warn);
            }

            container.appendChild(classWrapper);
        });

    } catch (err) {
        console.error("LoadParentSchedule Error:", err);
        container.innerHTML = `<div class="alert alert-danger text-center"><i class="fas fa-exclamation-circle me-2"></i>حدث خطأ أثناء تحميل التوزيع الأسبوعي: ${err.message}</div>`;
    }
}

// ---------------------------------------------------------------------------------
// استقبال الأساتذة (للإدارة)
// ---------------------------------------------------------------------------------
async function loadAdminReception() {
    const tbody = document.getElementById('admin-reception-tbody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" class="py-4"><i class="fas fa-spinner fa-spin text-primary me-2"></i>جاري جلب قائمة الأساتذة من جدول الحصص...</td></tr>';

    try {
        const schedRes = await fetch(`${API_URL}/state/scheduleData`);
        const schedData = await schedRes.json();
        const scheduleData = schedData.value || [];

        const recRes = await fetch(`${API_URL}/state/receptionData`);
        const recData = await recRes.json();
        const receptionData = recData.value || {};

        const teachersMap = new Map();
        if (scheduleData && scheduleData.length > 0) {
            scheduleData.forEach(row => {
                const subject = (row[0] || '').trim();
                const teacher = (row[1] || '').trim();
                if (teacher) {
                    if (!teachersMap.has(teacher)) teachersMap.set(teacher, new Set());
                    if (subject) teachersMap.get(teacher).add(subject);
                }
            });
        }

        if (teachersMap.size === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-warning py-4 fw-bold"><i class="fas fa-exclamation-triangle me-2"></i>لا يوجد أساتذة في جدول الحصص، يرجى ملء جدول الحصص أولاً.</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        let idx = 1;
        const daysOp = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

        for (let [teacher, subjectsSet] of teachersMap.entries()) {
            const subjects = Array.from(subjectsSet).join('، ');
            const rec = receptionData[teacher] || { day: '', from: '', to: '' };

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${idx++}</td>
                <td class="fw-bold rec-teacher">${teacher}</td>
                <td class="text-muted small">${subjects}</td>
                <td>
                    <select class="form-select form-select-sm rec-day">
                        <option value="">-- اختر اليوم --</option>
                        ${daysOp.map(d => `<option value="${d}" ${rec.day === d ? 'selected' : ''}>${d}</option>`).join('')}
                    </select>
                </td>
                <td><input type="time" class="form-control form-control-sm rec-from" value="${rec.from}"></td>
                <td><input type="time" class="form-control form-control-sm rec-to" value="${rec.to}"></td>
            `;
            tbody.appendChild(tr);
        }

    } catch (err) {
        console.error("loadAdminReception", err);
        tbody.innerHTML = `<tr><td colspan="6" class="text-danger py-4">خطأ في جلب البيانات: ${err.message}</td></tr>`;
    }
}

async function saveAdminReception() {
    const tbody = document.getElementById('admin-reception-tbody');
    if (!tbody) return;

    const btn = document.querySelector('[onclick="saveAdminReception()"]');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i>جاري الحفظ...';
    }

    try {
        const receptionData = {};
        tbody.querySelectorAll('tr').forEach(tr => {
            const tNode = tr.querySelector('.rec-teacher');
            if (tNode) {
                const teacherName = tNode.textContent.trim();
                const day = tr.querySelector('.rec-day').value;
                const from = tr.querySelector('.rec-from').value;
                const to = tr.querySelector('.rec-to').value;

                if (day || from || to) {
                    receptionData[teacherName] = { day, from, to };
                }
            }
        });

        await fetchWithErrorHandling(`${API_URL}/state/receptionData`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value: receptionData })
        });

        alert("تم حفظ جدول الاستقبال بنجاح!");

    } catch (err) {
        console.error("saveAdminReception", err);
        alert("خطأ أثناء החفظ: " + err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-save ms-1"></i>حفظ الجدول';
        }
    }
}

// ---------------------------------------------------------------------------------
// استقبال الأساتذة (لولي الأمر)
// ---------------------------------------------------------------------------------
async function loadParentReception() {
    const container = document.getElementById('parent-reception-container');
    if (!container) return;

    container.innerHTML = '<div class="alert alert-info py-4 text-center"><i class="fas fa-spinner fa-spin fa-2x mb-3 text-primary"></i><br>جاري جلب ساعات الاستقبال...</div>';

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'parent') return;

    try {
        const children = await fetchWithErrorHandling(`${API_URL}/parent/${user.id}/children`);
        if (children.length === 0) {
            container.innerHTML = '<div class="alert alert-warning text-center">لا يوجد أبناء مرتبطين بحسابك.</div>';
            return;
        }

        const schedRes = await fetch(`${API_URL}/state/scheduleData`);
        const schedData = await schedRes.json();
        const scheduleData = schedData.value || [];

        const recRes = await fetch(`${API_URL}/state/receptionData`);
        const recData = await recRes.json();
        const receptionData = recData.value || {};

        let appSettings = { schoolName: 'متوسطة / ثانوية ....................................................', academicYear: '2025 / 2026' };
        try {
            const settingsRes = await fetch(`${API_URL}/state/appSettings`);
            if (settingsRes.ok) {
                const settingsData = await settingsRes.json();
                if (settingsData && settingsData.value) {
                    appSettings = { ...appSettings, ...settingsData.value };
                }
            }
        } catch (e) { }

        container.innerHTML = '';

        children.forEach(child => {
            const childClass = (child.class_name || '').trim();
            if (!childClass) return;

            // استخراج أساتذة هذا القسم من جدول الحصص
            const classTeachers = new Map(); // teacher -> subject

            scheduleData.forEach(row => {
                const subject = (row[0] || '').trim();
                const teacher = (row[1] || '').trim();
                if (!teacher) return;

                let teachesClass = false;
                for (let i = 2; i <= 41; i++) {
                    const cellVal = (row[i] || '').trim();
                    if (!cellVal) continue;

                    if (cellVal.includes(childClass) ||
                        childClass.includes(cellVal) ||
                        cellVal.replace(/\\s/g, '') === childClass.replace(/\\s/g, '')) {
                        teachesClass = true;
                        break;
                    }
                }

                if (teachesClass) {
                    if (!classTeachers.has(teacher)) classTeachers.set(teacher, new Set());
                    if (subject) classTeachers.get(teacher).add(subject);
                }
            });

            const templateWrap = document.createElement('div');
            templateWrap.className = 'reception-official-container mb-5';

            let tbodyHtml = '';

            if (classTeachers.size === 0) {
                tbodyHtml = '<tr><td colspan="5" style="text-align:center; padding: 20px;">لا يوجد أساتذة مسجلين في جدول هذا القسم بعد.</td></tr>';
            } else {
                for (let [teacher, subs] of classTeachers.entries()) {
                    const rec = receptionData[teacher] || { day: 'يُحدد لاحقاً', from: '-', to: '-' };
                    const dayText = rec.day || 'يُحدد لاحقاً';
                    const timeText = (rec.from && rec.to) ? `${rec.from} — ${rec.to}` : '-';
                    const subjectText = Array.from(subs).join('، ');

                    tbodyHtml += `
                        <tr>
                            <td></td>
                            <td>${teacher}</td>
                            <td>${subjectText}</td>
                            <td>${dayText}</td>
                            <td dir="ltr">${timeText}</td>
                        </tr>
                    `;
                }
            }

            templateWrap.innerHTML = `
                <div class="header">
                    <h2>الجمهورية الجزائرية الديمقراطية الشعبية</h2>
                    <h3>وزارة التربية الوطنية</h3>
                    <h2>جدول استقبال الأساتذة</h2>
                </div>
                <div class="info">
                    <div>المؤسسة: ${appSettings.schoolName}</div>
                    <div>السنة الدراسية: ${appSettings.academicYear}</div>
                </div>
                <div class="info">
                    <div>التلميذ(ة): <span style="color:blue">${child.first_name} ${child.last_name}</span></div>
                    <div>القسم: <span style="color:red">${childClass}</span></div>
                </div>
                <table class="reception-table">
                    <thead>
                        <tr>
                            <th>الرقم</th>
                            <th>اسم الأستاذ</th>
                            <th>المادة</th>
                            <th>يوم الاستقبال</th>
                            <th>الساعة (من — إلى)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tbodyHtml}
                    </tbody>
                </table>
            `;

            container.appendChild(templateWrap);
        });

    } catch (err) {
        console.error("LoadParentReception", err);
        container.innerHTML = `<div class="alert alert-danger text-center"><i class="fas fa-exclamation-circle me-2"></i>خطأ: ${err.message}</div>`;
    }
}

// ---------------------------------------------------------------------------------
// التوقيت الأسبوعي (للأستاذ)
// ---------------------------------------------------------------------------------
async function loadTeacherSchedule() {
    const container = document.getElementById('teacher-schedule-container');
    if (!container) return;

    container.innerHTML = '<div class="alert alert-info py-4 text-center"><i class="fas fa-spinner fa-spin fa-2x mb-3 text-primary"></i><br>جاري جلب التوقيت الأسبوعي...</div>';

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'teacher') return;

    // اسم الأستاذ الحالي للتصفية
    const teacherName = (user.name || '').trim();

    try {
        const schedRes = await fetch(`${API_URL}/state/scheduleData`);
        const schedData = await schedRes.json();
        const scheduleData = schedData.value || [];

        if (scheduleData.length === 0) {
            container.innerHTML = '<div class="alert alert-warning text-center">لا توجد بيانات متاحة في جدول الحصص للمؤسسة.</div>';
            return;
        }

        let appSettings = { schoolName: 'متوسطة / ثانوية ....................................................', academicYear: '2025 / 2026' };
        try {
            const settingsRes = await fetch(`${API_URL}/state/appSettings`);
            if (settingsRes.ok) {
                const settingsData = await settingsRes.json();
                if (settingsData && settingsData.value) {
                    appSettings = { ...appSettings, ...settingsData.value };
                }
            }
        } catch (e) { }

        // المادة التي يدرسها هذا الأستاذ (نأخذ أول مادة نجدها له في اللائحة)
        let teacherSubject = '';

        // تصفية أسطر الجدول لاختيار تخص الأستاذ فقط
        const teacherRows = scheduleData.filter(row => {
            const currentTeacher = (row[1] || '').trim();
            if (currentTeacher === teacherName) {
                if (!teacherSubject) teacherSubject = (row[0] || '').trim();
                return true;
            }
            return false;
        });

        if (teacherRows.length === 0) {
            container.innerHTML = `<div class="alert alert-info text-center">لم يتم العثور على حصص مسندة إليك ("${teacherName}") في جدول المؤسسة.</div>`;
            return;
        }

        const classWrapper = document.createElement('div');
        classWrapper.className = 'official-schedule-container mb-5';

        // الهيدر الرسمي
        classWrapper.innerHTML = `
            <div class="official-header">
                <h2>الجمهورية الجزائرية الديمقراطية الشعبية</h2>
                <h3>وزارة التربية الوطنية</h3>
                <h2>جدول الحصص الأسبوعي للأستاذ</h2>
            </div>
            <div class="official-info-row">
                <div>المؤسسة: ${appSettings.schoolName}</div>
                <div>السنة الدراسية: ${appSettings.academicYear}</div>
            </div>
            <div class="official-info-row">
                <div>الأستاذ(ة): <span class="text-primary fw-bold">${teacherName}</span></div>
                <div>المادة: <span class="text-danger fw-bold">${teacherSubject}</span></div>
            </div>
        `;

        // إنشاء الجدول
        const table = document.createElement('table');
        table.className = 'official-table';

        // رأس الجدول
        let thead = '<thead><tr><th>اليوم / الحصة</th>';
        for (let h = 1; h <= 8; h++) {
            if (h === 4) {
                thead += `<th>${h}</th><th class="rest-column bg-light">راحة</th>`;
            } else {
                thead += `<th>${h}</th>`;
            }
        }
        thead += '</tr></thead>';
        table.innerHTML = thead;

        // جسم الجدول
        const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
        const tbody = document.createElement('tbody');

        days.forEach((dayName, dayIdx) => {
            const tr = document.createElement('tr');

            const tdDay = document.createElement('td');
            tdDay.className = 'day-name';
            tdDay.innerText = dayName;
            tr.appendChild(tdDay);

            for (let hour = 1; hour <= 8; hour++) {
                const tdHour = document.createElement('td');
                const colIdx = 2 + (dayIdx * 8) + (hour - 1);

                let cellHtml = '';
                // البحث في جميع أسطر الأستاذ في هذه الحصة
                let assignedClasses = [];
                teacherRows.forEach(row => {
                    const cellVal = (row[colIdx] || '').trim();
                    if (cellVal) assignedClasses.push(cellVal);
                });

                if (assignedClasses.length > 0) {
                    cellHtml = `
                        <div class="cell-content">
                            <div class="cell-subject text-danger fs-6">${assignedClasses.join('<br>')}</div>
                        </div>
                    `;
                }

                tdHour.innerHTML = cellHtml;
                tr.appendChild(tdHour);

                // استراحة منتصف النهار
                if (hour === 4) {
                    const tdRest = document.createElement('td');
                    tdRest.className = 'rest-column bg-light border-start-0 border-end-0';
                    tr.appendChild(tdRest);
                }
            }
            tbody.appendChild(tr);
        });

        table.appendChild(tbody);
        classWrapper.appendChild(table);

        container.innerHTML = '';
        container.appendChild(classWrapper);

    } catch (err) {
        console.error("LoadTeacherSchedule", err);
        container.innerHTML = `<div class="alert alert-danger text-center">خطأ أثناء تحميل التوقيت الأسبوعي: ${err.message}</div>`;
    }
}

// ---------------------------------------------------------------------------------
// الإعدادات العامة (للإدارة)
// ---------------------------------------------------------------------------------
async function loadAdminSettings() {
    try {
        const res = await fetch(`${API_URL}/state/appSettings`);
        if (res.ok) {
            const data = await res.json();
            if (data && data.value) {
                document.getElementById('setting-school-name').value = data.value.schoolName || '';
                document.getElementById('setting-academic-year').value = data.value.academicYear || '';
            }
        }
    } catch (e) {
        console.error("loadAdminSettings", e);
    }
}

async function saveAdminSettings() {
    const schoolName = document.getElementById('setting-school-name').value.trim();
    const academicYear = document.getElementById('setting-academic-year').value.trim();

    const btn = document.querySelector('[onclick="saveAdminSettings()"]');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i>جاري الحفظ...';
    }

    try {
        await fetchWithErrorHandling(`${API_URL}/state/appSettings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                value: {
                    schoolName: schoolName,
                    academicYear: academicYear
                }
            })
        });
        alert("تم حفظ الإعدادات العامة بنجاح!");
    } catch (err) {
        alert("حدث خطأ أثناء حفظ الإعدادات: " + err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-save ms-1"></i>حفظ الإعدادات';
        }
    }
}



function showPlaceholderSection(pageName) {
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));

    let placeholder = document.getElementById('placeholder-section');
    if (!placeholder) {
        placeholder = document.createElement('div');
        placeholder.id = 'placeholder-section';
        placeholder.className = 'page-section active text-center mt-5';
        document.querySelector('.main-content').appendChild(placeholder);
    } else {
        placeholder.classList.add('active');
    }

    placeholder.innerHTML = `
                        < div class="py-5 mt-5 bg-white rounded-3 shadow-sm border border-light" >
            <i class="fas fa-hammer fa-4x text-muted mb-4"></i>
            <h3 class="fw-bold text-dark">صفحة قيد الإنشاء</h3>
            <p class="text-muted fs-5 mt-2">عذراً، هذه الواجهة (${pageName}) الخاصة بهذه الصلاحية لا تزال قيد البرمجة.</p>
            <p class="text-secondary small">سيتم الإنتهاء منها واختبار تداخل الصلاحيات قريباً.</p>
            <button class="btn btn-primary mt-3 px-4 rounded-pill" onclick="document.querySelector('[data-target=\\'home\\']').click()">العودة للرئيسية المخصصة لي</button>
        </div >
                        `;
}

// ---------------------------------------------------------------------------------
// نظام الرقابة على الرسائل للمدير
// ---------------------------------------------------------------------------------

async function loadAdminPendingMessages() {
    const list = document.getElementById('pending-messages-list');
    if (!list) return;

    list.innerHTML = '<tr><td colspan="6" class="text-center py-4"><i class="fas fa-spinner fa-spin ms-2"></i>جاري التحميل...</td></tr>';

    try {
        const res = await fetch(`${API_URL} /admin/messages / pending`);
        const messages = await res.json();

        if (!res.ok) {
            throw new Error(messages.error || 'حدث خطأ في جلب بيانات السيرفر');
        }

        if (!Array.isArray(messages) || messages.length === 0) {
            list.innerHTML = `< tr > <td colspan="6" class="text-center py-5 text-muted">
                            <i class="fas fa-check-circle fa-2x mb-3 text-success opacity-50" style="display:block;"></i>
                            لا توجد رسائل معلقة حالياً.<br>
                                <small>جميع المراسلات بين الأولياء والأساتذة تمت مراجعتها.</small>
                        </td></tr > `;
            return;
        }

        list.innerHTML = '';
        messages.forEach(msg => {
            const dateStr = new Date(msg.timestamp).toLocaleDateString('ar-DZ');
            // تقليص الرسالة لأقل من 40 حرف
            const bodyPreview = msg.body.length > 38
                ? msg.body.substring(0, 38) + '...'
                : msg.body;

            // ترميز البيانات للـ modal
            const safeSubject = (msg.subject || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeBody = (msg.body || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeSender = (msg.sender_name || '').replace(/'/g, "\\'");
            const safeReceiver = (msg.receiver_name || '').replace(/'/g, "\\'");

            const tr = document.createElement('tr');
            tr.innerHTML = `
                            < td style = "white-space:nowrap;" >
                                <span style="display:inline-flex;align-items:center;gap:7px;
                        background:#e0f2fe;color:#0369a1;border:1px solid rgba(3,105,161,0.2);
                        border-radius:50px;padding:4px 12px;font-size:0.8rem;font-weight:700;">
                                    <i class="fas fa-user" style="font-size:0.72rem;"></i>${msg.sender_name}
                                </span>
                </td >
                <td style="white-space:nowrap;">
                    <span style="display:inline-flex;align-items:center;gap:7px;
                        background:#dcfce7;color:#166534;border:1px solid rgba(22,101,52,0.2);
                        border-radius:50px;padding:4px 12px;font-size:0.8rem;font-weight:700;">
                        <i class="fas fa-chalkboard-teacher" style="font-size:0.72rem;"></i>${msg.receiver_name}
                    </span>
                </td>
                <td class="fw-bold" style="max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${msg.subject}</td>
                <td style="white-space:nowrap;" dir="ltr">
                    <small class="text-muted">${dateStr}</small>
                </td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="color:#64748b;font-size:0.82rem;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block;">${bodyPreview}</span>
                        <button class="btn btn-sm" style="flex-shrink:0;padding:3px 10px;border-radius:50px;font-size:0.78rem;background:#f0fdfa;border:1px solid rgba(14,127,127,0.25);color:#0e7f7f;white-space:nowrap;"
                            onclick="showAdminMessageDetail('${safeSubject}','${safeSender}','${safeReceiver}','${safeBody}','${dateStr}',${msg.id})">
                            <i class="fas fa-eye" style="font-size:0.75rem;"></i> عرض
                        </button>
                    </div>
                </td>
                <td style="white-space:nowrap;">
                    <div style="display:flex;gap:6px;">
                        <button class="btn btn-sm" style="padding:5px 14px;border-radius:50px;font-size:0.8rem;background:linear-gradient(135deg,#059669,#34d399);border:none;color:#fff;box-shadow:0 3px 10px rgba(5,150,105,0.3);"
                            onclick="updateMessageStatus(${msg.id}, 'approved')">
                            <i class="fas fa-check ms-1"></i>تمرير
                        </button>
                        <button class="btn btn-sm" style="padding:5px 14px;border-radius:50px;font-size:0.8rem;background:linear-gradient(135deg,#dc2626,#f87171);border:none;color:#fff;box-shadow:0 3px 10px rgba(220,38,38,0.3);"
                            onclick="updateMessageStatus(${msg.id}, 'rejected')">
                            <i class="fas fa-times ms-1"></i>منع
                        </button>
                    </div>
                </td>
                    `;
            list.appendChild(tr);
        });
    } catch (err) {
        list.innerHTML = `< tr > <td colspan="6" class="text-center text-danger py-4">خطأ في الاتصال: ${err.message}</td></tr > `;
    }
}

// modal عرض تفاصيل رسالة المدير
function showAdminMessageDetail(subject, sender, receiver, body, date, msgId) {
    let modalEl = document.getElementById('adminMsgDetailModal');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'adminMsgDetailModal';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
                        < div class="modal-dialog modal-dialog-centered" style = "max-width:480px;" >
                            <div class="modal-content" style="border-radius:16px;border:none;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.15);">
                                <div class="modal-header" style="background:linear-gradient(135deg,#0284c7,#38bdf8);border:none;padding:18px 22px;">
                                    <h6 class="modal-title fw-bold text-white mb-0">
                                        <i class="fas fa-envelope-open ms-2"></i>تفاصيل الرسالة
                                    </h6>
                                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                                </div>
                                <div class="modal-body p-0" id="adminMsgDetailBody"></div>
                                <div class="modal-footer" style="border-top:1px solid #f1f5f9;padding:12px 20px;gap:8px;" id="adminMsgDetailFooter"></div>
                            </div>
            </div > `;
        document.body.appendChild(modalEl);
    }

    document.getElementById('adminMsgDetailBody').innerHTML = `
                        < div style = "padding:20px 22px;" >

            < !--الموضوع -->
            <div style="margin-bottom:16px;">
                <div style="font-size:0.72rem;color:#64748b;font-weight:700;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.5px;">الموضوع</div>
                <div style="font-weight:800;color:#0f172a;font-size:1rem;">${subject}</div>
            </div>

            <!--المرسل والمستلم-- >
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
                <div style="background:#e0f2fe;border:1px solid rgba(3,105,161,0.15);border-radius:10px;padding:12px 14px;">
                    <div style="font-size:0.7rem;color:#0369a1;font-weight:700;margin-bottom:4px;">
                        <i class="fas fa-user ms-1"></i>ولي الأمر (المرسل)
                    </div>
                    <div style="font-weight:700;color:#0c4a6e;font-size:0.88rem;">${sender}</div>
                </div>
                <div style="background:#dcfce7;border:1px solid rgba(22,101,52,0.15);border-radius:10px;padding:12px 14px;">
                    <div style="font-size:0.7rem;color:#166534;font-weight:700;margin-bottom:4px;">
                        <i class="fas fa-chalkboard-teacher ms-1"></i>الأستاذ (المستلم)
                    </div>
                    <div style="font-weight:700;color:#14532d;font-size:0.88rem;">${receiver}</div>
                </div>
            </div>

            <!--نص الرسالة-- >
            <div style="margin-bottom:14px;">
                <div style="font-size:0.72rem;color:#64748b;font-weight:700;margin-bottom:6px;">
                    <i class="fas fa-align-right ms-1" style="color:#0284c7;"></i> نص الرسالة
                </div>
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;font-size:0.9rem;color:#334155;line-height:1.75;white-space:pre-wrap;">${body}</div>
            </div>

            <!--التاريخ -->
                        <div style="display:flex;align-items:center;gap:8px;background:#f1f5f9;border-radius:8px;padding:9px 13px;">
                            <i class="fas fa-clock" style="color:#0284c7;font-size:0.85rem;"></i>
                            <span style="font-size:0.8rem;color:#64748b;font-weight:600;">تاريخ الإرسال:</span>
                            <span style="font-size:0.82rem;color:#0f172a;font-weight:700;" dir="ltr">${date}</span>
                        </div>
        </div > `;

    document.getElementById('adminMsgDetailFooter').innerHTML = `
                        < button type = "button" class="btn btn-sm btn-secondary rounded-pill px-4" data - bs - dismiss="modal" > إغلاق</button >
        <button type="button" class="btn btn-sm rounded-pill px-4"
            style="background:linear-gradient(135deg,#dc2626,#f87171);border:none;color:#fff;"
            onclick="updateMessageStatus(${msgId},'rejected');bootstrap.Modal.getInstance(document.getElementById('adminMsgDetailModal')).hide()">
            <i class="fas fa-times ms-1"></i>منع الرسالة
        </button>
        <button type="button" class="btn btn-sm rounded-pill px-4"
            style="background:linear-gradient(135deg,#059669,#34d399);border:none;color:#fff;"
            onclick="updateMessageStatus(${msgId},'approved');bootstrap.Modal.getInstance(document.getElementById('adminMsgDetailModal')).hide()">
            <i class="fas fa-check ms-1"></i>تمرير الرسالة
        </button>`;

    new bootstrap.Modal(modalEl).show();
}


async function updateMessageStatus(id, status) {
    const confirmMsg = status === 'approved' ? "هل أنت متأكد من السماح بمرور هذه المراسلة وإيصالها للأستاذ؟" : "هل أنت متأكد من رفض هذه المراسلة ومنع وصولها للأستاذ؟";
    if (!confirm(confirmMsg)) return;

    try {
        const res = await fetch(`${API_URL} /admin/messages / ${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const d = await res.json();
        if (d.success) {
            alert(status === 'approved' ? "تم تمرير المراسلة بنجاح للأستاذ." : "تم منع المراسلة بنجاح.");
            loadAdminPendingMessages(); // تحديث القائمة
        } else {
            alert('فشل في تحديث حالة الرسالة.');
        }
    } catch (err) {
        alert('حدث خطأ أثناء محاولة الاتصال بالخادم.');
    }
}

// ---------------------------------------------------------------------------------
// دوال إدارة حسابات المدير
// ---------------------------------------------------------------------------------
async function loadAdminMetrics() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (user.role !== 'admin') return;

    try {
        const res = await fetch(`${API_URL}/admin/metrics`);
        const metrics = await res.json();

        const mStd = document.getElementById('admin-metric-students');
        const mTea = document.getElementById('admin-metric-teachers');
        const mAbs = document.getElementById('admin-metric-absences');
        const mMsg = document.getElementById('admin-metric-messages');

        if (mStd) animateValue(mStd, 0, metrics.total_students, 1000);
        if (mTea) animateValue(mTea, 0, metrics.total_teachers, 1000);
        if (mAbs) animateValue(mAbs, 0, metrics.today_absences, 1000);
        if (mMsg) animateValue(mMsg, 0, metrics.parent_messages, 1000);
    } catch (err) { console.warn('فشل جلب الإحصائيات:', err); }
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

async function loadAdminAttendances() {
    const list = document.getElementById('admin-attendances-list');
    if (!list) return;

    list.innerHTML = '<tr><td colspan="7" class="text-center py-4"><i class="fas fa-spinner fa-spin ms-2"></i>جاري تحميل سجلات الغياب...</td></tr>';

    try {
        const res = await fetch(`${API_URL}/admin/attendances`);
        const records = await res.json();

        if (records.length === 0) {
            list.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted"><i class="fas fa-calendar-check fa-3x mb-3 text-success opacity-50"></i><br>سجل الغيابات فارغ تماماً. لم تسجل أي غيابات للطلاب.</td></tr>';
            return;
        }

        list.innerHTML = '';
        records.forEach(rec => {
            const tr = document.createElement('tr');

            // --- خلية التبرير المضغوطة ---
            let justCell = '<span class="text-danger small"><i class="fas fa-times-circle ms-1"></i>غير مبرر</span>';

            if (rec.justified) {
                const typeIcon = rec.justification_type === 'personal' ? 'fa-user-check' : 'fa-file-alt';
                const typeLabel = rec.justification_type === 'personal'
                    ? 'شخصي (حضور)'
                    : 'كتابي (مراسلة)';

                // بيانات التبرير المشفّرة للـ modal
                const absenceReason = (rec.note || '-').replace(/`/g, "'").replace(/"/g, '&quot;');
                const parentAbsenceReason = (rec.parent_absence_reason || '').replace(/`/g, "'").replace(/"/g, '&quot;');
                const justDate = rec.justification_date || '-';

                justCell = `
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        <span class="badge rounded-pill" style="background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;font-size:0.75rem;padding:5px 10px;">
                            <i class="fas fa-check-circle ms-1"></i>مبرر
                        </span>
                        <button class="btn btn-sm d-flex align-items-center gap-1"
                            style="padding:3px 10px;border-radius:50px;font-size:0.78rem;background:#f0fdfa;border:1px solid rgba(14,127,127,0.25);color:#0e7f7f;white-space:nowrap;"
                            onclick="showJustificationDetail('${typeIcon}','${typeLabel}','${absenceReason}','${parentAbsenceReason}','${justDate}')">
                            <i class="fas fa-eye" style="font-size:0.75rem;"></i> عرض
                        </button>
                    </div>`;
            }

            tr.innerHTML = `
                <td class="fw-bold text-dark" style="white-space:nowrap;">${rec.first_name} ${rec.last_name}</td>
                <td class="text-muted small" dir="ltr" style="white-space:nowrap;">${rec.student_number}</td>
                <td><span class="badge" style="background:var(--navy-100,#f1f5f9);color:#475569;border:1px solid #e2e8f0;font-size:0.78rem;">${rec.class_name || '-'}</span></td>
                <td><span class="fw-bold small" dir="ltr" style="color:var(--teal-700,#0e7f7f);">${rec.date}</span></td>
                <td><span class="badge ${rec.type.includes('غياب') ? 'bg-danger' : 'bg-warning text-dark'}" style="font-size:0.78rem;">
                    <i class="fas fa-${rec.type.includes('غياب') ? 'user-slash' : 'clock'} ms-1"></i>${rec.type}
                </span></td>
                <td>${justCell}</td>
                <td><span class="text-muted small">${rec.note && !rec.justified ? `<span title="${rec.note}" style="max-width:120px;display:inline-block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;">${rec.note}</span>` : '-'}</span></td>
            `;
            list.appendChild(tr);
        });
    } catch (err) {
        list.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">حدث خطأ أثناء الاتصال بالخادم.</td></tr>';
    }
}

// عرض تفاصيل التبرير في modal أنيق
function showJustificationDetail(typeIcon, typeLabel, absenceReason, parentAbsenceReason, justDate) {
    // إنشاء modal إن لم يكن موجوداً
    let modalEl = document.getElementById('justDetailModal');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'justDetailModal';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered" style="max-width:440px;">
                <div class="modal-content" style="border-radius:16px;border:none;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.15);">
                    <div class="modal-header" style="background:linear-gradient(135deg,#0e7f7f,#14b8a6);border:none;padding:18px 22px;">
                        <h6 class="modal-title fw-bold text-white mb-0">
                            <i class="fas fa-file-alt ms-2"></i>تفاصيل تبرير الغياب
                        </h6>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body p-0" id="justDetailBody"></div>
                    <div class="modal-footer" style="border-top:1px solid #f1f5f9;padding:12px 20px;">
                        <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" data-bs-dismiss="modal">إغلاق</button>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(modalEl);
    }

    // تعبئة المحتوى
    document.getElementById('justDetailBody').innerHTML = `
        <div style="padding:20px 22px;">
            <!-- نوع التبرير -->
            <div style="
                background:#f0fdfa;border:1px solid rgba(14,127,127,0.2);
                border-radius:12px;padding:14px 16px;margin-bottom:14px;
                display:flex;align-items:center;gap:12px;">
                <div style="
                    width:38px;height:38px;border-radius:10px;flex-shrink:0;
                    background:linear-gradient(135deg,#0e7f7f,#14b8a6);
                    display:flex;align-items:center;justify-content:center;color:#fff;font-size:1rem;">
                    <i class="fas ${typeIcon}"></i>
                </div>
                <div>
                    <div style="font-size:0.72rem;color:#64748b;font-weight:600;margin-bottom:2px;">نوع التبرير</div>
                    <div style="font-weight:700;color:#0f172a;font-size:0.9rem;">${typeLabel}</div>
                </div>
            </div>

            <!-- سبب الغياب -->
            <div style="margin-bottom:14px;">
                <div style="font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:6px;">
                    <i class="fas fa-comment-alt ms-1" style="color:#0e7f7f;"></i> سبب الغياب
                </div>
                <div style="
                    background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;
                    padding:12px 14px;font-size:0.88rem;color:#334155;line-height:1.65;">
                    ${absenceReason}
                </div>
            </div>

            ${parentAbsenceReason ? `
            <!-- سبب عدم حضور الولي -->
            <div style="margin-bottom:14px;">
                <div style="font-size:0.78rem;font-weight:700;color:#475569;margin-bottom:6px;">
                    <i class="fas fa-user-times ms-1" style="color:#d97706;"></i> سبب عدم حضور الولي شخصياً
                </div>
                <div style="
                    background:#fffbeb;border:1px solid rgba(245,158,11,0.2);border-radius:10px;
                    padding:12px 14px;font-size:0.88rem;color:#78350f;line-height:1.65;">
                    ${parentAbsenceReason}
                </div>
            </div>` : ''}

            <!-- تاريخ التبرير -->
            <div style="
                display:flex;align-items:center;gap:8px;
                background:#f1f5f9;border-radius:8px;padding:9px 13px;">
                <i class="fas fa-calendar-check" style="color:#0e7f7f;font-size:0.85rem;"></i>
                <span style="font-size:0.8rem;color:#64748b;font-weight:600;">تاريخ إرسال التبرير:</span>
                <span style="font-size:0.82rem;color:#0f172a;font-weight:700;" dir="ltr">${justDate}</span>
            </div>
        </div>`;

    new bootstrap.Modal(modalEl).show();
}

async function loadAdminAccounts() {
    const teachersList = document.getElementById('teachers-list');
    const parentsList = document.getElementById('parents-list');
    if (!teachersList || !parentsList) return;

    teachersList.innerHTML = '<tr><td colspan="3" class="text-center text-muted"><i class="fas fa-spinner fa-spin"></i> جاري التحميل...</td></tr>';
    parentsList.innerHTML = '<tr><td colspan="3" class="text-center text-muted"><i class="fas fa-spinner fa-spin"></i> جاري التحميل...</td></tr>';

    try {
        const res = await fetch(`${API_URL}/admin/users`);
        const users = await res.json();

        if (!res.ok || !Array.isArray(users)) {
            teachersList.innerHTML = '<tr><td colspan="3" class="text-center text-danger">تعذر جلب الأرصدة.</td></tr>';
            parentsList.innerHTML = '<tr><td colspan="3" class="text-center text-danger">تعذر جلب الأرصدة.</td></tr>';
            return;
        }

        teachersList.innerHTML = '';
        parentsList.innerHTML = '';

        const teachers = users.filter(u => u.role === 'teacher');
        const parents = users.filter(u => u.role === 'parent');

        if (teachers.length === 0) teachersList.innerHTML = '<tr><td colspan="3" class="text-center text-muted">لا يوجد أساتذة مسجلين</td></tr>';
        if (parents.length === 0) parentsList.innerHTML = '<tr><td colspan="3" class="text-center text-muted">لا يوجد أولياء مسجلين</td></tr>';

        teachers.forEach(t => {
            const statusBadge = t.status === 'pending'
                ? '<span class="badge bg-warning text-dark ms-2" style="font-size:0.7em;">بانتظار التفعيل</span>'
                : t.status === 'disabled'
                    ? '<span class="badge bg-danger ms-2" style="font-size:0.7em;">معطل</span>'
                    : '<span class="badge bg-success ms-2" style="font-size:0.7em;">مفعل</span>';
            const assignedLabel = t.assigned_class ? `<br><small class="text-info"><i class="fas fa-chalkboard me-1"></i>${t.assigned_class}</small>` : '';
            const mainBtn = t.status === 'pending'
                ? `<button class="btn btn-sm btn-outline-primary rounded-pill px-2" onclick="activateAccount(${t.id})"><i class="fas fa-check ms-1"></i>تفعيل</button>`
                : t.status === 'disabled'
                    ? `<button class="btn btn-sm btn-outline-success rounded-pill px-2" onclick="activateAccount(${t.id})"><i class="fas fa-toggle-on ms-1"></i>تفعيل</button>`
                    : `<button class="btn btn-sm btn-outline-secondary rounded-pill px-2" onclick="disableAccount(${t.id})"><i class="fas fa-toggle-off ms-1"></i>تعطيل</button>`;

            teachersList.innerHTML += `<tr>
                <td class="fw-bold">${t.name} ${statusBadge}${assignedLabel}</td>
                <td><small class="text-muted">${t.email}</small></td>
                <td class="d-flex gap-1 flex-wrap">
                    ${mainBtn}
                    <button class="btn btn-sm btn-outline-info rounded-pill px-2" onclick="assignTeacher(${t.id}, '${t.name}', '${t.assigned_class || ''}')"><i class="fas fa-chalkboard ms-1"></i>إسناد</button>
                    <button class="btn btn-sm btn-outline-danger rounded-pill px-2" onclick="deleteAccount(${t.id}, '${t.name}')"><i class="fas fa-trash ms-1"></i></button>
                </td>
            </tr>`;
        });

        parents.forEach(p => {
            const statusBadge = p.status === 'pending'
                ? '<span class="badge bg-warning text-dark ms-2" style="font-size:0.7em;">بانتظار التفعيل</span>'
                : p.status === 'disabled'
                    ? '<span class="badge bg-danger ms-2" style="font-size:0.7em;">معطل</span>'
                    : '<span class="badge bg-success ms-2" style="font-size:0.7em;">مفعل</span>';
            const mainBtn = p.status === 'pending'
                ? `<button class="btn btn-sm btn-outline-primary rounded-pill px-2" onclick="activateAccount(${p.id})"><i class="fas fa-check ms-1"></i>تفعيل</button>`
                : p.status === 'disabled'
                    ? `<button class="btn btn-sm btn-outline-success rounded-pill px-2" onclick="activateAccount(${p.id})"><i class="fas fa-toggle-on ms-1"></i>تفعيل</button>`
                    : `<button class="btn btn-sm btn-outline-secondary rounded-pill px-2" onclick="disableAccount(${p.id})"><i class="fas fa-toggle-off ms-1"></i>تعطيل</button>`;

            parentsList.innerHTML += `<tr>
                <td class="fw-bold">${p.name} ${statusBadge}</td>
                <td><small class="text-muted">${p.email}</small></td>
                <td class="d-flex gap-1 flex-wrap">
                    ${mainBtn}
                    <button class="btn btn-sm btn-outline-danger rounded-pill px-2" onclick="deleteAccount(${p.id}, '${p.name}')"><i class="fas fa-trash ms-1"></i></button>
                </td>
            </tr>`;
        });

    } catch (error) {
        console.error("LoadAdminAccounts Error:", error);
        teachersList.innerHTML = `<tr><td colspan="3" class="text-center text-danger">خطأ في التحميل: ${error.message}</td></tr>`;
        parentsList.innerHTML = `<tr><td colspan="3" class="text-center text-danger">خطأ في التحميل: ${error.message}</td></tr>`;
    }
}

async function activateAccount(userId) {
    if (!confirm('هل أنت متأكد من تفعيل هذا الحساب؟')) return;
    try {
        const res = await fetch(`${API_URL}/admin/users/${userId}/activate`, { method: 'PUT' });
        const data = await res.json();
        if (data.success) { alert('تم تفعيل الحساب بنجاح!'); loadAdminAccounts(); }
        else alert('حدث خطأ: ' + data.message);
    } catch { alert('خطأ في الاتصال بالخادم!'); }
}

async function disableAccount(userId) {
    if (!confirm('هل تريد تعطيل هذا الحساب؟ سيتم منعه من تسجيل الدخول.')) return;
    try {
        const res = await fetch(`${API_URL}/admin/users/${userId}/disable`, { method: 'PUT' });
        const data = await res.json();
        if (data.success) { alert('تم تعطيل الحساب بنجاح.'); loadAdminAccounts(); }
        else alert('حدث خطأ: ' + data.message);
    } catch { alert('خطأ في الاتصال بالخادم!'); }
}

async function deleteAccount(userId, name) {
    if (!confirm(`تحذير: هل تريد حذف حساب "${name}" نهائياً؟\nهذا الإجراء لا يمكن التراجع عنه!`)) return;
    try {
        const res = await fetch(`${API_URL}/admin/users/${userId}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) { alert('تم حذف الحساب بنجاح.'); loadAdminAccounts(); }
        else alert('حدث خطأ: ' + data.message);
    } catch { alert('خطأ في الاتصال بالخادم!'); }
}

async function assignTeacher(userId, name, currentClasses = '') {
    try {
        const res = await fetch(`${API_URL}/admin/classes`);
        const classes = await res.json();

        if (classes.length === 0) {
            alert('لا توجد أقسام متاحة. قم باستيراد بيانات الطلاب أولاً.');
            return;
        }

        const currentlySelected = currentClasses.split(',').map(c => c.trim()).filter(c => c);

        const optionsHtml = classes.map(c => `
            <div class="form-check mb-2">
                <input class="form-check-input assign-checkbox" type="checkbox" value="${c}" id="chk_${c.replace(/\s+/g, '_')}" ${currentlySelected.includes(c) ? 'checked' : ''}>
                <label class="form-check-label" for="chk_${c.replace(/\s+/g, '_')}">${c}</label>
            </div>
        `).join('');

        const modalHtml = `
        <div class="modal fade" id="assignModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title"><i class="fas fa-chalkboard-teacher me-2"></i>إسناد أقسام للأستاذ: ${name}</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <label class="form-label fw-bold mb-3">اختر الأقسام (يمكنك اختيار أكثر من قسم):</label>
                        <div class="border rounded p-3 bg-light" style="max-height: 300px; overflow-y: auto;">
                            ${optionsHtml}
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" data-bs-dismiss="modal">إلغاء</button>
                        <button class="btn btn-primary" id="confirmAssignBtn">تأكيد الإسناد</button>
                    </div>
                </div>
            </div>
        </div>`;

        document.getElementById('assignModal')?.remove();
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('assignModal'));
        modal.show();

        document.getElementById('confirmAssignBtn').addEventListener('click', async () => {
            const checkboxes = document.querySelectorAll('.assign-checkbox:checked');
            const selectedClasses = Array.from(checkboxes).map(cb => cb.value).join(', ');

            const btn = document.getElementById('confirmAssignBtn');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري الحفظ...';

            try {
                const r = await fetch(`${API_URL}/admin/users/${userId}/assign`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ class_name: selectedClasses })
                });
                const d = await r.json();
                modal.hide();
                if (d.success) {
                    alert(`تم تحديث إسناد الأستاذ "${name}" بنجاح!`);
                    loadAdminAccounts();
                }
                else alert('حدث خطأ: ' + d.message);
            } catch (err) {
                alert('خطأ في الاتصال بالسيرفر');
            } finally {
                btn.disabled = false;
            }
        });
    } catch { alert('خطأ في جلب الأقسام!'); }
}

// ---------------------------------------------------------------------------------
// دوال إدارة الطلاب واستيراد الإكسل
// ---------------------------------------------------------------------------------

// متغير عالمي لحفظ الطلاب محلياً لتفعيل البحث الفوري
let allStudentsCache = [];

async function loadAdminStudents() {
    const list = document.getElementById('students-list');
    if (!list) return;

    list.innerHTML = '<tr><td colspan="11" class="text-center text-muted"><i class="fas fa-spinner fa-spin"></i> جاري التحميل...</td></tr>';
    try {
        const res = await fetch(`${API_URL}/admin/students`);
        const students = await res.json();

        allStudentsCache = students;
        const countBadge = document.getElementById('studentsCount');

        if (students.length === 0) {
            list.innerHTML = '<tr><td colspan="11" class="text-center text-muted">لم يتم استيراد أي طالب بعد.</td></tr>';
            if (countBadge) countBadge.textContent = '0 طالب';
            return;
        }

        if (countBadge) countBadge.textContent = `${students.length} طالب`;
        renderStudentsTable(students);
    } catch (err) {
        list.innerHTML = `<tr><td colspan="11" class="text-center text-danger">خطأ في التحميل: ${err.message}</td></tr>`;
    }
}

function renderStudentsTable(students) {
    const list = document.getElementById('students-list');
    if (!list) return;

    list.innerHTML = '';
    students.forEach(s => {
        list.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${s.student_number || '-'}</td>
                    <td><small class="text-muted">${s.excel_number || '-'}</small></td>
                    <td>${s.last_name || '-'}</td>
                    <td>${s.first_name || '-'}</td>
                    <td><span class="badge bg-secondary">${s.class_name || '-'}</span></td>
                    <td>${s.status || '-'}</td>
                    <td>${s.gender || '-'}</td>
                    <td>${s.dob || '-'}</td>
                    <td>${s.father_name || '-'}</td>
                    <td>${s.address || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-info ms-1" title="عرض الاستمارة" onclick="openStudentProfile('${s.id || s.student_number}', false)"><i class="fas fa-file-invoice"></i></button>
                        <button class="btn btn-sm btn-outline-primary" title="تعديل"><i class="fas fa-edit"></i></button>
                    </td>
                </tr>
            `;
    });
}

// بحث فوري في الطلاب دون إعادة جلب
function searchStudents(query) {
    const q = query.trim().toLowerCase();
    const countBadge = document.getElementById('studentsCount');

    if (!q) {
        // بدون بحث: اعرض الكل مع تحديث العداد
        if (countBadge) countBadge.textContent = `${allStudentsCache.length} طالب`;
        renderStudentsTable(allStudentsCache);
        return;
    }

    const filtered = allStudentsCache.filter(s =>
        (s.first_name || '').toLowerCase().includes(q) ||
        (s.last_name || '').toLowerCase().includes(q) ||
        (s.student_number || '').toLowerCase().includes(q) ||
        (s.excel_number || '').toLowerCase().includes(q) ||
        (s.class_name || '').toLowerCase().includes(q) ||
        (s.father_name || '').toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q)
    );

    if (countBadge) countBadge.textContent = `${filtered.length} / ${allStudentsCache.length} طالب`;

    const list = document.getElementById('students-list');
    if (filtered.length === 0) {
        list.innerHTML = `<tr><td colspan="11" class="text-center text-warning"><i class="fas fa-search me-2"></i>لا توجد نتائج لـ "${query}"</td></tr>`;
        return;
    }
    renderStudentsTable(filtered);
}

function handleExcelImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const btn = document.getElementById('btnImportFromExcel') || document.querySelector('.btn-success.shadow-sm');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i>جاري الاستيراد...';

    const reader = new FileReader();
    reader.onload = async function (e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });

            // قراءة الورقة الأولى
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            // تحويل إلى JSON
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

            const normalizeKey = (key) => key.toString().replace(/\s+/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();

            const formattedStudents = [];

            rawJson.forEach(row => {
                let studentNum = '', lastName = '', firstName = '', className = '', status = '', gender = '', dob = '', fatherName = '', address = '';

                for (let key in row) {
                    const val = row[key];
                    if (!val && val !== 0) continue; // ignore empty

                    const normKey = normalizeKey(key);

                    if (normKey.includes('رقم')) studentNum = val;
                    else if (normKey.includes('لقب') || normKey.includes('عائله')) lastName = val;
                    else if (normKey.includes('اسم') && !normKey.includes('اب') && !normKey.includes('والد')) firstName = val;
                    // الصفة أولاً قبل التحقق على "صف" لتجنب الخلط مع "الصفة"
                    else if (normKey === 'الصفه' || normKey === 'صفه' || normKey.includes('حاله') || normKey.includes('اقامه') || normKey.includes('الوضع') || normKey.includes('نوعالتسجيل') || normKey.includes('نصفداخلي') || normKey.includes('خارجي')) status = val;
                    else if (normKey.includes('قسم') || normKey.includes('فوج') || (normKey.includes('صف') && !normKey.includes('صفه'))) className = val;
                    else if (normKey.includes('جنس') || normKey.includes('نوع')) gender = val;
                    else if (normKey.includes('ميلاد') || normKey.includes('تاريخ')) dob = val;
                    else if (normKey.includes('اب') || normKey.includes('والد')) fatherName = val;
                    else if (normKey.includes('عنوان') || normKey.includes('سكن') || normKey.includes('بلديه')) address = val;
                }

                if (studentNum || lastName || firstName) {
                    formattedStudents.push({
                        student_number: String(studentNum),
                        last_name: String(lastName),
                        first_name: String(firstName),
                        class_name: String(className),
                        status: String(status),
                        gender: String(gender),
                        dob: String(dob),
                        father_name: String(fatherName),
                        address: String(address)
                    });
                }
            });

            if (formattedStudents.length === 0) {
                alert('الملف فارغ أو لا يحتوي على الأعمدة المطلوبة.');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-file-excel ms-1"></i>استيراد من إكسل';
                document.getElementById('excelFileInput').value = '';
                return;
            }

            // إرسال البيانات للسيرفر
            const res = await fetch(`${API_URL}/admin/students/import`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formattedStudents)
            });

            const result = await res.json();
            if (result.success) {
                alert(`تم استيراد ${result.count} طالباً بنجاح!`);
                loadAdminStudents();
            } else {
                alert('حدث خطأ أثناء الاستيراد: ' + result.message);
            }
        } catch (err) {
            alert('تعذر قراءة ملف الإكسل. يرجى التأكد من التنسيق.');
            console.error(err);
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-file-excel ms-1"></i>استيراد من إكسل';
            document.getElementById('excelFileInput').value = ''; // Reset file input
        }
    };
    reader.readAsArrayBuffer(file);
}

// دالة لحذف جميع الطلاب
async function deleteAllStudents() {
    if (!confirm('هل أنت متأكد من أنك تريد حذف جميع الطلاب؟ هذا الإجراء لا يمكن التراجع عنه.')) return;

    try {
        const res = await fetch(`${API_URL}/admin/students`, {
            method: 'DELETE'
        });
        const data = await res.json();

        if (data.success) {
            alert('تم حذف جميع بيانات الطلاب بنجاح.');
            loadAdminStudents();
        } else {
            alert('حدث خطأ أثناء محاولة الحذف: ' + data.message);
        }
    } catch (err) {
        alert('خطأ في الاتصال بخادم الحذف!');
        console.error(err);
    }
}

// ---------------------------------------------------------------------------------
// نظام أرشفة المراسلات للمدير
// ---------------------------------------------------------------------------------

let archiveOffset = 0;
const archiveLimit = 20;

async function loadArchive() {
    const list = document.getElementById('archive-list');
    if (!list) return;

    const senderRole = document.getElementById('archive-sender-role')?.value || '';
    const receiverRole = document.getElementById('archive-receiver-role')?.value || '';
    const dateFrom = document.getElementById('archive-date-from')?.value || '';
    const dateTo = document.getElementById('archive-date-to')?.value || '';

    list.innerHTML = '<tr><td colspan="6" class="text-center py-4"><i class="fas fa-spinner fa-spin ms-2"></i>جاري التحميل...</td></tr>';

    try {
        const params = new URLSearchParams({
            limit: archiveLimit,
            offset: archiveOffset,
            sender_role: senderRole,
            receiver_role: receiverRole,
            date_from: dateFrom,
            date_to: dateTo
        });

        const res = await fetch(`${API_URL}/admin/messages/archive?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || 'حدث خطأ في النظام الخاص بالأرشيف');
        }

        if (!data.messages || data.messages.length === 0) {
            list.innerHTML = `<tr><td colspan="6" class="text-center py-5 text-muted">
                <i class="fas fa-archive fa-2x mb-3 text-secondary opacity-50" style="display:block;"></i>
                لا توجد مراسلات في الأرشيف.
            </td></tr>`;
            document.getElementById('archive-info').textContent = 'لا توجد مراسلات في الأرشيف';
            document.getElementById('archive-pagination').innerHTML = '';
            return;
        }

        list.innerHTML = '';
        data.messages.forEach(msg => {
            const dateStr = new Date(msg.archived_at).toLocaleDateString('ar-DZ');
            const bodyPreview = msg.body.length > 38 ? msg.body.substring(0, 38) + '...' : msg.body;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="white-space:nowrap;">
                    <span style="display:inline-flex;align-items:center;gap:7px;
                        background:#e0f2fe;color:#0369a1;border:1px solid rgba(3,105,161,0.2);
                        border-radius:50px;padding:4px 12px;font-size:0.8rem;font-weight:700;">
                        ${getRoleIcon(msg.sender_role)} ${msg.sender_name}
                    </span>
                </td>
                <td style="white-space:nowrap;">
                    <span style="display:inline-flex;align-items:center;gap:7px;
                        background:#dcfce7;color:#166534;border:1px solid rgba(22,101,52,0.2);
                        border-radius:50px;padding:4px 12px;font-size:0.8rem;font-weight:700;">
                        ${getRoleIcon(msg.receiver_role)} ${msg.receiver_name}
                    </span>
                </td>
                <td class="fw-bold" style="max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${msg.subject}</td>
                <td style="white-space:nowrap;" dir="ltr">
                    <small class="text-muted">${dateStr}</small>
                </td>
                <td>
                    <span class="badge ${msg.admin_decision === 'موافقة' ? 'bg-success' : 'bg-danger'}">
                        ${msg.admin_decision}
                    </span>
                </td>
                <td>
                    <small class="text-muted">${msg.admin_notes || '-'}</small>
                </td>
            `;
            list.appendChild(tr);
        });

        // تحديث معلومات الصفحة
        const start = archiveOffset + 1;
        const end = Math.min(archiveOffset + archiveLimit, data.total);
        document.getElementById('archive-info').textContent = `عرض ${start} - ${end} من أصل ${data.total}`;

        // تحديث الترقيم
        updatePagination(data.total, archiveOffset, archiveLimit, 'archive-pagination', loadArchive);
    } catch (err) {
        list.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">خطأ في الاتصال: ${err.message}</td></tr>`;
        console.error(err);
    }
}

function getRoleIcon(role) {
    const icons = {
        parent: '<i class="fas fa-user" style="font-size:0.72rem;"></i>',
        teacher: '<i class="fas fa-chalkboard-teacher" style="font-size:0.72rem;"></i>',
        admin: '<i class="fas fa-user-shield" style="font-size:0.72rem;"></i>'
    };
    return icons[role] || '<i class="fas fa-user" style="font-size:0.72rem;"></i>';
}

function resetArchiveFilters() {
    document.getElementById('archive-sender-role').value = '';
    document.getElementById('archive-receiver-role').value = '';
    document.getElementById('archive-date-from').value = '';
    document.getElementById('archive-date-to').value = '';
    archiveOffset = 0;
    loadArchive();
}

function updatePagination(total, offset, limit, paginationId, loadFunction) {
    const totalPages = Math.ceil(total / limit);
    const currentPage = Math.floor(offset / limit) + 1;

    let paginationHTML = '';

    // زر السابق
    if (currentPage > 1) {
        paginationHTML += `<li class="page-item"><button class="page-link" onclick="archiveOffset = ${(currentPage - 2) * limit}; ${loadFunction.name}()"><i class="fas fa-chevron-right"></i></button></li>`;
    }

    // أرقام الصفحات
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            paginationHTML += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
        } else {
            paginationHTML += `<li class="page-item"><button class="page-link" onclick="archiveOffset = ${(i - 1) * limit}; ${loadFunction.name}()">${i}</button></li>`;
        }
    }

    // زر التالي
    if (currentPage < totalPages) {
        paginationHTML += `<li class="page-item"><button class="page-link" onclick="archiveOffset = ${currentPage * limit}; ${loadFunction.name}()"><i class="fas fa-chevron-left"></i></button></li>`;
    }

    document.getElementById(paginationId).innerHTML = paginationHTML;
}

// دالة محدثة لتحديث حالة الرسالة مع ملاحظات المدير
async function updateMessageStatusWithNotes(id, status) {
    const confirmMsg = status === 'approved' ? "هل أنت متأكد من السماح بمرور هذه المراسلة وإيصالها للأستاذ؟" : "هل أنت متأكد من رفض هذه المراسلة ومنع وصولها للأستاذ؟";
    if (!confirm(confirmMsg)) return;

    // طلب ملاحظات المدير إذا كان القرار رفض
    let adminNotes = '';
    if (status === 'rejected') {
        adminNotes = prompt("يرجى إدخال سبب الرفض (اختياري):", "");
        if (adminNotes === null) return; // ألغى المستخدم
    }

    try {
        const res = await fetch(`${API_URL}/admin/messages/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, admin_notes: adminNotes })
        });
        const d = await res.json();
        if (d.success) {
            alert(status === 'approved' ? "تم تمرير المراسلة بنجاح للأستاذ." : "تم منع المراسلة بنجاح.");
            loadAdminPendingMessages(); // تحديث القائمة
            loadArchive(); // تحديث الأرشيف
        } else {
            alert('فشل في تحديث حالة الرسالة.');
        }
    } catch (err) {
        alert('حدث خطأ أثناء محاولة الاتصال بالخادم.');
    }
}

// ==========================================
// إدارة التقارير (الأستاذ والمدير)
// ==========================================

let _selectedReportType = 'deprivation';
let _selectedReportStudent = null;

function showReportForm() {
    document.getElementById('report-type-chooser').style.display = 'none';
    document.getElementById('report-form-container').style.display = 'block';

    // تصفير النموذج
    document.getElementById('rpt-reasons').value = '';
    document.getElementById('rpt-suggestion').value = '';
    document.getElementById('rpt-session-time').value = '';
    document.getElementById('rpt-day').value = '';
    document.getElementById('rpt-hour').value = '';
    clearReportStudent();

    // محاولة جلب الإعدادات الافتراضية
    fetch(`${API_URL}/state/appSettings`)
        .then(res => res.json())
        .then(data => {
            if (data && data.value) {
                document.getElementById('rpt-school').value = data.value.schoolName || '';
                document.getElementById('rpt-year').value = data.value.academicYear || '';
            }
        });
}

function hideReportForm() {
    document.getElementById('report-type-chooser').style.display = 'flex';
    document.getElementById('report-form-container').style.display = 'none';
}

function selectReportType(type) {
    _selectedReportType = type;
    const header = document.getElementById('report-form-header');
    const title = document.getElementById('report-form-title');

    if (type === 'deprivation') {
        header.style.background = 'linear-gradient(135deg,#c0392b,#e74c3c)';
        title.innerHTML = '<i class="fas fa-file-alt ms-2"></i>تقرير حرمان تلميذ من الحصة';
        document.getElementById('rpt-actions-section').style.display = 'none';
        document.getElementById('rpt-reasons').placeholder = 'اذكر الأسباب التي دفعتك لحرمان التلميذ من الحصة...';
    } else if (type === 'discipline') {
        header.style.background = 'linear-gradient(135deg,#3498db,#2980b9)';
        title.innerHTML = '<i class="fas fa-user-shield ms-2"></i>تقرير انضباطي رسمي (وصف وقائع)';
        document.getElementById('rpt-actions-section').style.display = 'block';
        document.getElementById('rpt-reasons').placeholder = 'موضوع التقرير...';
        document.getElementById('rpt-suggestion').placeholder = 'وصف الوقائع بالتفصيل...';
    }

    showReportForm();
}

async function searchReportStudent(q) {
    const resultsDiv = document.getElementById('rpt-student-results');
    if (!q || q.length < 2) {
        resultsDiv.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/students/search-parent?q=${encodeURIComponent(q)}`);
        const data = await response.json();

        if (data.length > 0) {
            resultsDiv.innerHTML = '';
            resultsDiv.style.display = 'block';
            data.forEach(s => {
                const item = document.createElement('div');
                item.className = 'p-2 border-bottom hover-bg-light cursor-pointer small';
                item.innerHTML = `<strong>${s.first_name} ${s.last_name}</strong> - ${s.class_name} (${s.student_number})`;
                item.onclick = () => selectReportStudent(s);
                resultsDiv.appendChild(item);
            });
        } else {
            resultsDiv.style.display = 'none';
        }
    } catch (e) {
        console.error(e);
    }
}

function selectReportStudent(s) {
    _selectedReportStudent = s;
    document.getElementById('rpt-student-id').value = s.student_id;
    document.getElementById('rpt-student-name').value = `${s.first_name} ${s.last_name}`;
    document.getElementById('rpt-student-class').value = s.class_name;
    document.getElementById('rpt-class').value = s.class_name;
    // حفظ تاريخ الميلاد للنموذج الثالث
    _selectedReportStudent.dob = s.dob;

    document.getElementById('rpt-student-name-display').innerText = `${s.first_name} ${s.last_name} (${s.class_name})`;
    document.getElementById('rpt-student-search').style.display = 'none';
    document.getElementById('rpt-student-selected').style.display = 'block';
    document.getElementById('rpt-student-results').style.display = 'none';
}

function clearReportStudent() {
    _selectedReportStudent = null;
    document.getElementById('rpt-student-id').value = '';
    document.getElementById('rpt-student-name').value = '';
    document.getElementById('rpt-student-class').value = '';
    document.getElementById('rpt-class').value = '';

    document.getElementById('rpt-student-search').value = '';
    document.getElementById('rpt-student-search').style.display = 'block';
    document.getElementById('rpt-student-selected').style.display = 'none';
}

async function submitReport() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.id) {
        alert('جلسة العمل منتهية، يرجى إعادة تسجيل الدخول');
        return;
    }

    const studentId = document.getElementById('rpt-student-id').value;
    const reasons = document.getElementById('rpt-reasons').value.trim();

    if (!studentId || !reasons) {
        alert('يرجى اختيار تلميذ وكتابة الأسباب');
        return;
    }

    // جمع الإجراءات المتخذة في حالة النموذج الثالث
    let actions = [];
    if (_selectedReportType === 'discipline') {
        document.querySelectorAll('#rpt-actions-section input:checked').forEach(i => actions.push(i.value));
    }

    const reportData = {
        teacher_id: user.id,
        teacher_name: user.name,
        report_type: _selectedReportType,
        student_id: studentId,
        student_name: document.getElementById('rpt-student-name').value,
        class_name: document.getElementById('rpt-student-class').value,
        subject: document.getElementById('rpt-subject').value,
        session_time: document.getElementById('rpt-session-time').value,
        session_day: document.getElementById('rpt-day').value,
        session_hour: document.getElementById('rpt-hour').value,
        reasons: reasons,
        suggestion: document.getElementById('rpt-suggestion').value,
        school_name: document.getElementById('rpt-school').value,
        wilaya: document.getElementById('rpt-wilaya').value,
        academic_year: document.getElementById('rpt-year').value,
        actions_taken: actions.join(', '),
        dob: _selectedReportStudent ? _selectedReportStudent.dob : ''
    };

    const btn = document.getElementById('btn-submit-report');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin ms-1"></i> جاري الإرسال...';
    }

    try {
        const d = await fetchWithErrorHandling(`${API_URL}/teacher/reports`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reportData)
        });

        if (d.success) {
            alert('تم إرسال التقرير بنجاح إلى الإدارة');
            hideReportForm();
            loadTeacherReports();
        } else {
            alert('فشل إرسال التقرير: ' + (d.message || d.error || 'خطأ غير معروف'));
        }
    } catch (e) {
        console.error('Report submission error:', e);
        alert('حدث خطأ في الاتصال بالخادم: ' + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-paper-plane ms-1"></i> إرسال التقرير إلى الإدارة';
        }
    }
}

async function loadTeacherReports() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const tbody = document.getElementById('teacher-reports-list');
    if (!tbody) return;

    try {
        const data = await fetchWithErrorHandling(`${API_URL}/teacher/${user.id}/reports`);
        tbody.innerHTML = '';

        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">لا توجد تقارير مرسلة حالياً</td></tr>';
            return;
        }

        data.forEach((rpt, index) => {
            const tr = document.createElement('tr');
            let typeLabel = '';
            if (rpt.report_type === 'deprivation') typeLabel = '<span class="badge bg-danger">حرمان من الحصة</span>';
            else if (rpt.report_type === 'discipline') typeLabel = '<span class="badge bg-primary">تقرير انضباطي</span>';
            else typeLabel = '<span class="badge bg-warning text-dark">صد تلميذ</span>';

            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${typeLabel}</td>
                <td class="fw-bold">${rpt.student_name}</td>
                <td>${rpt.class_name}</td>
                <td>${rpt.subject || '-'}</td>
                <td><small>${new Date(rpt.timestamp).toLocaleDateString('ar-DZ')}</small></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="previewReportById(${rpt.id})"><i class="fas fa-eye"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteReport(${rpt.id})"><i class="fas fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger">فشل تحميل التقارير</td></tr>';
    }
}

async function loadAdminReports() {
    const tbody = document.getElementById('admin-reports-list');
    if (!tbody) return;

    try {
        const data = await fetchWithErrorHandling(`${API_URL}/admin/reports`);
        _allAdminReports = data; // حفظ نسخة للفلترة
        renderAdminReports(data);
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger">فشل تحميل التقارير</td></tr>';
    }
}

let _allAdminReports = [];

function renderAdminReports(data) {
    const tbody = document.getElementById('admin-reports-list');
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">لا توجد تقارير حالياً</td></tr>';
        return;
    }

    data.forEach((rpt, index) => {
        const tr = document.createElement('tr');
        const typeLabel = rpt.report_type === 'deprivation'
            ? '<span class="badge bg-danger">حرمان من الحصة</span>'
            : '<span class="badge bg-warning text-dark">صد تلميذ</span>';

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${typeLabel}</td>
            <td><div class="fw-bold">${rpt.teacher_name}</div><small class="text-muted">${rpt.teacher_account_name || ''}</small></td>
            <td class="fw-bold">${rpt.student_name}</td>
            <td>${rpt.class_name}</td>
            <td>${rpt.subject || '-'}</td>
            <td><small>${new Date(rpt.timestamp).toLocaleDateString('ar-DZ')}</small></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="previewReportById(${rpt.id})"><i class="fas fa-eye"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterAdminReports() {
    const type = document.getElementById('admin-report-filter').value;
    if (!type) {
        renderAdminReports(_allAdminReports);
    } else {
        const filtered = _allAdminReports.filter(r => r.report_type === type);
        renderAdminReports(filtered);
    }
}

async function deleteReport(id) {
    if (!confirm('هل أنت متأكد من حذف هذا التقرير نهائياً؟')) return;

    try {
        const response = await fetch(`${API_URL}/teacher/reports/${id}`, { method: 'DELETE' });
        const d = await response.json();
        if (d.success) {
            loadTeacherReports();
        }
    } catch (e) {
        alert('فشل الحذف');
    }
}

function previewReport() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const data = {
        teacher_name: user.name,
        report_type: _selectedReportType,
        student_name: document.getElementById('rpt-student-name').value,
        class_name: document.getElementById('rpt-student-class').value,
        subject: document.getElementById('rpt-subject').value,
        session_time: document.getElementById('rpt-session-time').value,
        session_day: document.getElementById('rpt-day').value,
        session_hour: document.getElementById('rpt-hour').value,
        reasons: document.getElementById('rpt-reasons').value,
        suggestion: document.getElementById('rpt-suggestion').value,
        school_name: document.getElementById('rpt-school').value,
        wilaya: document.getElementById('rpt-wilaya').value,
        academic_year: document.getElementById('rpt-year').value
    };

    if (!data.student_name || !data.reasons) {
        alert('يرجى ملء بيانات التلميذ والأسباب للمعاينة');
        return;
    }

    const previewBody = document.getElementById('report-preview-body');
    previewBody.innerHTML = getReportHTML(data);

    const modal = new bootstrap.Modal(document.getElementById('reportPreviewModal'));
    modal.show();
}

async function previewReportById(id) {
    try {
        const rpt = await fetchWithErrorHandling(`${API_URL}/reports/${id}`);
        if (rpt) {
            const previewBody = document.getElementById('report-preview-body');
            previewBody.innerHTML = getReportHTML(rpt);
            const modal = new bootstrap.Modal(document.getElementById('reportPreviewModal'));
            modal.show();
        }
    } catch (e) {
        console.error(e);
        alert('خطأ في تحميل بيانات التقرير');
    }
}

function getReportHTML(data) {
    if (data.report_type === 'discipline') {
        return getDisciplineReportHTML(data);
    }

    const isDeprivation = data.report_type === 'deprivation';
    const title = isDeprivation ? 'تقرير حول حرمان تلميذ(ة) من الحصة' : 'تقرير حول صد تلميذ(ة) عن المؤسسة';
    const reasonsHTML = data.reasons.split('\n').map(line => `<div class="line" style="border-bottom: 1px solid black; height: 22px; margin-bottom: 10px;">${line}</div>`).join('');
    const suggestionHTML = data.suggestion ? data.suggestion.split('\n').map(line => `<div class="line" style="border-bottom: 1px solid black; height: 22px; margin-bottom: 10px;">${line}</div>`).join('') : '<div class="line" style="border-bottom: 1px solid black; height: 22px; margin-bottom: 10px;"></div><div class="line" style="border-bottom: 1px solid black; height: 22px; margin-bottom: 10px;"></div>';

    return `
    <style>
        .report-print-container { font-family: Arial; direction: rtl; line-height: 1.8; color: #000; }
        .report-page { border: 2px solid #000; padding: 25px; background: #fff; }
        .report-header { text-align: center; font-weight: bold; margin-bottom: 15px; }
        .report-top-info { display: flex; justify-content: space-between; margin-top: 15px; }
        .report-underline { border-bottom: 1px solid black; display: inline-block; min-width: 150px; text-align: center; padding: 0 5px; }
        .report-title-box { text-align: center; margin: 25px 0; }
        .report-title-box span { border: 2px solid #000; padding: 8px 20px; font-weight: bold; background: #fefefe; }
        .report-p { text-align: justify; font-size: 14px; margin-bottom: 15px; }
        .report-line { border-bottom: 1px solid black; height: 22px; margin-bottom: 10px; }
        .report-signatures { display: flex; justify-content: space-between; margin-top: 50px; }
        .report-footer { margin-top: 40px; font-size: 12px; }
        @media print { .no-print { display: none; } }
    </style>
    <div class="report-print-container">
        <div class="report-page">
            <div class="report-header">
                الجمهورية الجزائرية الديمقراطية الشعبية<br>
                وزارة التربية الوطنية
            </div>

            <div class="report-top-info">
                <div>
                    مديرية التربية لولاية: <span class="report-underline">${data.wilaya || '................'}</span><br>
                    المؤسسة: <span class="report-underline">${data.school_name || '................'}</span>
                </div>
                <div>
                    السنة الدراسية: <span class="report-underline">${data.academic_year || '20__ / 20__'}</span>
                </div>
            </div>

            <div class="report-title-box">
                <span>${title}</span>
            </div>

            <p class="report-p">
                طبقاً للقرار رقم 65 المؤرخ في 12-07-2018 الذي يحدد كيفيات تنظيم الجماعة التربوية وسيرها،
                لاسيما المادتين 39 و 85 منه، والمتعلقة بضبط النظام الداخلي،
                والمادة 153 من المرسوم التنفيذي 91-153 المؤرخ في 26-02-1991
                الذي يحدد مهام الأستاذ في التعليم المتوسط والثانوي.
            </p>

            <p class="report-p">
                فإن الأستاذ مسؤول عن جميع التلاميذ الموضوعين تحت سلطته في القسم طيلة المدة التي تستغرقها الحصة،
                وعليه لا يمكن حرمان أي تلميذ من الحصة إلا لأسباب قاهرة، وفي هذه الحالة
                يحرر تقرير مفصل يرفع إلى المصالح المعنية.
            </p>

            <br>
            أنا الموقع أسفله الأستاذ(ة): <span class="report-underline">${data.teacher_name}</span><br><br>

            ${isDeprivation ? 'حرمت' : 'صددت'} التلميذ(ة): <span class="report-underline">${data.student_name}</span>
            من الحصة في مادة: <span class="report-underline">${data.subject || '................'}</span><br><br>

            القسم: <span class="report-underline">${data.class_name}</span>
            توقيت الحصة: <span class="report-underline">${data.session_time || '................'}</span>
            يوم: <span class="report-underline">${data.session_day || '................'}</span>
            على الساعة: <span class="report-underline">${data.session_hour || '................'}</span>

            <br><br>
            الأسباب التالية (يرجى ذكر الأسباب بدقة):<br>
            <div style="min-height: 100px;">
                ${reasonsHTML || '<div class="report-line"></div><div class="report-line"></div><div class="report-line"></div>'}
            </div>

            <br>
            اقتراح الأستاذ(ة):<br>
            <div style="min-height: 50px;">
                ${suggestionHTML}
            </div>

            <div class="report-footer">
                ملاحظة: تحفظ نسخة من هذا التقرير في ملف التلميذ.
            </div>

            <div class="report-signatures">
                <div>
                    إمضاء الأستاذ(ة)
                </div>
                <div>
                    مدير المؤسسة<br><br>
                    الختم والإمضاء
                </div>
            </div>
        </div>
    </div>
    `;
}

function getDisciplineReportHTML(data) {
    const actions = data.actions_taken || '';
    const dateStr = new Date(data.timestamp || Date.now()).toLocaleDateString('ar-DZ');

    return `
    <style>
        .disc-container { font-family: "Times New Roman", serif; direction: rtl; line-height: 1.6; color: #000; padding: 20px; }
        .disc-header { text-align: center; font-weight: bold; margin-bottom: 20px; }
        .disc-top-info { text-align: right; font-weight: bold; margin-bottom: 20px; }
        .disc-line { display: flex; justify-content: space-between; margin-bottom: 20px; }
        .disc-title { text-align: center; margin: 30px 0; font-weight: bold; text-decoration: underline; font-size: 1.2rem; }
        .disc-fields { margin-bottom: 20px; line-height: 2; }
        .disc-underline { border-bottom: 1px dotted #000; min-width: 150px; display: inline-block; padding: 0 5px; }
        .disc-section { margin-top: 20px; }
        .disc-section-title { font-weight: bold; margin-bottom: 5px; }
        .disc-box { border: 1px solid #000; padding: 10px; min-height: 80px; text-align: justify; }
        .disc-checkboxes { border: 1px solid #000; padding: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
        .disc-signatures { display: flex; justify-content: space-between; margin-top: 40px; }
        .disc-footer { margin-top: 30px; border-top: 1.5px solid #000; padding-top: 10px; }
    </style>
    <div class="disc-container">
        <div class="disc-header">
            الجمهورية الجزائرية الديمقراطية الشعبية<br>
            وزارة التربية الوطنية
        </div>
        
        <div class="disc-top-info">
            مديرية التربية لولاية: <span class="disc-underline">${data.wilaya || '................'}</span><br>
            مؤسسة: <span class="disc-underline">${data.school_name || '................'}</span>
        </div>

        <div class="disc-line">
            <div>رقم: ........../2026</div>
            <div>التاريخ: ${dateStr}</div>
        </div>

        <div class="disc-title">تقرير ضد تلميذ</div>

        <div class="disc-fields">
            الأستاذ(ة): <span class="disc-underline">${data.teacher_name}</span><br>
            المادة: <span class="disc-underline">${data.subject || '................'}</span><br>
            القسم: <span class="disc-underline">${data.class_name}</span><br>
            اسم ولقب التلميذ: <span class="disc-underline">${data.student_name}</span><br>
            تاريخ ومكان الازدياد: <span class="disc-underline">${data.dob || '................'}</span><br>
            الحصة/التوقيت: <span class="disc-underline">${data.session_time || '................'} ${data.session_day || ''}</span>
        </div>

        <div class="disc-section">
            <div class="disc-section-title">أولاً: موضوع التقرير</div>
            <div class="disc-box">${data.reasons}</div>
        </div>

        <div class="disc-section">
            <div class="disc-section-title">ثانياً: وصف الوقائع</div>
            <div class="disc-box">${data.suggestion || '................'}</div>
        </div>

        <div class="disc-section">
            <div class="disc-section-title">ثالثاً: الإجراءات المتخذة</div>
            <div class="disc-checkboxes">
                <div>${actions.includes('تنبيه شفوي أول') ? '☑' : '☐'} تنبيه شفوي أول</div>
                <div>${actions.includes('تنبيه شفوي ثانٍ') ? '☑' : '☐'} تنبيه شفوي ثانٍ</div>
                <div>${actions.includes('إخراج من القسم') ? '☑' : '☐'} إخراج من القسم</div>
                <div>${actions.includes('إعلام مستشار التربية') ? '☑' : '☐'} إعلام مستشار التربية</div>
                <div>${actions.includes('تسجيل ملاحظة') ? '☑' : '☐'} تسجيل ملاحظة</div>
                <div>${actions.includes('استدعاء الولي') ? '☑' : '☐'} استدعاء الولي</div>
            </div>
        </div>

        <div class="disc-section">
            <div class="disc-section-title">رابعاً: الطلب</div>
            <div class="disc-box">وعليه، أرفع هذا التقرير لاتخاذ ما ترونه مناسباً وفق النظام الداخلي للمؤسسة والتشريع المدرسي المعمول به.</div>
        </div>

        <div class="disc-signatures">
            <div>حرر بـ: ....................<br>إمضاء الأستاذ(ة)</div>
            <div>مدير المؤسسة<br>الإمضاء والختم</div>
        </div>

        <div class="disc-footer">
            <strong>قرار الإدارة:</strong><br>
            ☐ تنبيه كتابي &nbsp;&nbsp; ☐ تعهد كتابي &nbsp;&nbsp; ☐ استدعاء الولي &nbsp;&nbsp; ☐ مجلس تأديب
        </div>
    </div>
    `;
}

function printReportPreview() {
    const content = document.getElementById('report-preview-body').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write('<html><head><title>Print Report</title>');
    printWindow.document.write('<style>body { direction: rtl; }</style>');
    printWindow.document.write('</head><body onload="window.print(); window.close();">');
    printWindow.document.write(content);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
}







