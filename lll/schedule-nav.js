
// معالجة خاصة للرابط schedule.html
document.addEventListener('DOMContentLoaded', function() {
    const scheduleLink = document.querySelector('a[data-target="schedule"]');
    if (scheduleLink) {
        scheduleLink.addEventListener('click', function(e) {
            // السماح بالتنقل الطبيعي للرابط
            window.location.href = 'schedule.html';
        });
    }

    const classSchedulesLink = document.querySelector('a[data-target="class-schedules"]');
    if (classSchedulesLink) {
        classSchedulesLink.addEventListener('click', function(e) {
            // السماح بالتنقل الطبيعي للرابط
            window.location.href = 'class-schedules.html';
        });
    }
});
