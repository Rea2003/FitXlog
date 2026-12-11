// All pages share this file; each initializer checks for the elements it needs.
function readUsers() {
    try {
        const data = JSON.parse(localStorage.getItem('user_details') || '[]');
        return Array.isArray(data) ? data : [];
    } catch (_) {
        return [];
    }
}
function saveUsers(users) { localStorage.setItem('user_details', JSON.stringify(users)); }
function getUser() { return readUsers()[0]; }
function requireUser() {
    const users = readUsers();
    if (!users[0]) { alert('Please enter your details first.'); return null; }
    users[0].workouts = Array.isArray(users[0].workouts) ? users[0].workouts : [];
    users[0].goals = Array.isArray(users[0].goals) ? users[0].goals : [];
    return users;
}
function positiveNumber(id) {
    const field = document.getElementById(id);
    const value = Number(field.value);
    return field.value.trim() !== '' && Number.isFinite(value) && value > 0 ? value : null;
}
function take_user_details() {
    const name = document.getElementById('name').value.trim();
    const age = positiveNumber('age'), weight = positiveNumber('weight'), height = positiveNumber('height');
    if (!name || !age || !Number.isInteger(age) || !weight || !height) {
        alert('Please enter your name and valid positive measurements. Age must be a whole number.');
        return;
    }
    // Preserve existing training data when details are entered again.
    const users = readUsers();
    const user = users[0] || { id: 1, workouts: [], goals: [], achievements: [], challenge: {} };
    Object.assign(user, { name, age, weight, height });
    users[0] = user;
    saveUsers(users);
    window.location.href = 'profile.html';
}
function load_profile() {
    const user = getUser();
    for (const key of ['name', 'age', 'weight', 'height']) {
        const element = document.getElementById('display-' + key);
        if (element) element.textContent = user && user[key] != null ? user[key] : '-';
    }
}
function makeEntry(text, detail, buttonLabel, pressed, onClick) {
    const li = document.createElement('li');
    li.className = 'list-group-item entry-item';
    const info = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = text;
    const small = document.createElement('small');
    small.textContent = detail;
    info.append(strong, small);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'entry-action';
    button.textContent = buttonLabel;
    button.setAttribute('aria-pressed', String(pressed));
    button.addEventListener('click', onClick);
    li.append(info, button);
    return li;
}
function loadEntries(kind) {
    const list = document.getElementById(kind + '-list');
    if (!list) return;
    const user = getUser();
    const entries = user && Array.isArray(user[kind === 'workout' ? 'workouts' : 'goals']) ? user[kind === 'workout' ? 'workouts' : 'goals'] : [];
    list.replaceChildren();
    if (!entries.length) {
        const li = document.createElement('li');
        li.className = 'list-group-item empty-state';
        li.textContent = user ? `No ${kind === 'workout' ? 'workouts' : 'goals'} yet.` : 'Create a profile to get started.';
        list.appendChild(li);
    }
    entries.forEach((entry, index) => {
        if (kind === 'workout') {
            list.appendChild(makeEntry(entry.type, `${entry.duration} min · ${entry.calories} cal · ${entry.date || ''}`, entry.favorite ? '♥ Favorited' : '♡ Favorite', !!entry.favorite, () => toggleFavorite(index, 'workout')));
        } else {
            list.appendChild(makeEntry(`${entry.Goaltype} · Target: ${entry.target}`, entry.date || '', entry.isdone ? '✓ Completed' : 'Mark complete', !!entry.isdone, () => toggleFavorite(index, 'goals')));
        }
    });
    if (kind === 'goals') progressBar();
}
function workout_log() {
    const users = requireUser();
    if (!users) return;
    const duration = positiveNumber('duration'), calories = positiveNumber('calories');
    if (!duration || !calories) { alert('Please enter a positive duration and calories burned.'); return; }
    users[0].workouts.push({ type: document.getElementById('workoutType').value, duration, calories, date: new Date().toISOString().slice(0, 10), favorite: false });
    saveUsers(users);
    document.getElementById('workout-form').reset();
    loadEntries('workout');
}
function goal_log() {
    const users = requireUser();
    if (!users) return;
    const target = positiveNumber('goalTarget');
    if (!target) { alert('Please enter a positive target.'); return; }
    users[0].goals.push({ Goaltype: document.getElementById('goalType').value, target, isdone: false, date: new Date().toISOString().slice(0, 10) });
    saveUsers(users);
    document.getElementById('goal-form').reset();
    loadEntries('goals');
}
function logging(kind) { if (kind === 'goals') goal_log(); else if (kind === 'Workoutlog' || kind === 'workout') workout_log(); }
function toggleFavorite(index, property) {
    const users = requireUser();
    if (!users) return;
    const isGoal = property === 'goals';
    const entry = (isGoal ? users[0].goals : users[0].workouts)[index];
    if (!entry) return;
    const key = isGoal ? 'isdone' : 'favorite';
    entry[key] = !entry[key];
    saveUsers(users);
    if (isGoal) loadEntries('goals');
    else { loadEntries('workout'); loadFavoriteWorkouts(); }
}
function progressBar() {
    const user = getUser();
    const goals = user && Array.isArray(user.goals) ? user.goals : [];
    const completed = goals.filter(goal => goal.isdone).length;
    const progress = goals.length ? Math.round(completed / goals.length * 100) : 0;
    const bar = document.querySelector('.progress-bar');
    const summary = document.getElementById('progress-summary');
    if (bar) { bar.style.width = `${progress}%`; bar.setAttribute('aria-valuenow', String(progress)); }
    if (summary) summary.textContent = `${completed} of ${goals.length} goals completed · ${progress}%`;
}
function loadFavoriteWorkouts() {
    if (!document.getElementById('display-name')) return;
    const list = document.getElementById('workout-list');
    if (!list) return;
    const user = getUser();
    const workouts = user && Array.isArray(user.workouts) ? user.workouts : [];
    list.replaceChildren();
    workouts.forEach((workout, index) => {
        if (workout.favorite) list.appendChild(makeEntry(workout.type, `${workout.duration} min · ${workout.calories} cal · ${workout.date || ''}`, '♥ Favorited', true, () => toggleFavorite(index, 'workout')));
    });
    if (!list.children.length) {
        const li = document.createElement('li'); li.className = 'list-group-item empty-state'; li.textContent = 'No favorite workouts yet.'; list.appendChild(li);
    }
}
function statistics_func() {
    const total = document.getElementById('totalWorkouts');
    if (!total) return;
    const user = getUser();
    const workouts = user && Array.isArray(user.workouts) ? user.workouts : [];
    const calories = workouts.reduce((sum, w) => sum + (Number(w.calories) || 0), 0);
    const duration = workouts.reduce((sum, w) => sum + (Number(w.duration) || 0), 0);
    total.textContent = workouts.length;
    document.getElementById('totalCalories').textContent = calories;
    document.getElementById('averageDuration').textContent = `${workouts.length ? Math.round(duration / workouts.length * 10) / 10 : 0} min`;
    if (typeof Chart === 'undefined') return;
    const types = {};
    workouts.forEach(w => { const type = w.type || 'Other'; if (!types[type]) types[type] = { duration: 0, calories: 0 }; types[type].duration += Number(w.duration) || 0; types[type].calories += Number(w.calories) || 0; });
    const labels = Object.keys(types);
    const colors = ['#a4c83d', '#334d39', '#dbb66e', '#819a8b'];
    const draw = (id, type, label, values) => {
        const canvas = document.getElementById(id);
        if (!canvas) return;
        new Chart(canvas, { type, data: { labels, datasets: [{ label, data: values, backgroundColor: colors, borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, ...(type === 'bar' ? { scales: { y: { beginAtZero: true } } } : {}) } });
    };
    draw('barChart', 'bar', 'Total duration (minutes)', labels.map(type => types[type].duration));
    draw('pieChart', 'pie', 'Calories burned', labels.map(type => types[type].calories));
}
function updateAchievements() {
    const badges = document.getElementById('badges');
    if (!badges) return;
    const user = getUser();
    badges.textContent = user && Array.isArray(user.workouts) && user.workouts.length ? '🏅 First Workout Logged' : '🏆 No achievements yet';
}
let challengeInterval;
function startChallenge() {
    const users = requireUser();
    if (!users) return;
    const end = new Date(); end.setDate(end.getDate() + 7);
    users[0].challenge = { ...(users[0].challenge || {}), endDate: end.toISOString() };
    saveUsers(users); updateChallengeCountdown();
}
function updateChallengeCountdown() {
    const element = document.getElementById('challenge-time');
    if (!element) return;
    clearInterval(challengeInterval);
    const user = getUser();
    const end = user && user.challenge && Date.parse(user.challenge.endDate);
    if (!end) { element.textContent = 'No challenge set'; return; }
    const tick = () => {
        const left = end - Date.now();
        if (left <= 0) { clearInterval(challengeInterval); element.textContent = '🎉 Challenge Completed!'; return; }
        const seconds = Math.floor(left / 1000);
        element.textContent = `⏳ ${Math.floor(seconds / 86400)}d ${Math.floor(seconds % 86400 / 3600)}h ${Math.floor(seconds % 3600 / 60)}m ${seconds % 60}s left`;
    };
    tick();
    if (end > Date.now()) challengeInterval = setInterval(tick, 1000);
}
function clearUserData() {
    if (!confirm('Are you sure you want to clear all your data? This cannot be undone.')) return;
    localStorage.removeItem('user_details');
    clearInterval(challengeInterval);
    load_profile(); loadFavoriteWorkouts(); updateAchievements(); updateChallengeCountdown();
}
document.addEventListener('DOMContentLoaded', () => {
    loadFavoriteWorkouts(); statistics_func(); progressBar(); updateAchievements(); updateChallengeCountdown();
});
