
// جدول الحصص المتطور - JavaScript

// تحديد الرابط ديناميكياً للاتصال بالخادم
const HOSTED_BACKEND_URL = '';
let API_URL = '';

if (HOSTED_BACKEND_URL) {
    API_URL = HOSTED_BACKEND_URL;
} else {
    let origin = window.location.origin;
    if (origin === 'null' || origin.includes('file://')) {
        API_URL = 'http://127.0.0.1:3000/api';
    } else if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
        API_URL = 'http://127.0.0.1:3000/api';
    } else {
        API_URL = origin + '/api';
    }
}

// دالة مساعدة لجلب البيانات مع معالجة الأخطاء
async function fetchWithErrorHandling(url, options = {}) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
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

// تحميل بيانات المستخدم عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadUserData();
    loadTeachers();

    // إعداد نموذج إضافة/تعديل أستاذ
    document.getElementById('addTeacherForm').addEventListener('submit', handleTeacherFormSubmit);
});

// تحميل بيانات المستخدم
function loadUserData() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (user.name) {
        document.getElementById('user-display-name').textContent = user.name;
        const roleBadge = document.getElementById('user-role-badge');
        if (user.role === 'admin') {
            roleBadge.textContent = 'مدير';
        } else if (user.role === 'teacher') {
            roleBadge.textContent = 'أستاذ';
        } else if (user.role === 'parent') {
            roleBadge.textContent = 'ولي أمر';
        }
    }

    // تطبيق صلاحيات الدور
    applyRolePermissions();
}

// تطبيق صلاحيات الدور
function applyRolePermissions() {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const authItems = document.querySelectorAll('.auth-item');

    authItems.forEach(item => {
        const allowedRoles = item.getAttribute('data-roles');
        if (allowedRoles && !allowedRoles.includes(user.role)) {
            item.style.display = 'none';
        }
    });
}

// تسجيل الخروج
function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// إظهار نموذج إضافة أستاذ
function showAddTeacherForm() {
    document.getElementById('teacherForm').style.display = 'block';
    document.getElementById('formTitle').textContent = 'إضافة أستاذ جديد';
    document.getElementById('teacherId').value = '';
    document.getElementById('teacherLastName').value = '';
    document.getElementById('teacherFirstName').value = '';
    document.getElementById('teacherSubject').value = 'عربية';
    document.getElementById('scheduleItemsContainer').innerHTML = '<p class="text-muted text-center py-2">لا توجد حصص مضافة</p>';
    window.scrollTo(0, 0);
}

// إخفاء نموذج إضافة أستاذ
function hideTeacherForm() {
    document.getElementById('teacherForm').style.display = 'none';
}

// إضافة عنصر جدول زمني
function addScheduleItem() {
    const container = document.getElementById('scheduleItemsContainer');

    // إذا كانت هذه أول عنصر، نزيل رسالة "لا توجد حصص مضافة"
    if (container.querySelector('p')) {
        container.innerHTML = '';
    }

    const itemId = Date.now();
    const itemHtml = `
        <div class="schedule-item" id="schedule-${itemId}">
            <div class="row g-2">
                <div class="col-md-3">
                    <select class="form-select form-select-sm schedule-day" required>
                        <option value="الأحد">الأحد</option>
                        <option value="الاثنين">الاثنين</option>
                        <option value="الثلاثاء">الثلاثاء</option>
                        <option value="الأربعاء">الأربعاء</option>
                        <option value="الخميس">الخميس</option>
                    </select>
                </div>
                <div class="col-md-2">
                    <select class="form-select form-select-sm schedule-period" required>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6">6</option>
                        <option value="7">7</option>
                        <option value="8">8</option>
                    </select>
                </div>
                <div class="col-md-5">
                    <select class="form-select form-select-sm schedule-class" required>
                        <option value="">اختر القسم...</option>
                        <option value="1م1">1م1</option>
                        <option value="1م2">1م2</option>
                        <option value="1م3">1م3</option>
                        <option value="1م4">1م4</option>
                        <option value="2م1">2م1</option>
                        <option value="2م2">2م2</option>
                        <option value="2م3">2م3</option>
                        <option value="2م4">2م4</option>
                        <option value="3م1">3م1</option>
                        <option value="3م2">3م2</option>
                        <option value="3م3">3م3</option>
                        <option value="4م1">4م1</option>
                        <option value="4م2">4م2</option>
                        <option value="4م3">4م3</option>
                        <option value="4م4">4م4</option>
                        <option value="5م1">5م1</option>
                        <option value="6م1">6م1</option>
                    </select>
                </div>
                <div class="col-md-2">
                    <button type="button" onclick="removeScheduleItem('schedule-${itemId}')" class="btn btn-sm btn-outline-danger w-100">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', itemHtml);
}

// إزالة عنصر جدول زمني
function removeScheduleItem(itemId) {
    const item = document.getElementById(itemId);
    if (item) {
        item.remove();

        // إذا لم يتبقى أي عناصر، نعرض رسالة "لا توجد حصص مضافة"
        const container = document.getElementById('scheduleItemsContainer');
        if (container.children.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-2">لا توجد حصص مضافة</p>';
        }
    }
}

// معالجة إرسال نموذج إضافة/تعديل أستاذ
async function handleTeacherFormSubmit(e) {
    e.preventDefault();

    const teacherId = document.getElementById('teacherId').value;
    const lastName = document.getElementById('teacherLastName').value;
    const firstName = document.getElementById('teacherFirstName').value;
    const subject = document.getElementById('teacherSubject').value;

    // جمع بيانات الجدول الزمني
    const scheduleItems = [];
    const scheduleElements = document.querySelectorAll('.schedule-item');

    scheduleElements.forEach(element => {
        const day = element.querySelector('.schedule-day').value;
        const period = parseInt(element.querySelector('.schedule-period').value);
        const className = element.querySelector('.schedule-class').value;

        if (day && period && className) {
            scheduleItems.push({ day, period, className });
        }
    });

    const teacherData = {
        lastName,
        firstName,
        subject,
        schedule: scheduleItems
    };

    try {
        let response;
        if (teacherId) {
            // تعديل أستاذ موجود
            response = await fetchWithErrorHandling(`${API_URL}/teachers/${teacherId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(teacherData)
            });
        } else {
            // إضافة أستاذ جديد
            response = await fetchWithErrorHandling(`${API_URL}/teachers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(teacherData)
            });
        }

        if (response.success) {
            alert(teacherId ? 'تم تحديث بيانات الأستاذ بنجاح!' : 'تم إضافة الأستاذ بنجاح!');
            hideTeacherForm();
            loadTeachers();
        } else {
            alert('حدث خطأ: ' + (response.message || 'يرجى المحاولة مرة أخرى'));
        }
    } catch (error) {
        console.error('Error saving teacher:', error);
        alert('حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
    }
}

// تحميل قائمة الأساتذة
async function loadTeachers() {
    try {
        const teachers = await fetchWithErrorHandling(`${API_URL}/teachers`);
        renderScheduleTable(teachers);
    } catch (error) {
        console.error('Error loading teachers:', error);
        // استخدام بيانات افتراضية في حالة فشل الاتصال
        const defaultTeachers = [
            {
                id: '1',
                lastName: 'صحراوي',
                firstName: 'سهام',
                subject: 'عربية',
                schedule: [
                    { day: 'الأحد', period: 1, className: '1م4' },
                    { day: 'الأحد', period: 2, className: '4م1' },
                    { day: 'الأحد', period: 5, className: '6م1' },
                    { day: 'الأحد', period: 7, className: '1م1' },
                    { day: 'الاثنين', period: 1, className: '1م4' },
                    { day: 'الاثنين', period: 4, className: '4م1' },
                    { day: 'الاثنين', period: 5, className: '5م1' },
                    { day: 'الثلاثاء', period: 1, className: '1م4' },
                    { day: 'الثلاثاء', period: 2, className: '2م4' },
                    { day: 'الثلاثاء', period: 3, className: '1م4' },
                    { day: 'الثلاثاء', period: 5, className: '6م1' },
                    { day: 'الثلاثاء', period: 7, className: '1م4' },
                    { day: 'الأربعاء', period: 1, className: '5م1' },
                    { day: 'الأربعاء', period: 2, className: '4م2' },
                    { day: 'الخميس', period: 2, className: '2م4' },
                    { day: 'الخميس', period: 3, className: '4م2' }
                ]
            },
            {
                id: '2',
                lastName: 'كريز',
                firstName: 'روميسة',
                subject: 'رياضيات',
                schedule: [
                    { day: 'الأحد', period: 4, className: '1م4' },
                    { day: 'الأحد', period: 5, className: '1م4' },
                    { day: 'الأحد', period: 6, className: '2م4' },
                    { day: 'الأحد', period: 8, className: '4م1' },
                    { day: 'الاثنين', period: 1, className: '4م4' },
                    { day: 'الاثنين', period: 2, className: '4م4' },
                    { day: 'الاثنين', period: 3, className: '2م4' },
                    { day: 'الاثنين', period: 4, className: '4م1' },
                    { day: 'الثلاثاء', period: 1, className: '1م4' },
                    { day: 'الثلاثاء', period: 5, className: '1م4' },
                    { day: 'الثلاثاء', period: 6, className: '2م4' }
                ]
            },
            {
                id: '3',
                lastName: 'رسولي',
                firstName: 'ليلى',
                subject: 'فرنسية',
                schedule: [
                    { day: 'الأحد', period: 3, className: '1م3' },
                    { day: 'الأحد', period: 4, className: '2م3' },
                    { day: 'الأحد', period: 6, className: '3م3' },
                    { day: 'الأحد', period: 7, className: '5م1' },
                    { day: 'الأحد', period: 8, className: '3م3' },
                    { day: 'الاثنين', period: 1, className: '3م3' },
                    { day: 'الاثنين', period: 2, className: '1م3' },
                    { day: 'الاثنين', period: 3, className: '5م1' },
                    { day: 'الاثنين', period: 4, className: '5م1' },
                    { day: 'الثلاثاء', period: 2, className: '2م3' },
                    { day: 'الثلاثاء', period: 3, className: '2م3' },
                    { day: 'الثلاثاء', period: 5, className: '2م1' },
                    { day: 'الثلاثاء', period: 6, className: '4م1' },
                    { day: 'الأربعاء', period: 1, className: '1م1' },
                    { day: 'الأربعاء', period: 2, className: '1م4' },
                    { day: 'الأربعاء', period: 3, className: '2م2' },
                    { day: 'الخميس', period: 2, className: '1م4' },
                    { day: 'الخميس', period: 3, className: '1م4' },
                    { day: 'الخميس', period: 5, className: '4م1' },
                    { day: 'الخميس', period: 7, className: '2م3' },
                    { day: 'الخميس', period: 8, className: '3م3' }
                ]
            }
        ];

        renderScheduleTable(defaultTeachers);
    }
}

// عرض جدول الحصص
function renderScheduleTable(teachers) {
    const tbody = document.querySelector('#scheduleTable tbody');
    tbody.innerHTML = '';

    teachers.forEach(teacher => {
        const tr = document.createElement('tr');

        // خلايا البيانات الأساسية
        const subjectCell = document.createElement('td');
        subjectCell.textContent = teacher.subject;
        tr.appendChild(subjectCell);

        const nameCell = document.createElement('td');
        nameCell.textContent = `${teacher.lastName} ${teacher.firstName}`;
        tr.appendChild(nameCell);

        // خلايا الجدول الزمني
        const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

        days.forEach(day => {
            for (let period = 1; period <= 8; period++) {
                const cell = document.createElement('td');

                // البحث عن حصة لهذا اليوم والفترة
                const scheduleItem = teacher.schedule.find(item => item.day === day && item.period === period);
                if (scheduleItem) {
                    cell.textContent = scheduleItem.className;
                }

                tr.appendChild(cell);
            }
        });

        tbody.appendChild(tr);
    });
}

// تعديل بيانات أستاذ
function editTeacher(teacherId) {
    // تحميل بيانات الأستاذ وعرضها في النموذج
    fetchWithErrorHandling(`${API_URL}/teachers/${teacherId}`)
        .then(teacher => {
            document.getElementById('teacherForm').style.display = 'block';
            document.getElementById('formTitle').textContent = 'تعديل بيانات الأستاذ';
            document.getElementById('teacherId').value = teacher.id;
            document.getElementById('teacherLastName').value = teacher.lastName;
            document.getElementById('teacherFirstName').value = teacher.firstName;
            document.getElementById('teacherSubject').value = teacher.subject;

            // عرض الجدول الزمني
            const container = document.getElementById('scheduleItemsContainer');
            container.innerHTML = '';

            if (teacher.schedule && teacher.schedule.length > 0) {
                teacher.schedule.forEach((item, index) => {
                    const itemId = Date.now() + index;
                    const itemHtml = `
                        <div class="schedule-item" id="schedule-${itemId}">
                            <div class="row g-2">
                                <div class="col-md-3">
                                    <select class="form-select form-select-sm schedule-day" required>
                                        <option value="الأحد" ${item.day === 'الأحد' ? 'selected' : ''}>الأحد</option>
                                        <option value="الاثنين" ${item.day === 'الاثنين' ? 'selected' : ''}>الاثنين</option>
                                        <option value="الثلاثاء" ${item.day === 'الثلاثاء' ? 'selected' : ''}>الثلاثاء</option>
                                        <option value="الأربعاء" ${item.day === 'الأربعاء' ? 'selected' : ''}>الأربعاء</option>
                                        <option value="الخميس" ${item.day === 'الخميس' ? 'selected' : ''}>الخميس</option>
                                    </select>
                                </div>
                                <div class="col-md-2">
                                    <select class="form-select form-select-sm schedule-period" required>
                                        <option value="1" ${item.period === 1 ? 'selected' : ''}>1</option>
                                        <option value="2" ${item.period === 2 ? 'selected' : ''}>2</option>
                                        <option value="3" ${item.period === 3 ? 'selected' : ''}>3</option>
                                        <option value="4" ${item.period === 4 ? 'selected' : ''}>4</option>
                                        <option value="5" ${item.period === 5 ? 'selected' : ''}>5</option>
                                        <option value="6" ${item.period === 6 ? 'selected' : ''}>6</option>
                                        <option value="7" ${item.period === 7 ? 'selected' : ''}>7</option>
                                        <option value="8" ${item.period === 8 ? 'selected' : ''}>8</option>
                                    </select>
                                </div>
                                <div class="col-md-5">
                                    <select class="form-select form-select-sm schedule-class" required>
                                        <option value="">اختر القسم...</option>
                                        <option value="1م1" ${item.className === '1م1' ? 'selected' : ''}>1م1</option>
                                        <option value="1م2" ${item.className === '1م2' ? 'selected' : ''}>1م2</option>
                                        <option value="1م3" ${item.className === '1م3' ? 'selected' : ''}>1م3</option>
                                        <option value="1م4" ${item.className === '1م4' ? 'selected' : ''}>1م4</option>
                                        <option value="2م1" ${item.className === '2م1' ? 'selected' : ''}>2م1</option>
                                        <option value="2م2" ${item.className === '2م2' ? 'selected' : ''}>2م2</option>
                                        <option value="2م3" ${item.className === '2م3' ? 'selected' : ''}>2م3</option>
                                        <option value="2م4" ${item.className === '2م4' ? 'selected' : ''}>2م4</option>
                                        <option value="3م1" ${item.className === '3م1' ? 'selected' : ''}>3م1</option>
                                        <option value="3م2" ${item.className === '3م2' ? 'selected' : ''}>3م2</option>
                                        <option value="3م3" ${item.className === '3م3' ? 'selected' : ''}>3م3</option>
                                        <option value="4م1" ${item.className === '4م1' ? 'selected' : ''}>4م1</option>
                                        <option value="4م2" ${item.className === '4م2' ? 'selected' : ''}>4م2</option>
                                        <option value="4م3" ${item.className === '4م3' ? 'selected' : ''}>4م3</option>
                                        <option value="4م4" ${item.className === '4m4' ? 'selected' : ''}>4م4</option>
                                        <option value="5م1" ${item.className === '5م1' ? 'selected' : ''}>5م1</option>
                                        <option value="6م1" ${item.className === '6م1' ? 'selected' : ''}>6م1</option>
                                    </select>
                                </div>
                                <div class="col-md-2">
                                    <button type="button" onclick="removeScheduleItem('schedule-${itemId}')" class="btn btn-sm btn-outline-danger w-100">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                    container.insertAdjacentHTML('beforeend', itemHtml);
                });
            } else {
                container.innerHTML = '<p class="text-muted text-center py-2">لا توجد حصص مضافة</p>';
            }

            window.scrollTo(0, 0);
        })
        .catch(error => {
            console.error('Error loading teacher data:', error);
            alert('حدث خطأ في تحميل بيانات الأستاذ. يرجى المحاولة مرة أخرى.');
        });
}

// حذف أستاذ
function deleteTeacher(teacherId) {
    if (confirm('هل أنت متأكد من حذف هذا الأستاذ؟')) {
        fetchWithErrorHandling(`${API_URL}/teachers/${teacherId}`, {
            method: 'DELETE'
        })
        .then(response => {
            if (response.success) {
                alert('تم حذف الأستاذ بنجاح!');
                loadTeachers();
            } else {
                alert('حدث خطأ: ' + (response.message || 'يرجى المحاولة مرة أخرى'));
            }
        })
        .catch(error => {
            console.error('Error deleting teacher:', error);
            alert('حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
        });
    }
}
